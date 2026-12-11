// Încărcarea fișierelor pe bucăți de 3 MB (grafică, BAT, documente de până la 60 MB), comună platformei și portalului furnizorilor.
// send(body) trimite o bucată și întoarce răspunsul serverului ({ done, uploadId, … }).

export var CHUNK = 3 * 1024 * 1024;
export var MAX_FILE = 60 * 1024 * 1024;
export var FILE_ACCEPT =
  '.pdf,.ai,.eps,.cdr,.psd,.tif,.tiff,.svg,.png,.jpg,.jpeg,.webp,.gif,.doc,.docx,.xls,.xlsx,.csv,.txt,.zip,.rar,.7z';
export var ART_ACCEPT = '.pdf,.ai,.eps,.cdr,.psd,.tif,.tiff,.svg,.png,.jpg,.jpeg,.zip,.rar,.7z';

function base64(blob) {
  return new Promise((resolve, reject) => {
    let fr = new FileReader();
    fr.onload = () => resolve(String(fr.result).split(',')[1] || '');
    fr.onerror = () => reject(new Error('Fișierul nu a putut fi citit.'));
    fr.readAsDataURL(blob);
  });
}

export async function uploadFile(file, meta, send, onProgress) {
  if (!file.size) throw new Error('Fișierul „' + file.name + '” este gol.');
  if (file.size > MAX_FILE) throw new Error('Fișierul depășește 60 MB.');
  let total = Math.max(1, Math.ceil(file.size / CHUNK)),
    uploadId = null,
    r = null;
  for (let i = 0; i < total; i++) {
    let data = await base64(file.slice(i * CHUNK, (i + 1) * CHUNK));
    r = await send({ ...meta, name: file.name, size: file.size, total, index: i, uploadId, data });
    uploadId = (r && r.uploadId) || uploadId;
    onProgress && onProgress((i + 1) / total);
  }
  return r;
}

export var sizeText = (n) =>
  n >= 1024 * 1024
    ? (n / 1024 / 1024).toFixed(1).replace('.', ',') + ' MB'
    : Math.max(1, Math.round(n / 1024)) + ' KB';
