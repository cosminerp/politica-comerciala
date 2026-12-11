// Desenul tehnic parametric al produselor (vedere plană 2D, ca în fișele tehnice), portat din motorul
// de desen al platformei ELECTRIC anterioare (catalog/drawing.py). SVG generat din valorile reale:
// - saci, sacoșe, pungi, plicuri: vedere din față, centrată (die-line); folia: rola cu folia desfășurată;
// - cotele apar doar pentru câmpurile completate: lățimea, lungimea, pliurile (linii punctate, cote pe pliu
//   și secțiunea gurii în „M”), grosimea (pastila laterală), decupajul;
// - imprimarea: logo-ul centrat pe față; la mai multe culori, împărțit în separații de tipar (ilustrativ);
// - cotele: linii roșii subțiri, săgeți pline, linii de extensie (ISO 129), text orizontal cu halou.
// Modulul nu depinde de nimic altceva: îl folosesc și platforma internă, și portalul clienților.
// Pliurile urmează modelul de calcul al gramajului (flex.js): P și B sunt adâncimea pliului pe o parte,
// deci îndoitura se vede la P de margine (respectiv la B de fund); lățimea desfășurată este W + 2 × P.

var INK = '#1D1F24',
  RED = '#E6332A',
  GREY = '#8A8F96',
  SOFT = '#F4F5F6',
  PAPER = '#FBFBFC',
  W = 640,
  H = 432,
  FS = 13,
  FS_S = 11;

export var COLOR_FILLS = {
  negru: '#43464C',
  gri: '#C9CCD1',
  albastru: '#BCD4E8',
  verde: '#C9E2C6',
  natur: '#EFF4F8',
  transparent: '#EAF1F7',
  alb: '#FFFFFF',
  rosu: '#F2C7C3',
  galben: '#F5E9BE',
  mov: '#DCCBEA',
  'alb-negru': '#E3E5E8',
  colorat: '#EBD9BD',
};

/** Șabloanele de desen; la familiile de saci / pungi administratorul îl poate alege (altfel: automat). */
export var DRAWING_TEMPLATES = [
  { value: '', label: 'Automat (după dimensiuni)' },
  { value: 'sac', label: 'Sac (sudură la fund)' },
  { value: 'sac_snur', label: 'Sac cu șnur' },
  { value: 'rect', label: 'Pungă (suduri laterale)' },
  { value: 'banana', label: 'Sacoșă banană (mâner decupat)' },
  { value: 'plic', label: 'Plic cu clapă adezivă' },
];
var BAG_TEMPLATES = new Set(['sac', 'sac_snur', 'rect', 'banana', 'plic']);

// ── culoare: tonuri din aceeași nuanță (HLS, ca în colorsys) ─────────────────────────────────────────

var mod1 = (x) => ((x % 1) + 1) % 1;
function rgb(hex) {
  let h = hex.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
}
function rgbToHls(r, g, b) {
  let mx = Math.max(r, g, b),
    mn = Math.min(r, g, b),
    l = (mn + mx) / 2;
  if (mn === mx) return [0, l, 0];
  let s = l <= 0.5 ? (mx - mn) / (mx + mn) : (mx - mn) / (2 - mx - mn),
    rc = (mx - r) / (mx - mn),
    gc = (mx - g) / (mx - mn),
    bc = (mx - b) / (mx - mn),
    h = r === mx ? bc - gc : g === mx ? 2 + rc - bc : 4 + gc - rc;
  return [mod1(h / 6), l, s];
}
function hue(m1, m2, h) {
  h = mod1(h);
  if (h < 1 / 6) return m1 + (m2 - m1) * h * 6;
  if (h < 0.5) return m2;
  if (h < 2 / 3) return m1 + (m2 - m1) * (2 / 3 - h) * 6;
  return m1;
}
function hlsToRgb(h, l, s) {
  if (s === 0) return [l, l, l];
  let m2 = l <= 0.5 ? l * (1 + s) : l + s - l * s,
    m1 = 2 * l - m2;
  return [hue(m1, m2, h + 1 / 3), hue(m1, m2, h), hue(m1, m2, h - 1 / 3)];
}
var hex2 = (v) =>
  Math.round(v * 255)
    .toString(16)
    .toUpperCase()
    .padStart(2, '0');
/** Ajustează culoarea în HLS (dl / ds în puncte procentuale, dh în grade). */
function tone(hex, dl = 0, ds = 0, dh = 0) {
  let [h, l, s] = rgbToHls(...rgb(hex));
  h = mod1(h + dh / 360);
  l = Math.min(1, Math.max(0.05, l + dl / 100));
  s = Math.min(0.95, Math.max(0, s + ds / 100));
  return '#' + hlsToRgb(h, l, s).map(hex2).join('');
}
var isDark = (hex) => rgbToHls(...rgb(hex))[1] < 0.45;

// ── utilitare ────────────────────────────────────────────────────────────────────────────────────────

var pos = (v) => (v != null && Number.isFinite(+v) && +v > 0 ? +v : null);
var f1 = (v) => (+v).toFixed(1);
var f0 = (v) => (+v).toFixed(0);
/** Numărul în notația desenului: virgulă zecimală, fără separator de mii, cel mult o zecimală. */
export var drawingNumber = (v) => String(Math.round(v * 10) / 10).replace('.', ',');
var esc = (s) =>
  String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
var clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** Id determinist pentru gradiente și filtre (mai multe desene pe aceeași pagină). */
function uidOf(d) {
  let s = JSON.stringify(
      Object.keys(d)
        .sort()
        .map((k) => [k, d[k]]),
    ),
    h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return Math.abs(h) % 100000;
}

var halo = () => `stroke="${PAPER}" stroke-width="3.5" paint-order="stroke"`;

function arrow(x, y, angle) {
  return `<path d="M0 0 L-8.5 -3.2 V3.2 Z" fill="${RED}" stroke="none" transform="translate(${f1(x)} ${f1(y)}) rotate(${f1(angle)})"/>`;
}

/**
 * Cotă de-a lungul segmentului p1 → p2, mutată cu `off` px pe direcția ext. Linii de extensie ISO,
 * săgeți pe linie, text orizontal cu halou; la cotele scurte săgețile stau în afară.
 */
function dimLine(p1, p2, ext, off, label, sub = null, size = FS) {
  let n = Math.hypot(ext[0], ext[1]) || 1,
    ex = ext[0] / n,
    ey = ext[1] / n,
    a1 = [p1[0] + ex * off, p1[1] + ey * off],
    a2 = [p2[0] + ex * off, p2[1] + ey * off],
    ang = (Math.atan2(a2[1] - a1[1], a2[0] - a1[0]) * 180) / Math.PI,
    mid = [(a1[0] + a2[0]) / 2, (a1[1] + a2[1]) / 2],
    span = Math.hypot(a2[0] - a1[0], a2[1] - a1[1]),
    g = [
      `<g fill="${RED}" stroke="${RED}" stroke-width="1.1" font-family="Arial" font-size="${size}" font-weight="700">`,
    ];
  for (let [p, a] of [
    [p1, a1],
    [p2, a2],
  ])
    g.push(
      `<line x1="${f1(p[0] + ex * 2)}" y1="${f1(p[1] + ey * 2)}" x2="${f1(a[0] + ex * 3)}" y2="${f1(a[1] + ey * 3)}" stroke-width="0.8" opacity="0.85"/>`,
    );
  if (span >= 56) {
    g.push(`<line x1="${f1(a1[0])}" y1="${f1(a1[1])}" x2="${f1(a2[0])}" y2="${f1(a2[1])}"/>`);
    g.push(arrow(a1[0], a1[1], ang), arrow(a2[0], a2[1], ang + 180));
  } else {
    let ux = (a2[0] - a1[0]) / (span || 1),
      uy = (a2[1] - a1[1]) / (span || 1);
    g.push(
      `<line x1="${f1(a1[0] - ux * 14)}" y1="${f1(a1[1] - uy * 14)}" x2="${f1(a2[0] + ux * 14)}" y2="${f1(a2[1] + uy * 14)}"/>`,
    );
    g.push(arrow(a1[0], a1[1], ang + 180), arrow(a2[0], a2[1], ang));
  }
  // Cotele verticale: textul lângă linie, spre exterior (nu peste muchia produsului); pe cotele lungi,
  // textul rotit de-a lungul liniei (ISO), ca să nu iasă din desen.
  let vertical = Math.abs(a2[0] - a1[0]) < 1 && ex !== 0,
    subTxt = (x, y, anchor, rot = '') =>
      sub
        ? `<text x="${f1(x)}" y="${f1(y)}" text-anchor="${anchor}" ${halo()} font-size="${FS_S - 1}" font-weight="400" fill="${GREY}"${rot}>${esc(sub)}</text>`
        : '';
  if (vertical && span >= label.length * size * 0.62 + 16) {
    let tx = ex < 0 ? mid[0] - 5 : mid[0] + 5 + size,
      sx = ex < 0 ? tx - size - 3 : tx + FS_S + 2;
    g.push(
      `<text x="${f1(tx)}" y="${f1(mid[1])}" text-anchor="middle" ${halo()} transform="rotate(-90 ${f1(tx)} ${f1(mid[1])})">${esc(label)}</text>`,
      subTxt(sx, mid[1], 'middle', ` transform="rotate(-90 ${f1(sx)} ${f1(mid[1])})"`),
    );
  } else if (vertical) {
    let tx = mid[0] + (ex < 0 ? -6 : 6),
      ty = mid[1] + 4 - (sub ? 7 : 0),
      anchor = ex < 0 ? 'end' : 'start';
    g.push(
      `<text x="${f1(tx)}" y="${f1(ty)}" text-anchor="${anchor}" ${halo()}>${esc(label)}</text>`,
      subTxt(tx, ty + size + 2, anchor),
    );
  } else {
    let ty = mid[1] - 7;
    g.push(
      `<text x="${f1(mid[0])}" y="${f1(ty)}" text-anchor="middle" ${halo()}>${esc(label)}</text>`,
      subTxt(mid[0], ty + size + 4, 'middle'),
    );
  }
  g.push('</g>');
  return g.join('');
}

/** Grosimea: pastilă laterală, în afara feței produsului (dreapta), cu reper spre muchie. */
function thickSide(xEdge, cy, grosime) {
  let t = drawingNumber(grosime) + ' µm',
    w = Math.max(t.length * 7.5, 56) + 16,
    x0 = xEdge + 16;
  return (
    `<g data-k="mic"><line x1="${f0(xEdge + 2)}" y1="${f0(cy)}" x2="${f0(x0 - 3)}" y2="${f0(cy)}" stroke="${GREY}" stroke-width="1.2"/>` +
    `<rect x="${f0(x0)}" y="${f0(cy - 17)}" width="${f0(w)}" height="34" rx="9" fill="${PAPER}" opacity="0.95" stroke="#D8DBDF" stroke-width="1"/>` +
    `<text x="${f0(x0 + w / 2)}" y="${f0(cy - 1)}" text-anchor="middle" font-family="Arial" font-size="12.5" font-weight="800" fill="${INK}">${esc(t)}</text>` +
    `<text x="${f0(x0 + w / 2)}" y="${f0(cy + 11)}" text-anchor="middle" font-family="Arial" font-size="8.5" fill="${GREY}">grosime</text></g>`
  );
}

/** Lățimea logo-ului imprimat: lățimea produsului minus 3 cm pe fiecare parte, limitată pe verticală. */
function logoWpx(bw, latime, maxH) {
  let w = latime && latime > 90 ? (bw * (latime - 60)) / latime : bw * 0.8;
  return maxH ? Math.min(w, (maxH * 385) / 108) : w;
}

// Logo-ul ELECTRIC pentru imprimare (doar canalul alfa contează: se colorează cu filtre de tipar).
var LOGO =
  'data:image/png;base64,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';
var PRINT_PALETTE = [
  ['negru', '#1D1F24'],
  ['rosu', '#E6332A'],
  ['verde', '#1E7D4F'],
  ['albastru', '#1668B8'],
  ['alb', '#FFFFFF'],
  ['galben', '#F2C230'],
  ['mov', '#7E57A6'],
];

/** Separațiile de tipar (ilustrative): culoarea produsului nu se folosește la imprimare. */
function printColors(nr, avoid) {
  let pal = PRINT_PALETTE.filter(([c]) => c !== (avoid || '')),
    n = Math.max(1, Math.min(Math.round(nr || 1), 4));
  return pal.slice(0, n);
}

function printOverlay(cx, cy, wpx, nr, uid, avoid) {
  let cols = printColors(nr, avoid),
    n = cols.length,
    hpx = (wpx * 108) / 385,
    x0 = cx - wpx / 2,
    y0 = cy - hpx / 2,
    out = ['<g data-k="print"><defs>'];
  cols.forEach(([, hex], i) => {
    out.push(
      `<filter id="tint${uid}-${i}"><feFlood flood-color="${hex}" result="f"/><feComposite in="f" in2="SourceAlpha" operator="in"/></filter>`,
    );
    if (n > 1) {
      let sw = wpx / n;
      out.push(
        `<clipPath id="clip${uid}-${i}"><rect x="${f1(x0 + i * sw)}" y="${f0(y0 - 2)}" width="${f1(sw)}" height="${f0(hpx + 4)}"/></clipPath>`,
      );
    }
  });
  out.push('</defs>');
  let img = (i) =>
    `<image x="${f0(x0)}" y="${f0(y0)}" width="${f0(wpx)}" height="${f0(hpx)}" href="${LOGO}" filter="url(#tint${uid}-${i})"/>`;
  if (n === 1) out.push(img(0));
  else for (let i = 0; i < n; i++) out.push(`<g clip-path="url(#clip${uid}-${i})">${img(i)}</g>`);
  out.push(
    `<text x="${f0(cx)}" y="${f0(y0 + hpx + 16)}" text-anchor="middle" font-family="Arial" font-size="10" fill="${GREY}" ${halo()}>imprimare ${n === 1 ? '1 culoare' : n + ' culori'}</text></g>`,
  );
  return out.join('');
}

var svgOpen = () =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" font-family="Arial"><rect width="${W}" height="${H}" fill="${PAPER}" rx="12"/>`;
var caption = (text, y, x = W / 2) =>
  `<text x="${f0(x)}" y="${f0(y || H - 14)}" text-anchor="middle" font-size="${FS_S}" fill="${GREY}">${esc(text)}</text>`;

/** Dreptunghiul produsului, centrat, cu proporția limitată ca să rămână lizibil. */
function flatBox(latime, lungime, padB, padT = 34, padL = 104, padR = 104) {
  let aw = W - padL - padR,
    ah = H - padT - padB,
    ratio = clamp(lungime ? lungime / latime : 0.58, 0.5, 1.8),
    bw,
    bh;
  if (ratio >= ah / aw) ((bh = ah), (bw = bh / ratio));
  else ((bw = aw), (bh = bw * ratio));
  return [(W - bw) / 2, padT + (ah - bh) / 2, bw, bh];
}

var foldV = (x, y1, y2, c) =>
  `<line x1="${f1(x)}" y1="${f1(y1)}" x2="${f1(x)}" y2="${f1(y2)}" stroke="${c}" stroke-width="1.4" stroke-dasharray="6 5"/>`;
var foldH = (x1, x2, y, c) =>
  `<line x1="${f0(x1)}" y1="${f1(y)}" x2="${f0(x2)}" y2="${f1(y)}" stroke="${c}" stroke-width="1.4" stroke-dasharray="6 5"/>`;
var weldH = (x1, x2, y, c) =>
  `<g stroke="${c}" stroke-width="1.4"><line x1="${f0(x1)}" y1="${f1(y)}" x2="${f0(x2)}" y2="${f1(y)}"/><line x1="${f0(x1)}" y1="${f1(y + 2.8)}" x2="${f0(x2)}" y2="${f1(y + 2.8)}"/></g>`;
var weldV = (x, y1, y2, c) =>
  `<g stroke="${c}" stroke-width="1.4"><line x1="${f1(x)}" y1="${f0(y1)}" x2="${f1(x)}" y2="${f0(y2)}"/><line x1="${f1(x + 2.8)}" y1="${f0(y1)}" x2="${f1(x + 2.8)}" y2="${f0(y2)}"/></g>`;

/** Secțiunea gurii (profil în M): burdufurile și cotele pe pliu. */
function mouthCs(x, bw, yCs, ins, pliu, edge) {
  let h = 14,
    s = `stroke="${edge}" stroke-width="1.8" fill="none" stroke-linecap="round"`;
  return (
    '<g data-k="cs">' +
    `<g stroke="${GREY}" stroke-width="0.7" opacity="0.7"><line x1="${f1(x + ins)}" y1="${f0(yCs - 12)}" x2="${f1(x + ins)}" y2="${f0(yCs)}"/>` +
    `<line x1="${f1(x + bw - ins)}" y1="${f0(yCs - 12)}" x2="${f1(x + bw - ins)}" y2="${f0(yCs)}"/></g>` +
    `<path d="M${f1(x)} ${f0(yCs)} H${f1(x + bw)} M${f1(x)} ${f0(yCs + h)} H${f1(x + bw)}" ${s}/>` +
    `<path d="M${f1(x)} ${f0(yCs)} L${f1(x + ins)} ${f1(yCs + h / 2)} L${f1(x)} ${f0(yCs + h)}" ${s}/>` +
    `<path d="M${f1(x + bw)} ${f0(yCs)} L${f1(x + bw - ins)} ${f1(yCs + h / 2)} L${f1(x + bw)} ${f0(yCs + h)}" ${s}/>` +
    dimLine([x, yCs + h], [x + ins, yCs + h], [0, 1], 16, drawingNumber(pliu), null, FS_S) +
    dimLine([x + bw - ins, yCs + h], [x + bw, yCs + h], [0, 1], 16, drawingNumber(pliu), null, FS_S) +
    `<text x="${f0(x + bw / 2)}" y="${f0(yCs + h + 34)}" text-anchor="middle" font-family="Arial" font-size="${FS_S}" fill="${GREY}">Pliu lateral: 2 × ${drawingNumber(pliu)} mm — secțiunea gurii</text></g>`
  );
}

/** Mânerul decupat (die-cut) cu întăritura, după dimensiunile decupajului (sau proporții implicite). */
function handleCut(d, x, y, bw, bh, edge) {
  let hw = d.decupajL && d.latime ? clamp((bw * d.decupajL) / d.latime, bw * 0.2, bw * 0.8) : bw * 0.52,
    hh = d.decupajA && d.lungime ? clamp((bh * d.decupajA) / d.lungime, 8, bh * 0.2) : Math.min(bh * 0.1, 28),
    hx = x + (bw - hw) / 2,
    hy = y + bh * 0.13;
  return {
    hy,
    hh,
    svg:
      `<g data-k="handle"><rect x="${f0(hx - 14)}" y="${f0(hy - 10)}" width="${f0(hw + 28)}" height="${f0(hh + 20)}" rx="${f0((hh + 20) / 2)}" fill="none" stroke="${GREY}" stroke-width="1.2" stroke-dasharray="5 4"/>` +
      `<rect x="${f0(hx)}" y="${f0(hy)}" width="${f0(hw)}" height="${f0(hh)}" rx="${f0(hh / 2)}" fill="${PAPER}" stroke="${edge}" stroke-width="1.8"/></g>`,
  };
}

/** Pliul de fund: urma îndoiturii la B de fund și cota lui, pe dreapta. */
function bottomFold(d, x, y, bw, bh, foldC, ann) {
  if (!d.pliuFund || !d.lungime) return '';
  let ins = clamp(d.pliuFund / (d.lungime + d.pliuFund), 0.05, 0.3) * bh,
    fy = y + bh - ins;
  return (
    `<g data-k="fold-b">${foldH(x + 8, x + bw - 8, fy, foldC)}</g>` +
    (ann
      ? `<g data-k="dim-fund">${dimLine([x + bw, fy], [x + bw, y + bh], [1, 0], 38, drawingNumber(d.pliuFund) + ' mm', 'pliu fund', FS_S)}</g>`
      : '')
  );
}

var heightLabel = (d) =>
  drawingNumber(d.lungime) + (d.pliuFund ? ' + (' + drawingNumber(d.pliuFund) + ')' : '') + ' mm';
var widthLabel = (d) =>
  drawingNumber(d.latime) + (d.pliu ? ' + (2 × ' + drawingNumber(d.pliu) + ')' : '') + ' mm';
var gussetIns = (d, bw) => clamp(d.pliu / d.latime, 0.07, 0.44) * bw;

function pliuDims(d, x, bw, yp, ins) {
  return (
    '<g data-k="dim-pliu">' +
    dimLine([x, yp], [x + ins, yp], [0, -1], 0, drawingNumber(d.pliu) + ' mm', 'pliu', FS_S) +
    dimLine([x + bw - ins, yp], [x + bw, yp], [0, -1], 0, drawingNumber(d.pliu) + ' mm', 'pliu', FS_S) +
    '</g>'
  );
}

function sacSvg(d, base, ann, sideWelds = false) {
  let uid = uidOf(d),
    edge = tone(base, -30, 10, 4),
    foldC = isDark(base) ? '#B9BDC4' : tone(base, -24),
    openC = isDark(base) ? '#E4E6EA' : tone(base, -18),
    hasPliu = !!d.pliu,
    [x, y, bw, bh] = flatBox(d.latime, d.lungime && d.lungime + (d.pliuFund || 0), hasPliu ? 96 : 36),
    parts = [svgOpen()];
  parts.push(
    `<g data-k="body"><rect x="${f1(x)}" y="${f1(y)}" width="${f1(bw)}" height="${f1(bh)}" rx="4" fill="${base}" stroke="${edge}" stroke-width="2.2"/></g>`,
    `<g data-k="open"><path d="M${f0(x + 7)} ${f0(y + 7)} Q${f0(x + bw / 2)} ${f0(y + 2.5)} ${f0(x + bw - 7)} ${f0(y + 7)}" stroke="${openC}" stroke-width="1.3" fill="none"/></g>`,
  );
  if (d.lungime)
    parts.push(
      sideWelds
        ? `<g data-k="seal">${weldV(x + 6, y + 12, y + bh - 7, edge)}${weldV(x + bw - 9, y + 12, y + bh - 7, edge)}</g>`
        : `<g data-k="seal">${weldH(x + 5, x + bw - 5, y + bh - 9, edge)}</g>`,
    );
  let cut = d.decupajL && d.decupajA ? handleCut(d, x, y, bw, bh, edge) : null;
  cut && parts.push(cut.svg);
  parts.push(bottomFold(d, x, y, bw, bh, foldC, ann));
  if (hasPliu) {
    let ins = gussetIns(d, bw),
      y1 = y + (d.lungime ? 12 : 8),
      y2 = y + bh - (d.lungime ? 14 : 8);
    parts.push(
      `<g data-k="fold-l">${foldV(x + ins, y1, y2, foldC)}</g>`,
      `<g data-k="fold-r">${foldV(x + bw - ins, y1, y2, foldC)}</g>`,
    );
    if (ann) {
      let yp = cut ? cut.hy + cut.hh + 22 : y + bh * 0.16;
      parts.push(pliuDims(d, x, bw, yp, ins), mouthCs(x, bw, y + bh + 24, ins, d.pliu, edge));
    }
  }
  if (ann) {
    let top = cut ? cut.hy + cut.hh : y,
      face = y + bh - top;
    if (d.nrCulori)
      parts.push(
        printOverlay(
          x + bw / 2,
          cut ? top + face * 0.5 : y + bh * 0.48,
          logoWpx(bw, d.latime, face * (cut ? 0.42 : 0.52)),
          d.nrCulori,
          uid,
          d.culoare,
        ),
      );
    if (d.grosime) parts.push(thickSide(x + bw, cut ? top + face * 0.4 : y + bh * 0.5, d.grosime));
    parts.push(`<g data-k="dim-w">${dimLine([x, y], [x + bw, y], [0, -1], 14, widthLabel(d))}</g>`);
    if (d.lungime)
      parts.push(`<g data-k="dim-h">${dimLine([x, y], [x, y + bh], [-1, 0], 20, heightLabel(d))}</g>`);
  }
  parts.push('</svg>');
  return parts.join('');
}

/** Sac menajer cu șnur: suduri laterale, tivul cu șnurul și două semicercuri decupate pe mijlocul gurii. */
function sacSnurSvg(d, base, ann) {
  let uid = uidOf(d),
    edge = tone(base, -30, 10, 4),
    hemC = isDark(base) ? '#E4E6EA' : tone(base, -20),
    [x, y, bw, bh] = flatBox(d.latime, d.lungime, 36),
    hem = clamp(bh * 0.12, 20, 30),
    cx = x + bw / 2,
    r = Math.min(bw * 0.095, 26),
    ym = y + hem * 0.55,
    wl = x + 6,
    wr = x + bw - 6,
    bandH = clamp(hem * 0.5, 7, 13),
    band = `<rect x="${f1(wl)}" y="${f1(ym - bandH / 2)}" width="${f1(wr - wl)}" height="${f1(bandH)}" fill="#FFFFFF" stroke="#5D6167" stroke-width="0.6"/>`,
    r2 = r - 7,
    parts = [svgOpen()];
  parts.push(
    `<g data-k="body"><rect x="${f1(x)}" y="${f1(y)}" width="${f1(bw)}" height="${f1(bh)}" rx="4" fill="${base}" stroke="${edge}" stroke-width="2.2"/></g>`,
    `<g data-k="seal-l"><line x1="${f1(wl)}" y1="${f1(y)}" x2="${f1(wl)}" y2="${f1(y + bh)}" stroke="${edge}" stroke-width="1.6"/>` +
      `<line x1="${f1(wr)}" y1="${f1(y)}" x2="${f1(wr)}" y2="${f1(y + bh)}" stroke="${edge}" stroke-width="1.6"/></g>`,
    `<g data-k="snur"><defs><clipPath id="snurclip${uid}"><path d="M${f1(cx - r)} ${f1(y)} A${f1(r)} ${f1(r)} 0 0 0 ${f1(cx + r)} ${f1(y)} Z"/></clipPath></defs>` +
      `<g opacity="0.38">${band}</g>` +
      `<path d="M${f1(cx - r)} ${f1(y + 1.2)} A${f1(r)} ${f1(r)} 0 0 0 ${f1(cx + r)} ${f1(y + 1.2)}" fill="${PAPER}" stroke="${edge}" stroke-width="1.8"/>` +
      `<g clip-path="url(#snurclip${uid})">${band}</g>` +
      `<path d="M${f1(cx - r2)} ${f1(y + 1.2)} A${f1(r2)} ${f1(r2)} 0 0 0 ${f1(cx + r2)} ${f1(y + 1.2)}" fill="none" stroke="${hemC}" stroke-width="1.2" stroke-dasharray="5 4"/></g>`,
    `<g data-k="hem"><line x1="${f1(wl)}" y1="${f1(y + hem)}" x2="${f1(wr)}" y2="${f1(y + hem)}" stroke="${hemC}" stroke-width="1.4" stroke-dasharray="6 5"/></g>`,
  );
  if (ann) {
    parts.push(
      `<g data-k="snur-info">${caption('Șnur de închidere prin interior — se trage din mijlocul gurii')}</g>`,
    );
    if (d.nrCulori)
      parts.push(
        printOverlay(
          cx,
          y + hem + (bh - hem) * 0.45,
          logoWpx(bw, d.latime, (bh - hem) * 0.5),
          d.nrCulori,
          uid,
          d.culoare,
        ),
      );
    if (d.grosime) parts.push(thickSide(x + bw, y + hem + (bh - hem) * 0.5, d.grosime));
    parts.push(`<g data-k="dim-w">${dimLine([x, y], [x + bw, y], [0, -1], 14, widthLabel(d))}</g>`);
    if (d.lungime)
      parts.push(`<g data-k="dim-h">${dimLine([x, y], [x, y + bh], [-1, 0], 20, heightLabel(d))}</g>`);
  }
  parts.push('</svg>');
  return parts.join('');
}

/** Sacoșa maiou: bretelele și gura după decupaj (lățime, adâncime), pliurile laterale, secțiunea gurii. */
function maieuSvg(d, base, ann) {
  let uid = uidOf(d),
    edge = tone(base, -30, 10, 4),
    foldC = isDark(base) ? '#B9BDC4' : tone(base, -24),
    hasPliu = !!d.pliu,
    [x, y, bw, bh] = flatBox(d.latime, d.lungime || d.latime * 1.5, hasPliu ? 96 : 36),
    strap = d.decupajL
      ? clamp((bw * (d.latime - d.decupajL)) / (2 * d.latime), bw * 0.08, bw * 0.4)
      : bw * 0.19,
    depth = d.decupajA && d.lungime ? clamp((bh * d.decupajA) / d.lungime, bh * 0.12, bh * 0.6) : bh * 0.3,
    rt = Math.min(strap * 0.55, 15),
    ur = Math.min((bw - 2 * strap) * 0.28, 24, depth * 0.8),
    parts = [svgOpen()];
  parts.push(
    `<g data-k="body"><path d="M${f1(x)} ${f1(y + bh)} L${f1(x)} ${f1(y + rt)} Q${f1(x)} ${f1(y)} ${f1(x + rt)} ${f1(y)} ` +
      `L${f1(x + strap)} ${f1(y)} L${f1(x + strap)} ${f1(y + depth - ur)} Q${f1(x + strap)} ${f1(y + depth)} ${f1(x + strap + ur)} ${f1(y + depth)} ` +
      `L${f1(x + bw - strap - ur)} ${f1(y + depth)} Q${f1(x + bw - strap)} ${f1(y + depth)} ${f1(x + bw - strap)} ${f1(y + depth - ur)} ` +
      `L${f1(x + bw - strap)} ${f1(y)} L${f1(x + bw - rt)} ${f1(y)} Q${f1(x + bw)} ${f1(y)} ${f1(x + bw)} ${f1(y + rt)} ` +
      `L${f1(x + bw)} ${f1(y + bh)} Z" fill="${base}" stroke="${edge}" stroke-width="2.2" stroke-linejoin="round"/></g>`,
  );
  if (d.lungime) parts.push(`<g data-k="seal">${weldH(x + 5, x + bw - 5, y + bh - 9, edge)}</g>`);
  if (hasPliu) {
    let ins = gussetIns(d, bw);
    parts.push(
      `<g data-k="fold-l">${foldV(x + ins, y + depth + 8, y + bh - 14, foldC)}</g>`,
      `<g data-k="fold-r">${foldV(x + bw - ins, y + depth + 8, y + bh - 14, foldC)}</g>`,
    );
    if (ann)
      parts.push(
        pliuDims(d, x, bw, y + depth + bh * 0.1, ins),
        mouthCs(x, bw, y + bh + 24, ins, d.pliu, edge),
      );
  }
  if (ann) {
    if (d.decupajL)
      parts.push(
        `<g data-k="dim-cut">${dimLine([x + strap, y + depth * 0.4], [x + bw - strap, y + depth * 0.4], [0, -1], 0, drawingNumber(d.decupajL) + (d.decupajA ? ' × ' + drawingNumber(d.decupajA) : '') + ' mm', 'decupaj', FS_S)}</g>`,
      );
    if (d.nrCulori)
      parts.push(
        printOverlay(
          x + bw / 2,
          y + depth + (bh - depth) * 0.45,
          logoWpx(bw, d.latime, (bh - depth) * 0.5),
          d.nrCulori,
          uid,
          d.culoare,
        ),
      );
    if (d.grosime) parts.push(thickSide(x + bw, y + depth + (bh - depth) * 0.5, d.grosime));
    parts.push(`<g data-k="dim-w">${dimLine([x, y], [x + bw, y], [0, -1], 14, widthLabel(d))}</g>`);
    if (d.lungime)
      parts.push(`<g data-k="dim-h">${dimLine([x, y], [x, y + bh], [-1, 0], 20, heightLabel(d))}</g>`);
  }
  parts.push('</svg>');
  return parts.join('');
}

/** Sacoșa banană: mânerul decupat cu întăritură, sudurile laterale, pliul de fund. */
function bananaSvg(d, base, ann) {
  let uid = uidOf(d),
    edge = tone(base, -30, 10, 4),
    foldC = isDark(base) ? '#B9BDC4' : tone(base, -24),
    [x, y, bw, bh] = flatBox(d.latime, d.lungime && d.lungime + (d.pliuFund || 0), 36),
    cut = handleCut(d, x, y, bw, bh, edge),
    parts = [svgOpen()];
  parts.push(
    `<g data-k="body"><rect x="${f1(x)}" y="${f1(y)}" width="${f1(bw)}" height="${f1(bh)}" rx="9" fill="${base}" stroke="${edge}" stroke-width="2.2"/></g>`,
    `<g data-k="seal">${weldH(x + 6, x + bw - 6, y + 7, edge)}</g>`,
    cut.svg,
  );
  if (d.lungime)
    parts.push(
      `<g data-k="seal-l">${weldV(x + 6, y + 14, y + bh - 7, edge)}${weldV(x + bw - 9, y + 14, y + bh - 7, edge)}</g>`,
    );
  parts.push(bottomFold(d, x, y, bw, bh, foldC, ann));
  if (ann) {
    if (d.nrCulori)
      parts.push(
        printOverlay(x + bw / 2, y + bh * 0.55, logoWpx(bw, d.latime, bh * 0.42), d.nrCulori, uid, d.culoare),
      );
    if (d.grosime) parts.push(thickSide(x + bw, y + bh * 0.3, d.grosime));
    parts.push(`<g data-k="dim-w">${dimLine([x, y], [x + bw, y], [0, -1], 14, widthLabel(d))}</g>`);
    if (d.lungime)
      parts.push(`<g data-k="dim-h">${dimLine([x, y], [x, y + bh], [-1, 0], 20, heightLabel(d))}</g>`);
    if (d.decupajL && d.decupajA)
      parts.push(
        caption(
          'Mâner decupat: ' + drawingNumber(d.decupajL) + ' × ' + drawingNumber(d.decupajA) + ' mm',
          Math.min(y + bh + 22, H - 10),
        ),
      );
  }
  parts.push('</svg>');
  return parts.join('');
}

/** Plicul de curier: clapa (neagră, cu bandă adezivă albă) deasupra corpului. */
function plicSvg(d, base, ann) {
  let uid = uidOf(d),
    edge = tone(base, -30, 10, 4),
    flapFill = COLOR_FILLS[d.culoareInt] || COLOR_FILLS.negru,
    flapEdge = tone(flapFill, -22, 6),
    [x, y, bw, bh] = flatBox(d.latime, d.lungime && d.lungime + (d.clapeta || 0), 50),
    flap =
      d.clapeta && d.lungime
        ? clamp((bh * d.clapeta) / (d.lungime + d.clapeta), 18, bh * 0.35)
        : Math.min(bh * 0.24, 52),
    band = Math.min(flap * 0.42, 16),
    by = y + 4,
    nt = Math.max(6, Math.floor(bw / 34)),
    parts = [svgOpen()];
  parts.push(
    `<g data-k="body"><rect x="${f1(x)}" y="${f1(y + flap)}" width="${f1(bw)}" height="${f1(bh - flap)}" fill="${base}" stroke="${edge}" stroke-width="2.2"/></g>`,
    `<g data-k="flap"><rect x="${f1(x)}" y="${f1(y)}" width="${f1(bw)}" height="${f1(flap)}" fill="${flapFill}" stroke="${flapEdge}" stroke-width="2"/>`,
    `<rect x="${f1(x + 3)}" y="${f1(by)}" width="${f1(bw - 6)}" height="${f1(band)}" rx="3" fill="#FFFFFF" stroke="#C9CCD1" stroke-width="0.9"/>`,
  );
  for (let i = 0; i < nt; i++) {
    let tx = x + 8 + (i * (bw - 16)) / nt;
    parts.push(
      `<line x1="${f0(tx)}" y1="${f1(by + band - 2)}" x2="${f0(tx + 7)}" y2="${f1(by + 2)}" stroke="#DDE0E4" stroke-width="1.1"/>`,
    );
  }
  parts.push(
    `<text x="${f0(x + bw / 2)}" y="${f0(by + band / 2 + 3.5)}" text-anchor="middle" font-family="Arial" font-size="9.5" fill="${INK}" ${halo()}>bandă adezivă</text>`,
    `<line x1="${f1(x)}" y1="${f1(y + flap)}" x2="${f1(x + bw)}" y2="${f1(y + flap)}" stroke="${flapEdge}" stroke-width="1.3" stroke-dasharray="6 5"/></g>`,
    `<path d="M${f0(x + bw * 0.82)} ${f0(y + 5)} q26 ${f0(flap * 0.9)} 2 ${f0(flap + 24)}" stroke="${GREY}" stroke-width="1.5" fill="none"/>` +
      `<path d="M${f0(x + bw * 0.82 + 2)} ${f0(y + flap + 30)} l-3 -8.5 8.5 2 z" fill="${GREY}"/>`,
  );
  if (ann) {
    if (d.clapeta)
      parts.push(
        `<g data-k="dim-clapeta">${dimLine([x + bw, y], [x + bw, y + flap], [1, 0], 22, drawingNumber(d.clapeta) + ' mm', 'clapă', FS_S)}</g>`,
      );
    if (d.nrCulori)
      parts.push(
        printOverlay(
          x + bw / 2,
          y + flap + (bh - flap) * 0.44,
          logoWpx(bw, d.latime, (bh - flap) * 0.5),
          d.nrCulori,
          uid,
          d.culoare,
        ),
      );
    if (d.grosime) parts.push(thickSide(x + bw, y + flap + (bh - flap) * 0.62, d.grosime));
    parts.push(`<g data-k="dim-w">${dimLine([x, y + bh], [x + bw, y + bh], [0, 1], 18, widthLabel(d))}</g>`);
    if (d.lungime)
      parts.push(`<g data-k="dim-h">${dimLine([x, y + flap], [x, y + bh], [-1, 0], 20, heightLabel(d))}</g>`);
  }
  parts.push('</svg>');
  return parts.join('');
}

var FORM_LABELS = {
  film: 'Film (plană)',
  pantalon: 'Pantalon (tubulară)',
  semi_pantalon: 'SemiPantalon (semitubulară)',
  pantalon_pliat: 'Pantalon Pliat (pliată)',
};

function glyph(kind, cx, cy, w = 54) {
  let h = 14,
    x1 = cx - w / 2,
    x2 = cx + w / 2,
    s = `stroke="${INK}" stroke-width="2.2" fill="none" stroke-linecap="round"`;
  if (kind === 'film') return `<line x1="${f0(x1)}" y1="${f0(cy)}" x2="${f0(x2)}" y2="${f0(cy)}" ${s}/>`;
  if (kind === 'pantalon')
    return `<rect x="${f0(x1)}" y="${f0(cy - h / 2)}" width="${f0(w)}" height="${f0(h)}" rx="${f0(h / 2)}" ${s}/>`;
  if (kind === 'semi_pantalon')
    return (
      `<path d="M${f0(x2)} ${f0(cy - h / 2)} H${f0(x1 + h / 2)} a${f0(h / 2)} ${f0(h / 2)} 0 0 0 0 ${f0(h)} H${f0(x2)}" ${s}/>` +
      `<path d="M${f0(x2 - 7)} ${f0(cy - h / 2)} l9 -5 M${f0(x2 - 7)} ${f0(cy + h / 2)} l9 5" ${s}/>`
    );
  if (kind === 'pantalon_pliat') {
    let t = 11;
    return (
      `<path d="M${f0(x1)} ${f0(cy - h / 2)} H${f0(x2)} M${f0(x1)} ${f0(cy + h / 2)} H${f0(x2)}" ${s}/>` +
      `<path d="M${f0(x1)} ${f0(cy - h / 2)} l${t} ${f0(h / 2)} l-${t} ${f0(h / 2)}" ${s}/>` +
      `<path d="M${f0(x2)} ${f0(cy - h / 2)} l-${t} ${f0(h / 2)} l${t} ${f0(h / 2)}" ${s}/>`
    );
  }
  return '';
}

/** Folia: rola cilindrică (vedere ¾) și folia desfășurată, cu profilul capătului după structură. */
function folieSvg(d, base, ann) {
  let uid = uidOf(d),
    edge = tone(base, -32, 8, 4),
    dark = base === COLOR_FILLS.negru,
    forma = ann ? d.forma : '',
    parts = [svgOpen()];
  parts.push(
    `<defs><linearGradient id="cyl${uid}" x1="0" y1="0" x2="0" y2="1">` +
      `<stop offset="0" stop-color="${tone(base, -7)}"/><stop offset="0.16" stop-color="${tone(base, 16, -4)}"/>` +
      `<stop offset="0.34" stop-color="${tone(base, 7)}"/><stop offset="0.62" stop-color="${base}"/>` +
      `<stop offset="0.87" stop-color="${tone(base, -17, 6)}"/><stop offset="1" stop-color="${tone(base, -8)}"/></linearGradient>` +
      `<linearGradient id="web${uid}" x1="0" y1="0" x2="0.35" y2="1"><stop offset="0" stop-color="${tone(base, 6)}"/>` +
      `<stop offset="1" stop-color="${tone(base, -4)}"/></linearGradient></defs>`,
  );
  let rx0 = 122,
    ry0 = 108,
    rl = 196,
    rv = 62,
    rh = 23,
    face = tone(base, 12, -5);
  parts.push(
    '<g data-k="roll">' +
      `<path d="M${rx0} ${ry0 - rv} h${rl} a${rh} ${rv} 0 0 1 0 ${2 * rv} h-${rl} z" fill="url(#cyl${uid})" stroke="${edge}" stroke-width="2"/>` +
      `<rect x="${rx0 + 10}" y="${ry0 - rv + 9}" width="${rl - 14}" height="${f0(rv * 0.14)}" rx="${f0(rv * 0.07)}" fill="#fff" opacity="${dark ? 0.28 : 0.42}"/>` +
      `<ellipse cx="${rx0}" cy="${ry0}" rx="${rh}" ry="${rv}" fill="${face}" stroke="${edge}" stroke-width="2"/>` +
      [0.82, 0.6]
        .map(
          (rr) =>
            `<ellipse cx="${rx0}" cy="${ry0}" rx="${f1(rh * rr)}" ry="${f1(rv * rr)}" fill="none" stroke="${tone(face, -14)}" stroke-width="0.8" opacity="0.5"/>`,
        )
        .join('') +
      `<ellipse cx="${rx0}" cy="${ry0}" rx="${f1(rh * 0.36)}" ry="${f1(rv * 0.36)}" fill="#C9A227" opacity="0.85" stroke="${edge}" stroke-width="1.3"/>` +
      `<ellipse cx="${rx0}" cy="${ry0}" rx="${f1(rh * 0.2)}" ry="${f1(rv * 0.2)}" fill="#3A3E45"/>` +
      `<path d="M${rx0 + rl + 34} ${ry0 - 38} a44 44 0 0 1 12 56" stroke="${GREY}" stroke-width="1.8" fill="none"/>` +
      `<path d="M${rx0 + rl + 48} ${ry0 + 22} l-2.5 -10.5 10 4 z" fill="${GREY}"/></g>`,
  );
  let ax = rx0,
    ay = ry0 + rv,
    bx = ax + rl,
    dx = ax + 122,
    ey = ay + 150,
    cx = bx + 122;
  parts.push(
    `<g data-k="web"><path d="M${ax} ${ay} L${bx} ${ay} L${cx} ${ey} L${dx} ${ey} Z" fill="url(#web${uid})" fill-opacity="0.82" stroke="${edge}" stroke-width="2" stroke-linejoin="round"/></g>`,
  );
  let ins = 0;
  if (d.pliuFolie && d.forma === 'pantalon_pliat') {
    ins = clamp(d.pliuFolie / d.latime, 0.05, 0.3) * rl;
    let fc = dark ? '#E4E6EA' : tone(base, -24);
    parts.push(
      '<g data-k="fold-folie">' +
        [
          [ax + ins, dx + ins],
          [bx - ins, cx - ins],
        ]
          .map(
            ([t, b]) =>
              `<line x1="${f0(t)}" y1="${ay}" x2="${f0(b)}" y2="${ey}" stroke="${fc}" stroke-width="1.5" stroke-dasharray="7 6"/>`,
          )
          .join('') +
        '</g>',
    );
  }
  let h = 13,
    sst = `stroke="${INK}" stroke-width="2.2" fill="#fff" stroke-linecap="round"`,
    line = `stroke="${INK}" stroke-width="2.2" fill="none" stroke-linecap="round"`;
  if (forma) {
    parts.push('<g data-k="profil">');
    if (forma === 'pantalon')
      parts.push(
        `<rect x="${f0(dx)}" y="${f0(ey - h / 2)}" width="${rl}" height="${h}" rx="${h / 2}" ${sst}/>`,
      );
    else if (forma === 'semi_pantalon')
      parts.push(
        `<path d="M${f0(cx)} ${f0(ey - h / 2)} H${f0(dx + h / 2)} a${h / 2} ${h / 2} 0 0 0 0 ${h} H${f0(cx)}" ${sst}/>`,
        `<path d="M${f0(cx - 6)} ${f0(ey - h / 2)} l10 -6 M${f0(cx - 6)} ${f0(ey + h / 2)} l10 6" ${line}/>`,
      );
    else if (forma === 'pantalon_pliat') {
      let t = Math.max(ins, 12);
      parts.push(
        `<rect x="${f0(dx)}" y="${f0(ey - h / 2)}" width="${rl}" height="${h}" fill="#fff" stroke="none"/>`,
        `<path d="M${f0(dx)} ${f0(ey - h / 2)} H${f0(cx)} M${f0(dx)} ${f0(ey + h / 2)} H${f0(cx)}" ${line}/>`,
        `<path d="M${f0(dx)} ${f0(ey - h / 2)} l${f0(t)} ${h / 2} l-${f0(t)} ${h / 2}" ${line}/>`,
        `<path d="M${f0(cx)} ${f0(ey - h / 2)} l-${f0(t)} ${h / 2} l${f0(t)} ${h / 2}" ${line}/>`,
      );
    }
    let gx = W - 118;
    parts.push(
      '</g><g data-k="glyph">' +
        `<text x="${gx}" y="66" text-anchor="middle" font-size="${FS_S}" fill="${GREY}">secțiune</text>` +
        glyph(forma, gx, 88) +
        `<text x="${gx}" y="118" text-anchor="middle" font-size="${FS}" font-weight="700" fill="${INK}">${esc(FORM_LABELS[forma] || '')}</text></g>`,
    );
  }
  if (!ann) return parts.join('') + '</svg>';
  let yOff = 34;
  if (d.pliuFolie && d.forma === 'pantalon_pliat' && ins) {
    parts.push(
      '<g data-k="dim-pliu">' +
        dimLine([dx, ey], [dx + ins, ey], [0, 1], 26, drawingNumber(d.pliuFolie) + ' mm', null, FS_S) +
        dimLine([cx - ins, ey], [cx, ey], [0, 1], 26, drawingNumber(d.pliuFolie) + ' mm', null, FS_S) +
        `<text x="${f0((dx + cx) / 2)}" y="${f0(ey + 34)}" text-anchor="middle" font-size="${FS_S}" fill="${GREY}" font-family="Arial">pliuri: 2 × ${drawingNumber(d.pliuFolie)} mm</text></g>`,
    );
    yOff = 62;
  }
  parts.push(
    `<g data-k="dim-w">${dimLine([dx, ey], [cx, ey], [0, 1], yOff, drawingNumber(d.latime) + ' mm' + (d.forma && d.forma !== 'film' ? ' lățime' : ' desfășurat'))}</g>`,
  );
  if (d.grosime) parts.push(thickSide((bx + cx) / 2 + 2, (ay + ey) / 2 + 4, d.grosime));
  if (d.nrCulori)
    parts.push(
      printOverlay(
        (ax + bx + dx + cx) / 4 + 14,
        (ay + ey) / 2 - 10,
        logoWpx(rl, d.latime, 84),
        d.nrCulori,
        uid,
        d.culoare,
      ),
    );
  let roll = [d.rolaM && drawingNumber(d.rolaM) + ' m', d.rolaKg && drawingNumber(d.rolaKg) + ' kg']
    .filter(Boolean)
    .join(' · ');
  roll && parts.push(`<g data-k="rola">${caption('Rolă: ' + roll, 30, rx0 + rl / 2)}</g>`);
  parts.push('</svg>');
  return parts.join('');
}

/**
 * Desenul complet (SVG) sau '' dacă nu există încă lățimea. dims: latime, lungime, grosime (µm), pliu
 * (lateral, pe o parte), pliuFund, pliuFolie, clapeta, decupajL, decupajA, forma, culoare, culoareInt,
 * nrCulori, rolaM, rolaKg — valorile reale în mm.
 */
export function drawingSvg(template, dims, annotate = true) {
  let d = {
    latime: pos(dims.latime),
    lungime: pos(dims.lungime),
    grosime: pos(dims.grosime),
    pliu: pos(dims.pliu),
    pliuFund: pos(dims.pliuFund),
    pliuFolie: pos(dims.pliuFolie),
    clapeta: pos(dims.clapeta),
    decupajL: pos(dims.decupajL),
    decupajA: pos(dims.decupajA),
    nrCulori: pos(dims.nrCulori),
    rolaM: pos(dims.rolaM),
    rolaKg: pos(dims.rolaKg),
    forma: String(dims.forma || ''),
    culoare: String(dims.culoare || ''),
    culoareInt: String(dims.culoareInt || ''),
  };
  if (!d.latime) return '';
  if (d.pliu && d.pliu * 2 >= d.latime) d.pliu = null;
  let base = COLOR_FILLS[d.culoare] || SOFT;
  switch (template) {
    case 'folie':
      return folieSvg(d, base, annotate);
    case 'maieu':
      return maieuSvg(d, base, annotate);
    case 'banana':
      return bananaSvg(d, base, annotate);
    case 'plic':
      return plicSvg(d, base, annotate);
    case 'sac_snur':
      return sacSnurSvg(d, base, annotate);
    case 'rect':
      return d.pliu ? sacSvg(d, base, annotate) : sacSvg(d, base, annotate, true);
    default:
      return sacSvg(d, base, annotate);
  }
}

// ── ambalajele flexibile: configurația reperului → desenul ─────────────────────────────────────────────

var fold = (s) =>
  String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');

/** Culoarea produsului după materia primă (rețetă sau amestec): negru, alb, colorat, transparent… */
export function drawingColor(materialText) {
  let t = fold(materialText);
  if (/negru|black/.test(t)) return 'negru';
  if (/albastru|blue/.test(t)) return 'albastru';
  if (/verde|green/.test(t)) return 'verde';
  if (/galben|yellow/.test(t)) return 'galben';
  if (/\brosu\b|\bred\b/.test(t)) return 'rosu';
  if (/\bmov\b/.test(t)) return 'mov';
  if (/\bgri\b/.test(t)) return 'gri';
  if (/\balb\b|white/.test(t)) return 'alb';
  if (/color/.test(t)) return 'colorat';
  return 'transparent';
}

/** Șablonul de desen: folia și sacoșa maiou după geometrie; la saci / pungi, alegerea familiei sau automat. */
export function drawingTemplateFor(fam, cfg) {
  let g = fam?.geometry;
  if (g === 'film') return 'folie';
  if (g === 'tshirt') return 'maieu';
  if (BAG_TEMPLATES.has(fam?.drawing)) return fam.drawing;
  if (cfg.flapMm > 0) return 'plic';
  if (cfg.cutWidthMm > 0 && cfg.cutDepthMm > 0) return 'banana';
  if (cfg.sideGussetMm > 0 || ['sacks', 'garbage'].includes(fam?.id)) return 'sac';
  return 'rect';
}

/** Dimensiunile desenului din configurația reperului flexibil (aceleași câmpuri ca în calculul gramajului). */
export function flexDrawingDims(fam, cfg, materialText = '') {
  let template = drawingTemplateFor(fam, cfg),
    structure = cfg.structure || 'flat',
    film = template === 'folie';
  return {
    template,
    dims: {
      latime: cfg.widthMm,
      lungime: film ? null : cfg.lengthMm,
      grosime: cfg.thicknessUm,
      pliu: film || template === 'banana' || template === 'plic' ? null : cfg.sideGussetMm,
      pliuFund: film ? null : cfg.bottomGussetMm,
      pliuFolie: film && structure === 'tube' ? cfg.sideGussetMm : null,
      clapeta: film ? null : cfg.flapMm,
      decupajL: film ? null : cfg.cutWidthMm,
      decupajA: film ? null : cfg.cutDepthMm,
      forma: film
        ? structure === 'semitube'
          ? 'semi_pantalon'
          : structure === 'tube'
            ? cfg.sideGussetMm > 0
              ? 'pantalon_pliat'
              : 'pantalon'
            : 'film'
        : '',
      culoare: drawingColor(materialText),
      nrCulori: cfg.printed ? cfg.colors || 1 : null,
      rolaM: film ? cfg.rollLengthM : null,
      rolaKg: film ? cfg.rollKg : null,
    },
  };
}

export function flexDrawingSvg(fam, cfg, materialText = '', annotate = true) {
  // 2.22.0: produsul la kilogram nu are dimensiuni, deci nici desen tehnic.
  if (cfg?.perKg) return '';
  let { template, dims } = flexDrawingDims(fam, cfg, materialText);
  return drawingSvg(template, dims, annotate);
}

var n = (v, d = 0) =>
  new Intl.NumberFormat('ro-RO', { minimumFractionDigits: d, maximumFractionDigits: d }).format(v);
var mmText = (v) => drawingNumber(v) + ' mm';

/**
 * Specificațiile tehnice ale reperului, pentru fișa produsului: [eticheta, valoarea]. Doar câmpurile
 * completate. `info`: familyName, geometry, material, netGrams, rollKg, gramsPerMeter (opțional).
 */
export function flexSpecRows(fam, cfg, info = {}) {
  let rows = [],
    g = fam?.geometry,
    add = (k, v) => v != null && v !== '' && rows.push([k, v]);
  add('Tip produs', info.familyName || fam?.name);
  if (cfg.perKg) {
    // 2.22.0 · Produsul la kilogram: fără dimensiuni.
    add('Se vinde', 'la kilogram');
    add('Material', info.material || null);
    add('Imprimare', cfg.printed ? (cfg.colors > 1 ? cfg.colors + ' culori' : '1 culoare') : 'neimprimat');
    info.rollKg > 0 && add('Greutate rolă', n(info.rollKg, 2) + ' kg');
    return rows;
  }
  if (g === 'film') {
    let s = { flat: 'plană (1 strat)', semitube: 'semitub (2 straturi)', tube: 'tub (2 straturi)' }[
      cfg.structure || 'flat'
    ];
    add('Structură', s);
    add('Lățime', cfg.widthMm > 0 ? mmText(cfg.widthMm) : null);
    cfg.structure === 'tube' && cfg.sideGussetMm > 0 && add('Pliuri', '2 × ' + mmText(cfg.sideGussetMm));
  } else {
    add('Lățime (pliat)', cfg.widthMm > 0 ? mmText(cfg.widthMm) : null);
    cfg.sideGussetMm > 0 &&
      add(
        'Pliu lateral',
        '2 × ' + mmText(cfg.sideGussetMm) + ' · desfășurat ' + mmText(cfg.widthMm + 2 * cfg.sideGussetMm),
      );
    add('Lungime', cfg.lengthMm > 0 ? mmText(cfg.lengthMm) : null);
    cfg.bottomGussetMm > 0 && add('Pliu de fund', mmText(cfg.bottomGussetMm));
    cfg.flapMm > 0 && add('Clapă', mmText(cfg.flapMm));
    cfg.cutWidthMm > 0 &&
      cfg.cutDepthMm > 0 &&
      add(
        g === 'tshirt' ? 'Decupaj gură' : 'Decupaj mâner',
        drawingNumber(cfg.cutWidthMm) + ' × ' + mmText(cfg.cutDepthMm),
      );
  }
  add('Grosime', cfg.thicknessUm > 0 ? drawingNumber(cfg.thicknessUm) + ' µm (un strat)' : null);
  add('Material', info.material || null);
  add('Imprimare', cfg.printed ? (cfg.colors > 1 ? cfg.colors + ' culori' : '1 culoare') : 'neimprimat');
  if (info.netGrams > 0) {
    add('Gramaj', n(info.netGrams, 3) + ' g / buc');
    add('Bucăți la 1 kg', '≈ ' + n(1e3 / info.netGrams, 0));
  }
  info.gramsPerMeter > 0 && add('Greutate folie', n(info.gramsPerMeter, 2) + ' g / m');
  cfg.piecesPerSet > 0 && add('Set', n(cfg.piecesPerSet) + ' buc / set');
  cfg.piecesPerRoll > 0 && add('Rolă', n(cfg.piecesPerRoll) + ' buc / rolă');
  g === 'film' && cfg.rollLengthM > 0 && add('Lungime rolă', n(cfg.rollLengthM) + ' m');
  g === 'film' && info.rollKg > 0 && add('Greutate rolă', n(info.rollKg, 2) + ' kg');
  return rows;
}
