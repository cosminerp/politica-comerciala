<?php
declare(strict_types=1);
/**
 * Generatorul PDF nativ (fără procese externe): aceeași așezare în pagină ca în 0.31.0.
 * Diferența: fonturile DejaVu sunt încorporate doar cu literele folosite în document,
 * deci un PDF are zeci de KB în loc de ~800 KB (se descarcă, se previzualizează și se trimite mai repede).
 */

/** Reduce un font TrueType la glifele folosite, păstrând numerotarea glifelor (CIDToGIDMap rămâne valid). */
final class TrueTypeSubset
{
    private static function u16(string $b, int $o): int
    {
        return unpack('n', $b, $o)[1];
    }

    private static function u32(string $b, int $o): int
    {
        return unpack('N', $b, $o)[1];
    }

    private static function checksum(string $data): int
    {
        $data .= str_repeat("\0", (4 - strlen($data) % 4) % 4);
        $sum = 0;
        foreach (unpack('N*', $data) as $v) {
            $sum = ($sum + $v) & 0xFFFFFFFF;
        }
        return $sum;
    }

    /** @param int[] $gids glifele necesare (.notdef este adăugat automat) */
    public static function build(string $font, array $gids): string
    {
        $numTables = self::u16($font, 4);
        $tables = [];
        for ($i = 0; $i < $numTables; $i++) {
            $entry = 12 + 16 * $i;
            $tag = substr($font, $entry, 4);
            $tables[$tag] = substr($font, self::u32($font, $entry + 8), self::u32($font, $entry + 12));
        }
        foreach (['head', 'hhea', 'maxp', 'hmtx', 'loca', 'glyf'] as $required) {
            if (!isset($tables[$required])) {
                throw new RuntimeException('Font TrueType incomplet.');
            }
        }
        $head = $tables['head'];
        $numGlyphs = self::u16($tables['maxp'], 4);
        $longLoca = self::u16($head, 50) === 1;
        $loca = [];
        for ($g = 0; $g <= $numGlyphs; $g++) {
            $loca[$g] = $longLoca ? self::u32($tables['loca'], $g * 4) : self::u16($tables['loca'], $g * 2) * 2;
        }
        $glyf = $tables['glyf'];
        $keep = [0 => true];
        $queue = array_values(array_filter(array_unique(array_map('intval', $gids)), fn($g) => $g > 0 && $g < $numGlyphs));
        // Glifele compuse (ex. ă, ș) trimit la alte glife: le păstrăm și pe acestea.
        while ($queue) {
            $g = array_pop($queue);
            if (isset($keep[$g])) {
                continue;
            }
            $keep[$g] = true;
            $start = $loca[$g];
            $length = $loca[$g + 1] - $start;
            if ($length <= 0 || unpack('n', $glyf, $start)[1] < 0x8000) {
                continue; // simplu sau gol (numberOfContours >= 0)
            }
            $offset = $start + 10;
            do {
                $flags = self::u16($glyf, $offset);
                $component = self::u16($glyf, $offset + 2);
                if ($component < $numGlyphs && !isset($keep[$component])) {
                    $queue[] = $component;
                }
                $offset += 4 + (($flags & 0x0001) ? 4 : 2);
                if ($flags & 0x0008) {
                    $offset += 2;
                } elseif ($flags & 0x0040) {
                    $offset += 4;
                } elseif ($flags & 0x0080) {
                    $offset += 8;
                }
            } while ($flags & 0x0020);
        }
        $newGlyf = '';
        $newLoca = '';
        for ($g = 0; $g < $numGlyphs; $g++) {
            $newLoca .= pack('N', strlen($newGlyf));
            if (isset($keep[$g])) {
                $data = substr($glyf, $loca[$g], $loca[$g + 1] - $loca[$g]);
                $newGlyf .= $data . str_repeat("\0", (4 - strlen($data) % 4) % 4);
            }
        }
        $newLoca .= pack('N', strlen($newGlyf));
        // Lățimile din font nu sunt folosite (PDF-ul are /W); cele ale glifelor nefolosite devin zero, ca să se comprime.
        $metrics = self::u16($tables['hhea'], 34);
        $hmtx = $tables['hmtx'];
        for ($g = 0; $g < $numGlyphs; $g++) {
            if (isset($keep[$g])) {
                continue;
            }
            if ($g < $metrics - 1) {
                $hmtx = substr_replace($hmtx, "\0\0\0\0", $g * 4, 4);
            } elseif ($g >= $metrics && $metrics * 4 + ($g - $metrics) * 2 + 2 <= strlen($hmtx)) {
                $hmtx = substr_replace($hmtx, "\0\0", $metrics * 4 + ($g - $metrics) * 2, 2);
            }
        }
        $tables['hmtx'] = $hmtx;
        $head = substr_replace($head, pack('n', 1), 50, 2);   // indexToLocFormat = long
        $head = substr_replace($head, "\0\0\0\0", 8, 4);        // checkSumAdjustment recalculat mai jos
        $post = isset($tables['post']) ? substr_replace(substr($tables['post'], 0, 32), pack('N', 0x00030000), 0, 4) : null;
        $out = ['head' => $head, 'hhea' => $tables['hhea'], 'maxp' => $tables['maxp'], 'hmtx' => $tables['hmtx'], 'loca' => $newLoca, 'glyf' => $newGlyf];
        foreach (['cvt ', 'fpgm', 'prep', 'cmap', 'OS/2', 'name'] as $optional) {
            if (isset($tables[$optional])) {
                $out[$optional] = $tables[$optional];
            }
        }
        if ($post !== null) {
            $out['post'] = $post;
        }
        ksort($out, SORT_STRING);
        $count = count($out);
        $entrySelector = (int)floor(log($count, 2));
        $searchRange = (2 ** $entrySelector) * 16;
        $header = pack('Nnnnn', 0x00010000, $count, $searchRange, $entrySelector, $count * 16 - $searchRange);
        $offset = 12 + 16 * $count;
        $directory = '';
        $body = '';
        $headOffset = 0;
        foreach ($out as $tag => $data) {
            $directory .= $tag . pack('NNN', self::checksum($data), $offset + strlen($body), strlen($data));
            if ($tag === 'head') {
                $headOffset = $offset + strlen($body);
            }
            $body .= $data . str_repeat("\0", (4 - strlen($data) % 4) % 4);
        }
        $result = $header . $directory . $body;
        $adjustment = (0xB1B0AFBA - self::checksum($result)) & 0xFFFFFFFF;
        return substr_replace($result, pack('N', $adjustment), $headOffset + 8, 4);
    }
}

final class OfferPDF
{
    private array $pages = [];
    private string $stream = '';
    private float $y = 0;
    private array $metrics = [];
    private array $used = [];
    private int $page = 0;
    private bool $single = false;
    private float $height = 842;
    private float $scale = 1;
    /** Așezarea aleasă pentru documentele pe o pagină (coloane, scară, micșorare finală, rânduri desenate). */
    public array $layout = [];

    public function __construct(private array $offer)
    {
        $this->single = ($offer['documentVersion'] ?? 0) >= 4;
        foreach (['regular', 'bold'] as $n) {
            $this->metrics[$n] = resource_json($n . '-widths.json');
        }
        if (($offer['documentVersion'] ?? 0) < 5) {
            $this->newPage();
        }
    }

    private function width(string $t, float $size = 9, string $font = 'regular'): float
    {
        $n = 0;
        foreach (mb_str_split($t) as $c) {
            $n += $this->metrics[$font][mb_ord($c)] ?? 600;
        }
        return $n * $size / 1000;
    }

    private function text(string $t, float $x, float $y, float $size = 9, string $font = 'regular', string $color = '.10 .14 .19'): void
    {
        if ($t === '') {
            return;
        }
        foreach (mb_str_split($t) as $c) {
            $this->used[$font][mb_ord($c)] = true;
        }
        $hex = bin2hex(mb_convert_encoding($t, 'UTF-16BE', 'UTF-8'));
        $this->stream .= "$color rg BT /" . ($font === 'bold' ? 'F2' : 'F1') . " " . round($size, 3) . " Tf 1 0 0 1 " . round($x, 2) . " " . round(842 - $y, 2) . " Tm <$hex> Tj ET\n";
    }

    private function rect(float $x, float $top, float $w, float $h, string $color): void
    {
        $this->stream .= "$color rg " . round($x, 2) . " " . round(842 - $top - $h, 2) . " " . round($w, 2) . " " . round($h, 2) . " re f\n";
    }

    private function wrap(string $text, float $width, float $size = 9, string $font = 'regular'): array
    {
        $out = [];
        foreach (explode("\n", str_replace("\r", '', $text)) as $paragraph) {
            $line = '';
            foreach (preg_split('/\s+/u', $paragraph) as $word) {
                $test = $line === '' ? $word : $line . ' ' . $word;
                if ($this->width($test, $size, $font) <= $width) {
                    $line = $test;
                    continue;
                }
                if ($line !== '') {
                    $out[] = $line;
                }
                $line = '';
                foreach (mb_str_split($word) as $c) {
                    if ($this->width($line . $c, $size, $font) > $width) {
                        $out[] = $line;
                        $line = '';
                    }
                    $line .= $c;
                }
            }
            $out[] = $line;
        }
        return $out;
    }

    /** Împarte în rânduri un text format din bucăți cu fonturi diferite (nume îngroșat + detalii). */
    private function wrapRuns(array $runs, float $width, float $size): array
    {
        $lines = [[]];
        $w = 0;
        foreach ($runs as [$text, $font, $color]) {
            foreach (preg_split('/(?<= )/u', $text) as $word) {
                if ($word === '') {
                    continue;
                }
                $ww = $this->width($word, $size, $font);
                if ($w + $ww > $width && $w > 0) {
                    $lines[] = [];
                    $w = 0;
                    $word = ltrim($word);
                    $ww = $this->width($word, $size, $font);
                }
                $lines[count($lines) - 1][] = [$word, $font, $color, $w];
                $w += $ww;
            }
        }
        return $lines;
    }

    private function finishPage(): void
    {
        if (!$this->page) {
            return;
        }
        if ($this->single) {
            $this->height = max(842, $this->y + 55);
        }
        $footer = $this->single ? $this->height - 37 : 805;
        $this->rect(36, $footer, 523, .5, '.84 .86 .89');
        $this->text('ELECTRIC SRL · Fabricat în România', 36, $footer + 13, 8);
        $this->text('Pagina ' . $this->page, 504, $footer + 13, 8);
        if ($this->single) {
            $this->scale = min(1, 14000 / $this->height);
            $this->stream = "q {$this->scale} 0 0 {$this->scale} 0 0 cm 1 0 0 1 0 " . ($this->height - 842) . " cm\n" . $this->stream . "Q\n";
        }
        $this->pages[] = $this->stream;
        $this->stream = '';
    }

    private function newPage(): void
    {
        $this->finishPage();
        $this->page++;
        $this->text('ELECTRIC', 36, 49, 25, 'bold', '.90 .20 .16');
        $this->text('ELECTRIC SRL · Focșani', 326, 35, 9, 'bold');
        $this->text('B-dul București nr. 16A · CUI RO1447920', 326, 48, 8);
        $this->text('office@electricsrl.ro · +40 237 22 10 82', 326, 61, 8);
        $this->rect(36, 74, 523, 3, '.90 .20 .16');
        $this->text($this->offer['number'], 36, 94, 8);
        $this->text('Valabilă până la ' . $this->offer['validUntil'], 367, 94, 8);
        $this->y = 113;
    }

    private function ensure(float $height): void
    {
        if (!$this->single && $this->y + $height > 784) {
            $this->newPage();
        }
    }

    private function paragraph(string $text, bool $bold = false, float $size = 9): void
    {
        foreach ($this->wrap($text, 523, $size, $bold ? 'bold' : 'regular') as $l) {
            $this->ensure($size + 6);
            $this->text($l, 36, $this->y, $size, $bold ? 'bold' : 'regular');
            $this->y += $size + 5;
        }
    }

    private function heading(): void
    {
        $this->rect(36, $this->y - 11, 523, 28, '.09 .13 .18');
        foreach ([[42, 'Produs'], [309, 'UM'], [349, 'Cantitate'], [418, 'Preț / UM'], [502, 'Valoare']] as [$x, $t]) {
            $this->text($t, $x, $this->y, 8, 'bold', '1 1 1');
        }
        $this->text($this->offer['retail'] ? 'cu TVA' : 'fără TVA', 418, $this->y + 10, 7, 'regular', '1 1 1');
        $this->y += 29;
    }

    // ---------------------------------------------------------------------------------------------
    // Documentele pe O SINGURĂ PAGINĂ A4 (oferta / lista de prețuri și fișa clientului).
    // Se încearcă scări de text descrescătoare, pe una sau două coloane; dacă tot nu încape, conținutul
    // se micșorează uniform. Toate pozițiile se desenează întotdeauna; numărul lor se verifică la final.

    private const M = 28;          // margini laterale
    private const W = 539;         // lățimea utilă (595 − 2 × 28)
    private const TOP = 88;        // sub antet
    private const BOTTOM = 812;    // deasupra subsolului

    /** Oferta: titlu, client, rânduri (produs, specificații, minim), condiții. Fără categoria internă a clientului. */
    private function priceListDoc(): array
    {
        $o = $this->offer;
        $f = fn($v, $d = 2) => number_format((float)$v, $d, ',', '.');
        $digits = $o['retail'] ? 2 : ($o['priceDecimals'] ?? 4);
        $meta = [[$o['title'], 13, 'bold', '.08 .13 .20']];
        $who = implode(' · ', array_filter([$o['customer'] ?? '', $o['client']['cui'] ?? '' ? 'CUI ' . $o['client']['cui'] : '', $o['countyName'] ?? '']));
        if ($who !== '') {
            $meta[] = [$who, 8.6, 'bold', '.10 .14 .19'];
        }
        $meta[] = [offer_doc_meta($o, true), 7.6, 'regular', '.34 .40 .46'];
        if (!empty($o['customerContact'])) {
            $meta[] = ['În atenția: ' . $o['customerContact'], 7.6, 'regular', '.34 .40 .46'];
        }
        if (!empty($o['previousOfferNumber'])) {
            $meta[] = ['Actualizare: ' . $o['previousOfferNumber'], 7.6, 'regular', '.34 .40 .46'];
        }
        $rows = [];
        foreach ($o['lines'] as $l) {
            $details = [];
            if (isset($l['flex'])) {
                $details[] = [$l['flex']['spec'], 'regular', '.34 .40 .46'];
            } else {
                $spec = implode(' · ', array_filter([$l['neck'] ?? '', isset($l['grams']) ? rtrim(rtrim($f($l['grams'], 2), '0'), ',') . ' g' : '']));
                if ($spec !== '') {
                    $details[] = [$spec, 'regular', '.34 .40 .46'];
                }
            }
            $inc = $l['inclusions'] ?? ($l['family'] === 'jars' ? 'Capac inclus' : '');
            if ($inc !== '') {
                $details[] = [$inc, 'regular', '.34 .40 .46', 'inc'];
            }
            if (!empty($l['minimum']['text'])) {
                $details[] = [$l['minimum']['text'], 'bold', '.62 .20 .12'];
            }
            if (isset($l['referenceQuantity'])) {
                $details[] = ['Preț pentru ' . $f($l['referenceQuantity'], $l['unit'] === 'kg' ? 2 : 0) . ' ' . $l['unit'] . ' / comandă', 'regular', '.34 .40 .46'];
            }
            $pack = $l['packagingLabel'] ?? null;
            if (isset($l['flex'])) {
                $pack = $l['unit'] === 'set' && !empty($l['flex']['piecesPerSet']) ? 'Set de ' . $f($l['flex']['piecesPerSet'], 0) . ' buc'
                    : ($l['unit'] === 'rolă' && !empty($l['flex']['piecesPerRoll']) ? 'Rolă de ' . $f($l['flex']['piecesPerRoll'], 0) . ' buc' : ($pack ?? 'Conform specificației'));
            }
            // 2.14.0: prețul anterior nu apare în documentul clientului (îl vede în portal, la „Evoluția prețurilor”).
            $prev = null;
            $rows[] = ['name' => $l['name'], 'details' => $details, 'pack' => $pack ?? 'Conform specificației', 'price' => $f($l['unitPrice'], $digits),
                'unit' => 'lei / ' . $l['unit'], 'prev' => $prev];
        }
        $cond = [];
        // Ce se repetă la toate pozițiile (ambalarea, accesoriile) se scrie o singură dată, la condiții.
        $common = [];
        if (count($rows) >= 2) {
            $packs = array_unique(array_column($rows, 'pack'));
            if (count($packs) === 1 && $packs[0] !== 'Conform specificației') {
                $common[] = ['Ambalare', $packs[0] . ', la toate pozițiile.'];
                foreach ($rows as &$r) {
                    $r['pack'] = '';
                }
                unset($r);
            }
            $incs = array_map(fn($r) => implode('|', array_map(fn($d) => $d[0], array_filter($r['details'], fn($d) => ($d[3] ?? '') === 'inc'))), $rows);
            if (count(array_unique($incs)) === 1 && $incs[0] !== '') {
                $common[] = ['Accesorii', $incs[0] . ', la toate pozițiile.'];
                foreach ($rows as &$r) {
                    $r['details'] = array_values(array_filter($r['details'], fn($d) => ($d[3] ?? '') !== 'inc'));
                }
                unset($r);
            }
        }
        foreach (commercial_conditions($o) as $label => $value) {
            $cond[] = [$label, $value];
            if ($label === 'Transport') {
                array_push($cond, ...$common);
                $common = [];
            }
        }
        array_push($cond, ...$common);
        $priceNote = $o['retail'] ? 'lei · TVA inclus' : 'lei · fără TVA';
        $units = array_unique(array_column($rows, 'unit'));
        if (count($rows) >= 2 && count($units) === 1) {
            // Aceeași unitate peste tot: se scrie o dată, în capul coloanei de preț.
            $priceNote = $units[0] . ($o['retail'] ? ' · TVA inclus' : ' · fără TVA');
            foreach ($rows as &$r) {
                $r['unit'] = '';
            }
            unset($r);
        }
        return ['meta' => $meta, 'columns' => ['PRODUS / SPECIFICAȚII', 'AMBALARE', 'PREȚ UNITAR'], 'priceNote' => $priceNote,
            'rows' => $rows, 'conditionsTitle' => 'CONDIȚII COMERCIALE', 'conditions' => $cond, 'noPack' => !array_filter(array_column($rows, 'pack'))];
    }

    /** Înălțimea unui rând de tabel la scara dată (1 coloană: cu coloana de ambalare; 2 coloane: ambalarea intră la detalii). */
    private function rowLayout(array $r, float $s, bool $two, float $width, bool $dense = false): array
    {
        if ($dense) {
            $size = 7.2 * $s;
            $priceW = ($r['unit'] === '' ? 40 : 64) * max($s, .75);
            $runs = [[$r['name'], 'bold', '.10 .14 .19']];
            foreach ($r['details'] as $d) {
                $runs[] = [' · ' . $d[0], $d[1] === 'bold' ? 'bold' : 'regular', $d[2]];
            }
            if ($r['pack'] !== '' && $r['pack'] !== 'Conform specificației') {
                $runs[] = [' · ' . $r['pack'], 'regular', '.34 .40 .46'];
            }
            $lines = $this->wrapRuns($runs, $width - $priceW - 8, $size);
            $h = max(count($lines), $r['prev'] ? 2 : 1) * $size * 1.28 + 3 * $s;
            return ['dense' => true, 'lines' => $lines, 'size' => $size, 'h' => $h, 'priceW' => $priceW, 'packW' => 0, 'name' => [], 'details' => [], 'pack' => []];
        }
        $priceW = 74 * max($s, .7);
        $packW = $two || $r['noPack'] ? 0 : ($r['packW'] ?? 92) * max($s, .75);
        $nameW = $width - $priceW - $packW - 10;
        $ns = 8.8 * $s;
        $ds = 7.2 * $s;
        $name = $this->wrap($r['name'], $nameW, $ns, 'bold');
        $det = [];
        $details = $r['details'];
        if ($two && $r['pack'] !== '' && $r['pack'] !== 'Conform specificației') {
            $details[] = [$r['pack'], 'regular', '.34 .40 .46'];
        }
        foreach ($details as [$t, $font, $color]) {
            foreach ($this->wrap($t, $nameW, $ds, $font) as $line) {
                $det[] = [$line, $font, $color];
            }
        }
        $pack = $two ? [] : $this->wrap($r['pack'], $packW - 6, 7.6 * $s);
        $h = max(count($name) * $ns * 1.25 + count($det) * $ds * 1.3, count($pack) * 7.6 * $s * 1.3, ($r['prev'] ? 30 : 21) * $s) + 7 * $s;
        return ['name' => $name, 'details' => $det, 'pack' => $pack, 'h' => $h, 'priceW' => $priceW, 'packW' => $packW, 'nameW' => $nameW];
    }

    private function metaHeight(array $meta, float $s): float
    {
        $h = 0;
        foreach ($meta as [$t, $size, $font]) {
            $h += count($this->wrap($t, self::W, $size * $s, $font)) * $size * $s * 1.3;
        }
        return $h + 6 * $s;
    }

    private function conditionsLayout(array $doc, float $s): array
    {
        $size = 7.3 * $s;
        $lines = [];
        foreach ($doc['conditions'] as [$label, $value]) {
            foreach ($this->wrap($label . ': ' . $value, self::W, $size) as $i => $t) {
                $lines[] = [$t, $i === 0 ? mb_strlen($label) + 1 : 0];
            }
        }
        return ['lines' => $lines, 'size' => $size, 'h' => ($doc['conditions'] ? 9 * $s * 1.5 : 0) + count($lines) * $size * 1.32 + 4 * $s];
    }

    /** Împarte rândurile în două coloane cu înălțimi cât mai apropiate (ordinea se păstrează: întâi stânga). */
    private function splitColumns(array $heights): int
    {
        $total = array_sum($heights);
        $acc = 0;
        $best = count($heights);
        $bestDiff = INF;
        foreach ($heights as $i => $h) {
            $acc += $h;
            $diff = abs($acc - ($total - $acc));
            if ($diff < $bestDiff) {
                $bestDiff = $diff;
                $best = $i + 1;
            }
        }
        return $best;
    }

    /** O variantă de așezare: $cols coloane de tabel (1–3), rânduri normale sau dense (o linie). */
    private function tryLayout(array $doc, float $s, int $cols, bool $dense = false): array
    {
        $gap = 10;
        $width = (self::W - ($cols - 1) * $gap) / $cols;
        $rows = array_map(fn($r) => $this->rowLayout($r + ['noPack' => !empty($doc['noPack']), 'packW' => $doc['packW'] ?? 92], $s, $cols > 1, $width, $dense), $doc['rows']);
        $heights = array_column($rows, 'h');
        $parts = [];
        $start = 0;
        $remaining = $heights;
        for ($c = $cols; $c > 1; $c--) {
            // Fiecare coloană primește aproximativ 1/c din înălțimea rămasă.
            $target = array_sum($remaining) / $c;
            $acc = 0;
            $n = 0;
            foreach ($remaining as $h) {
                if ($n > 0 && $acc + $h / 2 > $target) {
                    break;
                }
                $acc += $h;
                $n++;
            }
            $parts[] = [$start, $n];
            $start += $n;
            $remaining = array_slice($remaining, $n);
        }
        $parts[] = [$start, count($remaining)];
        $tallest = 0;
        foreach ($parts as [$a, $n]) {
            $tallest = max($tallest, array_sum(array_slice($heights, $a, $n)));
        }
        $headH = ($dense ? 15 : 20) * $s;
        $cond = $this->conditionsLayout($doc, $s);
        $total = $this->metaHeight($doc['meta'], $s) + $headH + $tallest + 8 * $s + $cond['h'];
        return ['s' => $s, 'two' => $cols > 1, 'cols' => $cols, 'dense' => $dense, 'parts' => $parts, 'gap' => $gap, 'rows' => $rows, 'width' => $width,
            'headH' => $headH, 'cond' => $cond, 'h' => $total, 'font' => ($dense ? 7.2 : 8.8) * $s];
    }

    /**
     * Alege așezarea cu textul cel mai mare care încape pe pagină: tabel normal pe 1–2 coloane, apoi rânduri
     * dense (o linie pe produs) pe 2–3 coloane. Numai dacă nici așa nu încape, totul se micșorează uniform.
     */
    private function chooseLayout(array $doc): array
    {
        $avail = self::BOTTOM - self::TOP;
        $n = count($doc['rows']);
        $variants = [[1, false, [1, .95, .9, .85, .8, .75]], [2, false, [1, .95, .9, .85, .8, .75]], [2, true, [1, .95, .9, .85, .8, .75, .7]], [3, true, [1, .95, .9, .85, .8, .75, .7]]];
        $best = null;
        foreach ($variants as [$cols, $dense, $scales]) {
            if ($cols > 1 && $n < 6 * ($cols - 1)) {
                continue;
            }
            foreach ($scales as $s) {
                $l = $this->tryLayout($doc, $s, $cols, $dense);
                if ($l['h'] <= $avail) {
                    // Preferăm mai puține coloane dacă textul e aproape la fel de mare.
                    if (!$best || $l['font'] > $best['font'] + .6) {
                        $best = $l;
                    }
                    break;
                }
            }
        }
        if ($best) {
            return $best + ['shrink' => 1];
        }
        $pick = null;
        foreach ($n >= 12 ? [[2, true], [3, true]] : [[1, false]] as [$cols, $dense]) {
            $l = $this->tryLayout($doc, .7, $cols, $dense);
            $l['shrink'] = $avail / $l['h'];
            if (!$pick || $l['font'] * $l['shrink'] > $pick['font'] * $pick['shrink']) {
                $pick = $l;
            }
        }
        return $pick;
    }

    private function onePageHeader(): void
    {
        $lm = resource_json('logo-electric.json');
        $w = 118;
        $h = $w * $lm['height'] / $lm['width'];
        $this->stream .= "q $w 0 0 " . round($h, 3) . " " . self::M . " " . round(842 - 22 - $h, 3) . " cm /Logo Do Q\n";
        $this->rect(300, 22, 267, 46, '.08 .13 .20');
        $this->rect(295, 22, 5, 46, '.91 .18 .16');
        $this->text('ELECTRIC SRL  /  AMBALAJE', 313, 36, 8.6, 'bold', '1 1 1');
        $this->text('Focșani · B-dul București nr. 16A · CUI RO1447920', 313, 48, 7, 'regular', '.85 .90 .96');
        $this->text('office@electricsrl.ro · +40 237 22 10 82 · www.electricsrl.ro', 313, 59, 7, 'regular', '.85 .90 .96');
        $this->rect(self::M, 74, self::W, 1.6, '.91 .18 .16');
    }

    /** Desenează documentul pe o pagină. Întoarce numărul de rânduri desenate (verificat de apelant). */
    private function onePage(array $doc): void
    {
        $L = $this->chooseLayout($doc);
        $s = $L['s'];
        $this->page = 1;
        $this->onePageHeader();
        $body = '';
        $saved = $this->stream;
        $this->stream = '';
        $y = self::TOP + 8 * $s;
        foreach ($doc['meta'] as [$t, $size, $font, $color]) {
            foreach ($this->wrap($t, self::W, $size * $s, $font) as $line) {
                $this->text($line, self::M, $y, $size * $s, $font, $color);
                $y += $size * $s * 1.3;
            }
        }
        $y += 2 * $s;
        $drawn = 0;
        $columns = array_map(fn($p) => array_slice($L['rows'], $p[0], $p[1]), $L['parts']);
        $tableTop = $y;
        $bottom = $y;
        foreach ($columns as $ci => $rows) {
            $x0 = self::M + $ci * ($L['width'] + $L['gap']);
            $w = $L['width'];
            $yy = $tableTop;
            $this->rect($x0, $yy, $w, $L['headH'], '.08 .13 .20');
            $hs = 6.8 * $s;
            $first = $rows[0] ?? ['priceW' => 74 * max($s, .7), 'packW' => 0];
            $this->text($doc['columns'][0], $x0 + 5, $yy + 8.5 * $s, $hs, 'bold', '1 1 1');
            if (!$L['two'] && empty($doc['noPack'])) {
                $this->text($doc['columns'][1], $x0 + $w - $first['priceW'] - $first['packW'] + 2, $yy + 8.5 * $s, $hs, 'bold', '1 1 1');
            }
            if ($L['dense']) {
                $this->text($doc['priceNote'], $x0 + $w - 4 - $this->width($doc['priceNote'], 5.9 * $s), $yy + 9.5 * $s, 5.9 * $s, 'regular', '.84 .91 .96');
            } else {
                $this->text($doc['columns'][2], $x0 + $w - $first['priceW'] + 4, $yy + 8.5 * $s, $hs, 'bold', '1 1 1');
                $this->text($doc['priceNote'], $x0 + $w - $first['priceW'] + 4, $yy + 16.5 * $s, 5.9 * $s, 'regular', '.84 .91 .96');
            }
            $yy += $L['headH'];
            foreach ($rows as $n => $r) {
                if ($n % 2 === 0) {
                    $this->rect($x0, $yy, $w, $r['h'], '.966 .974 .98');
                }
                if (!empty($r['dense'])) {
                    $src = $doc['rows'][$drawn];
                    $size = $r['size'];
                    $at = $yy + 1.5 * $s + $size * .95;
                    foreach ($r['lines'] as $segments) {
                        foreach ($segments as [$t, $font, $color, $dx]) {
                            $this->text($t, $x0 + 4 + $dx, $at, $size, $font, $color);
                        }
                        $at += $size * 1.28;
                    }
                    $pw = $this->width($src['price'], $size, 'bold');
                    $uw = $src['unit'] === '' ? 0 : $this->width(' ' . $src['unit'], $size * .82);
                    $px = $x0 + $w - 4 - $pw - $uw;
                    $this->text($src['price'], $px, $yy + 1.5 * $s + $size * .95, $size, 'bold', '.07 .35 .26');
                    $src['unit'] !== '' && $this->text(' ' . $src['unit'], $px + $pw, $yy + 1.5 * $s + $size * .95, $size * .82, 'regular', '.34 .40 .46');
                    if ($src['prev']) {
                        $this->text($src['prev'], $x0 + $w - 4 - $this->width($src['prev'], $size * .82), $yy + 1.5 * $s + $size * 2.2, $size * .82, 'regular', '.34 .40 .46');
                    }
                    $yy += $r['h'];
                    $this->rect($x0, $yy - .3, $w, .3, '.86 .89 .92');
                    $drawn++;
                    continue;
                }
                $this->rect($x0 + $w - $r['priceW'], $yy, $r['priceW'], $r['h'], $n % 2 === 0 ? '.93 .97 .95' : '.965 .985 .975');
                $ns = 8.8 * $s;
                $ds = 7.2 * $s;
                $at = $yy + 3.5 * $s + $ns * .9;
                foreach ($r['name'] as $t) {
                    $this->text($t, $x0 + 5, $at, $ns, 'bold');
                    $at += $ns * 1.25;
                }
                foreach ($r['details'] as [$t, $font, $color]) {
                    $this->text($t, $x0 + 5, $at - $ns * .25 + $ds * .3, $ds, $font, $color);
                    $at += $ds * 1.3;
                }
                $at = $yy + 3.5 * $s + 7.6 * $s * .9;
                foreach ($r['pack'] as $t) {
                    $this->text($t, $x0 + $w - $r['priceW'] - $r['packW'] + 2, $at, 7.6 * $s);
                    $at += 7.6 * $s * 1.3;
                }
                $src = $doc['rows'][$drawn];
                $ps = 10 * $s;
                $this->text($src['price'], $x0 + $w - 5 - $this->width($src['price'], $ps, 'bold'), $yy + 3.5 * $s + $ps * .9, $ps, 'bold', '.07 .35 .26');
                $us = 6.6 * $s;
                $this->text($src['unit'], $x0 + $w - 5 - $this->width($src['unit'], $us), $yy + 3.5 * $s + $ps * .9 + $us * 1.5, $us, 'regular', '.34 .40 .46');
                if ($src['prev']) {
                    $this->text($src['prev'], $x0 + $w - 5 - $this->width($src['prev'], $us), $yy + 3.5 * $s + $ps * .9 + $us * 3, $us, 'regular', '.34 .40 .46');
                }
                $yy += $r['h'];
                $this->rect($x0, $yy - .3, $w, .4, '.84 .88 .91');
                $drawn++;
            }
            $bottom = max($bottom, $yy);
        }
        $y = $bottom + 8 * $s;
        if ($doc['conditions']) {
            $this->text($doc['conditionsTitle'], self::M, $y + 7 * $s, 8 * $s, 'bold');
            $y += 9 * $s * 1.5;
            $size = $L['cond']['size'];
            foreach ($L['cond']['lines'] as [$t, $boldChars]) {
                $y += $size * 1.05;
                if ($boldChars) {
                    $label = mb_substr($t, 0, $boldChars);
                    $this->text($label, self::M, $y, $size, 'bold');
                    $this->text(mb_substr($t, $boldChars), self::M + $this->width($label, $size, 'bold'), $y, $size);
                } else {
                    $this->text($t, self::M, $y, $size);
                }
                $y += $size * .27;
            }
        }
        $body = $this->stream;
        $k = $L['shrink'];
        if ($k < 1) {
            // Micșorare uniformă din colțul de sus: totul rămâne pe aceeași pagină.
            $ty = round((842 - self::TOP) * (1 - $k), 3);
            $body = "q $k 0 0 $k " . round(self::M * (1 - $k), 3) . " $ty cm\n" . $body . "Q\n";
        }
        $this->stream = $saved . $body;
        $this->rect(self::M, 818, self::W, .5, '.84 .86 .89');
        $this->text('ELECTRIC SRL · Fabricat în România · www.electricsrl.ro', self::M, 830, 7);
        $this->text('Pagina 1 / 1', 595 - self::M - $this->width('Pagina 1 / 1', 7), 830, 7);
        if ($drawn !== count($doc['rows'])) {
            throw new RuntimeException('Documentul nu a putut așeza toate pozițiile pe o pagină.');
        }
        $this->layout = ['columns' => $L['cols'], 'dense' => $L['dense'], 'scale' => $s, 'shrink' => $k, 'rows' => $drawn, 'fontPt' => round($L['font'] * $k, 2)];
        $this->pages[] = $this->stream;
        $this->stream = '';
    }

    /** Fișa sintetică a clientului: produsele și ultimele prețuri, pe o pagină. */
    public function clientSheet(array $sheet): string
    {
        $c = $sheet['client'];
        $f = fn($v, $d = 2) => number_format((float)$v, $d, ',', '.');
        $meta = [['Fișă client · ' . $c['name'], 13, 'bold', '.08 .13 .20']];
        $who = implode(' · ', array_unique(array_filter([$c['cui'] ? 'CUI ' . $c['cui'] : '', $c['city'] ?? '', $c['countyName'] ?? '', $c['contactName'] ?? '', $c['phone'] ?? '', $c['email'] ?? ''])));
        if ($who !== '') {
            $meta[] = [$who, 8, 'regular', '.10 .14 .19'];
        }
        if (function_exists('address_text')) {
            $hq = address_text($c['hq'] ?? null);
            $drop = !empty($c['deliverySame']) && $hq !== '' ? 'aceeași cu sediul social' : address_text($c['delivery'] ?? null);
            $addr = implode(' · ', array_filter([$hq !== '' ? 'Sediul social: ' . $hq : '', $drop !== '' ? 'Descărcare: ' . $drop : '']));
            if ($addr !== '') {
                $meta[] = [$addr, 7.6, 'regular', '.10 .14 .19'];
            }
        }
        $meta[] = ['Produse și ultimele prețuri ofertate · ' . date('d.m.Y'), 7.6, 'regular', '.34 .40 .46'];
        $rows = [];
        foreach ($sheet['lastPrices'] as $l) {
            $details = [];
            if (!empty($l['spec'])) {
                $details[] = [$l['spec'], 'regular', '.34 .40 .46'];
            }
            if (!empty($l['minimumText'])) {
                $details[] = [$l['minimumText'], 'bold', '.62 .20 .12'];
            }
            $rows[] = ['name' => $l['name'], 'details' => $details, 'pack' => date('d.m.Y', strtotime($l['date'])) . "\n" . $l['number'],
                'price' => $f($l['unitPrice'], $l['retail'] ? 2 : 4), 'unit' => 'lei / ' . $l['unit'], 'prev' => null];
        }
        $doc = ['meta' => $meta, 'columns' => ['PRODUS / SPECIFICAȚII', 'ULTIMA OFERTĂ', 'ULTIMUL PREȚ'], 'priceNote' => 'lei, ca în ofertă', 'rows' => $rows, 'packW' => 118,
            'conditionsTitle' => 'NOTĂ', 'conditions' => [['Prețuri', 'Ultimul preț unitar ofertat pentru fiecare produs, cu TVA-ul exprimat ca în oferta respectivă. Prețurile se reconfirmă la comandă, pentru cantitatea și condițiile cerute.']]];
        if (!$rows) {
            $doc['conditions'][] = ['Produse', 'Clientul nu are încă oferte emise.'];
        }
        $this->offer = ['documentVersion' => 6];
        $this->onePage($doc);
        return $this->output(true);
    }

    /** Comanda de achiziție (A4, una sau mai multe pagini): părți, condiții, linii, totaluri, condiții și semnături. */
    public function purchaseOrder(array $d): string
    {
        $this->single = false;
        $this->height = 842;
        $this->scale = 1;
        $this->pages = [];
        $this->stream = '';
        $M = self::M;
        $W = self::W;
        $R = $M + $W;
        $ink = '.08 .13 .20';
        $grey = '.36 .42 .49';
        $soft = '.95 .96 .97';
        $red = '.91 .18 .16';
        $page = 0;
        $right = function (string $t, float $x, float $y, float $size, string $font = 'regular', string $color = '.10 .14 .19') {
            $this->text($t, $x - $this->width($t, $size, $font), $y, $size, $font, $color);
        };
        $finish = function () use (&$page, $d, $M, $W, $R, $grey, $right) {
            $this->rect($M, 808, $W, .6, '.84 .86 .89');
            $foot = $this->wrap($d['footer'], $W - 60, 6.6)[0] ?? '';
            $this->text($foot, $M, 820, 6.6, 'regular', $grey);
            $right('Pagina ' . $page, $R, 820, 6.6, 'regular', $grey);
            $this->pages[] = $this->stream;
            $this->stream = '';
        };
        $head = function () use ($M, $W, $R, $right) {
            $this->rect($M, $this->y, $W, 18, '.09 .13 .18');
            $y = $this->y + 12;
            $this->text('NR.', $M + 5, $y, 7, 'bold', '1 1 1');
            $this->text('PRODUS', $M + 24, $y, 7, 'bold', '1 1 1');
            $right('CANTITATE', $M + 372, $y, 7, 'bold', '1 1 1');
            $right('PREȚ UNITAR', $M + 462, $y, 7, 'bold', '1 1 1');
            $right('VALOARE (' . $this->offer['currency'] . ')', $R - 5, $y, 7, 'bold', '1 1 1');
            $this->y += 31;
        };
        $new = function () use (&$page, $finish, $d, $M, $grey) {
            if ($page) {
                $finish();
            }
            $page++;
            $this->onePageHeader();
            $this->y = 90;
            if ($page > 1) {
                $this->text('Comanda ' . $d['number'] . ' (continuare)', $M, 96, 8.5, 'bold', $grey);
                $this->y = 108;
            }
        };
        $need = function (float $h, bool $table = false) use ($new, $head) {
            if ($this->y + $h > 792) {
                $new();
                if ($table) {
                    $head();
                }
            }
        };
        $this->offer['currency'] = $d['currency'];
        $new();
        $this->text('COMANDĂ DE ACHIZIȚIE', $M, 102, 15, 'bold', $ink);
        if ($d['draft']) {
            $this->text($d['draft'], $M, 116, 8.5, 'bold', $red);
        }
        $right('Nr. ' . $d['number'], $R, 100, 11, 'bold', $ink);
        $right('din ' . $d['date'], $R, 113, 8.5, 'regular', $grey);
        $this->rect($M, 121, $W, 1.2, $ink);
        $this->y = 130;
        // Părțile
        $cw = ($W - 10) / 2;
        $blocks = [];
        foreach ([['CUMPĂRĂTOR', $d['buyer']], ['FURNIZOR', $d['supplier']]] as [$label, $lines]) {
            $out = [];
            foreach ($lines as $i => $l) {
                foreach ($this->wrap((string)$l, $cw - 16, 8.2, $i === 0 ? 'bold' : 'regular') as $w) {
                    $out[] = [$w, $i === 0 ? 'bold' : 'regular'];
                }
            }
            $blocks[] = [$label, $out];
        }
        $h = 22 + max(count($blocks[0][1]), count($blocks[1][1])) * 10.6 + 4;
        foreach ($blocks as $i => [$label, $out]) {
            $x = $M + $i * ($cw + 10);
            $this->rect($x, $this->y, $cw, $h, $soft);
            $this->text($label, $x + 8, $this->y + 12, 6.8, 'bold', $grey);
            $yy = $this->y + 24;
            foreach ($out as [$t, $font]) {
                $this->text($t, $x + 8, $yy, 8.2, $font, $ink);
                $yy += 10.6;
            }
        }
        $this->y += $h + 8;
        // Condițiile comenzii
        // Câte 4 pe rând (încărcare, descărcare, program, transport · livrare confirmată, plată, condiții).
        $tw = ($W - 18) / 4;
        foreach ($d['terms'] as $i => [$label, $value]) {
            $x = $M + ($i % 4) * ($tw + 6);
            $y0 = $this->y + intdiv($i, 4) * 36;
            $this->rect($x, $y0, $tw, 30, $soft);
            $this->text($label, $x + 7, $y0 + 11, 6.8, 'regular', $grey);
            $this->text($this->wrap($value, $tw - 12, 8.4, 'bold')[0] ?? '', $x + 7, $y0 + 23, 8.4, 'bold', $ink);
        }
        $this->y += (int)ceil(count($d['terms']) / 4) * 36 + 2;
        if ($d['delivery']) {
            $lines = $this->wrap(str_replace("\n", ' · ', trim($d['delivery'])), $W - 16, 8.2);
            $h = 22 + count($lines) * 10.6;
            $this->rect($M, $this->y, $W, $h, $soft);
            $this->text('ADRESA DE LIVRARE', $M + 8, $this->y + 12, 6.8, 'bold', $grey);
            foreach ($lines as $i => $t) {
                $this->text($t, $M + 8, $this->y + 24 + $i * 10.6, 8.2, 'regular', $ink);
            }
            $this->y += $h + 8;
        }
        // Liniile
        $head();
        foreach ($d['lines'] as $n => $l) {
            $name = $this->wrap($l['name'], 262, 8.3, 'bold');
            $det = [];
            foreach ($l['details'] as $t) {
                $det = array_merge($det, $this->wrap($t, 262, 7.2));
            }
            // Rândul: prima linie la $this->y (linia de bază), separatorul la 5 pt sub ultima linie, următorul rând la 13 pt sub separator.
            $h = (count($name) - 1) * 10.8 + count($det) * 9.4 + 18;
            $need($h, true);
            $y = $this->y;
            $this->text((string)($n + 1), $M + 6, $y, 8.3, 'regular', $grey);
            foreach ($name as $i => $t) {
                $this->text($t, $M + 24, $y, 8.3, 'bold', $ink);
                $y += $i < count($name) - 1 || $det ? 10.8 : 0;
            }
            foreach ($det as $i => $t) {
                $this->text($t, $M + 24, $y - 1.2, 7.2, 'regular', $grey);
                $y += $i < count($det) - 1 ? 9.4 : 0;
            }
            $right($l['qty'], $M + 372, $this->y, 8.3);
            $right($l['price'], $M + 462, $this->y, 8.3);
            $right($l['total'], $R - 5, $this->y, 8.3, 'bold');
            $this->rect($M, $y + 5, $W, .5, '.87 .89 .91');
            $this->y = $y + 18;
        }
        // Totaluri
        $need(70);
        $this->y -= 4;
        $x = $R - 260;
        foreach ($d['totals'] as $i => [$label, $value]) {
            $last = $i === count($d['totals']) - 1;
            if ($last) {
                $this->rect($x, $this->y - 2, 260, 1, $ink);
                $this->y += 9;
            }
            $this->text($this->wrap($label, 170, $last ? 10 : 8.2, $last ? 'bold' : 'regular')[0] ?? '', $x, $this->y + 4, $last ? 10 : 8.2, $last ? 'bold' : 'regular', $last ? $ink : $grey);
            $right($value, $R - 5, $this->y + 4, $last ? 10 : 8.4, 'bold', $ink);
            $this->y += $last ? 18 : 13;
        }
        $this->y += 8;
        foreach ([['OBSERVAȚII', $d['notes']], ['CONDIȚII', $d['conditions']]] as [$label, $text]) {
            if (!$text) {
                continue;
            }
            $lines = $this->wrap(trim($text), $W, 8);
            $need(22);
            $this->text($label, $M, $this->y + 6, 6.8, 'bold', $grey);
            $this->y += 17;
            foreach ($lines as $t) {
                $need(11);
                $this->text($t, $M, $this->y, 8, 'regular', $ink);
                $this->y += 10.4;
            }
            $this->y += 6;
        }
        // Semnături
        $need(40);
        $this->y += 8;
        $sw = ($W - 24) / 3;
        foreach ($d['sign'] as $i => [$label, $name]) {
            $x = $M + $i * ($sw + 12);
            $this->rect($x, $this->y, $sw, .6, '.80 .83 .87');
            $this->text($label, $x, $this->y + 11, 6.8, 'regular', $grey);
            $this->text($this->wrap($name, $sw, 8.3, 'bold')[0] ?? '', $x, $this->y + 23, 8.3, 'bold', $ink);
        }
        $finish();
        return $this->output(true);
    }

    private function legacyBody(): void
    {
        $o = $this->offer;
        $f = fn($v, $d = 2) => number_format((float)$v, $d, ',', '.');
        $this->paragraph($o['title'], true, 16);
        if (!empty($o['preview'])) {
            $this->paragraph('PREVIZUALIZARE · OFERTĂ NEEMISĂ', true);
        }
        $this->paragraph($o['customer'] ?: 'Listă de prețuri', true);
        $this->paragraph(($o['countyName'] ?? '') . ' · ' . ($o['segmentName'] ?? ''));
        if (!empty($o['previousOfferNumber'])) {
            $this->paragraph('Actualizare față de ' . $o['previousOfferNumber']);
        }
        if (!empty($o['customerContact'])) {
            $this->paragraph('În atenția: ' . $o['customerContact']);
        }
        $this->paragraph(delivery_place($o));
        $this->paragraph($o['delivery'] === 'exw' ? 'Ridicare din fabrică · transport neinclus' : 'Transport inclus în preț');
        $this->y += 12;
        $this->ensure(65);
        $this->heading();
        foreach ($o['lines'] as $l) {
            $desc = $this->wrap($l['name'], 254, 9, 'bold');
            $spec = implode(' · ', array_filter([$l['neck'] ?? '', isset($l['grams']) ? $f($l['grams'], 1) . ' g' : '', $l['packagingLabel'] ?? '', !empty($l['packUnits']) ? $f($l['packUnits'], 0) . ' buc/ambalaj' : '']));
            $details = $this->wrap($spec, 254, 8);
            $inc = $l['inclusions'] ?? ($l['family'] === 'jars' ? 'Capac inclus' : '');
            if ($inc !== '') {
                $details = array_merge($details, $this->wrap($inc, 254, 8));
            }
            $height = count($desc) * 13 + count($details) * 11 + 13;
            if (!$this->single && $this->y + $height > 784) {
                $this->newPage();
                $this->heading();
            }
            $y = $this->y;
            foreach ($desc as $t) {
                $this->text($t, 42, $y, 9, 'bold');
                $y += 13;
            }
            foreach ($details as $t) {
                $this->text($t, 42, $y, 8, 'regular', '.35 .40 .46');
                $y += 11;
            }
            foreach ([[309, $l['unit'], 8], [350, $f($l['quantity'], $l['unit'] === 'kg' ? 3 : 0), 8], [418, $f($l['unitPrice'], $o['retail'] ? 2 : ($o['priceDecimals'] ?? 4)), 8], [497, $f($o['retail'] ? $l['totalGross'] : $l['totalNet']), 8]] as [$x, $t, $sz]) {
                $this->text($t, $x, $this->y, $sz);
            }
            $this->y += $height;
            $this->rect(36, $this->y - 8, 523, .5, '.87 .89 .91');
        }
        $this->y += 6;
        $this->ensure(80);
        foreach (['totalNet' => 'Total fără TVA', 'totalVat' => 'TVA ' . $f($o['vat'] * 100, 0) . '%', 'totalGross' => 'Total cu TVA'] as $k => $label) {
            $this->text($label, 330, $this->y, 10, 'bold');
            $t = $f($o[$k]) . ' lei';
            $this->text($t, 559 - $this->width($t, 10, 'bold'), $this->y, 10, 'bold');
            $this->y += 20;
        }
        $this->y += 12;
        $this->paragraph('Condiții comerciale', true, 12);
        foreach (commercial_conditions($o) as $label => $value) {
            $this->paragraph($label . ': ' . $value);
            $this->y += 4;
        }
    }

    /** Glifele folosite, din harta cod → glifă (aceeași hartă încorporată în PDF ca CIDToGIDMap). */
    private function usedGlyphs(string $font): array
    {
        static $maps = [];
        $maps[$font] ??= gzuncompress((string)file_get_contents(resource_path($font . '-gid.z')));
        $gids = [];
        foreach (array_keys($this->used[$font] ?? []) as $code) {
            if ($code <= 65535) {
                $gids[] = unpack('n', $maps[$font], $code * 2)[1];
            }
        }
        return $gids;
    }

    public function render(): string
    {
        $o = $this->offer;
        if (($o['documentVersion'] ?? 0) >= 5) {
            $this->onePage($this->priceListDoc());
            return $this->output(true);
        }
        $this->legacyBody();
        $this->finishPage();
        return $this->output(false);
    }

    private function output(bool $logo): string
    {
        $objects = [];
        $put = function (string $s) use (&$objects): int {
            $objects[] = $s;
            return count($objects);
        };
        $stream = fn($bytes, $extra = '') => '<< /Length ' . strlen($bytes) . ' ' . $extra . " >>\nstream\n" . $bytes . "\nendstream";
        $catalog = $put('');
        $pagesId = $put('');
        $fontIds = [];
        foreach (['regular', 'bold'] as $name) {
            $ttf = TrueTypeSubset::build((string)file_get_contents(resource_path($name . '.ttf')), $this->usedGlyphs($name));
            $fileId = $put($stream(gzcompress($ttf, 9), '/Filter /FlateDecode /Length1 ' . strlen($ttf)));
            $mapId = $put($stream((string)file_get_contents(resource_path($name . '-gid.z')), '/Filter /FlateDecode'));
            $fontName = $name === 'bold' ? 'DejaVuSans-Bold' : 'DejaVuSans';
            $tag = substr(strtoupper(hash('crc32b', $name . implode(',', array_keys($this->used[$name] ?? [])))), 0, 6);
            $tag = strtr($tag, '0123456789', 'GHIJKLMNOP');
            $desc = $put('<< /Type /FontDescriptor /FontName /' . $tag . '+' . $fontName . ' /Flags 32 /FontBBox [-1100 -500 2100 1500] /ItalicAngle 0 /Ascent 928 /Descent -236 /CapHeight 729 /StemV 80 /FontFile2 ' . $fileId . ' 0 R >>');
            $widths = [];
            foreach (array_keys($this->used[$name] ?? []) as $code) {
                if ($code <= 65535) {
                    $widths[] = $code . ' [' . ($this->metrics[$name][$code] ?? 600) . ']';
                }
            }
            $cid = $put('<< /Type /Font /Subtype /CIDFontType2 /BaseFont /' . $tag . '+' . $fontName . ' /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor ' . $desc . ' 0 R /CIDToGIDMap ' . $mapId . ' 0 R /DW 600 /W [' . implode(' ', $widths) . '] >>');
            $cmap = "/CIDInit /ProcSet findresource begin 12 dict begin begincmap /CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def /CMapName /Adobe-Identity-UCS def /CMapType 2 def 1 begincodespacerange <0000> <FFFF> endcodespacerange 1 beginbfrange <0000> <FFFF> <0000> endbfrange endcmap CMapName currentdict /CMap defineresource pop end end";
            $unicode = $put($stream($cmap));
            $fontIds[] = $put('<< /Type /Font /Subtype /Type0 /BaseFont /' . $tag . '+' . $fontName . ' /Encoding /Identity-H /DescendantFonts [' . $cid . ' 0 R] /ToUnicode ' . $unicode . ' 0 R >>');
        }
        $logoId = null;
        if ($logo) {
            $lm = resource_json('logo-electric.json');
            $logoId = $put($stream((string)file_get_contents(resource_path('logo-electric-rgb.z')), '/Type /XObject /Subtype /Image /Width ' . $lm['width'] . ' /Height ' . $lm['height'] . ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /FlateDecode'));
        }
        $pageIds = [];
        foreach ($this->pages as $content) {
            $contentId = $put($stream(gzcompress($content), '/Filter /FlateDecode'));
            $pageIds[] = $put('<< /Type /Page /Parent ' . $pagesId . ' 0 R /MediaBox [0 0 ' . (595 * $this->scale) . ' ' . ($this->height * $this->scale) . '] /UserUnit ' . (1 / $this->scale)
                . ' /Resources << /Font << /F1 ' . $fontIds[0] . ' 0 R /F2 ' . $fontIds[1] . ' 0 R >> ' . ($logoId ? '/XObject << /Logo ' . $logoId . ' 0 R >> ' : '') . '>> /Contents ' . $contentId . ' 0 R >>');
        }
        $objects[$catalog - 1] = '<< /Type /Catalog /Pages ' . $pagesId . ' 0 R >>';
        $objects[$pagesId - 1] = '<< /Type /Pages /Count ' . count($pageIds) . ' /Kids [' . implode(' ', array_map(fn($id) => $id . ' 0 R', $pageIds)) . '] >>';
        $out = "%PDF-1.7\n%\xE2\xE3\xCF\xD3\n";
        $offsets = [0];
        foreach ($objects as $i => $obj) {
            $offsets[] = strlen($out);
            $out .= ($i + 1) . " 0 obj\n" . $obj . "\nendobj\n";
        }
        $start = strlen($out);
        $out .= "xref\n0 " . count($offsets) . "\n0000000000 65535 f \n";
        foreach (array_slice($offsets, 1) as $n) {
            $out .= sprintf('%010d 00000 n ', $n) . "\n";
        }
        $out .= 'trailer << /Size ' . count($offsets) . ' /Root ' . $catalog . " 0 R >>\nstartxref\n" . $start . "\n%%EOF\n";
        return $out;
    }
}

function offer_pdf(array $o): string
{
    return (new OfferPDF($o))->render();
}

/** PDF-ul și așezarea aleasă (coloane, scară), pentru avertizarea din previzualizare. */
function offer_pdf_info(array $o): array
{
    $pdf = new OfferPDF($o);
    $bytes = $pdf->render();
    return [$bytes, $pdf->layout];
}

function client_sheet_pdf(array $sheet): string
{
    return (new OfferPDF(['documentVersion' => 6]))->clientSheet($sheet);
}
