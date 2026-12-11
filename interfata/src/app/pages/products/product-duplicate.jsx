import * as React from 'react';
import { toast } from 'sonner';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../components/ui/button-dialog';
import { Field, Input, UnitNumberInput } from '../../components/ui/form-controls';
import { formatNumber } from '../../lib/format';
import { randomId } from '../SalesWizard';

// 2.27.0 · Duplicarea unui produs (ex. un flacon HDPE cu alt gramaj: alt produs, mai rigid sau mai moale). Copia
// păstrează rețeta, utilajul, ambalarea și politica; se schimbă gramajul și, dacă vrei, rețeta din fișa ei.
// Nu se copiază: culorile, furnizorii (ofertele de achiziție) și legătura cu catalogul.

var GRAMS_SUFFIX = /\s*·\s*\d+(?:[.,]\d+)?\s*g\s*$/u;

export var canDuplicate = (p) => !!p && !p.colorOf && p.family !== 'pet' && p.family !== 'jars';
var usesGrams = (p) => p.family === 'hdpe' || p.family === 'closures' || p.family === 'dosing';

export function duplicateProduct(s, id, newId, { name, grams } = {}) {
  let p = s.products.find((x) => x.id === id);
  if (!canDuplicate(p)) throw Error('Produsul nu se poate duplica.');
  let c = structuredClone(p);
  Object.assign(c, {
    id: newId,
    name: (name || p.name + ' (copie)').slice(0, 250),
    reviewed: false,
    catalogKey: null,
    purchaseOfferId: null,
    colorOf: null,
    color: null,
  });
  grams !== undefined && (c.grams = grams);
  s.products.push(c);
  return newId;
}

export function DuplicateDialog({ state, edit, p, open, onClose, onDone }) {
  let [name, setName] = React.useState(''),
    [grams, setGrams] = React.useState(null);
  React.useEffect(() => {
    if (!open || !p) return;
    setGrams(p.grams ?? null);
    setName(p.name + ' (copie)');
  }, [open, p?.id]);
  if (!p) return null;
  let withGrams = usesGrams(p),
    changeGrams = (g) => {
      setGrams(g);
      // Denumirea „… · 50 g” urmează gramajul nou.
      g != null &&
        GRAMS_SUFFIX.test(p.name) &&
        setName(p.name.replace(GRAMS_SUFFIX, ' · ' + formatNumber(g, g % 1 ? 1 : 0) + ' g'));
    },
    run = () => {
      let id = randomId();
      try {
        edit((s) => duplicateProduct(s, p.id, id, { name: name.trim(), ...(withGrams ? { grams } : {}) }));
        toast.success('Copia a fost creată. Completează ce diferă și apasă „Salvează modificările”.');
        onDone?.(id);
      } catch (e) {
        toast.error(e.message);
      }
    };
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="admin-dialog" data-duplicate-dialog>
        <DialogHeader>
          <DialogTitle>Duplică produsul</DialogTitle>
          <DialogDescription>
            Copia păstrează rețeta, utilajul, ambalarea și politica produsului. Schimbi gramajul (și, în fișa copiei,
            rețeta dacă este alta).
          </DialogDescription>
        </DialogHeader>
        <div className="form-grid">
          {withGrams && (
            <Field label="Gramajul copiei">
              <UnitNumberInput unit="g / buc" label="Gramajul copiei" value={grams} onChange={changeGrams} />
            </Field>
          )}
          <div className="span-2">
            <Field label="Denumirea copiei">
              <Input value={name} maxLength={250} onChange={(e) => setName(e.target.value)} />
            </Field>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Renunță
          </Button>
          <Button disabled={!name.trim()} onClick={run} data-duplicate-run>
            Duplică
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
