// Apeluri către /api/portal/... (portalul stă în /client, API-ul un nivel mai sus).
export class PortalError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

export async function portalApi(path, body) {
  let r;
  try {
    r = await fetch('../api/portal/' + path, {
      method: body === undefined ? 'GET' : 'POST',
      credentials: 'same-origin',
      headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new PortalError('Nu ne putem conecta. Verificați conexiunea la internet și încercați din nou.', 0);
  }
  let data = null;
  try {
    data = await r.json();
  } catch {}
  if (!r.ok) throw new PortalError(data?.error || 'Operațiunea nu a reușit. Încercați din nou.', r.status);
  return data;
}

export var offerPdfUrl = (id, download = false) =>
  '../api/portal/offer/' + encodeURIComponent(id) + '/pdf' + (download ? '?download=1' : '');

export function uuid() {
  return crypto.randomUUID
    ? crypto.randomUUID()
    : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) =>
        (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16),
      );
}
