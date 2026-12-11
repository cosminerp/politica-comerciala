// ELECTRIC · laptop: serverul local al platformei (doar pe acest calculator, 127.0.0.1).
// Aceeași platformă ca pe server: paginile din htdocs + API-ul PHP (PHP 8.2 compilat WebAssembly) + baza SQLite.
// Nu are nevoie de internet, de instalări sau de conturi. Datele stau în folderul de date (--data).
//
//   node server.mjs --app <folderul cu htdocs și server> --data <folderul de date> [--port 8417]
//
// La pornire scrie <date>/server.json (portul, versiunea); pornirea a doua oară găsește serverul deja pornit.
import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';
import { PHP, setPhpIniEntries } from '@php-wasm/universal';
import { loadNodeRuntime, createNodeFsMountHandler } from '@php-wasm/node';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const arg = (name, def) => {
  let i = process.argv.indexOf('--' + name);
  return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : def;
};
const APP = path.resolve(arg('app', path.join(HERE, '..', 'app')));
const DATA = path.resolve(
  arg('data', path.join(process.env.LOCALAPPDATA || process.env.HOME || HERE, 'ELECTRIC-laptop', 'date')),
);
const FIRST_PORT = Number(arg('port', '8417'));
const HTDOCS = path.join(APP, 'htdocs');
const SERVER = path.join(APP, 'server');
const VFS = { htdocs: '/electric/htdocs', server: '/electric/electric-private/server', data: '/date' };
const MAX_BODY = 60 * 1024 * 1024;
const VERSION = (/APP_VERSION = '([^']+)'/.exec(fs.readFileSync(path.join(SERVER, 'lib', 'core.php'), 'utf8')) || [])[1] || '?';

fs.mkdirSync(path.join(DATA, 'fisiere'), { recursive: true });
fs.mkdirSync(path.join(DATA, 'baza'), { recursive: true });
fs.mkdirSync(path.join(DATA, 'jurnal'), { recursive: true });
const LOG = path.join(DATA, 'jurnal', 'server.log');
try {
  if (fs.statSync(LOG).size > 5e6) fs.renameSync(LOG, LOG + '.1');
} catch {
  /* nou */
}
const log = (...a) => {
  let line = new Date().toISOString() + ' ' + a.join(' ') + '\n';
  try {
    fs.appendFileSync(LOG, line);
  } catch {
    /* fără jurnal */
  }
  if (process.stdout.isTTY || process.env.ELECTRIC_LOG_STDOUT) process.stdout.write(line);
};

// ---------------------------------------------------------------------------------------------------------------
// PHP (o singură instanță; cererile API se servesc pe rând, ca într-un server cu un singur proces)

let php,
  port,
  queue = Promise.resolve();

function configPhp(origin) {
  // Generat la fiecare pornire (portul poate fi altul); nu stă pe disc.
  let token = crypto.randomBytes(24).toString('hex');
  return `<?php
// Generat de serverul de pe laptop la pornire.
return [
  'origin' => ${JSON.stringify(origin)},
  'data_dir' => '${VFS.data}/fisiere',
  'setup_token' => '${token}',
  'laptop' => true,
  'database' => ['driver' => 'sqlite', 'path' => '${VFS.data}/baza/electric.sqlite'],
];
`;
}

const RUNTIME = () => loadNodeRuntime('8.2', { extensions: ['intl'], emscriptenOptions: { processId: 1 } });

async function startPhp(origin) {
  let p = new PHP(await RUNTIME());
  // Instanța PHP se reface singură după câteva sute de cereri sau după o eroare internă (memoria rămâne curată).
  p.enableRuntimeRotation({ recreateRuntime: RUNTIME, maxRequests: Number(process.env.ELECTRIC_ROTATE || 250) });
  p.mkdir('/electric/electric-private');
  p.mkdir(VFS.htdocs);
  p.mkdir(VFS.server);
  p.mkdir(VFS.data);
  await p.mount(VFS.htdocs, createNodeFsMountHandler(HTDOCS));
  await p.mount(VFS.server, createNodeFsMountHandler(SERVER));
  await p.mount(VFS.data, createNodeFsMountHandler(DATA));
  p.writeFile('/electric/electric-private/config.php', configPhp(origin));
  await setPhpIniEntries(p, {
    memory_limit: '1024M',
    max_execution_time: '0',
    display_errors: '0',
    log_errors: '1',
    error_log: VFS.data + '/jurnal/php.log',
    'date.timezone': 'UTC',
    'zlib.output_compression': '0',
    allow_url_fopen: '0',
  });
  // Baza de date: schema la prima pornire, verificarea la următoarele.
  let r = await p.run({
    code: `<?php
      require '${VFS.server}/lib/core.php';
      require '${VFS.server}/lib/boot.php';
      try { boot(false); install_database(); echo json_encode(['ok' => true]); }
      catch (Throwable $e) { echo json_encode(['ok' => false, 'error' => $e->getMessage()]); }`,
  });
  let out = JSON.parse(r.text || '{}');
  if (!out.ok) throw new Error('Baza de date: ' + (out.error || r.text || r.errors));
  return p;
}

function phpCall(fn) {
  let run = queue.then(fn, fn);
  queue = run.catch(() => {});
  return run;
}

// ---------------------------------------------------------------------------------------------------------------
// HTTP

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.pdf': 'application/pdf',
  '.txt': 'text/plain; charset=utf-8',
  '.wasm': 'application/wasm',
  '.mp4': 'video/mp4',
};
const SECURITY = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'SAMEORIGIN',
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; frame-src 'self' blob:; object-src 'self' blob:; base-uri 'none'; form-action 'self'; frame-ancestors 'self'",
};

function send(res, status, text, headers = {}) {
  res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8', ...SECURITY, ...headers });
  res.end(text);
}

async function serveStatic(req, res, urlPath) {
  let rel = decodeURIComponent(urlPath).replace(/\\/g, '/');
  if (rel.split('/').some((s) => s.startsWith('.') || s === '..')) return send(res, 403, 'Interzis.');
  let file = path.join(HTDOCS, rel);
  if (!file.startsWith(HTDOCS)) return send(res, 403, 'Interzis.');
  let st = await fsp.stat(file).catch(() => null);
  if (st?.isDirectory()) {
    if (!rel.endsWith('/')) return send(res, 301, '', { Location: urlPath + '/' });
    file = path.join(file, 'index.html');
    st = await fsp.stat(file).catch(() => null);
  }
  let ext = path.extname(file).toLowerCase();
  if (!st?.isFile() || ext === '.php' || /\.(sqlite|db|env|log|sql|bak|ini|key)$/i.test(file))
    return send(res, 404, 'Pagina nu există.');
  let hashed = /\/assets\//.test(rel);
  res.writeHead(200, {
    'Content-Type': TYPES[ext] || 'application/octet-stream',
    'Content-Length': st.size,
    'Cache-Control': hashed ? 'public, max-age=31536000, immutable' : 'no-store',
    ...SECURITY,
  });
  if (req.method === 'HEAD') return res.end();
  fs.createReadStream(file).pipe(res);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let chunks = [],
      n = 0;
    req.on('data', (c) => {
      n += c.length;
      if (n > MAX_BODY) {
        reject(Object.assign(new Error('Cerere prea mare.'), { status: 413 }));
        req.destroy();
      } else chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

async function serveApi(req, res, url) {
  let body = req.method === 'POST' ? await readBody(req) : undefined;
  let headers = {};
  for (let [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers[k] = v;
  if (body) headers['content-length'] = String(body.length);
  await phpCall(async () => {
    let r = await php.runStream({
      scriptPath: VFS.htdocs + '/api.php',
      relativeUri: url,
      protocol: 'http',
      method: req.method,
      headers,
      body: body ? new Uint8Array(body.buffer, body.byteOffset, body.length) : undefined,
      $_SERVER: {
        REMOTE_ADDR: '127.0.0.1',
        DOCUMENT_ROOT: VFS.htdocs,
        SERVER_NAME: '127.0.0.1',
        SERVER_PORT: String(port),
        HTTP_HOST: req.headers.host || '127.0.0.1:' + port,
        REQUEST_URI: url,
        SCRIPT_NAME: '/api.php',
        SCRIPT_FILENAME: VFS.htdocs + '/api.php',
      },
    });
    let status = await r.httpStatusCode,
      h = await r.headers,
      out = {};
    for (let [k, v] of Object.entries(h)) out[k] = Array.isArray(v) && v.length === 1 ? v[0] : v;
    // Fișierele mari (copia completă) le trimite serverul direct de pe disc, fără să treacă prin PHP.
    let sendfile = out['x-electric-sendfile'];
    delete out['x-electric-sendfile'];
    if (sendfile && String(sendfile).startsWith(VFS.data + '/')) {
      await r.stdout.cancel().catch(() => {});
      let host = path.join(DATA, String(sendfile).slice(VFS.data.length + 1));
      let st = await fsp.stat(host);
      res.writeHead(200, { ...out, 'Content-Length': st.size });
      await new Promise((ok, bad) => fs.createReadStream(host).on('error', bad).pipe(res).on('finish', ok));
      return;
    }
    res.writeHead(status, out);
    await new Promise((ok, bad) => {
      Readable.fromWeb(r.stdout).on('error', bad).pipe(res).on('finish', ok).on('close', ok);
    });
    let err = await r.stderrText.catch(() => '');
    if (err) log('php:', err.trim().slice(0, 2000));
  });
}

async function handle(req, res) {
  let url = req.url || '/';
  let pathname = url.split('?')[0];
  try {
    if (pathname === '/__electric/ping')
      return send(res, 200, JSON.stringify({ app: 'electric-laptop', version: VERSION, data: DATA, pid: process.pid }), {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      });
    if (/^\/api(\/|$)/.test(pathname)) return await serveApi(req, res, url);
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Metodă neacceptată.');
    return await serveStatic(req, res, pathname);
  } catch (e) {
    log('eroare', req.method, pathname, e?.stack || e);
    if (!res.headersSent)
      send(res, e.status || 500, JSON.stringify({ error: e.status ? e.message : 'Eroare pe laptop: ' + e.message }), {
        'Content-Type': 'application/json; charset=utf-8',
      });
    else res.destroy();
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Pornire: portul liber (sau serverul deja pornit pe el), PHP, server.json

function ping(p) {
  return new Promise((resolve) => {
    let r = http.get({ host: '127.0.0.1', port: p, path: '/__electric/ping', timeout: 1500 }, (res) => {
      let s = '';
      res.on('data', (c) => (s += c));
      res.on('end', () => {
        try {
          resolve(JSON.parse(s));
        } catch {
          resolve(null);
        }
      });
    });
    r.on('error', () => resolve(null));
    r.on('timeout', () => (r.destroy(), resolve(null)));
  });
}

function listen(server, p) {
  return new Promise((resolve) => {
    server.once('error', (e) => resolve(e.code || 'ERR'));
    server.listen(p, '127.0.0.1', () => resolve('ok'));
  });
}

function newServer() {
  let s = http.createServer((req, res) => handle(req, res));
  s.requestTimeout = 0;
  s.headersTimeout = 60000;
  s.keepAliveTimeout = 5000;
  return s;
}

async function main() {
  let server = newServer();
  for (let p = FIRST_PORT; p < FIRST_PORT + 30; p++) {
    let r = await listen(server, p);
    if (r === 'ok') {
      port = p;
      break;
    }
    server = newServer();
    let other = await ping(p);
    if (other?.app === 'electric-laptop' && path.resolve(other.data) === DATA) {
      log('deja pornit pe portul', p);
      console.log(JSON.stringify({ running: true, port: p }));
      process.exit(0);
    }
  }
  if (!port) throw new Error('Nu găsesc un port liber între ' + FIRST_PORT + ' și ' + (FIRST_PORT + 29));
  // 127.0.0.1 (nu „localhost”, care pe Windows poate însemna și ::1): mereu același calculator, aceeași adresă.
  let origin = 'http://127.0.0.1:' + port;
  let t0 = Date.now();
  php = await startPhp(origin);
  let info = { app: 'electric-laptop', version: VERSION, port, url: origin + '/', pid: process.pid, startedAt: new Date().toISOString() };
  fs.writeFileSync(path.join(DATA, 'server.json'), JSON.stringify(info, null, 2));
  log('pornit', origin, 'versiunea', VERSION, 'PHP în', Date.now() - t0, 'ms; date:', DATA);
  console.log(JSON.stringify({ running: true, port }));
}

process.on('uncaughtException', (e) => log('uncaught', e?.stack || e));
process.on('unhandledRejection', (e) => log('unhandled', e?.stack || e));
main().catch((e) => {
  log('nu pornește:', e?.stack || e);
  console.error(String(e?.message || e));
  process.exit(1);
});
