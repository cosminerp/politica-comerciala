import * as React from 'react';
import { toast } from 'sonner';
import { Button } from '../../components/ui/button-dialog';
import { CheckboxField, Field, Input, Textarea } from '../../components/ui/form-controls';
import { Badge, RecordSection } from '../../components/record/Record';
import { PlusIcon, RefreshCwIcon, SaveIcon, XIcon } from '../../icons';
import {
  DataTable,
  ErrorBox,
  Loading,
  achApi,
  act,
  dateRo,
  fmt,
  numInput,
  parseNum,
  unitLabel,
  useAch,
  useAchLoad,
} from './ach-common';
import { Modal } from './SuppliersView';

// Setările achizițiilor (administrator): parametri, datele firmei de pe comandă, puncte de livrare, condiții,
// categorii cu câmpuri proprii, rolurile echipei și datele demonstrative.

var CO_KIND = {
  name: 'company',
  cui: 'cui',
  regCom: 'regcom',
  address: 'street',
  phone: 'phone',
  email: 'email',
  site: 'url',
};

export function SettingsView() {
  let { boot, refreshBoot, go } = useAch(),
    [d, reload, error] = useAchLoad('settings'),
    [v, setV] = React.useState(null),
    [cat, setCat] = React.useState(null),
    [busy, setBusy] = React.useState(false);
  React.useEffect(() => {
    d &&
      setV({
        ...d.cfg,
        fxUsd: numInput(d.cfg.fxUsd, 4),
        paymentDays: String(d.cfg.paymentDays ?? ''),
        tolerance: numInput(d.cfg.tolerance, 2),
        deliveryPoints: d.cfg.deliveryPoints.map((p) => ({ ...p })),
        company: { ...d.cfg.company },
      });
  }, [d]);
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  if (!d || !v) return <Loading />;
  let set = (k) => (e) => setV((x) => ({ ...x, [k]: e.target.value })),
    setCo = (k) => (e) => setV((x) => ({ ...x, company: { ...x.company, [k]: e.target.value } }));
  async function save() {
    setBusy(true);
    let r = await act(
      () =>
        achApi('settings/save', {
          fxUsd: parseNum(v.fxUsd),
          prefix: v.prefix,
          paymentDays: parseNum(v.paymentDays),
          tolerance: parseNum(v.tolerance),
          conditions: v.conditions,
          mailCc: v.mailCc,
          ...(boot.me.platformAdmin ? { showTarget: v.showTarget !== false } : {}),
          deliveryPoints: v.deliveryPoints,
          company: v.company,
        }),
      'Setările au fost salvate.',
    );
    setBusy(false);
    r && (reload(), refreshBoot());
  }
  return (
    <div className="ach-settings">
      <div className="ach-settings-bar">
        <p className="muted">
          Cursul EUR și TVA-ul vin din politica comercială (aceiași parametri în toată platforma).
        </p>
        <Button disabled={busy} onClick={save}>
          <SaveIcon size={15} /> Salvează setările
        </Button>
      </div>
      <RecordSection id="ach-set-params" title="Parametri">
        <div className="ach-form-grid">
          <Field
            label="Curs EUR (lei)"
            hint={
              d.params.fromEdition
                ? 'Din ediția activă: ' + d.params.edition
                : 'Nu există o ediție activă: se folosește valoarea implicită'
            }
          >
            <Input value={fmt(d.params.eur)} readOnly />
          </Field>
          <Field label="TVA (%)" hint="Din politica comercială; se aplică furnizorilor din România">
            <Input value={fmt(d.params.vat, 2)} readOnly />
          </Field>
          <Field
            label="Curs USD (lei)"
            hint={
              'Sursa: ' +
              (d.params.usdSource || 'manual') +
              (d.params.usdDate ? ', ' + dateRo(d.params.usdDate) : '')
            }
          >
            <div className="ach-inline">
              <Input inputMode="decimal" value={v.fxUsd} onChange={set('fxUsd')} />
              <button
                type="button"
                className="rec-btn neutral"
                title="Preia cursul USD de la BNR"
                onClick={async () => {
                  let r = await act(
                    () => achApi('settings/fx', {}),
                    (r) =>
                      'Curs BNR din ' +
                      dateRo(r.date) +
                      ': USD ' +
                      fmt(r.fxUsd) +
                      (r.bnrEur ? ' (EUR BNR ' + fmt(r.bnrEur) + ')' : ''),
                  );
                  r && reload();
                }}
              >
                <RefreshCwIcon size={13} /> BNR
              </button>
            </div>
          </Field>
          <Field label="Prefixul comenzilor" hint="CA-2026-0001">
            <Input data-kind="prefix" value={v.prefix} onChange={set('prefix')} />
          </Field>
          <Field label="Termen de plată implicit (zile)">
            <Input inputMode="numeric" value={v.paymentDays} onChange={set('paymentDays')} />
          </Field>
          <Field
            label="Toleranță la recepție (%)"
            hint="Sub această diferență, comanda se consideră recepționată complet"
          >
            <Input inputMode="decimal" value={v.tolerance} onChange={set('tolerance')} />
          </Field>
          <Field label="Copie la fiecare comandă trimisă (e-mail)">
            <Input type="email" value={v.mailCc || ''} onChange={set('mailCc')} />
          </Field>
          <Field
            label="E-mail (SMTP)"
            hint={
              d.mail
                ? 'Din „E-mail & documente”'
                : 'Comenzile se trimit prin link copiat; se configurează în „E-mail & documente”'
            }
          >
            <Input value={d.mail ? 'Configurat' : 'Neconfigurat'} readOnly />
          </Field>
        </div>
      </RecordSection>
      <RecordSection id="ach-set-policy" title="Politica comercială și prețurile de achiziție">
        <p className="ach-fine">
          Fiecare material sau produs se leagă de prețul din politica comercială. Prețurile negociate cu
          furnizorii se compară cu politica; orice comandă cu preț mai mare o aprobă doar administratorul, iar
          „Rapoarte” arată unde cumpărăm peste sau sub politică.
        </p>
        <CheckboxField
          checked={v.showTarget !== false}
          disabled={!boot.me.platformAdmin}
          onChange={(x) => setV((y) => ({ ...y, showTarget: x }))}
        >
          Colegii de la achiziții văd prețul țintă din politica comercială (altfel văd doar „peste” / „în
          politică”)
        </CheckboxField>
        {!boot.me.platformAdmin && (
          <p className="ach-fine">Setarea o schimbă doar administratorul platformei.</p>
        )}
      </RecordSection>
      <RecordSection id="ach-set-company" title="Datele firmei (pe comandă)">
        <div className="ach-form-grid">
          {[
            ['name', 'Denumire'],
            ['cui', 'CUI'],
            ['regCom', 'Nr. Reg. Com.'],
            ['address', 'Adresă'],
            ['phone', 'Telefon'],
            ['email', 'E-mail'],
            ['site', 'Site'],
          ].map(([k, l]) => (
            <Field key={k} label={l}>
              <Input data-kind={CO_KIND[k]} value={v.company[k] || ''} onChange={setCo(k)} />
            </Field>
          ))}
        </div>
      </RecordSection>
      <RecordSection
        id="ach-set-points"
        title="Puncte de livrare"
        count={v.deliveryPoints.length}
        actions={
          <button
            type="button"
            className="rec-btn neutral"
            onClick={() =>
              setV((x) => ({ ...x, deliveryPoints: [...x.deliveryPoints, { name: '', address: '' }] }))
            }
          >
            <PlusIcon size={13} /> Punct
          </button>
        }
      >
        {v.deliveryPoints.map((p, i) => (
          <div key={i} className="ach-point">
            <Field label="Denumire">
              <Input
                value={p.name}
                onChange={(e) =>
                  setV((x) => ({
                    ...x,
                    deliveryPoints: x.deliveryPoints.map((y, j) =>
                      j === i ? { ...y, name: e.target.value } : y,
                    ),
                  }))
                }
              />
            </Field>
            <Field label="Adresa">
              <Input
                value={p.address}
                onChange={(e) =>
                  setV((x) => ({
                    ...x,
                    deliveryPoints: x.deliveryPoints.map((y, j) =>
                      j === i ? { ...y, address: e.target.value } : y,
                    ),
                  }))
                }
              />
            </Field>
            <button
              type="button"
              className="rec-btn neutral icon"
              aria-label="Șterge punctul"
              onClick={() =>
                setV((x) => ({ ...x, deliveryPoints: x.deliveryPoints.filter((_, j) => j !== i) }))
              }
            >
              <XIcon size={13} />
            </button>
          </div>
        ))}
      </RecordSection>
      <RecordSection id="ach-set-conditions" title="Condiții tipărite pe comandă">
        <Textarea rows={5} value={v.conditions} onChange={set('conditions')} aria-label="Condiții" />
      </RecordSection>
      <RecordSection
        id="ach-set-cats"
        title="Categorii"
        count={d.categories.length}
        actions={
          <button
            type="button"
            className="rec-btn neutral"
            onClick={() => setCat({ unit: 'buc', priceMode: 'buc', pricePer: 1, fields: [] })}
          >
            <PlusIcon size={13} /> Categorie
          </button>
        }
      >
        <DataTable
          rows={d.categories}
          onOpen={(c) => setCat(c)}
          columns={[
            {
              key: 'n',
              label: 'Categorie',
              render: (c) => (
                <span className="ach-cell-main">
                  {c.name}
                  <small>
                    {[c.code, c.fields.length + ' câmpuri', c.artwork && 'cu BAT', !c.active && 'inactivă']
                      .filter(Boolean)
                      .join(' · ')}
                  </small>
                </span>
              ),
            },
            {
              key: 'u',
              label: 'Unitate · preț',
              render: (c) =>
                unitLabel(c.unit) +
                ' · ' +
                { kg: 'pe kg', buc: 'pe unitate', kg_buc: 'MP + manoperă' }[c.priceMode] +
                (c.pricePer === 1000 ? ' / 1.000' : ''),
            },
            { key: 'p', label: 'Produse', num: true, render: (c) => c.products },
          ]}
        />
      </RecordSection>
      <RecordSection
        id="ach-set-team"
        title="Echipa în achiziții"
        count={d.users.filter((u) => u.ach).length}
      >
        <DataTable
          rows={d.users.filter((u) => u.active)}
          columns={[
            {
              key: 'n',
              label: 'Coleg',
              render: (u) => (
                <span className="ach-cell-main">
                  {u.name}
                  <small>{u.username}</small>
                </span>
              ),
            },
            {
              key: 'r',
              label: 'Rol în achiziții',
              render: (u) =>
                u.ach ? (
                  <Badge tone="blue">{boot.roles[u.ach]}</Badge>
                ) : (
                  <span className="muted">fără acces</span>
                ),
            },
            {
              key: 'o',
              label: 'Acces',
              render: (u) =>
                u.role === 'admin'
                  ? 'administrator platformă'
                  : u.only
                    ? 'doar achiziții'
                    : u.ach
                      ? 'achiziții + comercial'
                      : 'comercial',
            },
            { key: 'e', label: 'Notificări', render: (u) => u.email || '—' },
          ]}
        />
        <p className="ach-fine">
          Rolurile se stabilesc în „Echipă & acces”: Administrator, Achiziții (creează comenzi), Aprobator
          (aprobă), Doar citire. Cine creează o comandă nu o poate aproba decât dacă are și dreptul de
          aprobare.
          {boot.me.platformAdmin && (
            <button type="button" className="ach-link" onClick={() => go('team')}>
              Deschide Echipă & acces
            </button>
          )}
        </p>
      </RecordSection>
      <RecordSection id="ach-set-demo" title="Date demonstrative" defaultOpen={d.demoCount > 0}>
        <p className="muted">
          Un set de furnizori, produse, prețuri și comenzi „Demo”, pentru instruire. Se șterg dintr-un clic,
          fără să atingă datele reale.
          {d.demoCount > 0 ? ' Acum sunt încărcate ' + d.demoCount + ' înregistrări demonstrative.' : ''}
        </p>
        <div className="ach-inline">
          {d.demoCount > 0 ? (
            <Button
              variant="outline"
              onClick={async () =>
                confirm('Ștergi toate datele demonstrative (furnizori, produse, prețuri, comenzi „Demo”)?') &&
                (await act(
                  () => achApi('settings/demo', { action: 'clear' }),
                  'Datele demonstrative au fost șterse.',
                )) &&
                (reload(), refreshBoot())
              }
            >
              Șterge datele demonstrative
            </Button>
          ) : (
            <Button
              variant="outline"
              onClick={async () =>
                (await act(
                  () => achApi('settings/demo', { action: 'load' }),
                  'Datele demonstrative au fost încărcate.',
                )) && (reload(), refreshBoot())
              }
            >
              Încarcă datele demonstrative
            </Button>
          )}
        </div>
      </RecordSection>
      {cat && (
        <CategoryForm
          category={cat}
          onClose={() => setCat(null)}
          onSaved={() => {
            setCat(null);
            reload();
            refreshBoot();
          }}
        />
      )}
    </div>
  );
}

function CategoryForm({ category, onClose, onSaved }) {
  let { boot } = useAch(),
    [v, setV] = React.useState({
      name: '',
      code: '',
      description: '',
      active: true,
      ...category,
      fields: (category.fields || []).map((f) => ({ ...f, options: (f.options || []).join('\n') })),
    }),
    set = (k) => (e) => setV((x) => ({ ...x, [k]: e.target.value })),
    setF = (i, k, val) =>
      setV((x) => ({ ...x, fields: x.fields.map((f, j) => (j === i ? { ...f, [k]: val } : f)) }));
  async function submit(e) {
    e.preventDefault();
    let r = await act(
      () =>
        achApi('category/save', {
          ...v,
          pricePer: +v.pricePer,
          fields: v.fields.map((f) => ({
            ...f,
            options: f.options
              .split(/[\n;]+/)
              .map((o) => o.trim())
              .filter(Boolean),
          })),
        }),
      'Categoria a fost salvată.',
    );
    r && onSaved();
  }
  return (
    <Modal
      title={category.id ? 'Categoria ' + category.name : 'Categorie nouă'}
      description="Câmpurile categoriei apar în fișa fiecărui produs din ea."
      onClose={onClose}
      wide
    >
      <form className="ach-dialog-form" onSubmit={submit}>
        <div className="ach-form-grid">
          <Field label="Denumire">
            <Input required value={v.name} onChange={set('name')} />
          </Field>
          <Field label="Cod">
            <Input value={v.code || ''} onChange={set('code')} />
          </Field>
          <Field label="Unitate implicită">
            <select className="native-choice" value={v.unit} onChange={set('unit')} aria-label="Unitate">
              {Object.entries(boot.units).map(([k, l]) => (
                <option key={k} value={k}>
                  {l}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Preț implicit">
            <select
              className="native-choice"
              value={v.priceMode}
              onChange={set('priceMode')}
              aria-label="Mod de preț"
            >
              <option value="buc">Pe unitate</option>
              <option value="kg">Pe kg</option>
              <option value="kg_buc">Materie primă + manoperă</option>
            </select>
          </Field>
          <Field label="Prețul se dă pentru">
            <select
              className="native-choice"
              value={v.pricePer}
              onChange={set('pricePer')}
              aria-label="Cantitatea prețului"
            >
              <option value={1}>1 unitate</option>
              <option value={1000}>1.000 unități / 1 t</option>
            </select>
          </Field>
        </div>
        <Field label="Descriere">
          <Input value={v.description || ''} onChange={set('description')} />
        </Field>
        <CheckboxField checked={!!v.artwork} onChange={(x) => setV((y) => ({ ...y, artwork: x }))}>
          Fișiere de tipar (grafică / bun de tipar) la comandă: comanda nu pleacă fără ele, iar BAT-ul se
          aprobă în platformă (ex. etichete, clișee)
        </CheckboxField>
        <fieldset className="ach-fieldset">
          <legend>Câmpuri proprii</legend>
          {v.fields.map((f, i) => (
            <div key={i} className="ach-cat-field">
              <Field label="Etichetă">
                <Input value={f.label} onChange={(e) => setF(i, 'label', e.target.value)} />
              </Field>
              <Field label="Tip">
                <select
                  className="native-choice"
                  value={f.type}
                  onChange={(e) => setF(i, 'type', e.target.value)}
                  aria-label="Tipul câmpului"
                >
                  <option value="text">Text</option>
                  <option value="number">Număr</option>
                  <option value="select">Listă</option>
                </select>
              </Field>
              <Field label="Unitate">
                <Input value={f.unit || ''} onChange={(e) => setF(i, 'unit', e.target.value)} />
              </Field>
              {f.type === 'select' && (
                <Field label="Opțiuni (una pe rând)">
                  <Textarea rows={2} value={f.options} onChange={(e) => setF(i, 'options', e.target.value)} />
                </Field>
              )}
              <button
                type="button"
                className="rec-btn neutral icon"
                aria-label="Șterge câmpul"
                onClick={() => setV((x) => ({ ...x, fields: x.fields.filter((_, j) => j !== i) }))}
              >
                <XIcon size={13} />
              </button>
            </div>
          ))}
          <button
            type="button"
            className="rec-btn neutral"
            onClick={() =>
              setV((x) => ({
                ...x,
                fields: [...x.fields, { label: '', type: 'text', unit: '', options: '' }],
              }))
            }
          >
            <PlusIcon size={13} /> Câmp
          </button>
        </fieldset>
        <CheckboxField checked={v.active !== false} onChange={(x) => setV((y) => ({ ...y, active: x }))}>
          Categorie activă
        </CheckboxField>
        <div className="ach-dialog-actions">
          {category.id && (
            <Button
              type="button"
              variant="ghost"
              onClick={async () =>
                confirm('Ștergi categoria?') &&
                (await act(
                  () => achApi('category/delete', { id: category.id }),
                  'Categoria a fost ștearsă.',
                )) &&
                onSaved()
              }
            >
              Șterge
            </Button>
          )}
          <Button type="button" variant="ghost" onClick={onClose}>
            Renunță
          </Button>
          <Button type="submit">Salvează</Button>
        </div>
      </form>
    </Modal>
  );
}

export { toast };
