// Reconstituie sursa aplicației din pachetul compilat 0.31.0:
// nume descriptive, sintaxă JSX, module separate pe domenii, dependențe npm explicite.
import fs from 'fs';
import path from 'path';
import { parse } from '@babel/parser';
import _traverse from '@babel/traverse';
import _generate from '@babel/generator';
import * as t from '@babel/types';

const traverse = _traverse.default?.default || _traverse.default || _traverse;
const generate = _generate.default?.default || _generate.default || _generate;

const WORK = '/home/claude/work';
const OUT = '/home/claude/electric-src/src';
const src = fs.readFileSync(`${WORK}/main.pretty.js`, 'utf8');
const names = JSON.parse(fs.readFileSync(`${WORK}/names-all.json`, 'utf8'));
const full = parse(src, { sourceType: 'module' });

const inApp = (l) => (l >= 22340 && l < 23727) || l >= 26796;

// ---------------------------------------------------------------- icons (lucide)
const pascal = (s) => s.replace(/(^|-)([a-z0-9])/g, (m, a, b) => b.toUpperCase());
const icons = {};
for (const st of full.program.body) {
  if (st.type !== 'VariableDeclaration' || st.loc.end.line < 13600 || st.loc.start.line > 14300) continue;
  for (const d of st.declarations) {
    if (d.init?.type === 'CallExpression' && d.init.callee.name === 'R') {
      icons[d.id.name] = { name: d.init.arguments[0].value ?? d.init.arguments[0].quasis?.[0].value.cooked, node: d.init.arguments[1] };
    }
  }
}

// ---------------------------------------------------------------- app statements
const statements = [];
for (const st of full.program.body) {
  const line = st.loc.start.line;
  if (st.type === 'FunctionDeclaration' && st.id?.name === 'y' && line === 12609) {
    statements.push({ node: st, line });
    continue;
  }
  if (!inApp(line)) continue;
  if (st.type === 'ExportNamedDeclaration') continue;
  const text = src.slice(st.start, st.end);
  if (text.startsWith('(0, v.createRoot)')) continue;
  if (st.type === 'VariableDeclaration' && st.declarations.some((d) => d.id.name === 'pb')) continue;
  statements.push({ node: st, line });
}
const program = t.program(statements.map((s) => s.node), [], 'module');
const file = t.file(program);
statements.forEach((s, i) => { s.node._origLine = s.line; });

// ---------------------------------------------------------------- externals
const external = {
  _: 'React',
  F: 'toast',
  me: 'SonnerToaster',
  At: 'Slot',
  _a: 'DialogPrimitive.Root', Ca: 'DialogPrimitive.Portal', Ta: 'DialogPrimitive.Overlay', ka: 'DialogPrimitive.Content', Pa: 'DialogPrimitive.Title', Ia: 'DialogPrimitive.Description', Ra: 'DialogPrimitive.Close',
  no: 'AlertDialogPrimitive.Root', ro: 'AlertDialogPrimitive.Portal', io: 'AlertDialogPrimitive.Overlay', ao: 'AlertDialogPrimitive.Content', oo: 'AlertDialogPrimitive.Action', so: 'AlertDialogPrimitive.Cancel', co: 'AlertDialogPrimitive.Title', lo: 'AlertDialogPrimitive.Description',
  wo: 'CheckboxPrimitive.Root', Eo: 'CheckboxPrimitive.Indicator',
  Su: 'RadioGroupPrimitive.Root', Du: 'RadioGroupPrimitive.Item', ku: 'RadioGroupPrimitive.Indicator',
  Ku: 'SelectPrimitive.Root', Ju: 'SelectPrimitive.Trigger', Xu: 'SelectPrimitive.Value', Zu: 'SelectPrimitive.Icon', ed: 'SelectPrimitive.Portal', nd: 'SelectPrimitive.Content', md: 'SelectPrimitive.Viewport', bd: 'SelectPrimitive.Item', Sd: 'SelectPrimitive.ItemText', wd: 'SelectPrimitive.ItemIndicator', Ed: 'SelectPrimitive.ScrollUpButton', Od: 'SelectPrimitive.ScrollDownButton',
  Qd: 'TabsPrimitive.Root', $d: 'TabsPrimitive.List', ef: 'TabsPrimitive.Trigger',
  Ff: 'TooltipPrimitive.Provider', If: 'TooltipPrimitive.Root', Lf: 'TooltipPrimitive.Trigger', Rf: 'TooltipPrimitive.Portal', zf: 'TooltipPrimitive.Content', Bf: 'TooltipPrimitive.Arrow',
  Hf: 'clsx', mm: 'twMerge',
  J: 'ZodIssueCode',
  m_: 'z.string', h_: 'z.number', g_: 'z.boolean', __: 'z.array', v_: 'z.object', y_: 'z.union', b_: 'z.record', x_: 'z.literal', S_: 'z.enum',
};
for (const [k, v] of Object.entries(icons)) external[k] = pascal(v.name) + 'Icon';
const EXTERNAL_IMPORTS = {
  React: `import * as React from 'react';`,
  toast: `import { toast } from 'sonner';`,
  SonnerToaster: `import { Toaster as SonnerToaster } from 'sonner';`,
  Slot: `import { Slot as SlotPrimitive } from 'radix-ui';\nconst Slot = SlotPrimitive.Root;`,
  DialogPrimitive: `import { Dialog as DialogPrimitive } from 'radix-ui';`,
  AlertDialogPrimitive: `import { AlertDialog as AlertDialogPrimitive } from 'radix-ui';`,
  CheckboxPrimitive: `import { Checkbox as CheckboxPrimitive } from 'radix-ui';`,
  RadioGroupPrimitive: `import { RadioGroup as RadioGroupPrimitive } from 'radix-ui';`,
  SelectPrimitive: `import { Select as SelectPrimitive } from 'radix-ui';`,
  TabsPrimitive: `import { Tabs as TabsPrimitive } from 'radix-ui';`,
  TooltipPrimitive: `import { Tooltip as TooltipPrimitive } from 'radix-ui';`,
  clsx: `import { clsx } from 'clsx';`,
  twMerge: `import { twMerge } from 'tailwind-merge';`,
  ZodIssueCode: `import { ZodIssueCode } from 'zod';`,
  z: `import { z } from 'zod';`,
};

// ---------------------------------------------------------------- JSX conversion (jsx()/jsxs() → <Element/>)
const isJsxCallee = (c) => {
  const m = c.type === 'SequenceExpression' && c.expressions.length === 2 && c.expressions[0].type === 'NumericLiteral' ? c.expressions[1] : c;
  return m.type === 'MemberExpression' && m.object.type === 'Identifier' && m.object.name === 'z' && !m.computed && ['jsx', 'jsxs'].includes(m.property.name) ? m.property.name : null;
};
const isFragment = (n) => n.type === 'MemberExpression' && n.object.type === 'Identifier' && n.object.name === 'z' && n.property.name === 'Fragment';
function toJsxName(node) {
  if (node.type === 'Identifier') return t.jsxIdentifier(node.name);
  if (node.type === 'MemberExpression' && !node.computed && node.property.type === 'Identifier') {
    const obj = toJsxName(node.object);
    return obj ? t.jsxMemberExpression(obj, t.jsxIdentifier(node.property.name)) : null;
  }
  return null;
}
const safeText = (s) => s.length > 0 && !/^\s|\s$|[{}<>&\n\r\t"'\\`]/.test(s);
const stringValue = (n) => n.type === 'StringLiteral' ? n.value : (n.type === 'TemplateLiteral' && n.expressions.length === 0 ? n.quasis[0].value.cooked : null);
function childToJsx(n) {
  if (n.type === 'JSXElement' || n.type === 'JSXFragment') return n;
  const s = stringValue(n);
  if (s !== null && safeText(s)) return t.jsxText(s);
  if (s !== null) return t.jsxExpressionContainer(t.stringLiteral(s));
  return t.jsxExpressionContainer(n);
}
function attrName(key) {
  if (key.type === 'Identifier') return key.name;
  if (key.type === 'StringLiteral') return /^[A-Za-z_][A-Za-z0-9_:-]*$/.test(key.value) ? key.value : null;
  return null;
}
function convertJsx(pathNode) {
  const node = pathNode.node;
  const kind = isJsxCallee(node.callee);
  if (!kind) return false;
  const [type, props, key] = node.arguments;
  if (!type || node.arguments.length > 3) return false;
  let fragment = false;
  let name = null;
  if (isFragment(type)) fragment = true;
  else if (type.type === 'StringLiteral' || (type.type === 'TemplateLiteral' && !type.expressions.length)) name = t.jsxIdentifier(stringValue(type));
  else if (type.type === 'Identifier' && /^[A-Z]/.test(type.name)) name = t.jsxIdentifier(type.name);
  else if (type.type === 'MemberExpression') name = toJsxName(type);
  else return false; // identificator local cu literă mică: rămâne apel jsx()
  if (!fragment && !name) return false;
  const attrs = [];
  let children = [];
  if (key) attrs.push(t.jsxAttribute(t.jsxIdentifier('key'), t.jsxExpressionContainer(key)));
  if (props) {
    if (props.type !== 'ObjectExpression') return false;
    const propsList = props.properties;
    for (let i = 0; i < propsList.length; i++) {
      const p = propsList[i];
      if (p.type === 'SpreadElement') { attrs.push(t.jsxSpreadAttribute(p.argument)); continue; }
      if (p.type !== 'ObjectProperty' || p.computed) return false;
      const an = attrName(p.key);
      if (!an) return false;
      const laterSpread = propsList.slice(i + 1).some((q) => q.type === 'SpreadElement');
      if (an === 'children' && !laterSpread) {
        const v = p.value;
        if (v.type === 'ArrayExpression' && kind === 'jsxs') {
          if (!v.elements.length || v.elements.some((e) => !e || e.type === 'SpreadElement')) return false;
          children = v.elements.map(childToJsx);
        } else children = [childToJsx(v)];
        continue;
      }
      if (an === 'key') return false;
      const s = stringValue(p.value);
      if (s !== null && !/["\\\n\r\t{}]/.test(s)) attrs.push(t.jsxAttribute(t.jsxIdentifier(an), t.stringLiteral(s)));
      else attrs.push(t.jsxAttribute(t.jsxIdentifier(an), t.jsxExpressionContainer(p.value)));
    }
  }
  if (fragment) {
    if (attrs.some((a) => a.type !== 'JSXAttribute' || a.name.name !== 'key')) return false;
    if (attrs.length) {
      const nm = t.jsxMemberExpression(t.jsxIdentifier('React'), t.jsxIdentifier('Fragment'));
      pathNode.replaceWith(t.jsxElement(t.jsxOpeningElement(nm, attrs, false), t.jsxClosingElement(nm), children, false));
    } else pathNode.replaceWith(t.jsxFragment(t.jsxOpeningFragment(), t.jsxClosingFragment(), children));
    return true;
  }
  const selfClosing = children.length === 0;
  pathNode.replaceWith(t.jsxElement(t.jsxOpeningElement(name, attrs, selfClosing), selfClosing ? null : t.jsxClosingElement(t.cloneNode(name)), children, selfClosing));
  return true;
}

// ---------------------------------------------------------------- traversal: renames and readability
let jsxLeft = 0;
traverse(file, {
  Program(p) {
    // 1. nume descriptive pentru legăturile aplicației
    const pending = [];
    let i = 0;
    for (const oldName of Object.keys(p.scope.bindings)) {
      const nn = names[oldName];
      if (nn && nn !== oldName) { const tmp = `__rename${i++}__`; p.scope.rename(oldName, tmp); pending.push([tmp, nn]); }
    }
    for (const [tmp, nn] of pending) p.scope.rename(tmp, nn);
  },
});
traverse(file, {
  Identifier(p) {
    // dependențele externe (React, radix-ui, sonner, zod, pictograme)
    if (!p.isReferencedIdentifier() || p.scope.hasBinding(p.node.name)) return;
    const target = external[p.node.name];
    if (!target) return;
    const parts = target.split('.');
    const expr = parts.slice(1).reduce((o, k) => t.memberExpression(o, t.identifier(k)), t.identifier(parts[0]));
    p.replaceWith(expr);
    p.skip();
  },
});
traverse(file, {
  // Apelurile jsx() devin JSX (de la interior spre exterior)
  CallExpression: { exit(p) { if (isJsxCallee(p.node.callee) && !convertJsx(p)) { jsxLeft++; if (jsxLeft < 12) console.log('LEFT:', generate(p.node).code.slice(0, 160).replace(/\n/g, ' ')); } } },
});
traverse(file, {
  UnaryExpression(p) {
    const n = p.node;
    if (n.operator === '!' && n.argument.type === 'NumericLiteral' && (n.argument.value === 0 || n.argument.value === 1)) p.replaceWith(t.booleanLiteral(n.argument.value === 0));
    else if (n.operator === 'void' && n.argument.type === 'NumericLiteral' && n.argument.value === 0 && !p.scope.hasBinding('undefined')) p.replaceWith(t.identifier('undefined'));
  },
  TemplateLiteral(p) {
    if (p.node.expressions.length === 0 && p.parent.type !== 'TaggedTemplateExpression') p.replaceWith(t.stringLiteral(p.node.quasis[0].value.cooked));
  },
  JSXIdentifier(p) {
    if (p.parent.type === 'JSXAttribute' || (p.parent.type === 'JSXMemberExpression' && p.parent.property === p.node)) return;
    if (p.scope.hasBinding(p.node.name)) return;
    const target = external[p.node.name];
    if (!target) return;
    const parts = target.split('.');
    const expr = parts.slice(1).reduce((o, k) => t.jsxMemberExpression(o, t.jsxIdentifier(k)), t.jsxIdentifier(parts[0]));
    p.replaceWith(expr);
    p.skip();
  },
  CallExpression(p) {
    // preîncărcarea Vite a dispărut: importuri dinamice directe (Excel: SheetJS local, PDF: pdfjs-dist)
    const n = p.node;
    if (n.callee.type === 'Identifier' && n.callee.name === 'pb' && !p.scope.hasBinding('pb')) {
      const body = n.arguments[0]?.body;
      const arg = body?.type === 'ImportExpression' ? body.source : body?.type === 'CallExpression' && body.callee.type === 'Import' ? body.arguments[0] : null;
      const spec = arg ? (arg.value ?? arg.quasis?.[0].value.cooked) : null;
      if (spec?.includes('xlsx')) p.replaceWith(t.callExpression(t.import(), [t.stringLiteral('../../vendor/xlsx.mjs')]));
      else if (spec?.includes('pdf')) p.replaceWith(t.callExpression(t.import(), [t.stringLiteral('pdfjs-dist')]));
    }
  },
  SequenceExpression(p) {
    // (0, React.useState)(x) → React.useState(x)
    const n = p.node;
    if (p.parent.type === 'CallExpression' && p.parent.callee === n && n.expressions.length === 2 && n.expressions[0].type === 'NumericLiteral' && n.expressions[1].type === 'MemberExpression'
      && n.expressions[1].object.type === 'Identifier' && n.expressions[1].object.name === 'React') p.replaceWith(n.expressions[1]);
  },
});
// JSX elements were created after the rename pass; closing tags must mirror renamed opening tags.
traverse(file, {
  JSXElement(p) {
    const o = p.node.openingElement, c = p.node.closingElement;
    if (c) c.name = t.cloneNode(o.name);
  },
});
console.log('jsx calls left as function calls:', jsxLeft);

// ---------------------------------------------------------------- modules
const MODULES = [
  [12609, 12610, 'lib/zip.js'],
  [22340, 22503, 'components/ui/button-dialog.jsx'],
  [22503, 22693, 'components/BatchPriceListDialog.jsx'],
  [22693, 22994, 'engine/suppliers.js'],
  [22994, 23234, 'engine/revisions.js'],
  [23234, 23282, 'lib/format.js'],
  [23282, 23483, 'components/ui/alert-checkbox-table.jsx'],
  [23483, 23727, 'components/PublicationDialog.jsx'],
  [26796, 27553, 'engine/schemas.js'],
  [27553, 27790, 'engine/formula.js'],
  [27790, 29440, 'engine/rigid-catalog-data.js'],
  [29440, 29743, 'engine/packaging-catalog.js'],
  [29743, 30892, 'engine/pricing.js'],
  [30892, 31300, 'components/ui/form-controls.jsx'],
  [31300, 32111, 'pages/PriceListWorkbench.jsx'],
  [32111, 32647, 'pages/TransferPage.jsx'],
  [32647, 33850, 'pages/SalesWizard.jsx'],
  [33850, 34103, 'pages/FlexCategoriesPanel.jsx'],
  [34103, 34727, 'pages/PackagingPage.jsx'],
  [34727, 35900, 'pages/products/factory-costs.jsx'],
  [35900, 37084, 'pages/products/ProductsPage.jsx'],
  [37084, 38293, 'pages/preforms/preform-editors.jsx'],
  [38293, 39520, 'pages/preforms/PreformsPage.jsx'],
  [39520, 40179, 'pages/CommercialPoliciesPage.jsx'],
  [40179, 40650, 'pages/TransportPage.jsx'],
  [40650, 41654, 'pages/MachinesPage.jsx'],
  [41654, 41972, 'pages/ExpensesPage.jsx'],
  [41972, 42123, 'pages/OverviewPage.jsx'],
  [42123, 42356, 'pages/EmailSettingsPage.jsx'],
  [42356, 42772, 'components/OfferPreviewDialog.jsx'],
  [42772, 43446, 'pages/CostAnalysisPage.jsx'],
  [43446, 44077, 'pages/FormulaWizard.jsx'],
  [44077, 44589, 'components/ui/sidebar.jsx'],
  [44589, 99999, 'App.jsx'],
];
const moduleOf = (line) => MODULES.find(([a, b]) => line >= a && line < b)?.[2];
const declared = new Map(); // name -> module
const stmtInfo = [];
const progPath = { current: null };
traverse(file, { Program(p) { progPath.current = p; p.stop(); } });
const programScope = progPath.current.scope;
for (const st of program.body) {
  const mod = moduleOf(st._origLine);
  if (!mod) throw new Error('no module for line ' + st._origLine);
  const ids = t.getBindingIdentifiers(st, false, true);
  for (const n of Object.keys(ids)) declared.set(n, mod);
  stmtInfo.push({ st, mod, names: Object.keys(ids) });
}
// referințe între module și dependențe externe, per modul
const uses = new Map(); // mod -> Set(names from other modules)
const ext = new Map(); // mod -> Set(external roots)
for (const { mod } of stmtInfo) { uses.set(mod, new Set()); ext.set(mod, new Set()); }
traverse(file, {
  'Identifier|JSXIdentifier'(p) {
    const n = p.node.name;
    if (p.isJSXIdentifier() && (p.parent.type === 'JSXAttribute' || (p.parent.type === 'JSXMemberExpression' && p.parent.property === p.node))) return;
    if (p.isIdentifier() && !p.isReferencedIdentifier()) return;
    if (p.isJSXIdentifier() && /^[a-z]/.test(n) && p.parent.type !== 'JSXMemberExpression') return; // tag intrinsec
    let top = p; while (top.parentPath && top.parentPath.node !== program) top = top.parentPath;
    const mod = moduleOf(top.node._origLine);
    if (!mod) return;
    const b = p.scope.getBinding(n);
    if (b && b.scope !== programScope) return;
    if (b && declared.has(n)) { if (declared.get(n) !== mod) uses.get(mod).add(n); return; }
    if (n === 'z' && p.parent.type === 'MemberExpression' && ['jsx', 'jsxs', 'Fragment'].includes(p.parent.property.name)) return;
    if (!b && (EXTERNAL_IMPORTS[n] || n.endsWith('Icon') && Object.values(external).includes(n))) ext.get(mod).add(n);
  },
});
// cicluri între module
const order = MODULES.map((m) => m[2]);
for (const [mod, set] of uses) for (const n of set) if (order.indexOf(declared.get(n)) > order.indexOf(mod)) console.log('FORWARD REF', mod, '->', declared.get(n), n);

const RUNTIME_IMPORT = `import { jsx, jsxs, Fragment } from 'react/jsx-runtime';`;
const byModule = new Map();
for (const s of stmtInfo) { if (!byModule.has(s.mod)) byModule.set(s.mod, []); byModule.get(s.mod).push(s); }
fs.rmSync(path.join(OUT, 'app'), { recursive: true, force: true });
for (const [mod, list] of byModule) {
  const lines = [];
  const e = [...ext.get(mod)];
  for (const root of ['React', 'toast', 'SonnerToaster', 'Slot', 'DialogPrimitive', 'AlertDialogPrimitive', 'CheckboxPrimitive', 'RadioGroupPrimitive', 'SelectPrimitive', 'TabsPrimitive', 'TooltipPrimitive', 'clsx', 'twMerge', 'ZodIssueCode', 'z']) if (e.includes(root)) lines.push(EXTERNAL_IMPORTS[root]);
  const iconNames = e.filter((n) => n.endsWith('Icon') && !EXTERNAL_IMPORTS[n]).sort();
  const rel = (to) => { let r = path.relative(path.dirname(path.join(OUT, 'app', mod)), path.join(OUT, 'app', to)).replace(/\.jsx?$/, ''); return r.startsWith('.') ? r : './' + r; };
  if (iconNames.length) lines.push(`import { ${iconNames.join(', ')} } from '${rel('icons.js')}';`);
  const from = new Map();
  for (const n of uses.get(mod)) { const m = declared.get(n); if (!from.has(m)) from.set(m, []); from.get(m).push(n); }
  for (const m of order) if (from.has(m)) lines.push(`import { ${from.get(m).sort().join(', ')} } from '${rel(m)}';`);
  lines.push('');
  for (const s of list) {
    let code = generate(s.st, { retainLines: false, jsescOption: { minimal: true } }).code;
    if (/\bz\.(jsxs?|Fragment)\b/.test(code)) {
      code = code.replace(/\(0, z\.jsxs\)/g, 'jsxs').replace(/\(0, z\.jsx\)/g, 'jsx').replace(/\bz\.Fragment\b/g, 'Fragment');
      if (!lines.includes(RUNTIME_IMPORT)) lines.splice(0, 0, RUNTIME_IMPORT);
    }
    const isDecl = ['FunctionDeclaration', 'VariableDeclaration', 'ClassDeclaration'].includes(s.st.type);
    if (isDecl && s.names.length) code = 'export ' + code;
    lines.push(code);
  }
  const target = path.join(OUT, 'app', mod);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, lines.join('\n') + '\n');
}
// pictograme lucide
const iconLines = [`import { createIcon } from '../lib/icon.js';`];
for (const [k, v] of Object.entries(icons)) iconLines.push(`export const ${pascal(v.name)}Icon = createIcon('${v.name}', ${generate(v.node, { jsescOption: { minimal: true } }).code});`);
fs.writeFileSync(path.join(OUT, 'app', 'icons.js'), iconLines.join('\n') + '\n');
console.log('modules:', byModule.size);
