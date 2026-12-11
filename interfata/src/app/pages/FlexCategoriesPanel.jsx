import { PlusIcon, Trash2Icon } from '../icons';
import { Button } from '../components/ui/button-dialog';
import { getProductGrams, isPreformFamily } from '../engine/suppliers';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/alert-checkbox-table';
import { SALE_UNITS, availableUnits } from '../engine/pricing';
import { CheckboxField, Field, Input, SelectField, UnitNumberInput } from '../components/ui/form-controls';
import { getFlexCategories, randomId } from './SalesWizard';

export function ProductUnitsSection({ p: e, state: t, edit: n, locked: r }) {
  if (isPreformFamily(e))
    return (
      <section className="form-section">
        <h3>Vânzare la bucată</h3>
        <div className="form-grid">
          <Field label="Unitate de vânzare">
            <Input value="buc" disabled={true} />
          </Field>
          <Field label="Greutate netă · preluată din preformă">
            <UnitNumberInput
              unit="g / buc"
              label="Greutate netă din preformă"
              value={getProductGrams(t, e)}
              onChange={() => {}}
              disabled={true}
            />
          </Field>
        </div>
      </section>
    );
  let i = e.unitSpecs ?? {
    pieceGrams: null,
    piecesPerRoll: null,
    piecesPerSet: null,
    verified: false,
  };
  return (
    <section className="form-section">
      <h3>Unități și conversii verificate</h3>
      <p className="help-text">
        Prețul, productivitatea și capacitatea camionului sunt definite în unitatea de bază. Greutatea de
        conversie este netă, fără tub sau ambalaj.
      </p>
      <div className="form-grid">
        <Field label="Unitate de bază pentru calcul">
          <SelectField
            disabled={r}
            value={e.unit}
            onChange={(t) =>
              n((n) => {
                let r = n.products.find((t) => t.id === e.id);
                ((r.unit = t), (r.reviewed = false), r.unitSpecs && (r.unitSpecs.verified = false));
              })
            }
            options={SALE_UNITS.map((e) => ({
              value: e,
              label: e,
            }))}
          />
        </Field>
        {e.family === 'film' && (
          <Field label="Categoria flexibilă">
            <SelectField
              disabled={r}
              value={e.flexCategoryId || 'none'}
              onChange={(t) =>
                n((n) => {
                  n.products.find((t) => t.id === e.id).flexCategoryId = t === 'none' ? null : t;
                })
              }
              options={[
                {
                  value: 'none',
                  label: 'De încadrat',
                },
                ...getFlexCategories(t).map((e) => ({
                  value: e.id,
                  label: e.name,
                })),
              ]}
            />
          </Field>
        )}
        {['pieceGrams', 'piecesPerRoll', 'piecesPerSet'].map((t, a) => (
          <Field key={t} label={['Greutate netă', 'Bucăți într-o rolă', 'Bucăți într-un set'][a]}>
            <UnitNumberInput
              unit={
                {
                  pieceGrams: 'g / buc',
                  piecesPerRoll: 'buc / rolă',
                  piecesPerSet: 'buc / set',
                }[t]
              }
              disabled={r}
              value={i[t]}
              onChange={(r) =>
                n((n) => {
                  let a = n.products.find((t) => t.id === e.id);
                  a.unitSpecs = {
                    ...i,
                    [t]: r,
                    verified: false,
                  };
                })
              }
            />
          </Field>
        ))}
      </div>
      <CheckboxField
        disabled={r}
        checked={i.verified}
        onChange={(t) =>
          n((n) => {
            n.products.find((t) => t.id === e.id).unitSpecs = {
              ...i,
              verified: t,
            };
          })
        }
      >
        Am verificat gramajul net și componența rolei / setului
      </CheckboxField>
      <p className="help-text">
        {'Unități disponibile în ofertă: '}
        {availableUnits(e).join(', ')}
        {'. Fără o conversie validată, se ofertează doar în '}
        {e.unit}.
      </p>
    </section>
  );
}
export function FlexCategoriesPanel({ state: e, edit: t, locked: n, go: r, catalogOnly: i = false }) {
  let a = getFlexCategories(e),
    o = e.products.filter((e) => e.family === 'film'),
    s = (e) =>
      t((t) => {
        ((t.flexCategories = structuredClone(getFlexCategories(t))), e(t.flexCategories, t));
      });
  return (
    <>
      <section className="panel panel-pad">
        <div className="panel-title">
          <div>
            <h2>Secția de ambalaje flexibile</h2>
            <p>Organizează produsele fără să introduci prețuri sau gramaje provizorii.</p>
          </div>
          <Button
            variant="outline"
            disabled={n}
            onClick={() =>
              s((e) =>
                e.push({
                  id: randomId(),
                  name: 'Categorie nouă',
                }),
              )
            }
          >
            <PlusIcon />
            Categorie
          </Button>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Categorie</TableHead>
              <TableHead>Produse</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {a.map((e) => (
              <TableRow key={e.id}>
                <TableCell>
                  <Input
                    disabled={n}
                    aria-label={'Denumire ' + e.name}
                    value={e.name}
                    onChange={(t) =>
                      s((n) => {
                        n.find((t) => t.id === e.id).name = t.target.value;
                      })
                    }
                  />
                </TableCell>
                <TableCell>{o.filter((t) => t.flexCategoryId === e.id).length}</TableCell>
                <TableCell>
                  <Button
                    variant="ghost"
                    size="icon"
                    disabled={n}
                    aria-label={'Șterge categoria ' + e.name}
                    onClick={() =>
                      s((t, n) => {
                        ((n.flexCategories = t.filter((t) => t.id !== e.id)),
                          n.products
                            .filter((t) => t.flexCategoryId === e.id)
                            .forEach((e) => (e.flexCategoryId = null)));
                      })
                    }
                  >
                    <Trash2Icon size={16} />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <p className="help-text">
          Ștergerea unei categorii păstrează produsele; acestea revin la „De încadrat”. Politica familiei
          Ambalaje flexibile se aplică tuturor, cu excepțiile pe produs definite în Politici comerciale.
        </p>
      </section>
      {!i && (
        <section className="panel panel-pad">
          <h3>
            {o.length}
            {' produse flexibile · '}
            {o.filter((e) => !e.flexCategoryId).length}
            {' de încadrat'}
          </h3>
          <p>
            În fișa fiecărui produs alegi categoria, unitatea de calcul și conversiile rolă / kilogram /
            bucată / set.
          </p>
          <Button onClick={() => r?.('costs')}>Deschide produsele</Button>
        </section>
      )}
    </>
  );
}
