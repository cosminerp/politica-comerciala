import * as React from 'react';
import { toast } from 'sonner';
import { DownloadIcon, LaptopIcon, LoaderCircleIcon, UploadIcon } from '../icons';
import { Button } from '../components/ui/button-dialog';
import { FilePicker } from '../components/ui/form-controls';
import { apiRequest, formatNumber } from '../lib/format';
import {
  Checkbox,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/alert-checkbox-table';

// 2.24.0 · Exportul și importul unei ediții (politica comercială: produse, utilaje, cheltuieli, rețete, politici,
// transport), pentru lucru pe altă instalare — de exemplu pe calculator, fără internet — și înapoi în platforma online.
// Clienții, ofertele, achizițiile și conturile nu sunt în fișier și nu se modifică la import. Ediția importată intră în
// revizia de lucru (nesalvată): o verifici și apeși „Salvează modificările”, ca la orice modificare.

var AREAS = [
  ['products', 'Produse'],
  ['machines', 'Utilaje'],
  ['machineGroups', 'Familii de utilaje'],
  ['machineCategories', 'Categorii de utilaje'],
  ['preforms', 'Preforme'],
  ['suppliers', 'Furnizori de preforme'],
  ['preformOffers', 'Tarife ale furnizorilor'],
  ['caps', 'Capace de borcane'],
  ['purchaseOffers', 'Costuri de achiziție'],
  ['purchaseRules', 'Reguli de indexare'],
  ['materialIndices', 'Indici de materii prime'],
  ['counties', 'Județe'],
  ['localities', 'Localități'],
  ['segmentTiers', 'Încadrarea clienților'],
  ['quantityPolicies', 'Politici pe cantități'],
  ['flexSettings.families', 'Familii de ambalaje flexibile'],
  ['flexSettings.materials', 'Materii prime (flexibile, PE/PP, injecție)'],
  ['flexSettings.recipes', 'Rețete'],
];
var SETTINGS = [
  ['config', 'Cheltuieli și costuri generale'],
  ['expenseOverrides', 'Valori proprii ale secțiilor'],
  ['categories', 'Formule și adaosuri pe familii'],
  ['policyOverrides', 'Adaosuri pe județe'],
  ['closureSettings', 'Setările injecției (capace, mânere)'],
  ['transportPolicy', 'Transport'],
  ['packagingCatalog', 'Ambalarea flacoanelor și borcanelor'],
  ['retailAccessories', 'Accesorii pentru persoane fizice'],
  ['subcategories', 'Subcategorii'],
];
var CONFIG_NAMES = {
  fx: 'Cursul EUR',
  salary: 'Salariul lunar',
  meal: 'Bonul de masă',
  days: 'Zile lucrătoare',
  hours: 'Ore pe zi',
  electricity: 'Tariful energiei',
  productionOverhead: 'Indirecte de producție',
  indirect: 'Indirecte generale',
  profit: 'Profitul în formula de bază',
  vat: 'TVA',
  rounding: 'Zecimale',
  packagingTax: 'Taxa pe ambalaj',
  palletPrice: 'Prețul paletului',
  palletKg: 'Greutatea paletului',
  stretchGrams: 'Stretch pe palet',
  stretchPriceKg: 'Prețul stretchului',
  scrapPer1000: 'Rebuturi la 1.000 buc',
};

var get = (o, path) => path.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
var same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** Diferențele dintre revizia de lucru și ediția din fișier: pe liste (adăugate, modificate, șterse) și setări. */
export function editionDiff(cur, next) {
  let rows = [];
  for (let [path, label] of AREAS) {
    let a = get(cur, path) || [],
      b = get(next, path) || [];
    if (!Array.isArray(a) || !Array.isArray(b)) continue;
    let A = new Map(a.map((x) => [x?.id, x])),
      B = new Map(b.map((x) => [x?.id, x])),
      added = b.filter((x) => !A.has(x?.id)).length,
      removed = a.filter((x) => !B.has(x?.id)).length,
      changed = b.filter((x) => A.has(x?.id) && !same(A.get(x.id), x)).length;
    (a.length || b.length) &&
      rows.push({ path, label, cur: a.length, next: b.length, added, changed, removed });
  }
  let settings = SETTINGS.map(([path, label]) => {
    let a = get(cur, path) || {},
      b = get(next, path) || {},
      keys = [...new Set([...Object.keys(a), ...Object.keys(b)])],
      changed = keys.filter((k) => !same(a[k], b[k]));
    return { path, label, changed: changed.length, keys: changed };
  }).filter((x) => x.changed);
  // restul setărilor ediției (versiuni de catalog, alte opțiuni), într-un singur rând
  let known = new Set([...AREAS.map(([p]) => p.split('.')[0]), ...SETTINGS.map(([p]) => p)]),
    other = [...new Set([...Object.keys(cur || {}), ...Object.keys(next || {})])].filter(
      (k) => !known.has(k) && !same(cur?.[k], next?.[k]),
    );
  let fs = Object.keys({ ...(cur?.flexSettings || {}), ...(next?.flexSettings || {}) }).filter(
    (k) =>
      !['families', 'materials', 'recipes'].includes(k) &&
      !same(cur?.flexSettings?.[k], next?.flexSettings?.[k]),
  );
  fs.length &&
    settings.push({
      path: 'flexSettings',
      label: 'Ambalaje flexibile: cutie, paleți, Pallex',
      changed: fs.length,
      keys: fs,
    });
  other.length &&
    settings.push({ path: 'other', label: 'Alte setări ale ediției', changed: other.length, keys: other });
  let config = Object.keys({ ...(cur?.config || {}), ...(next?.config || {}) })
    .filter((k) => !same(cur?.config?.[k], next?.config?.[k]))
    .map((k) => ({ key: k, label: CONFIG_NAMES[k] || k, from: cur?.config?.[k], to: next?.config?.[k] }));
  let total =
    rows.reduce((s, r) => s + r.added + r.changed + r.removed, 0) +
    settings.reduce((s, x) => s + x.changed, 0);
  return { rows, settings, config, total };
}

var v = (x) => (x == null ? '—' : typeof x === 'number' ? formatNumber(x, x % 1 ? 4 : 0) : String(x));
var formatDateTime = (e) => (e ? new Date(e).toLocaleString('ro-RO') : '—');

export function EditionTransfer({
  dirty,
  editions,
  openEdition,
  workingId,
  state,
  viewingHistory,
  onImport,
}) {
  let [busy, setBusy] = React.useState(false),
    [error, setError] = React.useState(''),
    [pick, setPick] = React.useState(openEdition?.id || workingId || ''),
    [file, setFile] = React.useState(null),
    [check, setCheck] = React.useState(null),
    [confirm, setConfirm] = React.useState(false),
    [done, setDone] = React.useState(false),
    diff = React.useMemo(() => (file && state ? editionDiff(state, file.state) : null), [file, state]);
  React.useEffect(() => {
    openEdition?.id && setPick(openEdition.id);
  }, [openEdition?.id]);
  async function run(fn) {
    setBusy(true);
    setError('');
    try {
      await fn();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  function download() {
    return run(async () => {
      let r = await fetch('api/transfer/edition-export?id=' + encodeURIComponent(pick), {
        cache: 'no-store',
      });
      if (!r.ok) {
        let e = await r.json().catch(() => ({}));
        throw Error(e.error || 'Exportul ediției nu a reușit.');
      }
      let name =
          /filename="([^"]+)"/.exec(r.headers.get('Content-Disposition') || '')?.[1] ||
          'ELECTRIC-editia.electric-editie.json',
        url = URL.createObjectURL(await r.blob()),
        a = document.createElement('a');
      a.href = url;
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 6e4);
      toast.success('Fișierul ediției este pregătit pentru salvare.');
    });
  }
  function choose(f) {
    setFile(null);
    setCheck(null);
    setConfirm(false);
    setDone(false);
    return run(async () => {
      if (f.size > 52428800) throw Error('Fișierul depășește limita de 50 MB.');
      let parsed;
      try {
        parsed = JSON.parse(await f.text());
      } catch {
        throw Error('Selectează fișierul ediției (.electric-editie.json), generat la „Exportă ediția”.');
      }
      let r = await apiRequest('transfer/edition-check', { file: parsed });
      setCheck({ ...r, fileName: f.name });
      setFile(parsed);
    });
  }
  let can = !busy && !dirty && !viewingHistory && !!state;
  return (
    <section className="panel edition-transfer" data-edition-transfer>
      <div className="panel-title">
        <div>
          <h2>Ediția (politica) · lucru offline</h2>
          <p>
            Exporți o ediție — produse, utilaje, cheltuieli, rețete, politici, transport — și o imporți în
            altă instalare (pe calculator, fără internet) sau înapoi aici. Clienții, ofertele, achizițiile și
            conturile nu se modifică.
          </p>
        </div>
      </div>
      <div className="transfer-grid panel-pad">
        <div>
          <h3>
            <DownloadIcon size={18} />
            Exportă ediția
          </h3>
          <label className="field">
            <span>Ediția</span>
            <select
              className="native-choice"
              aria-label="Ediția de exportat"
              value={pick}
              onChange={(e) => setPick(e.target.value)}
            >
              {(editions || []).map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name}
                  {e.id === workingId
                    ? ' · în lucru'
                    : e.status === 'published'
                      ? ' · publicată'
                      : ' · ciornă'}
                </option>
              ))}
            </select>
          </label>
          <Button
            disabled={busy || !pick || (dirty && pick === workingId)}
            onClick={download}
            data-edition-export
          >
            <DownloadIcon size={16} />
            Exportă ediția
          </Button>
          <small>
            {dirty && pick === workingId
              ? 'Ai modificări nesalvate: salvează-le înainte de export.'
              : 'Fișier .electric-editie.json · se salvează unde alegi tu.'}
          </small>
        </div>
        <div>
          <h3>
            <UploadIcon size={18} />
            Importă o ediție în revizia de lucru
          </h3>
          <FilePicker
            id="edition-file"
            accept=".json,.electric-editie.json,application/json"
            disabled={!can}
            onFile={choose}
            label="Alege fișierul ediției"
          />
          <small>
            {viewingHistory
              ? 'Deschide revizia în lucru (sus, lista edițiilor) pentru import.'
              : dirty
                ? 'Ai modificări nesalvate: salvează-le sau renunță la ele înainte de import.'
                : 'Selectarea fișierului nu modifică nimic: întâi vezi diferențele.'}
          </small>
        </div>
      </div>
      {busy && (
        <p role="status" className="transfer-progress panel-pad">
          <LoaderCircleIcon className="spin" size={18} />
          Se verifică ediția…
        </p>
      )}
      {error && (
        <p className="error-banner" role="alert" data-edition-error>
          {error}
        </p>
      )}
      {done && (
        <p className="transfer-success panel-pad" role="status" data-edition-imported>
          Ediția a fost preluată în revizia de lucru. Verifică prețurile și apasă „Salvează modificările”.
        </p>
      )}
      {check && file && diff && (
        <div className="edition-preview" data-edition-preview>
          <p className="subtle-note panel-pad">
            <b>{check.edition?.name || 'Ediție'}</b>
            {' · exportată '}
            {formatDateTime(check.createdAt)}
            {' din '}
            {check.origin || 'altă instalare'}
            {' · versiunea '}
            {check.appVersion}
          </p>
          <Table className="stable-table">
            <TableHeader>
              <TableRow>
                <TableHead>Conținut</TableHead>
                <TableHead>Acum</TableHead>
                <TableHead>Din fișier</TableHead>
                <TableHead>Diferențe</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {diff.rows
                .filter((r) => r.added + r.changed + r.removed > 0)
                .map((r) => (
                  <TableRow key={r.path} data-diff-row={r.path}>
                    <TableCell>{r.label}</TableCell>
                    <TableCell>{r.cur}</TableCell>
                    <TableCell>
                      <b>{r.next}</b>
                    </TableCell>
                    <TableCell>
                      {r.added + r.changed + r.removed === 0 ? (
                        <small className="cell-small">la fel</small>
                      ) : (
                        [
                          r.added && r.added + ' noi',
                          r.changed && r.changed + ' modificate',
                          r.removed && r.removed + ' scoase',
                        ]
                          .filter(Boolean)
                          .join(' · ')
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              {diff.settings.map((x) => (
                <TableRow key={x.path} data-diff-row={x.path}>
                  <TableCell>{x.label}</TableCell>
                  <TableCell colSpan={2}>
                    <small className="cell-small">{x.keys.slice(0, 6).join(', ')}</small>
                  </TableCell>
                  <TableCell>
                    {x.changed + (x.changed === 1 ? ' valoare modificată' : ' valori modificate')}
                  </TableCell>
                </TableRow>
              ))}
              {diff.rows.some((r) => r.added + r.changed + r.removed === 0) && (
                <TableRow>
                  <TableCell colSpan={4}>
                    <small className="cell-small">
                      La fel:{' '}
                      {diff.rows
                        .filter((r) => r.added + r.changed + r.removed === 0)
                        .map((r) => r.label.toLowerCase())
                        .join(', ')}
                    </small>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
          {diff.config.length > 0 && (
            <ul className="transfer-notes panel-pad" data-diff-config>
              {diff.config.slice(0, 20).map((c) => (
                <li key={c.key}>
                  {c.label}: {v(c.from)} → <b>{v(c.to)}</b>
                </li>
              ))}
            </ul>
          )}
          <div className="panel-pad">
            {diff.total === 0 ? (
              <p className="subtle-note">Ediția din fișier este la fel cu revizia de lucru.</p>
            ) : (
              <>
                <label className="transfer-confirm">
                  <Checkbox
                    checked={confirm}
                    disabled={!can}
                    onCheckedChange={(e) => setConfirm(e === true)}
                  />
                  Am verificat diferențele și preiau ediția din fișier în revizia de lucru.
                </label>
                <div className="row-actions">
                  <Button
                    disabled={!can || !confirm}
                    data-edition-apply
                    onClick={() => {
                      onImport(file.state);
                      setDone(true);
                      setFile(null);
                      setCheck(null);
                      setConfirm(false);
                      toast.success('Ediția a fost preluată. Verifică și apasă „Salvează modificările”.');
                    }}
                  >
                    <UploadIcon size={16} />
                    Preia în revizia de lucru
                  </Button>
                  <Button variant="ghost" disabled={busy} onClick={() => (setFile(null), setCheck(null))}>
                    Renunță
                  </Button>
                </div>
                <p className="subtle-note">
                  Nimic nu se salvează până nu apeși „Salvează modificările”; „Renunță” (sus) revine la
                  revizia salvată. Salvarea face o revizie nouă: cea de acum rămâne în istoric.
                </p>
              </>
            )}
          </div>
        </div>
      )}
      <details className="offline-guide panel-pad" data-offline-guide>
        <summary>
          <LaptopIcon size={16} />
          Cum lucrez pe laptop, fără internet
        </summary>
        <ol>
          <li>
            Pe laptop rulează toată platforma (pachetul „ELECTRIC laptop”, fără internet și fără instalări): o
            pornești din iconița „ELECTRIC (laptop)”.
          </li>
          <li>
            Înainte de plecare: aici „Exportă copia completă”; pe laptop „Importă copia completă”. Pe laptop
            te autentifici cu același utilizator și aceeași parolă.
          </li>
          <li>Lucrezi pe laptop ca aici: ediții, oferte, clienți, achiziții, documente.</li>
          <li>
            La întoarcere: pe laptop „Exportă copia completă”; aici „Importă copia completă” (înlocuiește tot;
            înainte se face automat o copie de siguranță).
          </li>
          <li>
            Doar politica (fără oferte, clienți sau fișiere) se poate muta și cu „Exportă ediția” / „Importă o
            ediție”, de mai sus.
          </li>
        </ol>
      </details>
    </section>
  );
}
