import * as React from 'react';
import { toast } from 'sonner';
import { apiRequest } from '../../lib/format';

// Documentația produselor (2.20.0): apeluri, contextul modulului, încărcarea fișierelor și textul bogat al șabloanelor
// (un singur font, aceeași mărime; îngroșat doar prin **…**; câmpurile automate {{…}} apar ca etichete colorate).

export var docApi = (path, body) => apiRequest('ppwr/' + path, body);

export var DocsContext = React.createContext(null);
export var useDocs = () => React.useContext(DocsContext);

export function useDocLoad(path, deps = []) {
  let [data, setData] = React.useState(null),
    [error, setError] = React.useState(''),
    seq = React.useRef(0),
    load = React.useCallback(async () => {
      if (!path) return null;
      let n = ++seq.current;
      try {
        let d = await docApi(path);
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

export var fileUrl = (id, download = false) =>
  'api/ppwr/file/' + encodeURIComponent(id) + (download ? '?download=1' : '');

export function pdfUrl({ productId, type, clientId, rev, download }) {
  let q = new URLSearchParams({ productId, type });
  clientId && q.set('clientId', clientId);
  rev && q.set('rev', rev);
  download && q.set('download', '1');
  return 'api/ppwr/pdf?' + q.toString();
}

/** Încărcarea pe bucăți de 3 MB (PDF până la 30 MB, imagini JPG / PNG). */
export async function uploadFile(file, purpose) {
  if (file.size > 30 * 1024 * 1024) throw new Error('Fișierul depășește 30 MB.');
  let chunk = 3 * 1024 * 1024,
    total = Math.max(1, Math.ceil(file.size / chunk)),
    uploadId = null;
  for (let i = 0; i < total; i++) {
    let part = file.slice(i * chunk, Math.min(file.size, (i + 1) * chunk)),
      data = await new Promise((res, rej) => {
        let fr = new FileReader();
        fr.onload = () => res(String(fr.result).split(',')[1] || '');
        fr.onerror = () => rej(new Error('Fișierul nu a putut fi citit.'));
        fr.readAsDataURL(part);
      }),
      r = await docApi('file', {
        name: file.name,
        size: file.size,
        total,
        index: i,
        uploadId,
        data,
        purpose,
      });
    if (r.done) return r.file;
    uploadId = r.uploadId;
  }
  throw new Error('Încărcarea nu s-a terminat.');
}

export async function run(fn, ok) {
  try {
    let r = await fn();
    ok && toast.success(typeof ok === 'function' ? ok(r) : ok);
    return r ?? true;
  } catch (e) {
    toast.error(e.message);
    return null;
  }
}

export var LANG = { ro: 'RO', en: 'EN' };
export var KIND_LABEL = { ppwr: 'Dosar PPWR', presentation: 'Fișe de prezentare' };
export var REV_KIND = {
  product: 'pe produs',
  client: 'pe client',
  general: 'generală',
  rebase: 'preluată din revizia de bază',
  reports: 'rapoarte actualizate',
};

/** Câmpurile automate disponibile într-o categorie, grupate (pentru paleta editorului). */
export function placeholderGroups(cat, boot) {
  let fields = cat.fields
      .filter((f) => f.type !== 'image' && f.key !== 'docName')
      .map((f) => [f.key, f.label + (f.unit ? ' (' + f.unit + ')' : '')]),
    codes = cat.types.map((t) => ['code' + t[0].toUpperCase() + t.slice(1), 'Cod ' + cat.typeInfo[t].short]),
    groups = [
      { title: 'Produs', items: [['name', 'Denumirea produsului'], ...codes, ...fields] },
      {
        title: 'Document',
        items: [
          ['rev', 'Revizia'],
          ['date', 'Data emiterii'],
          ['clientName', 'Clientul (variantă)'],
        ],
      },
      {
        title: 'Firma',
        items: [
          ['companyName', 'Numele firmei'],
          ['companyAddress', 'Adresa'],
          ['companyCountry', 'Țara'],
          ['companyCui', 'Cod fiscal'],
          ['contact', 'Contact'],
          ['signerName', 'Semnatarul declarației'],
          ['signerFunction', 'Funcția semnatarului'],
          ['place', 'Locul emiterii'],
        ],
      },
    ];
  if (cat.kind === 'ppwr') {
    groups[0].items.push(
      ['materialBase', 'Material de bază'],
      ['materialCode', 'Cod material'],
      ['recycled', 'Total reciclat (%)'],
      ['rawSource', 'Sursa materiei prime'],
    );
    cat.fields.some((f) => f.key === 'palletWeight') &&
      groups[0].items.push(['palletWeightText', 'Greutate palet (text: „550 kg” sau „se stabilește la comandă”)']);
    groups.push({
      title: 'Rapoarte de încercări',
      items: Object.entries(boot.kinds).map(([k, l]) => ['report:' + k, 'Raport · ' + l]),
    });
  }
  return groups;
}

export function placeholderLabel(key, cat, boot) {
  if (key.startsWith('chk:')) return 'Bifă ' + key.slice(4);
  for (let g of placeholderGroups(cat, boot)) for (let [k, l] of g.items) if (k === key) return l;
  return key;
}

/** Textul șablonului în bucăți: [{t:'text'|'ph', v, bold}] (îngroșat prin **…**, câmpuri {{…}}). */
export function parseRich(text) {
  let out = [];
  String(text || '')
    .split('**')
    .forEach((seg, i) => {
      if (!seg) return;
      let bold = i % 2 === 1,
        re = /\{\{([^}]+)\}\}/g,
        last = 0,
        m;
      while ((m = re.exec(seg))) {
        m.index > last && out.push({ t: 'text', v: seg.slice(last, m.index), bold });
        out.push({ t: 'ph', v: m[1].trim(), bold });
        last = m.index + m[0].length;
      }
      last < seg.length && out.push({ t: 'text', v: seg.slice(last), bold });
    });
  return out;
}

/** Valoarea unui câmp automat (bifele ☑ / ☐ din valorile brute). */
export function phValue(key, values) {
  if (key.startsWith('chk:')) {
    let e = key.slice(4);
    if (e === 'yes') return '☑';
    if (e === 'no') return '☐';
    let [f, v] = e.split('=');
    return String(values?.['_' + f] ?? '') === v ? '☑' : '☐';
  }
  let v = values?.[key];
  return v == null || v === '' ? '…' : String(v);
}

/** Textul afișat în pagină: câmpurile automate evidențiate (ca într-un document de semnat), îngroșatul ca în PDF. */
export function Rich({ text, values, plain = false }) {
  return parseRich(text).map((p, i) => {
    let body =
      p.t === 'ph' ? (
        plain ? (
          phValue(p.v, values)
        ) : (
          <span key={i} className="dk-field" title={'Câmp automat: ' + p.v}>
            {phValue(p.v, values)}
          </span>
        )
      ) : (
        p.v
      );
    return p.bold ? <b key={i}>{body}</b> : <React.Fragment key={i}>{body}</React.Fragment>;
  });
}

/** Textul simplu (fără marcaje), pentru titluri de liste. */
export function plainText(text, values) {
  return parseRich(text)
    .map((p) => (p.t === 'ph' ? phValue(p.v, values) : p.v))
    .join('');
}

export function newBlockId() {
  return 'x-' + Math.random().toString(36).slice(2, 10);
}
