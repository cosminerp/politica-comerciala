var cache = new Map();
function nf(d) {
  let k = d;
  cache.has(k) ||
    cache.set(k, new Intl.NumberFormat('ro-RO', { minimumFractionDigits: d, maximumFractionDigits: d }));
  return cache.get(k);
}
export var num = (v, d = 0) => (v == null || !Number.isFinite(+v) ? '—' : nf(d).format(+v));
export var qty = (v, unit) => num(v, unit === 'kg' && v % 1 ? 2 : 0);
export var lei = (v, d = 2) => num(v, d) + ' lei';
export var date = (iso) =>
  iso ? new Date(iso).toLocaleDateString('ro-RO', { day: '2-digit', month: 'long', year: 'numeric' }) : '—';
export var shortDate = (iso) =>
  iso
    ? new Date(iso).toLocaleDateString('ro-RO', { day: '2-digit', month: '2-digit', year: 'numeric' })
    : '—';
export function pct(a, b) {
  if (!(a > 0) || !(b > 0)) return null;
  return ((b - a) / a) * 100;
}
export var fold = (s) =>
  String(s || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
