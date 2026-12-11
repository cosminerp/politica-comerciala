import * as React from 'react';
import { toast } from 'sonner';
import { CheckIcon, KeyRoundIcon, LoaderCircleIcon, PackageIcon, SparklesIcon } from '../icons';
import { Button } from '../components/ui/button-dialog';
import { apiRequest, familyNames, formatLei } from '../lib/format';
import {
  Checkbox,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/alert-checkbox-table';
import { mergeFormulaInputs, validateFormula } from '../engine/formula';
import { baseCostPrice, productLabel } from '../engine/pricing';
import { Field, Input, SelectField, Textarea, UnitNumberInput } from '../components/ui/form-controls';

export var productionModelOptions = [
    {
      value: 'pet',
      label: 'Preformă + suflare PET',
    },
    {
      value: 'injection',
      label: 'Granule HDPE + injecție',
    },
    {
      value: 'hdpe',
      label: 'Polietilenă + extrudare-suflare',
    },
    {
      value: 'film',
      label: 'Granule + folie / saci',
    },
    {
      value: 'purchase',
      label: 'Produs finit cumpărat',
    },
  ],
  defaultModelByFamily = {
    pet: 'pet',
    jars: 'pet',
    closures: 'injection',
    hdpe: 'hdpe',
    film: 'film',
    dosing: 'purchase',
  },
  materialNameByFamily = {
    pet: 'Preformă PET',
    jars: 'Preformă borcan PET',
    closures: 'HDPE',
    hdpe: 'Polietilenă',
    film: 'Polietilenă',
    dosing: 'Produs cumpărat',
  },
  formulaExampleByFamily = {
    pet: 'Pornesc de la preforma cumpărată, cu rebuturile și transportul ei. Adaug salariile, bonurile, energia utilajului, indirectele de producție și ambalarea. Aplic indirectele generale și profitul ca adaosuri adunate la aceeași bază.',
    jars: 'Borcanul include mereu capacul. Adun preforma cu rebuturi și transport, producția, ambalarea și capacul. La acest total aplic indirectele generale și profitul ca procente adunate.',
    closures:
      'Fabricăm capace prin injecție din granule HDPE. Adun materialul cu rebuturi, salariile, bonurile de masă, energia, indirectele de producție și ambalarea. Aplic apoi indirectele generale și profitul ca procente adunate la aceeași bază.',
    hdpe: 'Fabricăm flacoane din polietilenă prin extrudare-suflare. Prețul de bază cuprinde granulele cu rebuturi, salariile, bonurile, energia utilajului, indirectele de producție și ambalarea. Aplic indirectele generale și profitul ca procente adunate.',
    film: 'Folia se produce din granule de polietilenă și se ofertează la kilogram. Adun materia primă cu rebuturile, producția și ambalarea. Aplic indirectele generale și profitul ca procente adunate la acest total.',
    dosing:
      'Pompițele și triggerele sunt cumpărate ca produse finite. Costul de bază este prețul de achiziție. Adaosul comercial se aplică ulterior din politica de client.',
  };
export function AiConnectionPanel() {
  let [e, t] = React.useState(null),
    [n, r] = React.useState(''),
    [i, a] = React.useState(false),
    [o, s] = React.useState(''),
    c = () =>
      apiRequest('ai/settings')
        .then(t)
        .catch((e) => s(e.message));
  React.useEffect(() => {
    c();
  }, []);
  async function l(t = false) {
    (a(true), s(''));
    try {
      (await apiRequest('ai/settings', {
        model: e?.model || 'gpt-5-mini',
        apiKey: n,
        remove: t,
      }),
        r(''),
        await c(),
        toast.success(t ? 'Conexiunea AI a fost eliminată.' : 'Conexiunea AI a fost salvată.'));
    } catch (e) {
      s(e.message);
    } finally {
      a(false);
    }
  }
  return (
    <details className="panel ai-connection">
      <summary>
        <KeyRoundIcon size={16} />
        {'Conectare AI '}
        <span className={'status-pill ' + (e?.configured ? 'green' : 'amber')}>
          {e?.configured ? 'Configurată' : 'De configurat'}
        </span>
      </summary>
      <div className="panel-pad">
        <p>
          Conectează contul API OpenAI al companiei. AI necesită internet și utilizarea API este facturată de
          furnizor. Calculul prețurilor și ofertele funcționează și fără AI.
        </p>
        <div className="form-grid">
          <Field
            label="Cheie API OpenAI"
            hint={
              e?.configured
                ? 'Lasă gol pentru a păstra cheia existentă.'
                : 'Cheia rămâne în setările protejate ale aplicației.'
            }
          >
            <Input
              type="password"
              autoComplete="off"
              value={n}
              onChange={(e) => r(e.target.value)}
              placeholder="Introdu cheia API"
            />
          </Field>
          <Field label="Model AI">
            <Input
              value={e?.model || 'gpt-5-mini'}
              onChange={(e) =>
                t((t) => ({
                  ...t,
                  configured: !!t?.configured,
                  model: e.target.value,
                }))
              }
            />
          </Field>
        </div>
        {o && <p className="error-banner">{o}</p>}
        <div className="row-actions">
          <Button disabled={i || (!n && !e?.configured)} onClick={() => void l()}>
            {i ? <LoaderCircleIcon className="spin" /> : <CheckIcon />}Salvează conectarea
          </Button>
          {e?.configured && (
            <Button variant="outline" disabled={i} onClick={() => void l(true)}>
              Deconectează AI
            </Button>
          )}
        </div>
      </div>
    </details>
  );
}
export function FormulaWizard({ state: e, edit: t, locked: n, initial: r }) {
  let [i, a] = React.useState(r?.family || 'pet'),
    [o, s] = React.useState(r?.productId || 'category'),
    [c, l] = React.useState(''),
    [u, d] = React.useState(null),
    [f, p] = React.useState(false),
    [m, h] = React.useState(''),
    [g, v] = React.useState(false),
    [y, b] = React.useState(''),
    [x, S] = React.useState(null),
    [C, w] = React.useState('pet'),
    T = e.categories[i],
    E = e.products.find((e) => e.id === o && e.family === i),
    D = E || T;
  function O(t, n = 'category') {
    (a(t), s(n), d(null), l(''), h(''), v(false));
    let r = e.products.find((e) => e.id === n),
      i = e.categories[t];
    (S(r?.materialEurKg ?? i.materialEurKg), w(r?.model || defaultModelByFamily[t]));
  }
  React.useEffect(() => {
    O(r?.family || 'pet', r?.productId || 'category');
  }, [r]);
  let ee = e.products.filter((e) => (E ? e.id === E.id : e.family === i)),
    te = e.products.filter((e) => e.family === i && (e.formula || e.model)).length,
    k = React.useMemo(() => {
      if (!u) return null;
      try {
        validateFormula(u.formula, u.inputs, i === 'jars');
        let t = structuredClone(e);
        return (
          A(t, u),
          {
            rows: ee.map((n) => ({
              id: n.id,
              name: productLabel(n),
              before: baseCostPrice(e, n),
              after: baseCostPrice(
                t,
                t.products.find((e) => e.id === n.id),
              ),
            })),
            error: '',
          }
        );
      } catch (e) {
        return {
          rows: [],
          error: e.message,
        };
      }
    }, [u, e, x, i, o]);
  function A(e, t) {
    let n = E ? e.products.find((e) => e.id === E.id) : e.categories[i];
    ((n.formula = t.formula),
      (n.model = t.model),
      (n.formulaInputs = t.inputs),
      (n.formulaDescription = c || t.explanation),
      (n.materialName = t.materialName),
      (n.materialEurKg = x));
    for (let t of e.products) (E ? t.id === E.id : t.family === i) && (t.reviewed = false);
  }
  async function j() {
    (p(true), h(''), v(false));
    try {
      let t = await apiRequest('ai/formula', {
        state: e,
        family: i,
        productId: E?.id,
        description: c + '\nModelul ales: ' + productionModelOptions.find((e) => e.value === C)?.label,
      });
      (d(t), w(t.model), b('Propunere AI'));
    } catch (e) {
      h(e.message);
    } finally {
      p(false);
    }
  }
  function M() {
    (d({
      model: C,
      formula:
        C === 'purchase'
          ? i === 'jars'
            ? 'material + capac'
            : 'material'
          : `(material + productie + ambalare${i === 'jars' ? ' + capac' : ''}) * (1 + indirecte + profit)`,
      materialName: materialNameByFamily[i],
      explanation:
        'Model standard: costurile se adună; indirectele generale și profitul se aplică la aceeași bază. Adaosul comercial, livrarea și TVA se calculează ulterior.',
      inputs: mergeFormulaInputs(T, E || {}),
      questions: [],
      warnings: [],
    }),
      b('Model standard · fără AI'),
      v(false),
      h(''));
  }
  return (
    <>
      <AiConnectionPanel />
      <div className="family-wizard-tabs">
        {Object.entries(familyNames).map(([e, t]) => (
          <button key={e} className={i === e ? 'active' : ''} disabled={f} onClick={() => O(e)}>
            <PackageIcon size={16} />
            {t}
          </button>
        ))}
      </div>
      <section className="panel panel-pad formula-wizard">
        <div className="wizard-step">
          <span>1</span>
          <div>
            <h2>Unde aplicăm formula?</h2>
            <p>O regulă comună pentru familie sau o excepție pentru un produs.</p>
          </div>
        </div>
        <div className="form-grid">
          <Field label="Aplicare">
            <SelectField
              label="Aplicarea formulei"
              disabled={f}
              value={o}
              onChange={(e) => O(i, e)}
              options={[
                {
                  value: 'category',
                  label: 'Toată familia · ' + familyNames[i],
                },
                ...e.products
                  .filter((e) => e.family === i)
                  .map((e) => ({
                    value: e.id,
                    label: productLabel(e),
                  })),
              ]}
            />
          </Field>
          <Field label="Procesul de fabricație">
            <SelectField
              label="Proces de fabricație"
              disabled={f}
              value={C}
              onChange={(e) => {
                (w(e), d(null));
              }}
              options={productionModelOptions}
            />
          </Field>
          {!['pet', 'purchase'].includes(C) && (
            <Field label="Materie primă comună" hint="Valoarea se salvează în ediția de costuri.">
              <UnitNumberInput
                unit="€ / kg"
                value={x}
                onChange={(e) => {
                  (S(e), v(false));
                }}
                disabled={n}
              />
            </Field>
          )}
        </div>
        <p className="subtle-note">
          {'Formula actuală: '}
          <code>{E?.formula || T.formula}</code>
        </p>
        {D.formulaDescription && (
          <details className="subtle-note">
            <summary>Descrierea formulei salvate</summary>
            {D.formulaDescription}
          </details>
        )}
        {!E && te > 0 && (
          <p className="info-note">
            {te}
            {(te === 1
              ? ' produs are formulă sau model propriu.'
              : ' produse au formule sau modele proprii.') +
              ' Aceste excepții se păstrează; le poți configura individual.'}
          </p>
        )}
        <div className="wizard-step">
          <span>2</span>
          <div>
            <h2>Descrie cum se formează costul</h2>
            <p>Spune ce adunăm, unde aplicăm procentele și ce unități folosim.</p>
          </div>
        </div>
        <Field label="Descriere pentru asistent">
          <Textarea
            className="formula-description"
            disabled={n || f}
            value={c}
            maxLength={5800}
            onChange={(e) => {
              (l(e.target.value), d(null), v(false));
            }}
            placeholder={formulaExampleByFamily[i]}
          />
        </Field>
        <div className="row-actions">
          <Button
            variant="ghost"
            disabled={n || f}
            onClick={() => {
              (l(formulaExampleByFamily[i]), d(null));
            }}
          >
            Folosește exemplul familiei
          </Button>
          <Button disabled={n || f || c.trim().length < 10} onClick={() => void j()}>
            {f ? <LoaderCircleIcon className="spin" /> : <SparklesIcon />}
            {f ? 'Asistentul analizează…' : 'Propune formula cu AI'}
          </Button>
          <Button variant="outline" disabled={n || f} onClick={M}>
            Pornește de la modelul standard
          </Button>
        </div>
        <p className="help-text">
          La solicitarea AI trimitem descrierea, formula și parametrii suplimentari ai selecției către OpenAI.
          Nu trimitem ofertele clienților sau lista furnizorilor.
        </p>
        {m && (
          <div className="error-banner" role="alert">
            {m}
          </div>
        )}
        {u && (
          <div className="wizard-review">
            <div className="wizard-step">
              <span>3</span>
              <div>
                <h2>Verifică și aplică</h2>
                <p>
                  {y}
                  {' · '}
                  {productionModelOptions.find((e) => e.value === u.model)?.label}
                </p>
              </div>
            </div>
            <p>{u.explanation}</p>
            {u.questions.length > 0 && (
              <div className="info-note">
                <b>Asistentul are nevoie de clarificări</b>
                <ul>
                  {u.questions.map((e, t) => (
                    <li key={t}>{e}</li>
                  ))}
                </ul>
                <p>Completează descrierea cu răspunsurile și solicită o nouă propunere.</p>
              </div>
            )}
            {u.warnings.length > 0 && (
              <div className="info-note">
                {u.warnings.map((e, t) => (
                  <p key={t}>{e}</p>
                ))}
              </div>
            )}
            <Field label="Formula propusă · lei / UM">
              <Textarea
                value={u.formula}
                onChange={(e) => {
                  (d({
                    ...u,
                    formula: e.target.value,
                  }),
                    v(false));
                }}
                disabled={n}
              />
            </Field>
            <Field label="Denumirea materiei prime">
              <Input
                value={u.materialName}
                onChange={(e) => {
                  (d({
                    ...u,
                    materialName: e.target.value,
                  }),
                    v(false));
                }}
                disabled={n}
              />
            </Field>
            {u.inputs.length > 0 && (
              <div className="form-grid">
                {u.inputs.map((t, r) => (
                  <Field key={t.key} label={t.label} hint={t.key}>
                    <UnitNumberInput
                      unit={
                        'lei / ' +
                        (o === 'category' ? 'UM' : e.products.find((e) => e.id === o)?.unit || 'UM')
                      }
                      value={t.value}
                      disabled={n}
                      onChange={(e) => {
                        (d({
                          ...u,
                          inputs: u.inputs.map((t, n) =>
                            r === n
                              ? {
                                  ...t,
                                  value: e,
                                }
                              : t,
                          ),
                        }),
                          v(false));
                      }}
                    />
                  </Field>
                ))}
              </div>
            )}
            {k?.error ? (
              <p className="error-banner">{k.error}</p>
            ) : (
              <>
                <div className="panel-title">
                  <h3>Impact înainte de aplicare</h3>
                  <span>
                    {k?.rows.length}
                    {k?.rows.length === 1 ? ' produs afectat' : ' produse afectate'}
                  </span>
                </div>
                {k?.rows.length ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Produs</TableHead>
                        <TableHead className="num">Cost actual</TableHead>
                        <TableHead className="num">Cost propus</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {k.rows.slice(0, 12).map((e) => (
                        <TableRow key={e.id}>
                          <TableCell>{e.name}</TableCell>
                          <TableCell className="num">
                            {e.before.ok ? formatLei(e.before.base) : 'De completat'}
                          </TableCell>
                          <TableCell className="num">
                            {e.after.ok ? (
                              formatLei(e.after.base)
                            ) : (
                              <span className="unavailable" title={e.after.error}>
                                {e.after.error}
                              </span>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <p className="subtle-note">
                    Formula familiei va fi folosită de produsele noi sau de cele care preiau modelul familiei.
                  </p>
                )}
                {k && k.rows.length > 12 && (
                  <p className="help-text">
                    {'Primele 12 din '}
                    {k.rows.length}
                    {' produse.'}
                  </p>
                )}
              </>
            )}
            <label className="check-label">
              <Checkbox
                checked={g}
                disabled={n || !!k?.error || u.questions.length > 0}
                onCheckedChange={(e) => v(e === true)}
              />
              Am verificat formula, unitățile și efectul asupra produselor.
            </label>
            <Button
              disabled={n || !g || !!k?.error || u.questions.length > 0}
              onClick={() => {
                (t((e) => A(e, u)),
                  d(null),
                  v(false),
                  toast.success(
                    'Formula a fost aplicată în ciornă. Salvează ediția, apoi activeaz-o pentru agenți.',
                  ));
              }}
            >
              <CheckIcon />
              Aplică în ediția în lucru
            </Button>
          </div>
        )}
      </section>
    </>
  );
}
