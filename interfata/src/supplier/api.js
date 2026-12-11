// Apeluri către /api/furnizor/... (portalul stă în /furnizor, API-ul un nivel mai sus).
export class SupplierError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

export async function supplierApi(path, body) {
  let r;
  try {
    r = await fetch('../api/furnizor/' + path, {
      method: body === undefined ? 'GET' : 'POST',
      credentials: 'same-origin',
      headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new SupplierError(
      'Nu ne putem conecta. Verificați conexiunea la internet și încercați din nou.',
      0,
    );
  }
  let data = null;
  try {
    data = await r.json();
  } catch {}
  if (!r.ok) throw new SupplierError(data?.error || 'Operațiunea nu a reușit. Încercați din nou.', r.status);
  return data;
}

export var orderPdfUrl = (o, download = false) =>
  '../api/furnizor/' +
  (o.token ? 'link/' + o.token : 'order/' + encodeURIComponent(o.id)) +
  '/pdf' +
  (download ? '?download=1' : '');

export var fileUrl = (id) => '../api/furnizor/file/' + encodeURIComponent(id);

/** Număr scris în format românesc („1.234,5” sau „1,5”); punctul singur este separator zecimal. */
export function parseNum(v) {
  if (v === '' || v == null) return null;
  let s = String(v).replace(/[\s ]/g, '');
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  let n = Number(s);
  return Number.isFinite(n) ? n : NaN;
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
