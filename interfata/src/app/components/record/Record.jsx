import * as React from 'react';
import { DropdownMenu } from 'radix-ui';
import './record.css';
import { ChevronDownIcon, ChevronRightIcon, EllipsisIcon } from '../../icons';

// Structura paginilor, după principiile Salesforce Lightning (doar organizare și interfață):
// antetul înregistrării (tip · titlu · câmpuri-cheie · acțiuni), secțiuni pliabile, câmpuri etichetă / valoare,
// liste asociate (carduri cu număr și „Vezi tot”), cronologie și antetul listelor (număr, căutare, filtre).

var cx = (...a) => a.filter(Boolean).join(' ');
var store = {
  get(k) {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, v);
    } catch {}
  },
};

/** Lățimea ecranului sub care pagina trece pe o coloană (telefon). */
export function useNarrow(max = 767) {
  let q = '(max-width: ' + max + 'px)',
    [n, setN] = React.useState(() => typeof window !== 'undefined' && window.matchMedia?.(q).matches);
  React.useEffect(() => {
    let m = window.matchMedia(q),
      f = () => setN(m.matches);
    m.addEventListener('change', f);
    f();
    return () => m.removeEventListener('change', f);
  }, [q]);
  return n;
}

/** Pictograma tipului de înregistrare (pătrat colorat, ca în Salesforce). */
export function ObjectIcon({ icon: Icon, tone = 'brand', size = 'md' }) {
  return (
    <span className={cx('rec-icon', 'tone-' + tone, 'size-' + size)} aria-hidden="true">
      {Icon ? <Icon size={size === 'sm' ? 14 : 18} /> : null}
    </span>
  );
}

/**
 * Acțiunile: primele `visible` ca butoane, restul în meniul „⋯”. Pe telefon rămâne vizibilă doar prima.
 * actions: [{ key, label, icon, onClick, variant: 'brand'|'neutral', disabled, title, href }]
 */
export function ActionGroup({ actions = [], visible = 3, label = 'Mai multe acțiuni' }) {
  let narrow = useNarrow(),
    list = actions.filter(Boolean),
    n = narrow ? 1 : visible,
    shown = list.slice(0, n),
    more = list.slice(n);
  return (
    <div className="rec-actions">
      {shown.map((a) => (
        <ActionButton key={a.key || a.label} a={a} />
      ))}
      {more.length > 0 && (
        <DropdownMenu.Root>
          <DropdownMenu.Trigger asChild>
            <button type="button" className="rec-btn neutral icon" aria-label={label} title={label}>
              <EllipsisIcon size={16} />
            </button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content className="rec-menu" align="end" sideOffset={4}>
              {more.map((a) => (
                <DropdownMenu.Item
                  key={a.key || a.label}
                  className="rec-menu-item"
                  disabled={a.disabled}
                  onSelect={() => (a.href ? window.open(a.href, a.target || '_self') : a.onClick?.())}
                >
                  {a.icon && <a.icon size={14} />}
                  {a.label}
                </DropdownMenu.Item>
              ))}
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
      )}
    </div>
  );
}

function ActionButton({ a }) {
  let body = (
    <>
      {a.icon && <a.icon size={14} />}
      <span>{a.label}</span>
    </>
  );
  return a.href ? (
    <a className={cx('rec-btn', a.variant || 'neutral')} href={a.href} target={a.target} title={a.title}>
      {body}
    </a>
  ) : (
    <button
      type="button"
      className={cx('rec-btn', a.variant || 'neutral')}
      disabled={a.disabled}
      title={a.title}
      onClick={a.onClick}
    >
      {body}
    </button>
  );
}

/**
 * Antetul unei înregistrări: tip (etichetă mică), titlu, subtitlu, insigne, acțiuni și câmpurile-cheie
 * („highlights”). fields: [{ label, value, wide }]
 */
export function RecordHeader({
  icon,
  tone,
  objectLabel,
  title,
  subtitle,
  badges,
  actions,
  visibleActions,
  fields,
  titleAs: Title = 'h2',
  subtitleAs: Subtitle = 'p',
}) {
  return (
    <header className="rec-header">
      <div className="rec-header-top">
        <ObjectIcon icon={icon} tone={tone} />
        <div className="rec-header-title">
          {objectLabel && <span className="rec-object">{objectLabel}</span>}
          <Title className="rec-title">{title}</Title>
          {subtitle && <Subtitle className="rec-subtitle">{subtitle}</Subtitle>}
        </div>
        {actions?.length > 0 && <ActionGroup actions={actions} visible={visibleActions} />}
      </div>
      {badges && <div className="rec-badges">{badges}</div>}
      {fields?.filter(Boolean).length > 0 && (
        <dl className="rec-highlights">
          {fields.filter(Boolean).map((f) => (
            <div key={f.label} className={f.wide ? 'wide' : undefined}>
              <dt>{f.label}</dt>
              <dd>{f.value ?? '—'}</dd>
            </div>
          ))}
        </dl>
      )}
    </header>
  );
}

/** Secțiune pliabilă (bandă gri cu săgeată); starea deschis / închis se ține minte pe acest calculator. */
export function RecordSection({ id, title, count, actions, defaultOpen = true, children, className }) {
  let key = id ? 'rec-section:' + id : null,
    [open, setOpen] = React.useState(() => {
      let v = key && store.get(key);
      return v == null ? defaultOpen : v === '1';
    });
  return (
    <section className={cx('rec-section', open ? 'open' : 'closed', className)} data-section={id}>
      <div className="rec-section-head">
        <button
          type="button"
          className="rec-section-toggle"
          aria-expanded={open}
          onClick={() => {
            setOpen(!open);
            key && store.set(key, open ? '0' : '1');
          }}
        >
          {open ? <ChevronDownIcon size={15} /> : <ChevronRightIcon size={15} />}
          <span>{title}</span>
          {count != null && <small>{count}</small>}
        </button>
        {actions && <div className="rec-section-actions">{actions}</div>}
      </div>
      {open && <div className="rec-section-body">{children}</div>}
    </section>
  );
}

/** Câmpuri etichetă / valoare pe două coloane (una pe telefon). */
export function FieldGrid({ children, columns = 2 }) {
  return <dl className={cx('rec-fields', 'cols-' + columns)}>{children}</dl>;
}
export function FieldItem({ label, children, wide, hint }) {
  return (
    <div className={cx('rec-field', wide && 'wide')}>
      <dt>{label}</dt>
      <dd>
        {children ?? '—'}
        {hint && <small>{hint}</small>}
      </dd>
    </div>
  );
}

/** Listă asociată: card cu pictogramă, titlu (număr), acțiune în antet și „Vezi tot” jos. */
export function RelatedCard({ icon, tone, title, count, actions, children, footer, empty, className }) {
  return (
    <section className={cx('rec-related', className)}>
      <div className="rec-related-head">
        <ObjectIcon icon={icon} tone={tone} size="sm" />
        <h3>
          {title}
          {count != null && <span> ({count})</span>}
        </h3>
        {actions && <div className="rec-related-actions">{actions}</div>}
      </div>
      <div className="rec-related-body">
        {count === 0 && empty ? <p className="rec-empty">{empty}</p> : children}
      </div>
      {footer && <div className="rec-related-foot">{footer}</div>}
    </section>
  );
}

/** Cronologie (activitate): pictogramă pe linie, titlu, dată în dreapta, detalii. */
export function Timeline({ items, limit, onAll, allLabel = 'Vezi tot istoricul' }) {
  let [all, setAll] = React.useState(false),
    shown = limit && !all ? items.slice(0, limit) : items;
  return (
    <>
      <ol className="rec-timeline">
        {shown.map((it) => (
          <li key={it.id} className={cx('tone-' + (it.tone || 'neutral'))}>
            <span className="rec-timeline-dot" aria-hidden="true">
              {it.icon ? <it.icon size={12} /> : null}
            </span>
            <div className="rec-timeline-main">
              <div className="rec-timeline-row">
                <b>{it.title}</b>
                {it.meta && <time>{it.meta}</time>}
              </div>
              {it.sub && <p className="rec-timeline-sub">{it.sub}</p>}
              {it.body && <div className="rec-timeline-body">{it.body}</div>}
            </div>
          </li>
        ))}
      </ol>
      {limit && items.length > limit && (
        <button type="button" className="rec-link-all" onClick={() => (onAll ? onAll() : setAll(!all))}>
          {all ? 'Arată mai puține' : allLabel + ' (' + items.length + ')'}
        </button>
      )}
    </>
  );
}

/** Pagina înregistrării: coloana principală + coloana listelor asociate; pe telefon, file „Detalii / Asociate”. */
export function RecordLayout({ main, aside, mainLabel = 'Detalii', asideLabel = 'Asociate', asideCount }) {
  let narrow = useNarrow(),
    [tab, setTab] = React.useState('main');
  if (!aside) return <div className="rec-layout single">{main}</div>;
  if (narrow)
    return (
      <div className="rec-layout narrow">
        <div className="rec-tabs" role="tablist">
          <button type="button" role="tab" aria-selected={tab === 'main'} onClick={() => setTab('main')}>
            {mainLabel}
          </button>
          <button type="button" role="tab" aria-selected={tab === 'aside'} onClick={() => setTab('aside')}>
            {asideLabel}
            {asideCount != null && <small>{asideCount}</small>}
          </button>
        </div>
        {tab === 'main' ? main : aside}
      </div>
    );
  // Containerul decide coloanele după lățimea lui (nu a ecranului): în dialog, lângă o listă etc.
  return (
    <div className="rec-wrap">
      <div className="rec-layout">
        <div className="rec-main">{main}</div>
        <aside className="rec-aside">{aside}</aside>
      </div>
    </div>
  );
}

/** Antetul unei liste: pictogramă, titlu, „N elemente · sortat după …”, căutare, filtre, acțiuni. */
export function ListHeader({
  icon,
  tone,
  title,
  count,
  unit = ['element', 'elemente'],
  sort,
  children,
  actions,
}) {
  return (
    <div className="rec-list-head">
      <div className="rec-list-title">
        <ObjectIcon icon={icon} tone={tone} size="sm" />
        <div>
          <h2>{title}</h2>
          {count != null && (
            <p>
              {count} {count === 1 ? unit[0] : unit[1]}
              {sort ? ' · sortat după ' + sort : ''}
            </p>
          )}
        </div>
        {actions && <div className="rec-list-actions">{actions}</div>}
      </div>
      {children && <div className="rec-list-tools">{children}</div>}
    </div>
  );
}

/** Insignă de stare (verde / galben / albastru / roșu / gri). */
export function Badge({ tone = 'neutral', children, title }) {
  return (
    <span className={'rec-badge tone-' + tone} title={title}>
      {children}
    </span>
  );
}
