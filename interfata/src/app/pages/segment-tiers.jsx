import './closures.css';
import { PlusIcon, Trash2Icon } from '../icons';
import { Button } from '../components/ui/button-dialog';
import { CheckboxField, NativeSelect, UnitNumberInput } from '../components/ui/form-controls';
import { familyNames, formatNumber, segmentNames } from '../lib/format';
import { FLEX_FAMILY } from '../engine/flex';
import { randomId } from './SalesWizard';

// Încadrarea producătorilor după cantitate. Regulile sunt pe familie (divizie), opțional pe familie flexibilă;
// distribuitorii și persoanele fizice nu se reîncadrează. Minimul de fabricație rămâne o regulă separată.

export function SegmentTiersPanel({ state, edit, locked, family }) {
  let rules = (state.segmentTiers || []).filter((r) => r.family === family),
    flexFamilies = state.flexSettings?.families || [],
    set = (id, patch) =>
      edit((s) => {
        Object.assign(
          s.segmentTiers.find((r) => r.id === id),
          patch,
        );
      }),
    unitOf = (r) => (r.unit === 'kg' ? 'kg' : r.unit);
  return (
    <section className="panel tiers-panel">
      <div className="panel-title">
        <div>
          <h2>Încadrarea producătorilor după cantitate · {familyNames[family]}</h2>
          <p className="muted">
            Clienții marcați producător mic, mediu sau mare primesc categoria după cantitatea fiecărui reper
            din ofertă. Distribuitorii și persoanele fizice își păstrează politica. Pragul exact intră în
            categoria superioară. Minimul de fabricație al produsului se verifică separat.
          </p>
        </div>
        <Button
          size="sm"
          variant="outline"
          disabled={locked}
          onClick={() =>
            edit((s) => {
              s.segmentTiers ??= [];
              s.segmentTiers.push({
                id: randomId(),
                family,
                flexFamilyId: null,
                unit: family === FLEX_FAMILY ? 'kg' : 'buc',
                medium: family === FLEX_FAMILY ? 1000 : 10000,
                large: family === FLEX_FAMILY ? 5000 : 50000,
                active: true,
              });
            })
          }
        >
          <PlusIcon size={14} />
          Regulă
        </Button>
      </div>
      <div className="panel-pad">
        {!rules.length && (
          <p className="muted">
            Nicio regulă: categoria clientului se aplică așa cum este aleasă la ofertare (de exemplu la PET,
            unde încadrarea poate depinde de baxuri, paleți sau încărcarea transportului).
          </p>
        )}
        {rules.map((r) => (
          <div key={r.id} className="tier-rule">
            {family === FLEX_FAMILY && (
              <NativeSelect
                label="Familia flexibilă a regulii"
                disabled={locked}
                value={r.flexFamilyId ?? ''}
                options={[
                  { value: '', label: 'Toate familiile flexibile' },
                  ...flexFamilies.map((f) => ({ value: f.id, label: f.name })),
                ]}
                onChange={(v) => set(r.id, { flexFamilyId: v || null })}
              />
            )}
            <NativeSelect
              label="Unitatea regulii"
              disabled={locked}
              value={r.unit}
              options={(family === FLEX_FAMILY ? ['kg'] : ['buc', 'kg', 'rolă', 'set']).map((u) => ({
                value: u,
                label: 'în ' + u,
              }))}
              onChange={(v) => set(r.id, { unit: v })}
            />
            <label className="tier-field">
              <span>{segmentNames.medium} de la</span>
              <UnitNumberInput
                unit={unitOf(r)}
                label="Prag producător mediu"
                disabled={locked}
                value={r.medium}
                onChange={(v) => set(r.id, { medium: v ?? 0 })}
              />
            </label>
            <label className="tier-field">
              <span>{segmentNames.large} de la</span>
              <UnitNumberInput
                unit={unitOf(r)}
                label="Prag producător mare"
                disabled={locked}
                value={r.large}
                onChange={(v) => set(r.id, { large: v ?? 0 })}
              />
            </label>
            <CheckboxField disabled={locked} checked={r.active} onChange={(v) => set(r.id, { active: v })}>
              Activă
            </CheckboxField>
            <Button
              size="icon"
              variant="ghost"
              aria-label="Șterge regula"
              disabled={locked}
              onClick={() =>
                edit((s) => {
                  s.segmentTiers = s.segmentTiers.filter((x) => x.id !== r.id);
                })
              }
            >
              <Trash2Icon size={14} />
            </Button>
            <small className="tier-summary">
              {'sub '}
              {formatNumber(r.medium, 0)} {unitOf(r)} → {segmentNames.small}
              {' · '}
              {formatNumber(r.medium, 0)}–
              {formatNumber(
                Math.max(r.medium, r.large - (r.unit === 'kg' ? 0.001 : 1)),
                r.unit === 'kg' ? 3 : 0,
              )}{' '}
              {unitOf(r)} → {segmentNames.medium}
              {' · de la '}
              {formatNumber(r.large, 0)} {unitOf(r)} → {segmentNames.large}
              {r.large < r.medium ? ' · pragul mare trebuie să fie ≥ pragul mediu' : ''}
            </small>
          </div>
        ))}
      </div>
    </section>
  );
}
