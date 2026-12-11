import * as React from 'react';
import { PlusIcon, Trash2Icon } from '../../icons';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '../../components/ui/button-dialog';
import { Input, NativeSelect } from '../../components/ui/form-controls';
import { familyNames } from '../../lib/format';
import { randomId } from '../SalesWizard';

// 2.19.0 · Subcategoriile fiecărei familii (ex. Flacoane PE/PP → Flacoane HDPE, Canistre HDPE, Flacoane PP).
// Sunt doar pentru organizare: filtre și tabele separate în Produse, filtre la ofertare și în portal. Prețul se
// calculează în continuare pe familie. Ambalajele flexibile au familiile lor (Folii, Saci, Pungi…).

/** Subcategoria produsului (și a tuturor gramajelor lui, la PET și borcane). */
export function setProductSubcategory(s, id, subId) {
  let p = s.products.find((x) => x.id === id);
  if (!p) return;
  for (let x of s.products)
    (x.id === id || (p.petGroupId && x.petGroupId === p.petGroupId)) && (x.subcategoryId = subId || null);
}

/** Lista de alegere pentru o familie (inclusiv cele dezactivate, dacă produsul le are). */
export function subcategoryOptions(state, family, current) {
  return [
    { value: '', label: 'Fără subcategorie' },
    ...(state.subcategories?.[family] || [])
      .filter((x) => x.active !== false || x.id === current)
      .map((x) => ({ value: x.id, label: x.name + (x.active === false ? ' · inactivă' : '') })),
  ];
}

/** Câmpul din fișa produsului. */
export function SubcategoryField({ state, edit, locked, p }) {
  return (
    <NativeSelect
      label={'Subcategoria produsului ' + p.name}
      disabled={locked}
      value={p.subcategoryId || ''}
      options={subcategoryOptions(state, p.family, p.subcategoryId)}
      onChange={(v) => edit((s) => setProductSubcategory(s, p.id, v))}
    />
  );
}

/** Editorul subcategoriilor unei familii: adăugare, redenumire, dezactivare, ștergere (doar dacă nu e folosită). */
function SubcategoryEditor({ state, edit, locked, family }) {
  let [name, setName] = React.useState(''),
    list = state.subcategories?.[family] || [],
    used = (id) => (state.products || []).filter((p) => p.family === family && p.subcategoryId === id).length,
    up = (fn) =>
      edit((s) => {
        s.subcategories = { ...(s.subcategories || {}) };
        s.subcategories[family] = [...(s.subcategories[family] || [])];
        fn(s.subcategories[family]);
      }),
    add = () => {
      let n = name.trim();
      if (!n) return;
      (up((l) => l.push({ id: randomId(), name: n.slice(0, 80), active: true })), setName(''));
    };
  return (
    <div className="subcat-editor" data-subcat-editor={family}>
      {list.map((x, i) => {
        let n = used(x.id);
        return (
          <div key={x.id} className="subcat-row">
            <Input
              aria-label={'Denumirea subcategoriei ' + x.name}
              disabled={locked}
              maxLength={80}
              value={x.name}
              onChange={(e) => up((l) => (l[i] = { ...l[i], name: e.target.value }))}
              onBlur={(e) => !e.target.value.trim() && up((l) => (l[i] = { ...l[i], name: 'Subcategorie' }))}
            />
            <small className="muted">{n === 1 ? '1 produs' : n + ' produse'}</small>
            <label className="check-label">
              <input
                type="checkbox"
                disabled={locked}
                checked={x.active !== false}
                onChange={(e) => up((l) => (l[i] = { ...l[i], active: e.target.checked }))}
              />
              <span>Activă</span>
            </label>
            <Button
              size="icon"
              variant="ghost"
              aria-label={'Șterge subcategoria ' + x.name}
              title={n ? 'Are produse: mută-le întâi în altă subcategorie' : 'Șterge subcategoria'}
              disabled={locked || n > 0}
              onClick={() => up((l) => l.splice(i, 1))}
            >
              <Trash2Icon size={14} />
            </Button>
          </div>
        );
      })}
      <div className="subcat-row subcat-add">
        <Input
          aria-label={'Subcategorie nouă în ' + familyNames[family]}
          disabled={locked}
          maxLength={80}
          placeholder="Subcategorie nouă (ex. Canistre HDPE)"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && add()}
        />
        <Button size="sm" disabled={locked || !name.trim()} onClick={add}>
          <PlusIcon size={13} />
          Adaugă
        </Button>
      </div>
    </div>
  );
}

/** Rândul de filtre din Produse: subcategoriile familiei alese, cu numărul de produse, și editorul lor. */
export function SubcategoryBar({ state, edit, locked, family, value, onChange, counts }) {
  let [open, setOpen] = React.useState(false),
    list = (state.subcategories?.[family] || []).filter((x) => x.active !== false),
    none = counts.get('') || 0,
    total = [...counts.values()].reduce((a, b) => a + b, 0);
  return (
    <div className="flex-family-chips subcat-chips" data-subcategories={family}>
      {list.length > 0 && (
        <>
          <button type="button" aria-pressed={!value} onClick={() => onChange(null)}>
            Toate <small>{total}</small>
          </button>
          {list.map((x) => (
            <button key={x.id} type="button" aria-pressed={value === x.id} onClick={() => onChange(x.id)}>
              {x.name} <small>{counts.get(x.id) || 0}</small>
            </button>
          ))}
          {none > 0 && (
            <button type="button" aria-pressed={value === ''} onClick={() => onChange('')}>
              Fără subcategorie <small>{none}</small>
            </button>
          )}
        </>
      )}
      <button type="button" className="link" onClick={() => setOpen(true)}>
        {list.length ? 'Subcategoriile familiei' : '+ Subcategorii pentru ' + familyNames[family]}
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="admin-dialog subcat-dialog" saveScope="edition">
          <DialogHeader>
            <DialogTitle>Subcategorii · {familyNames[family]}</DialogTitle>
            <DialogDescription>
              Pentru organizare: filtre și tabele separate în Produse, filtre la ofertare și în portal. Prețul
              se calculează pe familie. Subcategoria fiecărui produs se alege în fișa lui sau, pentru mai
              multe, din bara de selecție.
            </DialogDescription>
          </DialogHeader>
          <SubcategoryEditor state={state} edit={edit} locked={locked} family={family} />
          <div className="row-actions">
            <Button onClick={() => setOpen(false)}>Gata</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
