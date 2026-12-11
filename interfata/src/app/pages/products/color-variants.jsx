import * as React from 'react';
import { toast } from 'sonner';
import { PlusIcon, XIcon } from '../../icons';
import { Button } from '../../components/ui/button-dialog';
import { Input } from '../../components/ui/form-controls';
import { COLOR_FAMILIES, addColorVariant, colorsOf, missingColors } from '../../engine/variants';
import { catalogColors } from '../../lib/catalogs';
import { randomId } from '../SalesWizard';

// 2.27.0 · Culorile produsului: fiecare culoare este un produs (se ofertează și se comandă separat), cu prețul
// produsului de bază. Clic pe culoare = activ / inactiv; × = ștergere (dacă nu este folosită nicăieri).

export function ColorVariants({ state, edit, locked, p }) {
  let [name, setName] = React.useState(''),
    list = colorsOf(state, p.id),
    suggested = missingColors(state, p, catalogColors(p.catalogKey)),
    add = (colors) => {
      let ok = 0;
      edit((s) => {
        for (let c of colors)
          try {
            addColorVariant(s, p.id, c, randomId());
            ok++;
          } catch (e) {
            toast.error(e.message);
          }
      });
      setName('');
      return ok;
    };
  if (!COLOR_FAMILIES.includes(p.family) || p.colorOf) return null;
  return (
    <section className="form-section color-variants" data-color-variants>
      <h3>Culori · același preț</h3>
      <div className="color-chips" role="group" aria-label={'Culorile produsului ' + p.name}>
        {list.length === 0 && <small className="muted">Fără culori: produsul se ofertează așa cum este.</small>}
        {list.map((v) => (
          <span key={v.id} className={'color-chip' + (v.active ? '' : ' off')} data-color={v.color}>
            <button
              type="button"
              disabled={locked}
              aria-pressed={v.active}
              title={v.active ? 'Activă (clic: dezactivează)' : 'Inactivă (clic: activează)'}
              onClick={() =>
                edit((s) => {
                  let x = s.products.find((y) => y.id === v.id);
                  x && (x.active = !x.active);
                })
              }
            >
              {v.color}
            </button>
            <button
              type="button"
              className="color-x"
              disabled={locked}
              aria-label={'Șterge culoarea ' + v.color}
              onClick={() => edit((s) => (s.products = s.products.filter((y) => y.id !== v.id)))}
            >
              <XIcon size={12} />
            </button>
          </span>
        ))}
      </div>
      <div className="color-add">
        <Input
          aria-label="Culoare nouă"
          disabled={locked}
          value={name}
          maxLength={60}
          placeholder="Culoare nouă (ex. Alb)"
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && name.trim() && (e.preventDefault(), add([name.trim()]))}
        />
        <Button size="sm" variant="outline" disabled={locked || !name.trim()} onClick={() => add([name.trim()])}>
          <PlusIcon size={13} />
          Adaugă
        </Button>
      </div>
      {suggested.length > 0 && (
        <div className="color-suggest">
          <small>Din catalog:</small>
          {suggested.map((c) => (
            <button key={c} type="button" disabled={locked} className="color-chip ghost" onClick={() => add([c])}>
              + {c}
            </button>
          ))}
          {suggested.length > 1 && (
            <Button size="sm" variant="ghost" disabled={locked} onClick={() => add(suggested)}>
              Toate ({suggested.length})
            </Button>
          )}
        </div>
      )}
      <p className="help-text">
        Fiecare culoare apare ca produs separat la ofertare, în portal și în comenzi, cu prețul acestui produs (orice
        culoare are același preț). Costurile, furnizorul și adaosurile se completează doar aici, la produsul de bază.
      </p>
    </section>
  );
}
