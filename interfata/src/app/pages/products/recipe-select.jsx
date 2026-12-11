import { Field, SelectField } from '../../components/ui/form-controls';
import { formatNumber, sectionNames } from '../../lib/format';
import { recipeById, recipeEurKg, recipesForSection } from '../../engine/recipes';
import { focusTo } from '../../lib/focus';

// 2.16.0 · Alegerea rețetei (lista comună de materii prime) la flacoanele PE/PP și la reperele din Injecție.

/** Textul unei rețete în listă: numele și prețul pe kilogram (sau ce lipsește). */
export function recipeLabel(state, r) {
  try {
    let eur = recipeEurKg(state, r.id),
      fx = state.config?.fx;
    return (
      r.name +
      ' · ' +
      formatNumber(eur, 3) +
      ' €/kg' +
      (fx ? ' (' + formatNumber(eur * fx, 2) + ' lei/kg)' : '')
    );
  } catch (e) {
    return r.name + ' · ' + e.message.replace(/\.$/, '');
  }
}

/**
 * Câmpul „Rețeta de materii prime”. `inherit`: textul opțiunii „ca familia” (null = fără opțiune de moștenire;
 * atunci prima opțiune este „Alege rețeta”).
 */
export function RecipeField({ state, section, value, onChange, disabled, inherit = null, label, hint, go }) {
  let list = recipesForSection(state, section, value),
    none = inherit != null ? inherit : 'Alege rețeta';
  return (
    <Field
      label={label || 'Rețeta de materii prime'}
      hint={
        hint ??
        (list.length
          ? undefined
          : 'Nicio rețetă pentru ' +
            sectionNames[section] +
            ' încă: se fac în Cheltuieli → Materii prime & rețete.')
      }
    >
      <SelectField
        disabled={disabled}
        value={value || 'none'}
        onChange={(v) => onChange(v === 'none' ? null : v)}
        options={[
          { value: 'none', label: none },
          ...list.map((r) => ({ value: r.id, label: recipeLabel(state, r) })),
        ]}
      />
      {go && (
        <button
          type="button"
          className="text-link"
          onClick={() =>
            focusTo(go, 'expenses', { tab: 'materials', kind: 'recipe', recipeId: value || undefined })
          }
        >
          {value && recipeById(state, value) ? 'Deschide rețeta' : 'Rețetele de materii prime'}
        </button>
      )}
    </Field>
  );
}
