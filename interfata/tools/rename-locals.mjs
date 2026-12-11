// Redenumește variabilele locale dintr-o funcție de nivel superior (conștient de domeniu).
// Utilizare: node tools/rename-locals.mjs <fișier> <numeFuncție> '<json {vechi: nou}>'
import fs from 'fs';
import { parse } from '@babel/parser';
import _traverse from '@babel/traverse';
import _generate from '@babel/generator';
const traverse = _traverse.default?.default || _traverse.default || _traverse;
const generate = _generate.default?.default || _generate.default || _generate;
const [file, fn, json] = process.argv.slice(2);
const map = JSON.parse(json);
const src = fs.readFileSync(file, 'utf8');
const ast = parse(src, { sourceType: 'module', plugins: ['jsx'] });
let done = 0;
traverse(ast, {
  FunctionDeclaration(p) {
    if (p.node.id?.name !== fn) return;
    const tmp = [];
    let i = 0;
    for (const [from, to] of Object.entries(map)) {
      if (!p.scope.hasOwnBinding(from)) { console.error('missing binding', from); continue; }
      if (p.scope.hasBinding(to)) { console.error('name already used', to); process.exit(1); }
      const t = `__tmp${i++}__`; p.scope.rename(from, t); tmp.push([t, to]);
    }
    for (const [t, to] of tmp) { p.scope.rename(t, to); done++; }
    p.stop();
  },
});
fs.writeFileSync(file, generate(ast, { jsescOption: { minimal: true }, retainLines: false }, src).code);
console.log('renamed', done);
