import * as React from 'react';
import {
  Badge,
  FieldGrid,
  FieldItem,
  ListHeader,
  RecordHeader,
  RecordLayout,
  RecordSection,
  RelatedCard,
} from '../../components/record/Record';
import { Field, Input } from '../../components/ui/form-controls';
import { EyeIcon, FileCheckIcon, FileTextIcon, PencilIcon, PlusIcon, UsersIcon, XIcon } from '../../icons';
import { useFocus } from '../../lib/focus';
import { BackLink, dateRo, numInput, parseNum } from '../procurement/ach-common';
import { DocEditor, ImageField, IssueDialog } from './DocEditor';
import { KIND_LABEL, docApi, pdfUrl, run, useDocs } from './docs-common';
import { plural } from '../../lib/format';

// Dosarele produselor: lista pe categorii (saci menajeri · PPWR, doze PET · fișe de prezentare), produsele fără dosar,
// fișa dosarului (datele produsului, documentele cu reviziile lor, variantele pe client) și editorul.

function DocState({ d, t }) {
  let doc = d.docs[t];
  if (!doc?.last) return <Badge tone="neutral">neemis</Badge>;
  return (
    <span className="dk-state">
      <Badge tone="green">Rev. {doc.last.rev}</Badge>
      {doc.pending?.length > 0 && <Badge tone="amber">ciornă</Badge>}
    </span>
  );
}

export function DossiersView() {
  let { boot, reload } = useDocs(),
    [sel, setSel] = React.useState(null),
    [editor, setEditor] = React.useState(null),
    [cat, setCat] = React.useState(''),
    [q, setQ] = React.useState(''),
    [creating, setCreating] = React.useState(null);
  useFocus('doc-home', (t) => {
    t.id && setSel(t.id);
    t.editor && setEditor(t.editor);
  });
  let dossier = sel && boot.dossiers.find((d) => d.id === sel);
  if (editor && dossier)
    return (
      <DocEditor
        key={editor.type + ':' + (editor.clientId || '')}
        dossier={dossier}
        type={editor.type}
        clientId={editor.clientId}
        onClose={() => setEditor(null)}
        onChanged={reload}
      />
    );
  if (dossier)
    return (
      <DossierRecord
        key={sel}
        d={dossier}
        onBack={() => setSel(null)}
        onEdit={(type, clientId) => setEditor({ type, clientId })}
      />
    );
  let match = (s) => !q || s.toLowerCase().includes(q.toLowerCase()),
    cats = boot.categories.filter((c) => !cat || c.id === cat);
  return (
    <div className="dk-list">
      <section className="panel ach-list">
        <ListHeader
          icon={FileCheckIcon}
          tone="green"
          title="Dosarele produselor"
          count={boot.dossiers.length}
          unit={['dosar', 'dosare']}
          sort="categorie și cod"
        >
          <Input
            className="rec-search"
            placeholder="Caută cod, produs, culoare…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label="Caută dosare"
          />
          <select
            className="native-choice"
            value={cat}
            onChange={(e) => setCat(e.target.value)}
            aria-label="Categoria"
          >
            <option value="">Toate categoriile</option>
            {boot.categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </ListHeader>
      </section>
      {cats.map((c) => {
        let rows = boot.dossiers.filter(
            (d) =>
              d.cat === c.id &&
              match(d.name + ' ' + Object.values(d.codes).join(' ') + ' ' + (d.product?.name || '')),
          ),
          free = boot.platform.filter((p) => p.cat === c.id && match(p.name));
        return (
          <RecordSection
            key={c.id}
            id={'doc-cat-' + c.id}
            title={c.name + ' · ' + KIND_LABEL[c.kind]}
            count={rows.length}
            actions={
              boot.me.can.edit &&
              free.length > 0 && (
                <button
                  type="button"
                  className="rec-btn brand"
                  onClick={() =>
                    run(
                      () => docApi('dossier/bulk', { cat: c.id }),
                      (r) =>
                        (r.created === 1 ? 'S-a creat 1 dosar' : 'S-au creat ' + r.created + ' dosare') +
                        ' cu datele din fișele primite.',
                    ).then((r) => r && reload())
                  }
                >
                  <PlusIcon size={14} /> {'Creează dosarele (' + free.length + ')'}
                </button>
              )
            }
          >
            {rows.length === 0 ? (
              <p className="muted ach-empty">
                {free.length
                  ? 'Niciun dosar încă. ' +
                    free.length +
                    (free.length === 1
                      ? ' produs din platformă așteaptă dosarul.'
                      : ' produse din platformă așteaptă dosarul.')
                  : 'Niciun produs din această categorie în platformă (' +
                    (c.kind === 'ppwr'
                      ? 'familia flexibilă a sacilor menajeri'
                      : 'familia PET, standardele #202 / #211') +
                    ').'}
              </p>
            ) : (
              <table className="ach-table dk-table-list">
                <thead>
                  <tr>
                    <th>Cod</th>
                    <th>Produs</th>
                    {c.types.map((t) => (
                      <th key={t}>{c.typeInfo[t].short}</th>
                    ))}
                    <th>Clienți</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((d) => (
                    <tr key={d.id} className="clickable" data-dossier={d.id} onClick={() => setSel(d.id)}>
                      <td>
                        <b>{d.codes[c.types[0]]}</b>
                      </td>
                      <td>
                        {d.name}
                        <small className="cell-small">
                          {d.product
                            ? d.product.name +
                              (d.product.active ? '' : ' · inactiv') +
                              (d.product.draft ? ' · nepublicat' : '')
                            : 'produsul nu mai există în platformă'}
                          {d.missing?.length ? ' · lipsesc: ' + d.missing.join(', ').toLowerCase() : ''}
                        </small>
                      </td>
                      {c.types.map((t) => (
                        <td key={t}>
                          <DocState d={d} t={t} />
                        </td>
                      ))}
                      <td>
                        {Object.keys(boot.offered?.[d.id] || {}).length}
                        {d.docs[c.types[0]]?.clients?.length ? (
                          <small className="cell-small">
                            {plural(d.docs[c.types[0]].clients.length, 'variantă', 'variante')}
                          </small>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {free.length > 0 && c.codeStyle !== 'key' && boot.me.can.edit && (
              <p className="dk-free">
                Fără dosar:{' '}
                {free.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className="dk-link"
                    onClick={() => setCreating({ cat: c, product: p })}
                  >
                    {p.name}
                  </button>
                ))}
              </p>
            )}
          </RecordSection>
        );
      })}
      {creating && (
        <DossierForm
          cat={creating.cat}
          product={creating.product}
          free={boot.platform.filter((p) => p.cat === creating.cat.id)}
          onClose={() => setCreating(null)}
          onSaved={async (d) => {
            setCreating(null);
            await reload();
            setSel(d.id);
          }}
        />
      )}
    </div>
  );
}

/** Formularul câmpurilor dosarului, după definițiile categoriei (aceleași reguli ca pe server). */
function FieldsForm({ cat, values, setValues, platform, effective }) {
  return (
    <div className="dk-fields">
      {cat.fields.map((f) => {
        let v = values[f.key],
          from = f.platform && platform?.[f.platform] != null ? platform[f.platform] : null,
          eff = effective?.[f.key],
          set = (x) => setValues((s) => ({ ...s, [f.key]: x }));
        if (f.type === 'image')
          return (
            <Field key={f.key} label={f.label} hint={f.hint}>
              <ImageField value={v ?? null} onChange={set} label={f.label} />
            </Field>
          );
        if (f.type === 'select')
          return (
            <Field
              key={f.key}
              label={f.label + (f.required ? ' *' : '')}
              hint={from != null && v == null ? 'Din platformă: ' + from : f.hint}
            >
              <select
                className="native-choice"
                value={v ?? ''}
                onChange={(e) => set(e.target.value || null)}
                aria-label={f.label}
              >
                <option value="">
                  {from != null ? 'Din platformă (' + from + ')' : f.default ? 'Implicit' : '—'}
                </option>
                {f.options.map(([k, l]) => (
                  <option key={k} value={k}>
                    {l}
                  </option>
                ))}
              </select>
            </Field>
          );
        if (f.type === 'text')
          return (
            <Field key={f.key} label={f.label + (f.required ? ' *' : '')} hint={f.hint}>
              <Input
                value={v ?? ''}
                maxLength={f.max}
                onChange={(e) => set(e.target.value || null)}
                aria-label={f.label}
              />
            </Field>
          );
        return (
          <Field
            key={f.key}
            label={f.label + (f.unit ? ' (' + f.unit + ')' : '') + (f.required ? ' *' : '')}
            hint={
              v == null && from != null
                ? 'Din platformă: ' + from
                : v == null && eff != null
                  ? 'Calculat: ' + eff
                  : f.hint
            }
          >
            <Input
              inputMode="decimal"
              value={v == null ? '' : typeof v === 'number' ? numInput(v) : v}
              placeholder={from != null ? String(from) : eff != null ? String(eff) : ''}
              onChange={(e) => set(e.target.value === '' ? null : e.target.value)}
              aria-label={f.label}
            />
          </Field>
        );
      })}
    </div>
  );
}

function cleanValues(cat, values) {
  let out = {};
  for (let f of cat.fields) {
    let v = values[f.key];
    if (v === undefined) continue;
    if ((f.type === 'num' || f.type === 'percent') && v !== null && v !== '') {
      let n = parseNum(v);
      if (!Number.isFinite(n)) throw new Error(f.label + ': scrieți un număr.');
      out[f.key] = n;
    } else out[f.key] = v === '' ? null : v;
  }
  return out;
}

/** 2.20.1: modelul (fișa existentă) potrivit produsului: standard + volum la doze; capacitate + culoare la saci. */
function presetIndex(cat, p) {
  let fold = (s) =>
      String(s ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase(),
    g = p?.guess || {};
  return (cat.presets || []).findIndex(
    (pr) =>
      (pr.standard != null && String(pr.standard) === String(p?.standard) && +pr.volume === +p?.volumeMl) ||
      (pr.capacity != null &&
        g.capacity != null &&
        +pr.capacity === +g.capacity &&
        fold(pr.color) === fold(g.color)),
  );
}

function DossierForm({ cat, product, free, onClose, onSaved }) {
  let [pid, setPid] = React.useState(product.id),
    [values, setValues] = React.useState({}),
    [index, setIndex] = React.useState(''),
    [preset, setPreset] = React.useState(''),
    [busy, setBusy] = React.useState(false),
    p = free.find((x) => x.id === pid),
    applyPreset = (i) => {
      let pr = cat.presets?.[i];
      setPreset(pr ? String(i) : '');
      if (!pr) return;
      let v = {};
      for (let f of cat.fields) pr[f.key] !== undefined && (v[f.key] = pr[f.key]);
      setValues(v);
      setIndex(pr.index ? String(pr.index) : '');
    };
  // Produsul ales are un model în fișele existente: se completează singur (se poate schimba).
  React.useEffect(() => {
    let i = presetIndex(cat, p);
    i >= 0 ? applyPreset(i) : (setPreset(''), setValues(p?.guess ? { ...p.guess } : {}), setIndex(''));
  }, [pid]);
  async function create() {
    setBusy(true);
    let r = await run(
      () =>
        docApi('dossier/save', {
          productId: pid,
          fields: cleanValues(cat, values),
          ...(index ? { index: +index } : {}),
        }),
      'Dosarul a fost creat.',
    );
    setBusy(false);
    r && onSaved(r.dossier);
  }
  return (
    <div className="dk-modal" role="dialog" aria-label="Dosar nou">
      <section className="panel">
        {/* 2.23.0: titlul, crearea și X rămân sus la derulare. */}
        <div className="panel-title dk-modal-bar">
          <h2>Dosar nou · {cat.name}</h2>
          <span className="dk-bar-actions">
            <button
              type="button"
              className="rec-btn brand"
              disabled={busy}
              aria-hidden="true"
              tabIndex={-1}
              onClick={create}
            >
              Creează
            </button>
            <button type="button" className="dk-mini" onClick={onClose} aria-label="Închide">
              <XIcon size={14} />
            </button>
          </span>
        </div>
        <div className="panel-pad">
          <Field label="Produsul din platformă">
            <select
              className="native-choice"
              value={pid}
              onChange={(e) => setPid(e.target.value)}
              aria-label="Produsul"
            >
              {free.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                  {x.active ? '' : ' (inactiv)'}
                </option>
              ))}
            </select>
          </Field>
          {cat.presets?.length > 0 && (
            <Field label="Completează din modelele existente">
              <select
                className="native-choice"
                value={preset}
                aria-label="Model"
                onChange={(e) => (e.target.value === '' ? setPreset('') : applyPreset(+e.target.value))}
              >
                <option value="">Alegeți modelul (fișele existente)…</option>
                {cat.presets.map((pr, i) => (
                  <option key={i} value={i}>
                    {pr.label}
                    {pr.index ? ' · nr. ' + pr.index : ''}
                  </option>
                ))}
              </select>
            </Field>
          )}
          {cat.codeStyle !== 'key' && (
            <Field
              label="Numărul produsului în familie (din cod)"
              hint={
                'Codul: ' +
                cat.typeInfo[cat.types[0]].code +
                '-' +
                cat.familyCode +
                '-NN. Gol = următorul număr liber.'
              }
            >
              <Input
                inputMode="numeric"
                value={index}
                onChange={(e) => setIndex(e.target.value)}
                aria-label="Numărul produsului"
              />
            </Field>
          )}
          <FieldsForm cat={cat} values={values} setValues={setValues} platform={p} />
          <div className="dk-dialog-actions">
            <button type="button" className="rec-btn neutral" onClick={onClose}>
              Renunță
            </button>
            <button type="button" className="rec-btn brand" disabled={busy} onClick={create}>
              Creează dosarul
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

function DossierRecord({ d, onBack, onEdit }) {
  let { boot, reload } = useDocs(),
    cat = boot.categories.find((c) => c.id === d.cat),
    [values, setValues] = React.useState(() => ({ ...d.fields })),
    [editing, setEditing] = React.useState(false),
    [issue, setIssue] = React.useState(false),
    offered = boot.offered?.[d.id] || {},
    canEdit = boot.me.can.edit,
    pending = cat.types.filter((t) => d.docs[t]?.pending?.length);
  React.useEffect(() => setValues({ ...d.fields }), [d]);
  async function saveFields() {
    let r = await run(
      () => docApi('dossier/save', { productId: d.id, fields: cleanValues(cat, values) }),
      'Datele produsului au fost salvate (ciornă).',
    );
    if (r) {
      setEditing(false);
      await reload();
    }
  }
  let main = (
    <>
      <RecordSection id="doc-docs" title="Documente" count={cat.types.length}>
        <div className="dk-doccards">
          {cat.types.map((t) => {
            let doc = d.docs[t],
              ti = cat.typeInfo[t];
            return (
              <div key={t} className="dk-doccard" data-doc={t}>
                <div className="dk-doccard-head">
                  <FileTextIcon size={16} />
                  <div>
                    <b>{ti.name}</b>
                    <small>
                      {d.codes[t]} · {ti.lang.toUpperCase()}
                    </small>
                  </div>
                  <DocState d={d} t={t} />
                </div>
                <p className="dk-hint">
                  {doc.last
                    ? 'Ultima revizie: ' +
                      doc.last.rev +
                      ' din ' +
                      dateRo(doc.last.date) +
                      ' · ' +
                      doc.last.desc
                    : 'Neemis încă: clienții nu îl văd în portal.'}
                </p>
                {doc.pending?.length > 0 && (
                  <p className="dk-hint amber">Ciorna are: {doc.pending.join(', ').toLowerCase()}.</p>
                )}
                <div className="dk-doccard-actions">
                  <button type="button" className="rec-btn brand" onClick={() => onEdit(t, null)}>
                    <PencilIcon size={14} /> {canEdit ? 'Deschide editorul' : 'Vezi documentul'}
                  </button>
                  {doc.last && (
                    <a
                      className="rec-btn neutral"
                      href={pdfUrl({ productId: d.id, type: t, rev: doc.last.rev })}
                      target="_blank"
                      rel="noopener"
                    >
                      <EyeIcon size={14} /> PDF Rev. {doc.last.rev}
                    </a>
                  )}
                </div>
                {doc.clients?.length > 0 && (
                  <div className="dk-variants">
                    <small>Variante pe client:</small>
                    {doc.clients.map((c) => (
                      <button key={c.id} type="button" className="dk-link" onClick={() => onEdit(t, c.id)}>
                        {c.name} · {c.last ? 'Rev. ' + c.last.rev : 'neemisă'}
                        {c.pending ? ' · ciornă' : ''}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </RecordSection>
      <RecordSection
        id="doc-fields"
        title="Datele produsului"
        actions={
          canEdit &&
          (editing ? (
            <>
              <button
                type="button"
                className="rec-btn neutral"
                onClick={() => (setValues({ ...d.fields }), setEditing(false))}
              >
                Renunță
              </button>
              <button type="button" className="rec-btn brand" onClick={saveFields}>
                Salvează
              </button>
            </>
          ) : (
            <button type="button" className="rec-btn neutral" onClick={() => setEditing(true)}>
              <PencilIcon size={14} /> Modifică
            </button>
          ))
        }
      >
        {editing ? (
          <FieldsForm
            cat={cat}
            values={values}
            setValues={setValues}
            platform={d.platform}
            effective={d.effective}
          />
        ) : (
          <FieldGrid>
            {cat.fields.map((f) => {
              let v = d.effective[f.key],
                own = d.fields[f.key] != null;
              return (
                <FieldItem
                  key={f.key}
                  label={f.label + (f.unit ? ' (' + f.unit + ')' : '')}
                  hint={
                    !own && v != null
                      ? f.platform && d.platform?.[f.platform] != null
                        ? 'din platformă'
                        : 'implicit / calculat'
                      : null
                  }
                >
                  {f.type === 'image' ? (
                    v ? (
                      <img className="dk-imgthumb" src={'api/ppwr/file/' + encodeURIComponent(v)} alt="" />
                    ) : (
                      '—'
                    )
                  ) : f.type === 'select' ? (
                    (f.options.find((o) => o[0] === String(v)) || [null, v ?? '—'])[1]
                  ) : f.key === 'docName' ? (
                    v || <i className="muted">{d.name}</i>
                  ) : (
                    (v ?? (f.required ? <Badge tone="amber">lipsește</Badge> : '—'))
                  )}
                </FieldItem>
              );
            })}
          </FieldGrid>
        )}
        <p className="dk-hint">
          Schimbarea datelor creează ciorna documentelor; revizia nouă se emite din „Emite revizia”.{' '}
          {cat.codeStyle !== 'key' ? 'Numărul în familie: ' + d.index + '.' : ''}
        </p>
      </RecordSection>
    </>
  );
  let aside = (
    <RelatedCard
      icon={UsersIcon}
      tone="blue"
      title="Clienți cu produsul ofertat"
      count={Object.keys(offered).length}
      empty="Niciun client nu are produsul ofertat: documentele nu apar încă în portal."
    >
      <ul className="dk-clients">
        {Object.entries(offered).map(([id, name]) => (
          <li key={id}>
            {name}
            {canEdit && (
              <button type="button" className="dk-link" onClick={() => onEdit(cat.types[0], id)}>
                variantă
              </button>
            )}
          </li>
        ))}
      </ul>
    </RelatedCard>
  );
  return (
    <div className="dk-record">
      <BackLink onClick={onBack}>Dosarele produselor</BackLink>
      <RecordHeader
        icon={FileCheckIcon}
        tone="green"
        objectLabel={cat.name + ' · ' + KIND_LABEL[cat.kind]}
        title={d.name}
        subtitle={
          d.product
            ? d.product.name +
              (d.product.active ? '' : ' · inactiv în platformă') +
              (d.product.draft ? ' · nepublicat (ediția de lucru)' : '')
            : 'Produsul nu mai există în platformă'
        }
        actions={[
          canEdit &&
            pending.length > 0 && {
              key: 'issue',
              label: 'Emite reviziile',
              icon: FileCheckIcon,
              variant: 'brand',
              onClick: () => setIssue(true),
            },
          canEdit &&
            !cat.types.some((t) => d.docs[t]?.last) && {
              key: 'del',
              label: 'Șterge dosarul',
              icon: XIcon,
              onClick: () =>
                window.confirm('Ștergeți dosarul? Nu are documente emise.') &&
                run(() => docApi('dossier/delete', { productId: d.id }), 'Dosarul a fost șters.').then(
                  async (r) => {
                    if (r) {
                      await reload();
                      onBack();
                    }
                  },
                ),
            },
        ]}
        fields={cat.types.map((t) => ({ label: 'Cod ' + cat.typeInfo[t].short, value: d.codes[t] }))}
      />
      {d.missing?.length > 0 && (
        <div className="error-banner" role="alert">
          Pentru emitere lipsesc: {d.missing.join(', ').toLowerCase()}.
        </div>
      )}
      <RecordLayout main={main} aside={aside} asideLabel="Clienți" asideCount={Object.keys(offered).length} />
      {issue && (
        <IssueDialog
          dossier={d}
          cat={cat}
          type={null}
          onClose={() => setIssue(false)}
          onDone={async () => {
            setIssue(false);
            await reload();
          }}
        />
      )}
    </div>
  );
}
