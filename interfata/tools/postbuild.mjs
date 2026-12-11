// După build: variante .gz pentru serverele fără compresie automată.
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
const dist = path.resolve('dist');
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
let n = 0;
for (const f of walk(dist)) {
  if (!/\.(js|mjs|css|svg)$/.test(f)) continue;
  const data = fs.readFileSync(f);
  if (data.length < 1024) continue;
  fs.writeFileSync(f + '.gz', zlib.gzipSync(data, { level: 9 }));
  n++;
}
console.log('gzip:', n, 'fișiere');
// 2.19.0: și portalurile (client, furnizor) păstrează în cache fișierele cu amprentă (ca aplicația principală).
for (const sub of ['client', 'furnizor']) {
  const dir = path.join(dist, sub, 'assets');
  fs.existsSync(dir) && fs.copyFileSync(path.join(dist, 'assets', '.htaccess'), path.join(dir, '.htaccess'));
}
