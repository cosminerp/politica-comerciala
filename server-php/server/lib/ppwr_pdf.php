<?php
declare(strict_types=1);
/**
 * 2.20.0 · PDF-ul documentației (fără procese externe): fișa tehnică, Anexa A, Declarația UE și fișa de prezentare.
 * Un singur font (DejaVu Sans, încorporat doar cu literele folosite) și mărimi fixe pentru fiecare tip de bloc; îngroșat
 * doar la titluri și unde șablonul are **...**. Desenele tehnice (sacul, rola, cotele dozei) sunt vectoriale, generate
 * din dimensiunile produsului; aceleași desene ies și ca SVG pentru editor.
 */

require_once __DIR__ . '/pdf.php';

final class PpwrPdf
{
    public const W = 595.0;
    public const H = 842.0;
    private const ML = 48.0;
    private const MR = 48.0;
    private const BODY = 10.0;   // textul obișnuit
    private const LH = 13.6;     // rândul textului obișnuit
    private const SMALL = 8.2;

    private array $metrics = [];
    private array $used = [];
    private array $pages = [];
    private string $s = '';
    private float $y = 0;
    private array $images = [];
    private array $alphas = [];
    private int $hNum = 0;
    private float $bottom = 780;

    public function __construct(private array $m)
    {
        foreach (['regular', 'bold'] as $n) {
            $this->metrics[$n] = resource_json($n . '-widths.json');
        }
    }

    // ——— Primitive ——————————————————————————————————————————————————————————————————————————————————

    public static function rgb(string $hex): string
    {
        $hex = ltrim($hex, '#');
        return implode(' ', array_map(fn($i) => round(hexdec(substr($hex, $i, 2)) / 255, 3), [0, 2, 4]));
    }

    public function width(string $t, float $size, string $font = 'regular'): float
    {
        $n = 0;
        foreach (mb_str_split($t) as $c) {
            $n += $this->metrics[$font][mb_ord($c)] ?? 600;
        }
        return $n * $size / 1000;
    }

    private function enc(string $t, string $font): string
    {
        foreach (mb_str_split($t) as $c) {
            $this->used[$font][mb_ord($c)] = true;
        }
        return bin2hex(mb_convert_encoding($t, 'UTF-16BE', 'UTF-8'));
    }

    /** Text pe linia de bază $y (măsurată de sus), cu rotație opțională (-90 = citit de sus în jos). */
    public function text(string $t, float $x, float $y, float $size, string $font = 'regular', string $color = '#20262e', float $rot = 0): void
    {
        if ($t === '') {
            return;
        }
        $hex = $this->enc($t, $font);
        $f = $font === 'bold' ? 'F2' : 'F1';
        if ($rot == 0) {
            $tm = '1 0 0 1 ' . round($x, 2) . ' ' . round(self::H - $y, 2);
        } else {
            $a = deg2rad($rot);
            $tm = round(cos($a), 4) . ' ' . round(sin($a), 4) . ' ' . round(-sin($a), 4) . ' ' . round(cos($a), 4) . ' ' . round($x, 2) . ' ' . round(self::H - $y, 2);
        }
        $this->s .= self::rgb($color) . " rg BT /$f " . round($size, 2) . " Tf $tm Tm <$hex> Tj ET\n";
    }

    public function rect(float $x, float $top, float $w, float $h, ?string $fill = null, ?string $stroke = null, float $lw = .5, ?array $dash = null): void
    {
        $op = $fill && $stroke ? 'B' : ($fill ? 'f' : 'S');
        $this->s .= 'q ' . ($fill ? self::rgb($fill) . ' rg ' : '') . ($stroke ? self::rgb($stroke) . ' RG ' . $lw . ' w ' : '')
            . ($dash ? '[' . implode(' ', $dash) . '] 0 d ' : '')
            . round($x, 2) . ' ' . round(self::H - $top - $h, 2) . ' ' . round($w, 2) . ' ' . round($h, 2) . " re $op Q\n";
    }

    public function roundRect(float $x, float $top, float $w, float $h, float $r, ?string $fill, ?string $stroke = null, float $lw = .6): void
    {
        $k = .5523 * $r;
        $b = self::H - $top - $h;
        $t = self::H - $top;
        $p = fn($a, $c) => round($a, 2) . ' ' . round($c, 2);
        $path = $p($x + $r, $b) . ' m ' . $p($x + $w - $r, $b) . ' l ' . $p($x + $w - $r + $k, $b) . ' ' . $p($x + $w, $b + $r - $k) . ' ' . $p($x + $w, $b + $r) . ' c '
            . $p($x + $w, $t - $r) . ' l ' . $p($x + $w, $t - $r + $k) . ' ' . $p($x + $w - $r + $k, $t) . ' ' . $p($x + $w - $r, $t) . ' c '
            . $p($x + $r, $t) . ' l ' . $p($x + $r - $k, $t) . ' ' . $p($x, $t - $r + $k) . ' ' . $p($x, $t - $r) . ' c '
            . $p($x, $b + $r) . ' l ' . $p($x, $b + $r - $k) . ' ' . $p($x + $r - $k, $b) . ' ' . $p($x + $r, $b) . ' c h';
        $op = $fill && $stroke ? 'B' : ($fill ? 'f' : 'S');
        $this->s .= 'q ' . ($fill ? self::rgb($fill) . ' rg ' : '') . ($stroke ? self::rgb($stroke) . ' RG ' . $lw . ' w ' : '') . "$path $op Q\n";
    }

    public function line(float $x1, float $y1, float $x2, float $y2, string $color = '#20262e', float $lw = .5, ?array $dash = null): void
    {
        $this->s .= 'q ' . self::rgb($color) . ' RG ' . $lw . ' w 1 J ' . ($dash ? '[' . implode(' ', $dash) . '] 0 d ' : '')
            . round($x1, 2) . ' ' . round(self::H - $y1, 2) . ' m ' . round($x2, 2) . ' ' . round(self::H - $y2, 2) . " l S Q\n";
    }

    public function ellipse(float $cx, float $cy, float $rx, float $ry, ?string $fill, ?string $stroke = '#20262e', float $lw = .5, ?array $dash = null): void
    {
        $k = .5523;
        $Y = self::H - $cy;
        $p = fn($a, $c) => round($a, 2) . ' ' . round($c, 2);
        $path = $p($cx + $rx, $Y) . ' m ' . $p($cx + $rx, $Y + $ry * $k) . ' ' . $p($cx + $rx * $k, $Y + $ry) . ' ' . $p($cx, $Y + $ry) . ' c '
            . $p($cx - $rx * $k, $Y + $ry) . ' ' . $p($cx - $rx, $Y + $ry * $k) . ' ' . $p($cx - $rx, $Y) . ' c '
            . $p($cx - $rx, $Y - $ry * $k) . ' ' . $p($cx - $rx * $k, $Y - $ry) . ' ' . $p($cx, $Y - $ry) . ' c '
            . $p($cx + $rx * $k, $Y - $ry) . ' ' . $p($cx + $rx, $Y - $ry * $k) . ' ' . $p($cx + $rx, $Y) . ' c h';
        $op = $fill && $stroke ? 'B' : ($fill ? 'f' : 'S');
        $this->s .= 'q ' . ($fill ? self::rgb($fill) . ' rg ' : '') . ($stroke ? self::rgb($stroke) . ' RG ' . $lw . ' w ' : '')
            . ($dash ? '[' . implode(' ', $dash) . '] 0 d ' : '') . "$path $op Q\n";
    }

    /** Vârf de săgeată (triunghi plin) în punctul ($x,$y), orientat după direcția ($dx,$dy). */
    public function arrowHead(float $x, float $y, float $dx, float $dy, string $color, float $len = 5.5, float $half = 1.9): void
    {
        $l = sqrt($dx * $dx + $dy * $dy) ?: 1;
        $ux = $dx / $l;
        $uy = $dy / $l;
        $bx = $x - $ux * $len;
        $by = $y - $uy * $len;
        $p = fn($a, $c) => round($a, 2) . ' ' . round(self::H - $c, 2);
        $this->s .= 'q ' . self::rgb($color) . ' rg ' . $p($x, $y) . ' m ' . $p($bx - $uy * $half, $by + $ux * $half) . ' l ' . $p($bx + $uy * $half, $by - $ux * $half) . " l h f Q\n";
    }

    /** Linie de cotă cu săgeți la ambele capete. */
    public function dim(float $x1, float $y1, float $x2, float $y2, string $color, float $lw = .55): void
    {
        $this->line($x1, $y1, $x2, $y2, $color, $lw);
        $this->arrowHead($x1, $y1, $x1 - $x2, $y1 - $y2, $color);
        $this->arrowHead($x2, $y2, $x2 - $x1, $y2 - $y1, $color);
    }

    private function opacity(float $a): string
    {
        $k = 'GS' . (int)round($a * 100);
        $this->alphas[$k] = $a;
        return "/$k gs";
    }

    // ——— Imagini ———————————————————————————————————————————————————————————————————————————————————

    /** Înregistrează imaginea (JPEG direct, PNG prin GD cu transparența); întoarce cheia sau null dacă nu se poate citi. */
    private function imageKey(?string $fileId): ?string
    {
        if ($fileId === null || $fileId === '') {
            return null;
        }
        $key = 'I' . substr(md5($fileId), 0, 10);
        if (isset($this->images[$key])) {
            return $key;
        }
        try {
            $meta = ppwr_file_meta($fileId);
            if (!$meta) {
                return null;
            }
            $bytes = ppwr_file_bytes($meta);
        } catch (Throwable) {
            return null;
        }
        if ($meta['mime'] === 'image/jpeg') {
            $info = @getimagesizefromstring($bytes);
            if (!$info) {
                return null;
            }
            $ch = $info['channels'] ?? 3;
            $this->images[$key] = ['w' => $info[0], 'h' => $info[1], 'data' => $bytes, 'filter' => 'DCTDecode',
                'cs' => $ch === 1 ? 'DeviceGray' : ($ch === 4 ? 'DeviceCMYK' : 'DeviceRGB'), 'decode' => $ch === 4 ? '[1 0 1 0 1 0 1 0]' : null, 'smask' => null];
            return $key;
        }
        if ($meta['mime'] === 'image/png' && !function_exists('imagecreatefromstring')) {
            // Fără GD pe server: PNG-ul se citește direct (8 biți pe canal, neîntrețesut), cu transparența lui.
            $png = ppwr_png_decode($bytes);
            if (!$png) {
                return null;
            }
            $this->images[$key] = ['w' => $png['w'], 'h' => $png['h'], 'data' => gzcompress($png['rgb'], 6), 'filter' => 'FlateDecode',
                'cs' => 'DeviceRGB', 'decode' => null, 'smask' => $png['alpha'] !== null ? gzcompress($png['alpha'], 6) : null];
            return $key;
        }
        if ($meta['mime'] === 'image/png' && function_exists('imagecreatefromstring')) {
            $im = @imagecreatefromstring($bytes);
            if (!$im) {
                return null;
            }
            $w = imagesx($im);
            $h = imagesy($im);
            if ($w > 1400 || $h > 1400) {
                $f = 1400 / max($w, $h);
                $im2 = imagescale($im, max(1, (int)round($w * $f)), max(1, (int)round($h * $f)));
                if ($im2) {
                    imagedestroy($im);
                    $im = $im2;
                    $w = imagesx($im);
                    $h = imagesy($im);
                }
            }
            $rgb = '';
            $alpha = '';
            $hasAlpha = false;
            for ($y = 0; $y < $h; $y++) {
                for ($x = 0; $x < $w; $x++) {
                    $c = imagecolorsforindex($im, imagecolorat($im, $x, $y));
                    $rgb .= chr($c['red']) . chr($c['green']) . chr($c['blue']);
                    $a = 255 - (int)round($c['alpha'] * 255 / 127);
                    $a < 255 && $hasAlpha = true;
                    $alpha .= chr($a);
                }
            }
            imagedestroy($im);
            $this->images[$key] = ['w' => $w, 'h' => $h, 'data' => gzcompress($rgb, 6), 'filter' => 'FlateDecode', 'cs' => 'DeviceRGB', 'decode' => null,
                'smask' => $hasAlpha ? gzcompress($alpha, 6) : null];
            return $key;
        }
        return null;
    }

    private function logoKey(bool $alpha): string
    {
        $key = $alpha ? 'LogoA' : 'Logo';
        if (!isset($this->images[$key])) {
            $lm = resource_json('logo-electric.json');
            $this->images[$key] = ['w' => $lm['width'], 'h' => $lm['height'], 'filter' => 'FlateDecode', 'cs' => 'DeviceRGB', 'decode' => null,
                'data' => (string)file_get_contents(resource_path($alpha ? 'logo-electric-fg.z' : 'logo-electric-rgb.z')),
                'smask' => $alpha ? (string)file_get_contents(resource_path('logo-electric-alpha.z')) : null];
        }
        return $key;
    }

    public function imageSize(string $key): array
    {
        return [$this->images[$key]['w'], $this->images[$key]['h']];
    }

    public function drawImage(string $key, float $x, float $top, float $w, float $h, float $opacity = 1): void
    {
        $this->s .= 'q ' . ($opacity < 1 ? $this->opacity($opacity) . ' ' : '') . round($w, 3) . ' 0 0 ' . round($h, 3) . ' ' . round($x, 2) . ' ' . round(self::H - $top - $h, 2) . " cm /$key Do Q\n";
    }

    /** Imaginea încadrată în cutie (păstrează proporțiile); întoarce dreptunghiul desenat [x, top, w, h]. */
    public function fit(string $key, float $x, float $top, float $w, float $h, string $v = 'center', string $hAlign = 'center', float $opacity = 1): array
    {
        [$iw, $ih] = $this->imageSize($key);
        $s = min($w / $iw, $h / $ih);
        $dw = $iw * $s;
        $dh = $ih * $s;
        $dx = $hAlign === 'left' ? $x : ($hAlign === 'right' ? $x + $w - $dw : $x + ($w - $dw) / 2);
        $dy = $v === 'top' ? $top : ($v === 'bottom' ? $top + $h - $dh : $top + ($h - $dh) / 2);
        $this->drawImage($key, $dx, $dy, $dw, $dh, $opacity);
        return [$dx, $dy, $dw, $dh];
    }

    // ——— Text bogat: **îngroșat**, câmpuri automate, bife ————————————————————————————————————————————————

    /** Înlocuiește câmpurile automate într-un text simplu (fără îngroșare). */
    public function fill(string $text): string
    {
        $v = $this->m['values'];
        return (string)preg_replace_callback('/\{\{([^}]+)\}\}/u', function ($mm) use ($v) {
            $k = trim($mm[1]);
            if (str_starts_with($k, 'chk:')) {
                $e = substr($k, 4);
                if ($e === 'yes') {
                    return '☑';
                }
                if ($e === 'no') {
                    return '☐';
                }
                [$f, $val] = array_pad(explode('=', $e, 2), 2, '');
                return (string)($v['_' . $f] ?? '') === $val ? '☑' : '☐';
            }
            $out = $v[$k] ?? null;
            return $out === null || $out === '' ? '…' : (string)$out;
        }, $text);
    }

    /** Bucățile de text: [[text, font], ...]; îngroșarea vine doar din **...** sau din stilul blocului. */
    public function runs(string $text, bool $bold = false): array
    {
        $out = [];
        foreach (explode('**', $text) as $i => $seg) {
            if ($seg === '') {
                continue;
            }
            $out[] = [$this->fill($seg), ($bold || $i % 2 === 1) ? 'bold' : 'regular'];
        }
        return $out;
    }

    /** Rândurile unui text din bucăți: fiecare rând = listă de [cuvânt, font, x]; cu lățimea rândului. */
    public function wrapRuns(array $runs, float $width, float $size): array
    {
        $lines = [[]];
        $w = 0;
        foreach ($runs as [$text, $font]) {
            foreach (preg_split('/(?<= )/u', $text) as $word) {
                if ($word === '') {
                    continue;
                }
                $ww = $this->width($word, $size, $font);
                if ($w + $ww > $width + .01 && $w > 0) {
                    $lines[] = [];
                    $w = 0;
                    $word = ltrim($word);
                    $ww = $this->width($word, $size, $font);
                }
                // cuvânt mai lung decât rândul: se taie pe litere
                while ($ww > $width && mb_strlen($word) > 1) {
                    $part = '';
                    foreach (mb_str_split($word) as $ch) {
                        if ($this->width($part . $ch, $size, $font) > $width - $w) {
                            break;
                        }
                        $part .= $ch;
                    }
                    if ($part === '') {
                        $lines[] = [];
                        $w = 0;
                        continue;
                    }
                    $lines[count($lines) - 1][] = [$part, $font, $w];
                    $lines[] = [];
                    $w = 0;
                    $word = mb_substr($word, mb_strlen($part));
                    $ww = $this->width($word, $size, $font);
                }
                $lines[count($lines) - 1][] = [$word, $font, $w];
                $w += $ww;
            }
        }
        return array_map(function ($l) use ($size) {
            $last = $l ? $l[count($l) - 1] : null;
            $lw = $last ? $last[2] + $this->width(rtrim($last[0]), $size, $last[1]) : 0;
            return ['words' => $l, 'w' => $lw];
        }, $lines);
    }

    public function drawLine(array $line, float $x, float $y, float $size, string $color, string $align = 'left', float $width = 0): void
    {
        $off = $align === 'center' ? ($width - $line['w']) / 2 : ($align === 'right' ? $width - $line['w'] : 0);
        foreach ($line['words'] as [$word, $font, $wx]) {
            $this->text(rtrim($word), $x + $off + $wx, $y, $size, $font, $color);
        }
    }

    /** Paragraf la poziția dată; întoarce înălțimea folosită (fără salt de pagină). */
    public function para(string $text, float $x, float $top, float $width, float $size, float $lh, string $color = '#20262e', bool $bold = false, string $align = 'left'): float
    {
        $lines = $this->wrapRuns($this->runs($text, $bold), $width, $size);
        foreach ($lines as $i => $l) {
            $this->drawLine($l, $x, $top + $size * .8 + $i * $lh, $size, $color, $align, $width);
        }
        return count($lines) * $lh;
    }

    public function paraHeight(string $text, float $width, float $size, float $lh, bool $bold = false): float
    {
        return count($this->wrapRuns($this->runs($text, $bold), $width, $size)) * $lh;
    }

    // ——— Ieșirea PDF ————————————————————————————————————————————————————————————————————————————————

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

    private function output(): string
    {
        $objects = [];
        $put = function (string $s) use (&$objects): int {
            $objects[] = $s;
            return count($objects);
        };
        $stream = fn($bytes, $extra = '') => '<< /Length ' . strlen($bytes) . ' ' . $extra . " >>\nstream\n" . $bytes . "\nendstream";
        $catalog = $put('');
        $pagesId = $put('');
        $info = $put('');
        $fontIds = [];
        foreach (['regular', 'bold'] as $name) {
            $this->used[$name][32] = true;
            $ttf = TrueTypeSubset::build((string)file_get_contents(resource_path($name . '.ttf')), $this->usedGlyphs($name));
            $fileId = $put($stream(gzcompress($ttf, 9), '/Filter /FlateDecode /Length1 ' . strlen($ttf)));
            $mapId = $put($stream((string)file_get_contents(resource_path($name . '-gid.z')), '/Filter /FlateDecode'));
            $fontName = $name === 'bold' ? 'DejaVuSans-Bold' : 'DejaVuSans';
            $tag = strtr(substr(strtoupper(hash('crc32b', $name . implode(',', array_keys($this->used[$name] ?? [])))), 0, 6), '0123456789', 'GHIJKLMNOP');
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
        $xobj = [];
        foreach ($this->images as $key => $im) {
            $smask = '';
            if ($im['smask'] !== null) {
                $sm = $put($stream($im['smask'], '/Type /XObject /Subtype /Image /Width ' . $im['w'] . ' /Height ' . $im['h'] . ' /ColorSpace /DeviceGray /BitsPerComponent 8 /Filter /FlateDecode'));
                $smask = ' /SMask ' . $sm . ' 0 R';
            }
            $xobj[] = '/' . $key . ' ' . $put($stream($im['data'], '/Type /XObject /Subtype /Image /Width ' . $im['w'] . ' /Height ' . $im['h'] . ' /ColorSpace /' . $im['cs']
                . ' /BitsPerComponent 8 /Filter /' . $im['filter'] . ($im['decode'] ? ' /Decode ' . $im['decode'] : '') . $smask)) . ' 0 R';
        }
        $gs = [];
        foreach ($this->alphas as $k => $a) {
            $gs[] = '/' . $k . ' ' . $put('<< /Type /ExtGState /ca ' . $a . ' /CA ' . $a . ' >>') . ' 0 R';
        }
        $res = '<< /Font << /F1 ' . $fontIds[0] . ' 0 R /F2 ' . $fontIds[1] . ' 0 R >>' . ($xobj ? ' /XObject << ' . implode(' ', $xobj) . ' >>' : '')
            . ($gs ? ' /ExtGState << ' . implode(' ', $gs) . ' >>' : '') . ' >>';
        $resId = $put($res);
        $pageIds = [];
        foreach ($this->pages as $content) {
            $contentId = $put($stream(gzcompress($content, 6), '/Filter /FlateDecode'));
            $pageIds[] = $put('<< /Type /Page /Parent ' . $pagesId . ' 0 R /MediaBox [0 0 ' . self::W . ' ' . self::H . '] /Resources ' . $resId . ' 0 R /Contents ' . $contentId . ' 0 R >>');
        }
        $esc = fn($t) => '<FEFF' . strtoupper(bin2hex(mb_convert_encoding($t, 'UTF-16BE', 'UTF-8'))) . '>';
        $objects[$catalog - 1] = '<< /Type /Catalog /Pages ' . $pagesId . ' 0 R /Lang (' . ($this->m['lang'] === 'en' ? 'en' : 'ro') . ') >>';
        $objects[$pagesId - 1] = '<< /Type /Pages /Count ' . count($pageIds) . ' /Kids [' . implode(' ', array_map(fn($id) => $id . ' 0 R', $pageIds)) . '] >>';
        $objects[$info - 1] = '<< /Title ' . $esc($this->m['code'] . ' · ' . $this->m['docName'] . ' · Rev. ' . $this->m['rev']) . ' /Author ' . $esc($this->m['values']['companyName'] ?? 'ELECTRIC SRL')
            . ' /Producer (ELECTRIC platforma comerciala) >>';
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
        $out .= 'trailer << /Size ' . count($offsets) . ' /Root ' . $catalog . ' 0 R /Info ' . $info . " 0 R >>\nstartxref\n" . $start . "\n%%EOF\n";
        return $out;
    }

    public function render(): string
    {
        if (($this->m['layout'] ?? 'document') === 'presentation') {
            $this->presentation();
        } else {
            $this->document();
        }
        return $this->output();
    }

    // ——— Documentul (fișa tehnică, Anexa A, Declarația UE) ——————————————————————————————————————————————

    private const TOP = 104.0;
    private const TABLE = 9.0;
    private const DARK = '#1f2630';
    private const MUTED = '#5b6673';
    private const RULE = '#7d8893';
    private const SHADE = '#eef1f5';

    private function contentWidth(): float
    {
        return self::W - self::ML - self::MR;
    }

    private function strip(): float
    {
        return $this->m['signoff'] === 'page' ? 58 : 0;
    }

    private function pageBreak(): void
    {
        $this->pages[] = $this->s;
        $this->s = '';
        $this->y = self::TOP;
    }

    private function ensure(float $h): void
    {
        if ($this->y + $h > $this->bottom && $this->y > self::TOP + 1) {
            $this->pageBreak();
        }
    }

    private function document(): void
    {
        $this->bottom = self::H - 48 - $this->strip();
        $this->y = self::TOP;
        $this->hNum = 0;
        foreach ($this->m['blocks'] as $b) {
            $this->docBlock($b);
        }
        $this->pages[] = $this->s;
        $this->s = '';
        $n = count($this->pages);
        foreach ($this->pages as $i => $content) {
            $this->s = '';
            $this->docHeader($i + 1, $n);
            $this->m['signoff'] === 'page' && $this->signoffStrip();
            $this->docFooter($i + 1, $n);
            $this->m['draft'] && $this->watermark();
            $this->pages[$i] = $content . $this->s;
        }
        $this->s = '';
    }

    private function docHeader(int $page, int $total): void
    {
        $x = self::ML;
        $w = $this->contentWidth();
        $top = 30;
        $h = 58;
        $c1 = 128;
        $c3 = 132;
        $this->rect($x, $top, $w, $h, null, self::RULE, .7);
        $this->line($x + $c1, $top, $x + $c1, $top + $h, self::RULE, .7);
        $this->line($x + $w - $c3, $top, $x + $w - $c3, $top + $h, self::RULE, .7);
        $logo = $this->logoKey(false);
        $this->fit($logo, $x + 9, $top + 9, $c1 - 18, $h - 18);
        $mid = $w - $c1 - $c3 - 16;
        $title = mb_strtoupper($this->m['title']);
        $lines = $this->wrapRuns([[$title, 'bold']], $mid, 11.5);
        $sub = $this->m['client'] ? 'Variantă pentru ' . $this->m['client']['name'] : '';
        $th = count($lines) * 14 + ($sub !== '' ? 12 : 0);
        $ty = $top + ($h - $th) / 2 + 9.5;
        foreach ($lines as $i => $l) {
            $this->drawLine($l, $x + $c1 + 8, $ty + $i * 14, 11.5, self::DARK, 'center', $mid);
        }
        if ($sub !== '') {
            $sl = $this->wrapRuns([[$sub, 'regular']], $mid, 8)[0];
            $this->drawLine($sl, $x + $c1 + 8, $ty + count($lines) * 14 - 1, 8, self::MUTED, 'center', $mid);
        }
        $cx = $x + $w - $c3 + 8;
        $rows = [['Cod: ', $this->m['code']], ['Revizia: ', (string)$this->m['rev']], ['Data: ', $this->m['draft'] ? '—' : $this->m['date']], ['Pagina: ', $page . ' din ' . $total]];
        foreach ($rows as $i => [$k, $v]) {
            $yy = $top + 14 + $i * 12.2;
            $this->text($k, $cx, $yy, 8.3, 'regular', self::MUTED);
            $this->text($v, $cx + $this->width($k, 8.3), $yy, 8.3, 'bold', self::DARK);
        }
    }

    private function docFooter(int $page, int $total): void
    {
        $y = self::H - 30;
        $this->line(self::ML, $y - 10, self::W - self::MR, $y - 10, '#c9d0d8', .5);
        $t = ($this->m['values']['companyName'] ?? 'ELECTRIC SRL') . '  |  ' . ($this->m['footerLabel'] ?? 'Document controlat') . '  |  ' . $this->m['code'] . ' · Rev. ' . $this->m['rev']
            . '  |  Pagina ' . $page . ' din ' . $total . ($this->m['draft'] ? '  |  CIORNĂ – document neemis' : '');
        $this->text($t, (self::W - $this->width($t, 7.4)) / 2, $y, 7.4, 'regular', self::MUTED);
    }

    private function watermark(): void
    {
        $t = ($this->m['lang'] ?? 'ro') === 'en' ? 'DRAFT' : 'CIORNĂ';
        $size = 96;
        $w = $this->width($t, $size, 'bold');
        $a = deg2rad(40);
        $cx = self::W / 2;
        $cy = self::H / 2;
        $x = $cx - cos($a) * $w / 2 + sin($a) * $size * .35;
        $y = $cy + sin($a) * $w / 2 + cos($a) * $size * .35;
        $this->s .= 'q ' . $this->opacity(.11) . "\n";
        $this->text($t, $x, $y, $size, 'bold', '#c0392b', 40);
        $this->s .= "Q\n";
    }

    /** Semnăturile se pun doar pe documentele emise; ciorna nu are semnături. */
    private function signatureKey(?string $fileId): ?string
    {
        return $this->m['draft'] ? null : $this->imageKey($fileId);
    }

    private function signoffStrip(): void
    {
        $this->signoffTable(self::ML, self::H - 48 - $this->strip() + 4, $this->contentWidth(), true);
    }

    /** Tabelul Întocmit / Verificat / Aprobat (cu semnăturile și ștampila pe documentele emise); întoarce înălțimea. */
    private function signoffTable(float $x, float $top, float $w, bool $compact = false): float
    {
        $roles = ['prepared', 'checked', 'approved'];
        $cw = $w / 3;
        $rh = 13;
        $sh = $compact ? 24 : 36;
        $h = $rh * 2 + $sh;
        $this->rect($x, $top, $w, $rh, self::SHADE);
        $this->rect($x, $top, $w, $h, null, self::RULE, .6);
        $this->line($x, $top + $rh, $x + $w, $top + $rh, self::RULE, .5);
        $this->line($x, $top + $rh * 2, $x + $w, $top + $rh * 2, self::RULE, .5);
        foreach ($roles as $i => $r) {
            $s = $this->m['signers'][$r];
            $cx = $x + $i * $cw;
            $i && $this->line($cx, $top, $cx, $top + $h, self::RULE, .5);
            $lab = $s['role'];
            $this->text($lab, $cx + ($cw - $this->width($lab, 8.3, 'bold')) / 2, $top + 9.4, 8.3, 'bold', self::DARK);
            $this->text($s['name'], $cx + ($cw - $this->width($s['name'], 8.3)) / 2, $top + $rh + 9.4, 8.3, 'regular', self::DARK);
            $k = $this->signatureKey($s['fileId'] ?? null);
            $k && $this->fit($k, $cx + 10, $top + $rh * 2 + 3, $cw - 20, $sh - 6);
        }
        $stamp = $this->signatureKey($this->m['stampFileId'] ?? null);
        if ($stamp) {
            $sz = $compact ? 40 : 54;
            $this->fit($stamp, $x + $w - $cw / 2 + 8, $top + $h - $sz + 6, $sz, $sz, 'center', 'center', .92);
        }
        return $h;
    }

    private function docBlock(array $b): void
    {
        $x = self::ML;
        $w = $this->contentWidth();
        switch ($b['t']) {
            case 'title':
                $h = $this->paraHeight($b['text'], $w, 12, 15.5, true);
                $this->ensure($h + 12);
                $this->y += 2;
                $this->y += $this->para($b['text'], $x, $this->y, $w, 12, 15.5, self::DARK, true, 'center') + 6;
                break;
            case 'h':
                $label = ($this->m['numbered'] ? (++$this->hNum) . '. ' : '') . $b['text'];
                $h = $this->paraHeight($label, $w, 10.5, 14, true);
                $this->ensure($h + 40);
                $this->y += 7;
                $this->y += $this->para($label, $x, $this->y, $w, 10.5, 14, self::DARK, true) + 3;
                break;
            case 'p':
                $size = !empty($b['small']) ? self::SMALL : self::BODY;
                $lh = !empty($b['small']) ? 11 : self::LH;
                $this->flow($b['text'], $x, $w, $size, $lh, !empty($b['center']) ? 'center' : 'left', !empty($b['small']) ? self::MUTED : self::DARK);
                $this->y += 4;
                break;
            case 'box':
                $h = $this->paraHeight($b['text'], $w - 16, self::BODY, self::LH) + 12;
                $this->ensure($h + 6);
                $this->rect($x, $this->y, $w, $h, '#f4f6f9', self::RULE, .6);
                $this->para($b['text'], $x + 8, $this->y + 6, $w - 16, self::BODY, self::LH, self::DARK);
                $this->y += $h + 8;
                break;
            case 'ul':
            case 'checks':
                foreach ($b['items'] as $it) {
                    $lvl = $b['t'] === 'ul' ? ($b['level'] ?? 1) : 1;
                    $ind = $lvl === 2 ? 20 : 4;
                    $mark = $b['t'] === 'checks' ? (!empty($it['on']) ? '☑' : '☐') : ($lvl === 2 ? '–' : '•');
                    $text = $b['t'] === 'checks' ? $it['text'] : $it;
                    $tx = $x + $ind + 13;
                    $lines = $this->wrapRuns($this->runs($text), $w - $ind - 13, self::BODY);
                    $this->ensure(min(count($lines), 2) * self::LH);
                    $this->text($mark, $x + $ind, $this->y + self::BODY * .8, self::BODY, 'regular', self::DARK);
                    foreach ($lines as $l) {
                        $this->ensure(self::LH);
                        $this->drawLine($l, $tx, $this->y + self::BODY * .8, self::BODY, self::DARK);
                        $this->y += self::LH;
                    }
                    $this->y += 1.5;
                }
                $this->y += 3;
                break;
            case 'kv':
                $this->table([['label' => '', 'w' => 34, 'align' => 'left'], ['label' => '', 'w' => 66, 'align' => 'left']], $b['rows'], false, true);
                break;
            case 'table':
                $this->table($b['cols'], $b['rows'], true, false);
                break;
            case 'auto':
                $this->autoBlock($b['kind']);
                break;
            case 'hero':
            case 'spec':
            case 'gallery':
            case 'feature':
                // Blocurile fișei de prezentare nu apar în documentele tehnice.
                break;
        }
    }

    /** Text care curge pe pagini (rând cu rând). */
    private function flow(string $text, float $x, float $w, float $size, float $lh, string $align, string $color): void
    {
        $lines = $this->wrapRuns($this->runs($text), $w, $size);
        $this->ensure(min(2, count($lines)) * $lh);
        foreach ($lines as $l) {
            $this->ensure($lh);
            $this->drawLine($l, $x, $this->y + $size * .8, $size, $color, $align, $w);
            $this->y += $lh;
        }
    }

    /** Tabel cu chenar; capul de tabel se repetă pe pagina următoare. $kv: prima coloană umbrită (etichete). */
    private function table(array $cols, array $rows, bool $head, bool $kv): void
    {
        $x = self::ML;
        $w = $this->contentWidth();
        $sum = array_sum(array_map(fn($c) => (float)$c['w'], $cols)) ?: 1;
        $ws = array_map(fn($c) => $w * (float)$c['w'] / $sum, $cols);
        $size = self::TABLE;
        $lh = 11.6;
        $pad = 4;
        $layout = function (array $cells, bool $bold) use ($ws, $size, $pad) {
            $out = [];
            foreach ($ws as $i => $cw) {
                $out[] = $this->wrapRuns($this->runs((string)($cells[$i] ?? ''), $bold), $cw - 2 * $pad, $size);
            }
            return $out;
        };
        $drawRow = function (array $lines, bool $isHead, float $top, float $h) use ($x, $ws, $cols, $size, $lh, $pad, $kv) {
            $cx = $x;
            foreach ($ws as $i => $cw) {
                if ($isHead) {
                    $this->rect($cx, $top, $cw, $h, '#e3e8ee');
                } elseif ($kv && $i === 0) {
                    $this->rect($cx, $top, $cw, $h, self::SHADE);
                }
                $align = $isHead ? 'center' : ($cols[$i]['align'] ?? 'left');
                foreach ($lines[$i] as $j => $l) {
                    $this->drawLine($l, $cx + $pad, $top + $pad + $size * .82 + $j * $lh, $size, self::DARK, $align, $cw - 2 * $pad);
                }
                $this->rect($cx, $top, $cw, $h, null, self::RULE, .5);
                $cx += $cw;
            }
        };
        $headLines = $head ? $layout(array_map(fn($c) => $c['label'], $cols), true) : null;
        $headH = $head ? max(array_map('count', $headLines)) * $lh + 2 * $pad - 1.5 : 0;
        $this->y += 2;
        $first = true;
        foreach ($rows as $r) {
            $lines = $layout($r, false);
            $h = max(1, max(array_map('count', $lines))) * $lh + 2 * $pad - 1.5;
            if ($this->y + $h + ($first ? $headH : 0) > $this->bottom) {
                $this->pageBreak();
                $first = true;
            }
            if ($first && $head) {
                $drawRow($headLines, true, $this->y, $headH);
                $this->y += $headH;
            }
            $first = false;
            $drawRow($lines, false, $this->y, $h);
            $this->y += $h;
        }
        $this->y += 8;
    }

    private function autoBlock(string $kind): void
    {
        $m = $this->m;
        switch ($kind) {
            case 'reports':
                if (!$m['reports']) {
                    $this->flow('Nu sunt rapoarte de încercări asociate acestui produs.', self::ML, $this->contentWidth(), self::BODY, self::LH, 'left', self::MUTED);
                    $this->y += 4;
                    return;
                }
                $rows = array_map(fn($r) => [$r['name'], $r['lab'], $r['number'], $r['date']], $m['reports']);
                $this->table([['label' => 'Analiza', 'w' => 36], ['label' => 'Laborator', 'w' => 34], ['label' => 'Raport nr.', 'w' => 14, 'align' => 'center'],
                    ['label' => 'Data', 'w' => 16, 'align' => 'center']], $rows, true, false);
                break;
            case 'revisions':
                $rows = array_map(fn($r) => [$r['rev'], $r['date'], $r['desc']], $m['revisions']);
                $rows || $rows = [['—', '—', '—']];
                $this->table([['label' => 'Revizia', 'w' => 11, 'align' => 'center'], ['label' => 'Data', 'w' => 15, 'align' => 'center'],
                    ['label' => 'Descrierea modificării', 'w' => 74]], $rows, true, false);
                break;
            case 'signoff':
                $this->ensure(80);
                $this->y += 4;
                $this->y += $this->signoffTable(self::ML, $this->y, $this->contentWidth()) + 8;
                break;
            case 'docSignature':
                $this->docSignature();
                break;
            case 'drawings':
                $this->drawings();
                break;
        }
    }

    private function docSignature(): void
    {
        $m = $this->m;
        $this->ensure(120);
        $x = self::ML;
        $w = $this->contentWidth();
        foreach (['Semnat pentru și în numele: **{{companyName}}**', 'Locul și data emiterii: {{place}}, ' . ($m['draft'] ? '—' : '{{date}}'),
                     'Nume, funcție: **{{signerName}}**, {{signerFunction}}'] as $t) {
            $this->flow($t, $x, $w, self::BODY, self::LH, 'left', self::DARK);
            $this->y += 2;
        }
        $this->y += 4;
        $this->text('Semnătura:', $x, $this->y + 9, self::BODY, 'regular', self::DARK);
        $sig = null;
        if (($m['signers']['approved']['name'] ?? '') === ($m['docSigner']['name'] ?? '-')) {
            $sig = $this->signatureKey($m['signers']['approved']['fileId'] ?? null);
        }
        $sig && $this->fit($sig, $x + 70, $this->y - 6, 150, 44, 'center', 'left');
        $stamp = $this->signatureKey($m['stampFileId'] ?? null);
        $stamp && $this->fit($stamp, $x + 210, $this->y - 16, 70, 70, 'center', 'center', .92);
        if ($m['draft']) {
            $this->text('(se semnează la emitere)', $x + 70, $this->y + 9, self::SMALL, 'regular', self::MUTED);
        }
        $this->y += 62;
    }

    /** Desenele sacului (rola desfășurată și sacul), cu cotele din dimensiunile produsului, și fotografia lui. */
    private function drawings(): void
    {
        $d = $this->m['drawing'];
        $h = 196;
        $this->ensure($h + 10);
        $x = self::ML;
        $w = $this->contentWidth();
        $photo = $this->imageKey($d['photoFileId'] ?? null);
        $panels = $photo ? [0.40, 0.22, 0.38] : [0.55, 0, 0.45];
        $px = $x;
        $this->rect($x, $this->y, $w, $h, null, '#c9d0d8', .5);
        $roll = ppwr_bag_prims($d, 'roll', $w * $panels[0], $h);
        $this->prims($roll, $px, $this->y);
        $px += $w * $panels[0];
        if ($photo) {
            $this->line($px, $this->y, $px, $this->y + $h, '#c9d0d8', .5);
            $this->fit($photo, $px + 8, $this->y + 12, $w * $panels[1] - 16, $h - 24);
            $px += $w * $panels[1];
        }
        $this->line($px, $this->y, $px, $this->y + $h, '#c9d0d8', .5);
        $this->prims(ppwr_bag_prims($d, 'bag', $w * $panels[2], $h), $px, $this->y);
        $this->y += $h + 10;
    }

    /** Desenează primitivele unui desen (coordonate locale, de sus) la poziția dată. */
    public function prims(array $prims, float $ox, float $oy): void
    {
        foreach ($prims as $p) {
            switch ($p[0]) {
                case 'line':
                    $this->line($ox + $p[1], $oy + $p[2], $ox + $p[3], $oy + $p[4], $p[6] ?? '#20262e', $p[5] ?? .6, $p[7] ?? null);
                    break;
                case 'rect':
                    $this->rect($ox + $p[1], $oy + $p[2], $p[3], $p[4], $p[8] ?? null, $p[6] ?? '#20262e', $p[5] ?? .6, $p[7] ?? null);
                    break;
                case 'ellipse':
                    $this->ellipse($ox + $p[1], $oy + $p[2], $p[3], $p[4], $p[7] ?? null, $p[6] ?? '#20262e', $p[5] ?? .6, $p[8] ?? null);
                    break;
                case 'dim':
                    $this->dim($ox + $p[1], $oy + $p[2], $ox + $p[3], $oy + $p[4], $p[5] ?? '#20262e');
                    break;
                case 'text':
                    [, $tx, $ty, $t, $size, $bold, $color, $align, $rot] = $p + [8 => 0];
                    $tw = $this->width($t, $size, $bold ? 'bold' : 'regular');
                    if ($rot == -90) {
                        // citit de sus în jos; (tx, ty) = mijlocul textului
                        $this->text($t, $ox + $tx - $size * .35, $oy + $ty - $tw / 2, $size, $bold ? 'bold' : 'regular', $color, -90);
                    } else {
                        $dx = $align === 'c' ? -$tw / 2 : ($align === 'r' ? -$tw : 0);
                        $this->text($t, $ox + $tx + $dx, $oy + $ty, $size, $bold ? 'bold' : 'regular', $color);
                    }
                    break;
            }
        }
    }

    // ——— Fișa de prezentare (o pagină A4, așezare fixă: antet, titlul mare, specificațiile cu poza mare, galerii) ————————

    private const NAVY = '#1d3557';
    private const GREY = '#4b5563';
    private const RED = '#d21f30';
    private const ORANGE = '#f2a33a';
    private const BG = '#f4f1ec';
    private const PM = 26.0;

    private function accent(): string
    {
        return ($this->m['accent'] ?? 'red') === 'orange' ? self::ORANGE : self::RED;
    }

    private function presPage(): void
    {
        $this->s = '';
        $this->rect(0, 0, self::W, self::H, self::BG);
        $this->y = 30;
        $this->bottom = self::H - 52;
    }

    private function presBreak(float $h): void
    {
        if ($this->y + $h > $this->bottom && $this->y > 120) {
            $this->pages[] = $this->s;
            $this->presPage();
        }
    }

    /** Eticheta secțiunii: liniuța roșie + TITLUL + subtitlul gri, pe același rând. */
    private function sectionLabel(string $title, string $sub, float $x, float $top): void
    {
        $this->line($x, $top + 5.4, $x + 13, $top + 5.4, self::RED, 1.6);
        $t = mb_strtoupper($this->fill($title));
        $this->text($t, $x + 19, $top + 8.6, 8.6, 'bold', self::RED);
        if ($sub !== '') {
            $this->text($this->fill($sub), $x + 19 + $this->width($t, 8.6, 'bold') + 8, $top + 8.6, 7.8, 'regular', self::GREY);
        }
    }

    private function presentation(): void
    {
        $this->presPage();
        $m = $this->m;
        $X = self::PM;
        $W = self::W - 2 * self::PM;
        // Antetul: sigla (cu transparență) și titlul documentului.
        $logo = $this->logoKey(true);
        $this->fit($logo, $X, 20, 140, 46, 'top', 'left');
        $title = mb_strtoupper($this->fill($m['title']));
        // Titlul pe un singur rând: se micșorează până la 16 pt; abia apoi trece pe două rânduri.
        $tw = $W - 170;
        $size = max(16, min(21, 21 * $tw / max(1, $this->width($title, 21, 'bold'))));
        $lines = $this->wrapRuns([[$title, 'bold']], $tw, $size);
        foreach ($lines as $i => $l) {
            $this->drawLine($l, $X + $W - $tw, 40 + $i * ($size + 2), $size, self::NAVY, 'right', $tw);
        }
        $sub = $this->fill($m['meta']['subtitle'] ?? '');
        $sub !== '' && $this->text($sub, $X + $W - $this->width($sub, 9.4, 'bold'), 40 + count($lines) * ($size + 2) - 5, 9.4, 'bold', self::GREY);
        $this->y = max(74, 40 + count($lines) * ($size + 2) + 4);
        // Fotografia primește tot spațiul rămas pe pagină după celelalte secțiuni (cardul specificațiilor se lungește).
        $other = 0;
        $hasSpec = false;
        foreach ($m['blocks'] as $b) {
            if ($b['t'] === 'spec') {
                $hasSpec = true;
                continue;
            }
            $other += $this->presHeight($b, $W) + ($b['t'] === 'hero' ? 0 : 10);
        }
        $this->specH = $hasSpec ? max(240, min(420, $this->bottom - $this->y - $other - 10)) : 0;
        foreach ($m['blocks'] as $b) {
            $this->presBlock($b, $X, $W);
        }
        $this->pages[] = $this->s;
        $n = count($this->pages);
        foreach ($this->pages as $i => $content) {
            $this->s = '';
            $this->presFooter($i + 1, $n);
            $m['draft'] && $this->watermark();
            $this->pages[$i] = $content . $this->s;
        }
        $this->s = '';
    }

    private float $specH = 0;

    /** Înălțimea unui bloc al fișei de prezentare (aceleași măsuri ca la desenare). */
    private function presHeight(array $b, float $W): float
    {
        switch ($b['t']) {
            case 'hero':
                return 48;
            case 'gallery':
                [$h] = $this->galleryLayout($b, $W);
                return $h;
            case 'feature':
                [$h] = $this->featureLayout($b, $W);
                return $h;
            case 'spec':
                return $this->specH;
            default:
                [$h] = $this->freeLayout($b, $W);
                return $h;
        }
    }

    private function presFooter(int $page, int $total): void
    {
        $m = $this->m;
        $top = self::H - 30;
        $this->rect(0, $top, self::W * .64, 30, self::RED);
        $this->rect(self::W * .64, $top, self::W * .36, 30, self::ORANGE);
        $f = $this->fill($m['meta']['footer'] ?? '');
        $this->text($f, self::PM, $top + 19, 8.4, 'bold', '#ffffff');
        $site = $this->fill($m['meta']['site'] ?? '');
        $site !== '' && $this->text($site, self::W - self::PM - $this->width($site, 9.4, 'bold'), $top + 19, 9.4, 'bold', '#ffffff');
        $en = ($m['lang'] ?? 'ro') === 'en';
        $code = $m['code'] . ' · Rev. ' . $m['rev'] . ' · ' . ($m['draft'] ? ($en ? 'draft' : 'ciornă') : $m['date'])
            . ($m['client'] ? ($en ? ' · for ' : ' · pentru ') . $m['client']['name'] : '') . ($total > 1 ? ' · ' . $page . '/' . $total : '');
        $this->text($code, self::W - self::PM - $this->width($code, 7), $top - 6, 7, 'regular', '#8a929b');
    }

    private function presBlock(array $b, float $X, float $W): void
    {
        switch ($b['t']) {
            case 'hero':
                $this->presBreak(48);
                $big = $this->fill($b['text']);
                $base = $this->y + 34;
                $this->text($big, $X, $base, 37, 'bold', self::NAVY);
                $x = $X + $this->width($big, 37, 'bold') + 12;
                $badge = $this->fill($b['badge'] ?? '');
                if ($badge !== '' && $badge !== '#…') {
                    $bw = $this->width($badge, 12.5, 'bold') + 22;
                    $this->roundRect($x, $base - 19, $bw, 23, 11.5, $this->accent());
                    $this->text($badge, $x + 11, $base - 3, 12.5, 'bold', '#ffffff');
                    $x += $bw + 12;
                }
                $sub = $this->fill($b['sub'] ?? '');
                $sub !== '' && $this->text($sub, $x, $base - 3, 12, 'bold', self::GREY);
                $this->y = $base + 14;
                break;
            case 'spec':
                $this->presSpec($b, $X, $W);
                break;
            case 'gallery':
                $this->presGallery($b, $X, $W);
                break;
            case 'feature':
                $this->presFeature($b, $X, $W);
                break;
            default:
                // Text liber adăugat de responsabil: într-un card, cu același font și aceeași mărime.
                [$h, $parts, $bold] = $this->freeLayout($b, $W);
                $this->presBreak($h + 10);
                $this->roundRect($X, $this->y, $W, $h, 10, '#ffffff');
                $yy = $this->y + 12;
                foreach ($parts as $p) {
                    $yy += $this->para($p, $X + 16, $yy, $W - 32, $bold ? 11 : 9.2, $bold ? 14 : 12.6, $bold ? self::NAVY : self::GREY, $bold);
                }
                $this->y += $h + 10;
                break;
        }
    }

    private function freeLayout(array $b, float $W): array
    {
        $text = match ($b['t']) {
            'ul' => implode("\n", array_map(fn($i) => '• ' . $i, $b['items'] ?? [])),
            'checks' => implode("\n", array_map(fn($i) => (!empty($i['on']) ? '☑ ' : '☐ ') . $i['text'], $b['items'] ?? [])),
            'kv' => implode("\n", array_map(fn($r) => '**' . $r[0] . ':** ' . $r[1], $b['rows'] ?? [])),
            'table' => implode("\n", array_map(fn($r) => implode(' · ', $r), $b['rows'] ?? [])),
            'auto' => '',
            default => $b['text'] ?? '',
        };
        if ($text === '') {
            return [0, [], false];
        }
        $bold = in_array($b['t'], ['h', 'title'], true);
        $parts = explode("\n", $text);
        $h = 24;
        foreach ($parts as $p) {
            $h += $this->paraHeight($p, $W - 32, $bold ? 11 : 9.2, $bold ? 14 : 12.6, $bold);
        }
        return [$h, $parts, $bold];
    }

    private function presSpec(array $b, float $X, float $W): void
    {
        $rows = $b['rows'];
        $tx = $X + $W * .47;
        $tw = $X + $W - 18 - $tx;
        $noteH = ($b['note'] ?? '') !== '' ? $this->paraHeight($b['note'], $tw, 7.6, 10.4) + 6 : 0;
        $h = max($this->specH ?: 300, 44 + count($rows) * 18 + $noteH + 12);
        $rowH = min(22.5, ($h - 44 - $noteH - 12) / max(1, count($rows)));
        $this->presBreak($h + 10);
        $top = $this->y;
        $this->roundRect($X, $top, $W, $h, 10, '#ffffff');
        // Fotografia, cât mai mare în jumătatea stângă, cu cotele ø și h desenate lângă ea.
        $d = $this->m['drawing'];
        $box = [$X + 22, $top + 36, $tx - $X - 22 - 50, $h - 36 - 14];
        $photo = $this->imageKey($d['photoFileId'] ?? null);
        if ($photo) {
            $r = $this->fit($photo, $box[0], $box[1], $box[2], $box[3], 'bottom', 'center');
        } else {
            $r = $this->canOutline($box, (float)($d['width'] ?? 0), (float)($d['height'] ?? 0));
        }
        $this->canDims($r, $d);
        // Specificațiile.
        $this->sectionLabel($b['title'] ?? '', '', $tx, $top + 16);
        $y = $top + 36;
        foreach ($rows as $row) {
            $k = $this->fill($row[0]);
            $base = $y + $rowH / 2 + 3.3;
            $this->text($k, $tx, $base, 9.3, 'regular', self::GREY);
            $line = $this->wrapRuns($this->runs($row[1], true), $tw - $this->width($k, 9.3) - 10, 9.3)[0] ?? ['words' => [], 'w' => 0];
            $this->drawLine($line, $tx, $base, 9.3, '#111827', 'right', $tw);
            $this->line($tx, $y + $rowH, $tx + $tw, $y + $rowH, '#e6e8eb', .6);
            $y += $rowH;
        }
        if (($b['note'] ?? '') !== '') {
            $this->para($b['note'], $tx, $y + 8, $tw, 7.6, 10.4, '#6b7280');
        }
        $this->y = $top + $h + 10;
    }

    /** Cotele dozei: ø deasupra fotografiei, h în dreapta ei, cu valorile din fișă. */
    private function canDims(array $r, array $d): void
    {
        [$px, $py, $pw, $ph] = $r;
        $en = ($d['lang'] ?? 'ro') === 'en';
        $c = self::RED;
        $num = fn($v) => $v === null || $v === '' ? '—' : ppwr_num($v, 1, $en ? 'en' : 'ro');
        $yy = $py - 10;
        $this->line($px, $py - 15, $px, $py - 2, '#9aa3ad', .5, [2, 2]);
        $this->line($px + $pw, $py - 15, $px + $pw, $py - 2, '#9aa3ad', .5, [2, 2]);
        $this->dim($px + .5, $yy, $px + $pw - .5, $yy, $c, .7);
        $t = 'ø ' . $num($d['width'] ?? null) . ' mm';
        $this->text($t, $px + ($pw - $this->width($t, 10.5, 'bold')) / 2, $yy - 5, 10.5, 'bold', $c);
        $xx = $px + $pw + 15;
        $this->line($px + $pw + 3, $py, $px + $pw + 21, $py, '#9aa3ad', .5, [2, 2]);
        $this->line($px + $pw + 3, $py + $ph, $px + $pw + 21, $py + $ph, '#9aa3ad', .5, [2, 2]);
        $this->dim($xx, $py + .5, $xx, $py + $ph - .5, $c, .7);
        $t = 'h ' . $num($d['height'] ?? null) . ' mm';
        $tw = $this->width($t, 10.5, 'bold');
        $this->text($t, $xx + 6.5, $py + ($ph - $tw) / 2, 10.5, 'bold', $c, -90);
    }

    /** Fără fotografie: conturul dozei desenat la scară (generatorul de desene), în aceeași cutie. */
    private function canOutline(array $box, float $dia, float $hgt): array
    {
        [$bx, $by, $bw, $bh] = $box;
        $dia = $dia > 0 ? $dia : 64;
        $hgt = $hgt > 0 ? $hgt : 120;
        $s = min($bw / $dia, $bh / $hgt);
        $w = $dia * $s;
        $h = $hgt * $s;
        $x = $bx + ($bw - $w) / 2;
        $y = $by + $bh - $h;
        $ry = max(3, $w * .09);
        $this->rect($x, $y + $ry, $w, $h - 2 * $ry, '#eef2f6');
        $this->ellipse($x + $w / 2, $y + $h - $ry, $w / 2, $ry, '#e3e8ee', '#7d8893', .7);
        $this->rect($x, $y + $ry, $w, $h - 2 * $ry, '#eef2f6');
        $this->line($x, $y + $ry, $x, $y + $h - $ry, '#7d8893', .7);
        $this->line($x + $w, $y + $ry, $x + $w, $y + $h - $ry, '#7d8893', .7);
        $this->ellipse($x + $w / 2, $y + $ry, $w / 2, $ry, '#d9dee4', '#7d8893', .7);
        $this->ellipse($x + $w / 2, $y + $ry, $w / 2 - 3, $ry - 1.4, null, '#a3acb6', .5);
        return [$x, $y, $w, $h];
    }

    /** Așezarea galeriei: [înălțimea cardului, lățimea coloanei, ...]. */
    private function galleryLayout(array $b, float $W): array
    {
        $items = $b['items'];
        $n = max(1, count($items));
        $cw = ($W - 32) / $n;
        if (($b['style'] ?? 'row') === 'tiles') {
            $imgH = 88;
            $capH = 0;
            foreach ($items as $it) {
                $capH = max($capH, $this->paraHeight($it['title'], $cw - 8, 7.8, 10, true));
            }
            return [32 + $imgH + 6 + $capH + 12, $cw, $imgH];
        }
        $img = 42;
        $textW = $cw - $img - 18;
        $ih = $img;
        foreach ($items as $it) {
            $ih = max($ih, 14 + ($it['text'] !== '' ? $this->paraHeight($it['text'], $textW, 7.9, 10.2) : 0));
        }
        return [32 + $ih + 12, $cw, $img, $textW];
    }

    private function presGallery(array $b, float $X, float $W): void
    {
        $items = $b['items'];
        $lay = $this->galleryLayout($b, $W);
        [$h, $cw] = $lay;
        $this->presBreak($h + 10);
        $top = $this->y;
        $this->roundRect($X, $top, $W, $h, 10, '#ffffff');
        $this->sectionLabel($b['title'] ?? '', $b['sub'] ?? '', $X + 16, $top + 12);
        if (($b['style'] ?? 'row') === 'tiles') {
            $imgH = $lay[2];
            foreach ($items as $i => $it) {
                $cx = $X + 16 + $i * $cw;
                $k = $this->imageKey($it['img'] ?? null);
                $k && $this->fit($k, $cx + 4, $top + 30, $cw - 8, $imgH, 'bottom', 'center');
                $this->para($it['title'], $cx + 4, $top + 30 + $imgH + 6, $cw - 8, 7.8, 10, '#111827', true, 'center');
            }
        } else {
            [, , $img, $textW] = $lay;
            foreach ($items as $i => $it) {
                $cx = $X + 16 + $i * $cw;
                $k = $this->imageKey($it['img'] ?? null);
                $k && $this->fit($k, $cx, $top + 30, $img, $img);
                $tx = $cx + ($k ? $img + 10 : 0);
                $this->text($this->fill($it['title']), $tx, $top + 40, 10.8, 'bold', self::NAVY);
                $it['text'] !== '' && $this->para($it['text'], $tx, $top + 44, $textW + ($k ? 0 : $img + 10), 7.9, 10.2, self::GREY);
            }
        }
        $this->y = $top + $h + 10;
    }

    private function featureLayout(array $b, float $W): array
    {
        $hasImg = ($b['img'] ?? null) !== null;
        $tw = $W - 32 - ($hasImg ? 140 : 0);
        $hh = ($b['heading'] ?? '') !== '' ? $this->paraHeight($b['heading'], $tw, 13.5, 16.5, true) : 0;
        $th = ($b['text'] ?? '') !== '' ? $this->paraHeight($b['text'], $tw, 8.8, 12) : 0;
        return [max(30 + $hh + 3 + $th + 12, $hasImg ? 92 : 0), $tw, $hh, $th];
    }

    private function presFeature(array $b, float $X, float $W): void
    {
        $k = $this->imageKey($b['img'] ?? null);
        [$h, $tw, $hh, $th] = $this->featureLayout($b, $W);
        $this->presBreak($h + 10);
        $top = $this->y;
        $this->roundRect($X, $top, $W, $h, 10, '#ffffff');
        $this->sectionLabel($b['title'] ?? '', '', $X + 16, $top + 12);
        $y = $top + 28;
        $hh && $y += $this->para($b['heading'], $X + 16, $y, $tw, 13.5, 16.5, self::NAVY, true) + 3;
        $th && $this->para($b['text'], $X + 16, $y, $tw, 8.8, 12, self::GREY);
        $k && $this->fit($k, $X + $W - 16 - 130, $top + 8, 130, $h - 16);
        $this->y = $top + $h + 10;
    }
}

function ppwr_render_pdf(array $model): string
{
    return (new PpwrPdf($model))->render();
}

// ——— Desenele tehnice (primitive comune pentru PDF și SVG) —————————————————————————————————————————————————————————

/**
 * Sacul la rolă, desenat la scară din dimensiunile reale: 'roll' = sacul desfășurat din rolă (L × l, pliurile P),
 * 'bag' = sacul în vedere din față (l, L, pliurile P, sudura de la fund). Coordonate locale, de sus în jos.
 */
function ppwr_bag_prims(array $d, string $view, float $W, float $H): array
{
    $ink = '#20262e';
    $dimc = '#1d3557';
    $soft = '#8a96a3';
    $l = (float)($d['width'] ?? 0) ?: 600;
    $L = (float)($d['length'] ?? 0) ?: 800;
    $P = (float)($d['gusset'] ?? 0);
    $num = fn($v) => $v === null || $v === '' ? '—' : ppwr_num($v);
    $p = [];
    if ($view === 'roll') {
        $p[] = ['text', 10, 14, 'Rola – sac desfășurat', 8, true, $ink, 'l'];
        $rollD = 24;
        $s = min(($W - 64 - $rollD) / $L, ($H - 70) / $l);
        $sw = $L * $s;
        $sh = $l * $s;
        $sx = 40 + ($W - 64 - $rollD - $sw) / 2;
        $sy = 38 + ($H - 70 - $sh) / 2;
        $p[] = ['rect', $sx, $sy, $sw, $sh, .8, $ink, null, '#f6f8fa'];
        $p[] = ['line', $sx, $sy, $sx, $sy + $sh, 1.1, '#ffffff'];
        $p[] = ['line', $sx, $sy, $sx, $sy + $sh, .7, $soft, [3, 2]];
        if ($P > 0) {
            $pp = min($P * $s, $sh / 3);
            $p[] = ['line', $sx, $sy + $pp, $sx + $sw, $sy + $pp, .5, $soft, [4, 2]];
            $p[] = ['line', $sx, $sy + $sh - $pp, $sx + $sw, $sy + $sh - $pp, .5, $soft, [4, 2]];
            $p[] = ['text', $sx + $sw - 10, $sy + $pp - 3, 'P', 7.5, true, $dimc, 'r'];
            $p[] = ['text', $sx + $sw - 10, $sy + $sh - $pp + 9, 'P', 7.5, true, $dimc, 'r'];
        }
        // rola (cilindru cu axa pe lățime)
        $rx = $sx + $sw;
        $p[] = ['rect', $rx, $sy, $rollD, $sh, .8, $ink, null, '#e9edf1'];
        $p[] = ['ellipse', $rx + $rollD / 2, $sy + $sh, $rollD / 2, 4.5, .8, $ink, '#dfe4ea'];
        $p[] = ['ellipse', $rx + $rollD / 2, $sy, $rollD / 2, 4.5, .8, $ink, '#f3f5f7'];
        $p[] = ['ellipse', $rx + $rollD / 2, $sy, 4, 1.6, .6, $ink, '#ffffff'];
        // cote
        $p[] = ['line', $sx, $sy - 16, $sx, $sy - 2, .4, $soft, [2, 2]];
        $p[] = ['line', $sx + $sw, $sy - 16, $sx + $sw, $sy - 2, .4, $soft, [2, 2]];
        $p[] = ['dim', $sx, $sy - 10, $sx + $sw, $sy - 10, $dimc];
        $p[] = ['text', $sx + $sw / 2, $sy - 14, 'L = ' . $num($d['length'] ?? null) . ' mm', 8, true, $dimc, 'c'];
        $p[] = ['line', $sx - 16, $sy, $sx - 2, $sy, .4, $soft, [2, 2]];
        $p[] = ['line', $sx - 16, $sy + $sh, $sx - 2, $sy + $sh, .4, $soft, [2, 2]];
        $p[] = ['dim', $sx - 10, $sy, $sx - 10, $sy + $sh, $dimc];
        $p[] = ['text', $sx - 21, $sy + $sh / 2, 'l = ' . $num($d['width'] ?? null) . ' mm', 8, true, $dimc, 'c', -90];
        $p[] = ['text', $sx + 4, $sy + $sh + 13, 'perforație', 7, false, $soft, 'l'];
        return $p;
    }
    $p[] = ['text', 10, 14, 'Sacul – vedere din față', 8, true, $ink, 'l'];
    $s = min(($W - 74) / $l, ($H - 78) / $L);
    $bw = $l * $s;
    $bh = $L * $s;
    $bx = 44 + ($W - 74 - $bw) / 2;
    $by = 38 + ($H - 78 - $bh) / 2;
    $p[] = ['rect', $bx, $by, $bw, $bh, .8, $ink, null, '#f6f8fa'];
    $p[] = ['line', $bx, $by, $bx + $bw, $by, 1.2, '#ffffff'];
    $p[] = ['line', $bx, $by, $bx + $bw, $by, .7, $soft, [3, 2]];
    $wy = $by + $bh - max(3, $bh * .035);
    $p[] = ['line', $bx, $wy, $bx + $bw, $wy, 1.7, $ink];
    $p[] = ['line', $bx + $bw * .72, $wy, $bx + $bw + 12, $wy + 12, .45, $ink];
    $p[] = ['text', $bx + $bw + 14, $wy + 15, 'Sudură', 7.5, false, $ink, 'l'];
    if ($P > 0) {
        $pp = min($P * $s, $bw / 4);
        $p[] = ['line', $bx + $pp, $by, $bx + $pp, $by + $bh, .5, $soft, [4, 2]];
        $p[] = ['line', $bx + $bw - $pp, $by, $bx + $bw - $pp, $by + $bh, .5, $soft, [4, 2]];
        $p[] = ['dim', $bx, $by + $bh + 9, $bx + $pp, $by + $bh + 9, $dimc];
        $p[] = ['dim', $bx + $bw - $pp, $by + $bh + 9, $bx + $bw, $by + $bh + 9, $dimc];
        $p[] = ['text', $bx + $pp / 2, $by + $bh + 20, 'P = ' . $num($d['gusset'] ?? null), 7, true, $dimc, 'c'];
        $p[] = ['text', $bx + $bw - $pp / 2, $by + $bh + 20, 'P', 7, true, $dimc, 'c'];
    }
    $p[] = ['line', $bx, $by - 16, $bx, $by - 2, .4, $soft, [2, 2]];
    $p[] = ['line', $bx + $bw, $by - 16, $bx + $bw, $by - 2, .4, $soft, [2, 2]];
    $p[] = ['dim', $bx, $by - 10, $bx + $bw, $by - 10, $dimc];
    $p[] = ['text', $bx + $bw / 2, $by - 14, 'l = ' . $num($d['width'] ?? null) . ' mm', 8, true, $dimc, 'c'];
    $p[] = ['line', $bx - 16, $by, $bx - 2, $by, .4, $soft, [2, 2]];
    $p[] = ['line', $bx - 16, $by + $bh, $bx - 2, $by + $bh, .4, $soft, [2, 2]];
    $p[] = ['dim', $bx - 10, $by, $bx - 10, $by + $bh, $dimc];
    $p[] = ['text', $bx - 21, $by + $bh / 2, 'L = ' . $num($d['length'] ?? null) . ' mm', 8, true, $dimc, 'c', -90];
    $info = [];
    ($d['thickness'] ?? null) !== null && $info[] = 'g = ' . $num($d['thickness']) . ' µm';
    ($d['capacity'] ?? null) !== null && $info[] = $num($d['capacity']) . ' L';
    $info && $p[] = ['text', $W - 10, $H - 8, implode(' · ', $info), 7.5, false, $ink, 'r'];
    return $p;
}

/** Desenul pentru editor (SVG): sacul (rola + vederea din față) sau conturul dozei cu cotele. */
function ppwr_drawing_svg(array $d): string
{
    if (($d['kind'] ?? 'bag') === 'can') {
        $W = 240;
        $H = 300;
        $dia = (float)($d['width'] ?? 0) ?: 64;
        $hgt = (float)($d['height'] ?? 0) ?: 120;
        $s = min(($W - 80) / $dia, ($H - 60) / $hgt);
        $w = $dia * $s;
        $h = $hgt * $s;
        $x = ($W - 40 - $w) / 2;
        $y = $H - 14 - $h;
        $ry = max(3, $w * .09);
        $num = fn($v) => $v === null || $v === '' ? '—' : ppwr_num($v, 1, ($d['lang'] ?? 'ro') === 'en' ? 'en' : 'ro');
        $p = [
            ['rect', $x, $y + $ry, $w, $h - 2 * $ry, 0, null, null, '#eef2f6'],
            ['ellipse', $x + $w / 2, $y + $h - $ry, $w / 2, $ry, .7, '#7d8893', '#e3e8ee'],
            ['line', $x, $y + $ry, $x, $y + $h - $ry, .7, '#7d8893'],
            ['line', $x + $w, $y + $ry, $x + $w, $y + $h - $ry, .7, '#7d8893'],
            ['ellipse', $x + $w / 2, $y + $ry, $w / 2, $ry, .7, '#7d8893', '#d9dee4'],
            ['dim', $x, $y - 11, $x + $w, $y - 11, '#d21f30'],
            ['text', $x + $w / 2, $y - 16, 'ø ' . $num($d['width'] ?? null) . ' mm', 10, true, '#d21f30', 'c'],
            ['dim', $x + $w + 15, $y, $x + $w + 15, $y + $h, '#d21f30'],
            ['text', $x + $w + 26, $y + $h / 2, 'h ' . $num($d['height'] ?? null) . ' mm', 10, true, '#d21f30', 'c', -90],
        ];
    } else {
        $W = 520;
        $H = 196;
        $p = ppwr_bag_prims($d, 'roll', 286, $H);
        foreach (ppwr_bag_prims($d, 'bag', 234, $H) as $q) {
            $q[1] += 286;
            if (in_array($q[0], ['line', 'dim'], true)) {
                $q[3] += 286;
            }
            $p[] = $q;
        }
        $p[] = ['line', 286, 0, 286, $H, .5, '#c9d0d8'];
    }
    $e = fn($v) => htmlspecialchars((string)$v, ENT_QUOTES | ENT_XML1);
    $r = fn($v) => round((float)$v, 2);
    $out = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' . $W . ' ' . $H . '" width="' . $W . '" height="' . $H . '" font-family="DejaVu Sans, Arial, sans-serif">';
    $defs = [];
    foreach ($p as $q) {
        switch ($q[0]) {
            case 'line':
                $out .= '<line x1="' . $r($q[1]) . '" y1="' . $r($q[2]) . '" x2="' . $r($q[3]) . '" y2="' . $r($q[4]) . '" stroke="' . $e($q[6] ?? '#20262e') . '" stroke-width="' . ($q[5] ?? .6) . '"'
                    . (!empty($q[7]) ? ' stroke-dasharray="' . implode(' ', $q[7]) . '"' : '') . '/>';
                break;
            case 'rect':
                $out .= '<rect x="' . $r($q[1]) . '" y="' . $r($q[2]) . '" width="' . $r($q[3]) . '" height="' . $r($q[4]) . '" fill="' . $e($q[8] ?? 'none') . '"'
                    . (($q[6] ?? null) ? ' stroke="' . $e($q[6]) . '" stroke-width="' . ($q[5] ?? .6) . '"' : '') . (!empty($q[7]) ? ' stroke-dasharray="' . implode(' ', $q[7]) . '"' : '') . '/>';
                break;
            case 'ellipse':
                $out .= '<ellipse cx="' . $r($q[1]) . '" cy="' . $r($q[2]) . '" rx="' . $r($q[3]) . '" ry="' . $r($q[4]) . '" fill="' . $e($q[7] ?? 'none') . '" stroke="' . $e($q[6] ?? '#20262e') . '" stroke-width="' . ($q[5] ?? .6) . '"/>';
                break;
            case 'dim':
                $c = $e($q[5] ?? '#20262e');
                $id = 'a' . substr(md5($c), 0, 6);
                $defs[$id] = '<marker id="' . $id . '" viewBox="0 0 6 4" refX="6" refY="2" markerWidth="6" markerHeight="4" orient="auto-start-reverse"><path d="M0,0 L6,2 L0,4 z" fill="' . $c . '"/></marker>';
                $out .= '<line x1="' . $r($q[1]) . '" y1="' . $r($q[2]) . '" x2="' . $r($q[3]) . '" y2="' . $r($q[4]) . '" stroke="' . $c . '" stroke-width=".6" marker-start="url(#' . $id . ')" marker-end="url(#' . $id . ')"/>';
                break;
            case 'text':
                [, $x, $y, $t, $size, $bold, $color, $align, $rot] = $q + [8 => 0];
                $anchor = $rot == -90 || $align === 'c' ? 'middle' : ($align === 'r' ? 'end' : 'start');
                $out .= '<text x="' . $r($x) . '" y="' . $r($y) . '" font-size="' . $size . '"' . ($bold ? ' font-weight="bold"' : '') . ' fill="' . $e($color) . '" text-anchor="' . $anchor . '"'
                    . ($rot == -90 ? ' transform="rotate(90 ' . $r($x) . ' ' . $r($y) . ')" dominant-baseline="middle"' : '') . '>' . $e($t) . '</text>';
                break;
        }
    }
    return $out . ($defs ? '<defs>' . implode('', $defs) . '</defs>' : '') . '</svg>';
}


/**
 * PNG citit fără GD: 8 biți pe canal, neîntrețesut (tipurile gri, RGB, paletă, gri+alfa, RGBA). Întoarce [w, h, rgb, alpha|null]
 * sau null pentru variantele rare (16 biți, întrețesut), care se încarcă atunci ca JPG.
 */
function ppwr_png_decode(string $b): ?array
{
    if (substr($b, 0, 8) !== "\x89PNG\r\n\x1a\n") {
        return null;
    }
    $pos = 8;
    $idat = '';
    $plte = '';
    $trns = '';
    $w = $h = $depth = $ct = $il = 0;
    while ($pos + 8 <= strlen($b)) {
        $len = unpack('N', $b, $pos)[1];
        $type = substr($b, $pos + 4, 4);
        $data = substr($b, $pos + 8, $len);
        $pos += 12 + $len;
        if ($type === 'IHDR') {
            [$w, $h] = array_values(unpack('N2', $data));
            $depth = ord($data[8]);
            $ct = ord($data[9]);
            $il = ord($data[12]);
        } elseif ($type === 'PLTE') {
            $plte = $data;
        } elseif ($type === 'tRNS') {
            $trns = $data;
        } elseif ($type === 'IDAT') {
            $idat .= $data;
        } elseif ($type === 'IEND') {
            break;
        }
    }
    $bpp = [0 => 1, 2 => 3, 3 => 1, 4 => 2, 6 => 4][$ct] ?? 0;
    if (!$w || !$h || $depth !== 8 || $il !== 0 || !$bpp || $w * $h > 4000000) {
        return null;
    }
    $raw = @gzuncompress($idat);
    $stride = $w * $bpp;
    if ($raw === false || strlen($raw) < ($stride + 1) * $h) {
        return null;
    }
    $rgb = '';
    $alpha = '';
    $hasAlpha = false;
    $prev = array_fill(0, $stride, 0);
    $pal = $plte !== '' ? array_values(unpack('C*', $plte)) : [];
    $palA = $trns !== '' && $ct === 3 ? array_values(unpack('C*', $trns)) : [];
    for ($y = 0; $y < $h; $y++) {
        $off = $y * ($stride + 1);
        $f = ord($raw[$off]);
        $cur = array_values(unpack('C*', substr($raw, $off + 1, $stride)));
        for ($i = 0; $i < $stride; $i++) {
            $a = $i >= $bpp ? $cur[$i - $bpp] : 0;
            $up = $prev[$i];
            $c = $i >= $bpp ? $prev[$i - $bpp] : 0;
            switch ($f) {
                case 1:
                    $cur[$i] = ($cur[$i] + $a) & 255;
                    break;
                case 2:
                    $cur[$i] = ($cur[$i] + $up) & 255;
                    break;
                case 3:
                    $cur[$i] = ($cur[$i] + (($a + $up) >> 1)) & 255;
                    break;
                case 4:
                    $p = $a + $up - $c;
                    $pa = abs($p - $a);
                    $pb = abs($p - $up);
                    $pc = abs($p - $c);
                    $cur[$i] = ($cur[$i] + ($pa <= $pb && $pa <= $pc ? $a : ($pb <= $pc ? $up : $c))) & 255;
                    break;
            }
        }
        $prev = $cur;
        if ($ct === 2) {
            $rgb .= pack('C*', ...$cur);
            continue;
        }
        $line = [];
        $al = [];
        for ($x = 0; $x < $w; $x++) {
            if ($ct === 6) {
                $o = $x * 4;
                array_push($line, $cur[$o], $cur[$o + 1], $cur[$o + 2]);
                $al[] = $cur[$o + 3];
            } elseif ($ct === 4) {
                $o = $x * 2;
                array_push($line, $cur[$o], $cur[$o], $cur[$o]);
                $al[] = $cur[$o + 1];
            } elseif ($ct === 0) {
                array_push($line, $cur[$x], $cur[$x], $cur[$x]);
            } else {
                $k = $cur[$x] * 3;
                array_push($line, $pal[$k] ?? 0, $pal[$k + 1] ?? 0, $pal[$k + 2] ?? 0);
                $al[] = $palA[$cur[$x]] ?? 255;
            }
        }
        $rgb .= pack('C*', ...$line);
        if ($al) {
            in_array(true, array_map(fn($v) => $v < 255, $al), true) && $hasAlpha = true;
            $alpha .= pack('C*', ...$al);
        }
    }
    return ['w' => $w, 'h' => $h, 'rgb' => $rgb, 'alpha' => $hasAlpha ? $alpha : null];
}
