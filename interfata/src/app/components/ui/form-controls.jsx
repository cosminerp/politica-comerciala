import * as React from 'react';
import { Select as SelectPrimitive } from 'radix-ui';
import { CheckIcon, ChevronDownIcon, ChevronUpIcon, UploadIcon } from '../../icons';
import { cn } from './button-dialog';
import { formatNumber, formatVolumeText } from '../../lib/format';
import { Checkbox } from './alert-checkbox-table';

export function Input({ className: e, type: t, ...n }) {
  return (
    <input
      type={t}
      data-slot="input"
      className={cn(
        'h-9 w-full min-w-0 rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-xs transition-[color,box-shadow] outline-none selection:bg-primary selection:text-primary-foreground file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm dark:bg-input/30',
        'focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50',
        'aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40',
        e,
      )}
      {...n}
    />
  );
}
export function Select({ ...e }) {
  return <SelectPrimitive.Root data-slot="select" {...e} />;
}
export function SelectValue({ ...e }) {
  return <SelectPrimitive.Value data-slot="select-value" {...e} />;
}
export function SelectTrigger({ className: e, size: t = 'default', children: n, ...r }) {
  return (
    <SelectPrimitive.Trigger
      data-slot="select-trigger"
      data-size={t}
      className={cn(
        "flex w-fit items-center justify-between gap-2 rounded-md border border-input bg-transparent px-3 py-2 text-sm whitespace-nowrap shadow-xs transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 data-[placeholder]:text-muted-foreground data-[size=default]:h-9 data-[size=sm]:h-8 *:data-[slot=select-value]:line-clamp-1 *:data-[slot=select-value]:flex *:data-[slot=select-value]:items-center *:data-[slot=select-value]:gap-2 dark:bg-input/30 dark:hover:bg-input/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_svg:not([class*='text-'])]:text-muted-foreground",
        e,
      )}
      {...r}
    >
      {n}
      <SelectPrimitive.Icon asChild={true}>
        <ChevronDownIcon className="size-4 opacity-50" />
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  );
}
export function SelectContent({
  className: e,
  children: t,
  position: n = 'item-aligned',
  align: r = 'center',
  ...i
}) {
  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Content
        data-slot="select-content"
        className={cn(
          'relative z-50 max-h-(--radix-select-content-available-height) min-w-[8rem] origin-(--radix-select-content-transform-origin) overflow-x-hidden overflow-y-auto rounded-md border bg-popover text-popover-foreground shadow-md data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95',
          n === 'popper' &&
            'data-[side=bottom]:translate-y-1 data-[side=left]:-translate-x-1 data-[side=right]:translate-x-1 data-[side=top]:-translate-y-1',
          e,
        )}
        position={n}
        align={r}
        {...i}
      >
        <SelectScrollUpButton />
        <SelectPrimitive.Viewport
          className={cn(
            'p-1',
            n === 'popper' &&
              'h-[var(--radix-select-trigger-height)] w-full min-w-[var(--radix-select-trigger-width)] scroll-my-1',
          )}
        >
          {t}
        </SelectPrimitive.Viewport>
        <SelectScrollDownButton />
      </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
  );
}
export function SelectItem({ className: e, children: t, ...n }) {
  return (
    <SelectPrimitive.Item
      data-slot="select-item"
      className={cn(
        "relative flex w-full cursor-default items-center gap-2 rounded-sm py-1.5 pr-8 pl-2 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_svg:not([class*='text-'])]:text-muted-foreground *:[span]:last:flex *:[span]:last:items-center *:[span]:last:gap-2",
        e,
      )}
      {...n}
    >
      <span
        data-slot="select-item-indicator"
        className="absolute right-2 flex size-3.5 items-center justify-center"
      >
        <SelectPrimitive.ItemIndicator>
          <CheckIcon className="size-4" />
        </SelectPrimitive.ItemIndicator>
      </span>
      <SelectPrimitive.ItemText>{t}</SelectPrimitive.ItemText>
    </SelectPrimitive.Item>
  );
}
export function SelectScrollUpButton({ className: e, ...t }) {
  return (
    <SelectPrimitive.ScrollUpButton
      data-slot="select-scroll-up-button"
      className={cn('flex cursor-default items-center justify-center py-1', e)}
      {...t}
    >
      <ChevronUpIcon className="size-4" />
    </SelectPrimitive.ScrollUpButton>
  );
}
export function SelectScrollDownButton({ className: e, ...t }) {
  return (
    <SelectPrimitive.ScrollDownButton
      data-slot="select-scroll-down-button"
      className={cn('flex cursor-default items-center justify-center py-1', e)}
      {...t}
    >
      <ChevronDownIcon className="size-4" />
    </SelectPrimitive.ScrollDownButton>
  );
}
// 2.16.0: lista se actualizează odată cu denumirile din ediție (lib/format.js → applyLabels).
export { familyOptions } from '../../lib/format';
export function SelectField({ value: e, onChange: t, options: n, disabled: r = false, label: i }) {
  return (
    <Select value={e} onValueChange={t} disabled={r}>
      <SelectTrigger className="w-full" aria-label={i || 'Selectează'}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {n.map((e) => (
          <SelectItem key={e.value} value={e.value}>
            {formatVolumeText(e.label)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
export function Field({ label: e, children: t, hint: n, ...rest }) {
  // 2.24.0: atributele în plus (ex. data-cost) ajung pe etichetă, pentru salturile din valorile calculate.
  return (
    <label className="field" {...rest}>
      <span>{e}</span>
      {t}
      {n && <small>{n}</small>}
    </label>
  );
}
// integer: doar cifre (punctul de mii se ignoră); signed: permite minus. Corectura la scriere: lib/input-guard.js.
export function NumberInput({
  value: e,
  onChange: t,
  disabled: n = false,
  percent: r = false,
  label: i,
  describedBy: a,
  placeholder: o = 'De completat',
  integer: g = false,
  signed: m = false,
}) {
  let s = (e) => (e == null ? '' : String(Number((e * (r ? 100 : 1)).toFixed(6))).replace('.', ',')),
    [c, l] = React.useState(s(e)),
    [u, d] = React.useState(false);
  return (
    React.useEffect(() => {
      u || l(s(e));
    }, [e, u, r]),
    (
      <Input
        aria-label={i}
        aria-describedby={a}
        type="text"
        inputMode={g && !m ? 'numeric' : 'decimal'}
        data-kind={g ? 'integer' : undefined}
        data-signed={m ? '1' : undefined}
        disabled={n}
        value={c}
        placeholder={o}
        onFocus={(e) => {
          (d(true), e.target.select());
        }}
        onBlur={() => {
          (d(false), l(s(e)));
        }}
        onChange={(e) => {
          let n = e.target.value;
          (m ? /^-?\d*(?:[.,]\d*)?$/ : /^\d*(?:[.,]\d*)?$/).test(n) &&
            (l(n),
            n === '' ? t(null) : !/^-?[.,]?$/.test(n) && t(Number(n.replace(',', '.')) / (r ? 100 : 1)));
        }}
      />
    )
  );
}
var INT_UNITS = /^(buc|cutii|paleți|tăvițe|octabine|seturi|set|role|rolă|saci|bax|zile)(?!\p{L})/u;
export function UnitNumberInput({ unit: e, ...t }) {
  let n = React.useId(),
    attached = ['mm', 'ml', 'L'].includes(e);
  return (
    <div className={'number-with-unit' + (attached ? ' unit-attached' : '')}>
      <NumberInput
        integer={t.integer ?? INT_UNITS.test(String(e || ''))}
        {...t}
        // 2.18.0: la unitatea lipită de număr (mm, ml) textul „De completat” s-ar lipi de ea.
        placeholder={t.placeholder ?? (attached ? '—' : undefined)}
        describedBy={[t.describedBy, n].filter(Boolean).join(' ')}
      />
      <span id={n}>{e}</span>
    </div>
  );
}
export function VolumeInput({ value: e, onChange: t, ...n }) {
  let [r, i] = React.useState((e ?? 0) >= 1e3),
    [a, o] = React.useState(false);
  return (
    React.useEffect(() => {
      a || i((e ?? 0) >= 1e3);
    }, [e, a]),
    (
      <div onFocusCapture={() => o(true)} onBlurCapture={() => o(false)}>
        <UnitNumberInput
          {...n}
          value={e == null ? e : e / (r ? 1e3 : 1)}
          unit={r ? 'L' : 'ml'}
          onChange={(e) => t(e == null ? null : e * (r ? 1e3 : 1))}
        />
      </div>
    )
  );
}
export function CheckboxField({ children: e, checked: t, onChange: n, disabled: r = false }) {
  return (
    <label className="check-label">
      <Checkbox disabled={r} checked={t} onCheckedChange={(e) => n(e === true)} />
      <span>{e}</span>
    </label>
  );
}
export function FreightFields({ p: e, up: t, locked: n, cap: r = false }) {
  return (
    <div className="form-grid">
      <Field label="Transport până la Focșani">
        <SelectField
          disabled={n}
          value={e.freightMode}
          onChange={(e) => t('freightMode', e)}
          options={[
            {
              value: 'unknown',
              label: 'De precizat',
            },
            {
              value: 'included',
              label: 'Inclus în preț',
            },
            {
              value: 'shipment',
              label: 'Separat',
            },
          ]}
        />
      </Field>
      <Field label="Paleți suprapuși">
        <SelectField
          disabled={n || r}
          value={String(e.stackLevels)}
          onChange={(e) => t('stackLevels', Number(e))}
          options={[
            {
              value: '2',
              label: 'Da · 52 paleți/camion',
            },
            {
              value: '1',
              label: 'Nu · 26 paleți/camion',
            },
          ]}
        />
      </Field>
      <Field label={r ? 'Capacitate cutie' : 'Capacitate bax / octabin'}>
        <UnitNumberInput
          unit={r ? 'buc / cutie' : 'buc / bax'}
          disabled={n}
          value={e.unitsPerBox}
          onChange={(e) => t('unitsPerBox', e)}
        />
      </Field>
      <Field label="Cutii pe palet">
        <UnitNumberInput
          unit="cutii / palet"
          disabled={n}
          value={e.boxesPerPallet}
          onChange={(e) => t('boxesPerPallet', e)}
        />
      </Field>
      {e.freightMode === 'shipment' && (
        <>
          <Field label="Paleți în această livrare">
            <UnitNumberInput
              unit="paleți"
              disabled={n}
              value={e.palletsPerShipment}
              onChange={(e) => t('palletsPerShipment', e)}
            />
          </Field>
          <Field label="Moneda transportului">
            <SelectField
              disabled={n}
              value={e.freightCurrency}
              onChange={(e) => t('freightCurrency', e)}
              options={[
                {
                  value: 'RON',
                  label: 'Lei',
                },
                {
                  value: 'EUR',
                  label: 'Euro',
                },
              ]}
            />
          </Field>
          <Field
            label="Costul transportului pentru capace"
            hint="Pentru un camion mixt, introduci numai costul alocat acestui lot de capace."
          >
            <UnitNumberInput
              unit={e.freightCurrency === 'EUR' ? '€' : 'lei'}
              label="Cost transport capace"
              disabled={n}
              value={e.freight}
              onChange={(e) => t('freight', e)}
            />
          </Field>
          <div className="subtle-note">
            {formatNumber((e.unitsPerBox || 0) * (e.boxesPerPallet || 0), 0)}
            {' buc/palet · '}
            {formatNumber((e.unitsPerBox || 0) * (e.boxesPerPallet || 0) * e.stackLevels, 0)}
            {' buc/stivă'}
          </div>
        </>
      )}
    </div>
  );
}
export function NativeSelect({ value: e, onChange: t, options: n, disabled: r = false, label: i }) {
  return (
    <select
      className="native-choice"
      value={e}
      disabled={r}
      aria-label={i || 'Selectează'}
      onChange={(e) => t(e.target.value)}
    >
      {n.map((e) => (
        <option key={e.value} value={e.value}>
          {formatVolumeText(e.label)}
        </option>
      ))}
    </select>
  );
}
export function Textarea({ className: e, ...t }) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        'flex field-sizing-content min-h-16 w-full rounded-md border border-input bg-transparent px-3 py-2 text-base shadow-xs transition-[color,box-shadow] outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30 dark:aria-invalid:ring-destructive/40',
        e,
      )}
      {...t}
    />
  );
}
export var foldSearchText = (e) =>
  e
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLocaleLowerCase('ro');
export function MultiSelectFilter({
  label: e,
  values: t,
  options: n,
  onChange: r,
  emptyLabel: i = 'Toate',
  names = false,
}) {
  return (
    <details
      className="offer-multi-filter"
      onBlur={(e) => {
        e.relatedTarget && !e.currentTarget.contains(e.relatedTarget) && (e.currentTarget.open = false);
      }}
    >
      <summary>
        {e}
        {': '}
        {/* names: alegerile cu numele lor (ex. secțiile unei rețete), nu doar câte sunt. */}
        {(names && t.length
          ? n
              .filter((o) => t.includes(o.value))
              .map((o) => o.label)
              .join(', ')
          : null) ||
          t.length ||
          i}
      </summary>
      <div className="offer-multi-options">
        <button onClick={() => r([])}>{i === 'Niciuna' ? 'Golește' : 'Toate opțiunile'}</button>
        {n.map((e) => (
          <label key={e.value}>
            <input
              type="checkbox"
              checked={t.includes(e.value)}
              onChange={(n) => r(n.target.checked ? [...t, e.value] : t.filter((t) => t !== e.value))}
            />
            {e.label}
          </label>
        ))}
      </div>
    </details>
  );
}

/** 2.19.0 · Alegerea unui fișier, cu textul în română (fără „Choose File / No file chosen” al browserului). */
export function FilePicker({ id, accept, disabled, onFile, label = 'Alege fișierul' }) {
  let ref = React.useRef(null),
    [name, setName] = React.useState('');
  return (
    <span className="file-picker">
      <input
        ref={ref}
        id={id}
        type="file"
        hidden
        accept={accept}
        disabled={disabled}
        onChange={(e) => {
          let f = e.target.files?.[0];
          (f && (setName(f.name), onFile(f)), (e.target.value = ''));
        }}
      />
      <button
        type="button"
        className="file-picker-btn"
        disabled={disabled}
        onClick={() => ref.current?.click()}
      >
        <UploadIcon size={14} />
        {label}
      </button>
      <small className="muted">{name || 'niciun fișier ales'}</small>
    </span>
  );
}
