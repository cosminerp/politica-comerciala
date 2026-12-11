import * as React from 'react';
import { toast } from 'sonner';
import { apiRequest } from '../../lib/format';
import { Badge } from '../../components/record/Record';
import { ArrowLeftIcon, CheckIcon } from '../../icons';

// Achiziții: apeluri, formatare, contextul modulului (drepturi, liste pentru selecții) și piese comune.

export var achApi = (path, body) => apiRequest('ach/' + path, body);

var nfCache = new Map();
function nf(d, max = d) {
  let k = d + ':' + max;
  nfCache.has(k) ||
    nfCache.set(k, new Intl.NumberFormat('ro-RO', { minimumFractionDigits: d, maximumFractionDigits: max }));
  return nfCache.get(k);
}
/** Număr cu zecimale „curate” (fără zerouri inutile), ca pe documentele din modulul de achiziții. */
export var fmt = (v, d = 4) => (v == null || !Number.isFinite(+v) ? '—' : nf(0, d).format(+v));
export var money = (v, cur = '') =>
  v == null || !Number.isFinite(+v) ? '—' : nf(2).format(+v) + (cur ? ' ' + cur : '');
export var eur = (v, d = 4) => (v == null ? '—' : fmt(v, d) + ' €');
export var dateRo = (v) => {
  if (!v) return '—';
  let d = v.length <= 10 ? new Date(v + 'T00:00:00') : new Date(v);
  return d.toLocaleDateString('ro-RO', { day: '2-digit', month: '2-digit', year: 'numeric' });
};
export var dateTimeRo = (v) =>
  v
    ? new Date(v).toLocaleString('ro-RO', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—';
export var today = () => {
  let d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
};
export var fold = (s) =>
  String(s || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

/** Număr scris în format românesc („1.234,5” sau „1,5”); fără virgulă, punctul este separator zecimal. */
export function parseNum(v) {
  if (v === '' || v == null) return null;
  if (typeof v === 'number') return v;
  let s = String(v).replace(/[\s ]/g, '');
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  let n = Number(s);
  return Number.isFinite(n) ? n : NaN;
}
/** Valoarea pentru un câmp de formular: virgulă zecimală, fără separator de mii. */
export var numInput = (v, d = 6) => (v == null || !Number.isFinite(+v) ? '' : fmt(v, d).replace(/\./g, ''));

export var UNIT = {
  kg: 'kg',
  buc: 'buc',
  m: 'm',
  m2: 'm²',
  l: 'l',
  rola: 'rolă',
  set: 'set',
  palet: 'palet',
};
export var unitLabel = (u) => UNIT[u] || u || '';
/** Cantitățile în bucăți, role, seturi, paleți sunt numere întregi (punctul de mii se ignoră); kg, m, l au zecimale. */
export var qtyKind = (u) => (['buc', 'rola', 'set', 'palet'].includes(u) ? 'integer' : 'decimal');

export var STATUS_TONE = {
  ciorna: 'neutral',
  asteapta_aprobare: 'amber',
  respinsa: 'red',
  aprobata: 'blue',
  trimisa: 'blue',
  confirmata: 'green',
  receptie_partiala: 'amber',
  receptionata: 'green',
  inchisa: 'neutral',
  anulata: 'neutral',
};
export var STATUS_LABEL = {
  ciorna: 'Ciornă',
  asteapta_aprobare: 'În aprobare',
  respinsa: 'Respinsă',
  aprobata: 'Aprobată',
  trimisa: 'Trimisă',
  confirmata: 'Confirmată',
  receptie_partiala: 'Recepție parțială',
  receptionata: 'Recepționată',
  inchisa: 'Închisă',
  anulata: 'Anulată',
};

export function StatusBadge({ status, order }) {
  return (
    <span className="ach-status-badges">
      <Badge tone={STATUS_TONE[status] || 'neutral'}>{STATUS_LABEL[status] || status}</Badge>
      {order?.reapproval && <Badge tone="amber">reaprobare</Badge>}
      {order?.hasChanges && !['anulata', 'inchisa'].includes(status) && (
        <Badge tone="amber">modificări furnizor</Badge>
      )}
      {order?.late && <Badge tone="red">întârziată</Badge>}
    </span>
  );
}

/** Traseul comenzii (ca bara „Path” din Salesforce): unde este comanda acum. */
var PATH = [
  ['ciorna', 'Ciornă'],
  ['aprobare', 'Aprobare'],
  ['furnizor', 'La furnizor'],
  ['confirmata', 'Confirmată'],
  ['receptie', 'Recepție'],
  ['final', 'Finalizată'],
];
var STEP = {
  ciorna: 0,
  respinsa: 0,
  asteapta_aprobare: 1,
  aprobata: 2,
  trimisa: 2,
  confirmata: 3,
  receptie_partiala: 4,
  receptionata: 5,
  inchisa: 5,
};
export function OrderPath({ order }) {
  if (order.status === 'anulata')
    return (
      <div className="ach-path cancelled" aria-label="Traseul comenzii">
        <span className="current">Anulată</span>
      </div>
    );
  let at = order.reapproval ? 1 : (STEP[order.status] ?? 0);
  return (
    <ol className="ach-path" aria-label="Traseul comenzii">
      {PATH.map(([k, label], i) => (
        <li
          key={k}
          className={i < at ? 'done' : i === at ? 'current' : ''}
          aria-current={i === at ? 'step' : undefined}
        >
          {i < at && <CheckIcon size={13} />}
          <span>
            {i === 1 && order.reapproval
              ? 'Reaprobare'
              : i === 0 && order.status === 'respinsa'
                ? 'Respinsă'
                : label}
          </span>
        </li>
      ))}
    </ol>
  );
}

/** Contextul modulului: drepturile colegului, parametrii, listele pentru selecții și contoarele din meniu. */
export var AchContext = React.createContext(null);
export var useAch = () => React.useContext(AchContext);

export function useAchLoad(path, deps = []) {
  let [data, setData] = React.useState(null),
    [error, setError] = React.useState(''),
    seq = React.useRef(0),
    load = React.useCallback(async () => {
      if (!path) return null;
      let n = ++seq.current;
      try {
        let d = await achApi(path);
        n === seq.current && (setData(d), setError(''));
        return d;
      } catch (e) {
        n === seq.current && setError(e.message);
        return null;
      }
    }, [path]);
  React.useEffect(() => {
    setData(null);
    load();
  }, [load, ...deps]);
  return [data, load, error, setData];
}

/** Rulează o acțiune cu mesaj de succes / eroare; întoarce rezultatul (sau null la eroare). */
export async function act(fn, ok) {
  try {
    let r = await fn();
    ok && toast.success(typeof ok === 'function' ? ok(r) : ok);
    return r ?? true;
  } catch (e) {
    toast.error(e.message);
    return null;
  }
}

export function BackLink({ onClick, children }) {
  return (
    <button type="button" className="rec-back ach-back" onClick={onClick}>
      <ArrowLeftIcon size={16} />
      {children}
    </button>
  );
}

export function Loading() {
  return <div className="ach-loading" aria-busy="true" />;
}

export function ErrorBox({ error, onRetry }) {
  return (
    <div className="error-banner" role="alert">
      {error}
      {onRetry && (
        <button className="rec-btn neutral" onClick={onRetry}>
          Reîncearcă
        </button>
      )}
    </div>
  );
}

/** Indicatori (cifră + etichetă), opțional cu legătură spre lista filtrată. */
export function Kpi({ value, label, tone, onClick, hint }) {
  let Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      className={'ach-kpi' + (tone ? ' tone-' + tone : '')}
      onClick={onClick}
    >
      <b>{value}</b>
      <span>{label}</span>
      {hint && <small>{hint}</small>}
    </Tag>
  );
}

/** Coloane simple (valori pe luni). */
export function MonthBars({ months, unit = '€' }) {
  let entries = Object.entries(months || {}),
    max = Math.max(1, ...entries.map(([, v]) => v));
  return (
    <div className="ach-bars" role="img" aria-label="Valoarea comenzilor pe luni">
      {entries.map(([m, v]) => (
        <div key={m} className="ach-bar" title={m + ': ' + money(v, unit)}>
          <span className="ach-bar-val">{v ? fmt(v / 1000, 1) + 'k' : ''}</span>
          <i style={{ height: Math.max(2, (v / max) * 100) + '%' }} />
          <small>
            {new Date(m + '-01T00:00:00').toLocaleDateString('ro-RO', { month: 'short' }).replace('.', '')}
          </small>
        </div>
      ))}
    </div>
  );
}

/** Graficul evoluției prețului (EUR / unitate) pe furnizori, din istoricul prețurilor. */
export function PriceChart({ history, unit }) {
  let series = {};
  for (let h of history) if (h.normEurUnit != null) (series[h.supplierName] ??= []).push(h);
  let all = history.filter((h) => h.normEurUnit != null);
  if (all.length < 2) return <p className="muted">Istoricul are prea puține puncte pentru grafic.</p>;
  let t0 = new Date(all[0].at).getTime(),
    t1 = Math.max(t0 + 864e5, new Date(all[all.length - 1].at).getTime()),
    vals = all.map((h) => h.normEurUnit),
    lo = Math.min(...vals),
    hi = Math.max(...vals),
    pad = (hi - lo) * 0.15 || hi * 0.05 || 1,
    W = 640,
    H = 200,
    L = 52,
    B = 24,
    x = (t) => L + ((new Date(t).getTime() - t0) / (t1 - t0)) * (W - L - 12),
    y = (v) => 10 + (1 - (v - (lo - pad)) / (hi - lo + 2 * pad)) * (H - B - 10),
    colors = ['#c8241c', '#2f6fb5', '#1f8a83', '#7a5fb0', '#d07a22', '#2e8b57', '#5b6b7f'];
  return (
    <div className="ach-chart">
      <svg viewBox={'0 0 ' + W + ' ' + H} role="img" aria-label="Evoluția prețului în EUR pe unitate">
        {[0, 0.5, 1].map((f) => {
          let v = lo - pad + (hi - lo + 2 * pad) * f;
          return (
            <g key={f}>
              <line x1={L} x2={W - 8} y1={y(v)} y2={y(v)} className="grid" />
              <text x={L - 6} y={y(v) + 4} textAnchor="end">
                {fmt(v, 4)}
              </text>
            </g>
          );
        })}
        <text x={L} y={H - 6}>
          {dateRo(all[0].at)}
        </text>
        <text x={W - 8} y={H - 6} textAnchor="end">
          {dateRo(all[all.length - 1].at)}
        </text>
        {Object.entries(series).map(([name, pts], i) => (
          <g key={name} style={{ color: colors[i % colors.length] }}>
            <polyline
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              points={pts
                .flatMap((p, j) =>
                  j
                    ? [x(p.at) + ',' + y(pts[j - 1].normEurUnit), x(p.at) + ',' + y(p.normEurUnit)]
                    : [x(p.at) + ',' + y(p.normEurUnit)],
                )
                .join(' ')}
            />
            {pts.map((p, j) => (
              <circle
                key={j}
                cx={x(p.at)}
                cy={y(p.normEurUnit)}
                r="3"
                fill="#fff"
                stroke="currentColor"
                strokeWidth="2"
              >
                <title>
                  {name + ' · ' + dateRo(p.at) + ' · ' + fmt(p.normEurUnit) + ' €/' + unitLabel(unit)}
                </title>
              </circle>
            ))}
          </g>
        ))}
      </svg>
      <div className="ach-legend">
        {Object.keys(series).map((n, i) => (
          <span key={n}>
            <i style={{ background: colors[i % colors.length] }} />
            {n}
          </span>
        ))}
        <small>EUR / {unitLabel(unit)}, la cursul din momentul fiecărui preț</small>
      </div>
    </div>
  );
}

/** Avertisment sub cantitatea minimă: are prioritate minimul din prețul furnizorului ales, altfel cel din fișa produsului. */
export function moqHint(p, qty, supplierMoq) {
  if (!p || !(qty > 0)) return null;
  let own = supplierMoq > 0,
    moq = own ? supplierMoq : p.moq;
  if (!(moq > 0 && qty < moq)) return null;
  let min = fmt(moq, 3) + ' ' + unitLabel(p.unit);
  return 'sub cantitatea minimă' + (own ? ' a furnizorului' : '') + ' (' + min + ')';
}

/** Indicații de ambalare: câte ambalaje / paleți înseamnă cantitatea și rotunjirea la ambalaj întreg. */
export function packHint(p, qty) {
  if (!p || !(qty > 0)) return null;
  let out = [];
  if (p.packQty > 0) {
    let n = qty / p.packQty;
    out.push(
      fmt(n, 2) +
        ' × ' +
        (p.packName || 'ambalaj') +
        (Math.abs(n - Math.round(n)) > 1e-6
          ? ' (întreg: ' + fmt(Math.ceil(n) * p.packQty, 3) + ' ' + unitLabel(p.unit) + ')'
          : ''),
    );
  }
  if (p.palletQty > 0) {
    let n = qty / p.palletQty;
    out.push(
      fmt(n, 2) +
        ' paleți' +
        (Math.abs(n - Math.round(n)) > 1e-6 ? ' (plin: ' + fmt(Math.ceil(n) * p.palletQty, 3) + ')' : ''),
    );
  }
  // Cantitatea minimă: separat, în moqHint (vizibilă și la comanda în ambalaje).
  return out.join(' · ') || null;
}

/** Fișier → base64 (fără prefixul data:), cu limita de 5 MB verificată înainte de trimitere. */
export function readFile(file) {
  return new Promise((resolve, reject) => {
    if (file.size > 5 * 1024 * 1024) return reject(new Error('Fișierul depășește 5 MB.'));
    let fr = new FileReader();
    fr.onload = () => resolve(String(fr.result).split(',')[1] || '');
    fr.onerror = () => reject(new Error('Fișierul nu a putut fi citit.'));
    fr.readAsDataURL(file);
  });
}

/** Tabel compact cu rânduri care deschid înregistrarea (pe telefon devine carduri). */
export function DataTable({
  columns,
  rows,
  onOpen,
  empty = 'Nimic de afișat.',
  rowKey = (r) => r.id,
  className = '',
}) {
  if (!rows.length) return <p className="muted ach-empty">{empty}</p>;
  return (
    <table className={'ach-table ' + className}>
      <thead>
        <tr>
          {columns.map((c) => (
            <th
              key={c.key}
              className={c.num ? 'num' : undefined}
              style={c.width ? { width: c.width } : undefined}
            >
              {c.label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr
            key={rowKey(r)}
            className={onOpen ? 'clickable' : undefined}
            onClick={
              onOpen ? (e) => !e.target.closest('a,button,input,select,label') && onOpen(r) : undefined
            }
          >
            {columns.map((c) => (
              <td key={c.key} className={c.num ? 'num' : undefined}>
                {c.render ? c.render(r) : r[c.key]}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** 2.20.1: ce vine automat din politica comercială (furnizori, preforme, materii prime, produse cumpărate, ambalaje). */
export function SyncNote({ what = 'produse' }) {
  let { boot, refreshBoot } = useAch(),
    s = boot.sync,
    [busy, setBusy] = React.useState(false);
  if (!s) return null;
  return (
    <p className="ach-sync-note" data-ach-sync>
      <span>
        {s.error ||
          'Legat de politica comercială: furnizorii de preforme, preformele, materiile prime (și masterbatch-ul), capacele, produsele cumpărate și ambalajele se preiau automat' +
            (s.linked ? ' (' + s.linked.suppliers + ' furnizori, ' + s.linked.products + ' ' + what + ')' : '') +
            (s.at ? ' · ' + dateTimeRo(s.at) : '') +
            '. Variantele (culoare, cod) se fac din fișa produsului.'}
      </span>
      {boot.me.can.edit && (
        <button
          type="button"
          className="ach-link"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            let r = await act(
              () => achApi('sync', {}),
              (r) =>
                'Sincronizat: ' +
                (r.last.suppliers + r.last.products + r.last.prices + r.last.updated
                  ? [
                      r.last.suppliers && r.last.suppliers + ' furnizori noi',
                      r.last.products && r.last.products + ' produse noi',
                      r.last.prices && r.last.prices + ' prețuri noi',
                      r.last.updated && r.last.updated + ' actualizări',
                    ]
                      .filter(Boolean)
                      .join(', ')
                  : 'nimic nou') +
                '.',
            );
            setBusy(false);
            r && refreshBoot();
          }}
        >
          Sincronizează acum
        </button>
      )}
    </p>
  );
}
