import * as React from 'react';
import './docs.css';
import { Badge, ListHeader, RecordSection } from '../../components/record/Record';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '../../components/ui/button-dialog';
import { CheckboxField, Field, Input, Textarea } from '../../components/ui/form-controls';
import {
  ActivityIcon,
  ArchiveIcon,
  LayersIcon,
  PencilIcon,
  PlusIcon,
  RefreshCwIcon,
  ShieldCheckIcon,
  UploadIcon,
} from '../../icons';
import { useFocus } from '../../lib/focus';
import { Loading, dateRo, dateTimeRo, today } from '../procurement/ach-common';
import { ImageField, TemplateEditor } from './DocEditor';
import { DossiersView } from './DossiersView';
import { ClientDocsView, ContractsView } from './contracts';
import {
  DocsContext,
  KIND_LABEL,
  LANG,
  docApi,
  fileUrl,
  run,
  uploadFile,
  useDocs,
  useDocLoad,
} from './docs-common';

// Modulul „Documentație” (2.20.0): același login, meniul „Documentație”. Responsabilul cu documentația gestionează
// dosarele PPWR, fișele de prezentare, șabloanele, rapoartele de încercări și documentele generale; administratorul
// îi dă sau îi retrage accesul din Echipă & acces.

var VIEWS = {
  'doc-home': DossiersView,
  'doc-templates': TemplatesView,
  'doc-reports': ReportsView,
  'doc-general': GeneralView,
  // 2.24.0: contractele (șabloane, revizii, acte adiționale) și documentele clienților
  'doc-contracts': ContractsView,
  'doc-clients': ClientDocsView,
  'doc-log': LogView,
  'doc-settings': SettingsView,
};

export function DocsPage({ page, boot, refreshBoot, go }) {
  if (!boot) return <Loading />;
  let View = VIEWS[page] || DossiersView;
  return (
    <DocsContext.Provider value={{ boot, reload: refreshBoot, go }}>
      <div className="dk-page" data-doc-page={page}>
        {boot.reportsPending?.length > 0 && page !== 'doc-reports' && boot.me.can.edit && (
          <div className="error-banner warn" role="status">
            Rapoartele de încercări s-au schimbat: {boot.reportsPending.length}{' '}
            {boot.reportsPending.length === 1 ? 'document folosește' : 'documente folosesc'} alte rapoarte
            decât cele valabile acum.
            <button type="button" className="rec-btn neutral" onClick={() => go('doc-reports')}>
              Vezi rapoartele
            </button>
          </div>
        )}
        <View />
      </div>
    </DocsContext.Provider>
  );
}

// ——— Șabloane ——————————————————————————————————————————————————————————————————————————————————————

function TemplatesView() {
  let { boot } = useDocs(),
    [open, setOpen] = React.useState(null);
  useFocus('doc-templates', (t) => t.cat && t.type && setOpen({ cat: t.cat, type: t.type }));
  if (open)
    return (
      <TemplateEditor
        key={open.cat + open.type}
        catId={open.cat}
        type={open.type}
        onClose={() => setOpen(null)}
      />
    );
  return (
    <div className="dk-list">
      <section className="panel ach-list">
        <ListHeader
          icon={LayersIcon}
          tone="violet"
          title="Șabloanele documentelor"
          count={boot.categories.reduce((n, c) => n + c.types.length, 0)}
          unit={['șablon', 'șabloane']}
        >
          <p className="dk-hint">
            Șablonul este textul comun al tuturor produselor din categorie. Modificările rămân în ciornă până
            la „Aprobă revizia generală”, care emite automat revizia nouă pentru toate documentele emise (și
            pentru variantele clienților).
          </p>
        </ListHeader>
      </section>
      {boot.categories.map((c) => (
        <RecordSection
          key={c.id}
          id={'tpl-' + c.id}
          title={c.name + ' · ' + KIND_LABEL[c.kind]}
          count={c.types.length}
        >
          <table className="ach-table">
            <thead>
              <tr>
                <th>Document</th>
                <th>Limba</th>
                <th>Revizia aprobată</th>
                <th>Stare</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {c.types.map((t) => {
                let tp = boot.templates[c.id][t];
                return (
                  <tr
                    key={t}
                    className="clickable"
                    data-template={c.id + ':' + t}
                    onClick={() => setOpen({ cat: c.id, type: t })}
                  >
                    <td>
                      <b>{c.typeInfo[t].name}</b>
                      <small className="cell-small">
                        Cod {c.typeInfo[t].code}-{c.codeStyle === 'key' ? '…' : c.familyCode + '-NN'}
                        {c.typeInfo[t].suffix} ·{' '}
                        {c.typeInfo[t].layout === 'presentation'
                          ? 'fișă de prezentare (o pagină)'
                          : 'document tehnic'}
                      </small>
                    </td>
                    <td>{LANG[tp.lang] || tp.lang}</td>
                    <td>
                      Rev. {tp.rev} · {dateRo(tp.date)}
                    </td>
                    <td>
                      {tp.draft ? (
                        <Badge tone="amber">ciornă cu modificări</Badge>
                      ) : (
                        <Badge tone="green">la zi</Badge>
                      )}
                    </td>
                    <td className="num">
                      <button type="button" className="rec-btn neutral">
                        <PencilIcon size={14} /> {boot.me.can.edit ? 'Editează' : 'Vezi'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </RecordSection>
      ))}
    </div>
  );
}

// ——— Rapoarte de încercări ———————————————————————————————————————————————————————————————————————————

function ReportsView() {
  let { boot, reload } = useDocs(),
    [form, setForm] = React.useState(null),
    [apply, setApply] = React.useState(false),
    canEdit = boot.me.can.edit,
    ppwrCats = boot.categories.filter((c) => c.kind === 'ppwr');
  return (
    <div className="dk-list">
      {boot.reportsPending?.length > 0 && (
        <div className="error-banner warn" role="status">
          {boot.reportsPending.length}{' '}
          {boot.reportsPending.length === 1 ? 'document emis folosește' : 'documente emise folosesc'} alte
          rapoarte decât cele valabile acum. Actualizarea emite revizii noi cu aceleași texte și rapoartele
          corecte.
          {canEdit && (
            <button type="button" className="rec-btn brand" onClick={() => setApply(true)}>
              <RefreshCwIcon size={14} /> Actualizează documentele
            </button>
          )}
        </div>
      )}
      <section className="panel ach-list">
        <ListHeader
          icon={ShieldCheckIcon}
          tone="teal"
          title="Rapoarte de încercări"
          count={boot.reports.length}
          unit={['raport', 'rapoarte']}
          sort="data"
          actions={
            canEdit && (
              <button
                type="button"
                className="rec-btn brand"
                onClick={() =>
                  setForm({
                    analyses: [{ kind: 'migration' }],
                    categories: ppwrCats.map((c) => c.id),
                    materials: [],
                  })
                }
              >
                <PlusIcon size={14} /> Raport nou
              </button>
            )
          }
        >
          <p className="dk-hint">
            Rapoartele laboratoarelor se păstrează exact cum au fost primite (același fișier, aceeași
            semnătură) și se arată tuturor clienților care au ofertat produse din categoriile pentru care sunt
            valabile.
          </p>
        </ListHeader>
        {boot.reports.length === 0 ? (
          <p className="muted ach-empty">
            Niciun raport încă. Adăugați rapoartele de migrare, metale grele, PFAS…
          </p>
        ) : (
          <table className="ach-table">
            <thead>
              <tr>
                <th>Raport</th>
                <th>Analize</th>
                <th>Valabil pentru</th>
                <th>Fișier</th>
                <th>Stare</th>
              </tr>
            </thead>
            <tbody>
              {boot.reports.map((r) => (
                <tr
                  key={r.id}
                  className={canEdit ? 'clickable' : ''}
                  onClick={(e) => canEdit && !e.target.closest('a') && setForm(r)}
                >
                  <td>
                    <b>
                      nr. {r.number} din {dateRo(r.date)}
                    </b>
                    <small className="cell-small">
                      {r.lab}
                      {r.method ? ' · ' + r.method : ''}
                    </small>
                  </td>
                  <td>{r.analyses.map((a) => a.name).join(', ')}</td>
                  <td>
                    {r.categories.map((id) => boot.categories.find((c) => c.id === id)?.name).join(', ')}
                    <small className="cell-small">
                      {r.materials.length ? r.materials.join(', ') : 'toate materialele'}
                    </small>
                  </td>
                  <td>
                    {r.file && (
                      <a href={fileUrl(r.file.id)} target="_blank" rel="noopener">
                        {r.file.name}
                      </a>
                    )}
                    {r.annexFileIds?.length ? (
                      <small className="cell-small">+ {r.annexFileIds.length} anexe</small>
                    ) : null}
                  </td>
                  <td>
                    {r.active ? <Badge tone="green">activ</Badge> : <Badge tone="neutral">retras</Badge>}
                    {r.used && <small className="cell-small">în documente emise</small>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
      {form && (
        <ReportForm
          init={form}
          onClose={() => setForm(null)}
          onSaved={async () => (setForm(null), await reload())}
        />
      )}
      {apply && (
        <DescDialog
          title="Actualizează rapoartele în documente"
          text="Se emite câte o revizie nouă pentru fiecare document afectat, cu aceleași texte și rapoartele valabile acum."
          initial="Actualizarea rapoartelor de încercări."
          onClose={() => setApply(false)}
          onGo={(desc) =>
            run(
              () => docApi('reports/apply', { desc }),
              (r) => (r.documents === 1 ? '1 document actualizat.' : r.documents + ' documente actualizate.'),
            ).then(async (r) => r && (setApply(false), await reload()))
          }
        />
      )}
    </div>
  );
}

function FileButton({ accept, purpose, onFile, children }) {
  let ref = React.useRef(null),
    [busy, setBusy] = React.useState(false);
  return (
    <>
      <input
        ref={ref}
        type="file"
        accept={accept}
        hidden
        onChange={async (e) => {
          let f = e.target.files[0];
          e.target.value = '';
          if (!f) return;
          setBusy(true);
          let r = await run(() => uploadFile(f, purpose));
          setBusy(false);
          r && onFile(r);
        }}
      />
      <Button type="button" variant="outline" disabled={busy} onClick={() => ref.current.click()}>
        <UploadIcon /> {busy ? 'Se încarcă…' : children}
      </Button>
    </>
  );
}

function ReportForm({ init, onClose, onSaved }) {
  let { boot } = useDocs(),
    [r, setR] = React.useState(() => ({
      lab: '',
      number: '',
      date: today(),
      method: '',
      title: '',
      note: '',
      active: true,
      annexFileIds: [],
      ...init,
    })),
    [file, setFile] = React.useState(init.file || null),
    up = (k, v) => setR((x) => ({ ...x, [k]: v })),
    toggle = (k, v) => up(k, r[k].includes(v) ? r[k].filter((x) => x !== v) : [...r[k], v]);
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="dk-dialog wide">
        <DialogHeader>
          <DialogTitle>{init.id ? 'Raportul nr. ' + init.number : 'Raport de încercări nou'}</DialogTitle>
          <DialogDescription>
            Fișierul PDF al laboratorului se păstrează neschimbat. Datele de mai jos apar în Anexa A și în
            Declarația UE.
          </DialogDescription>
        </DialogHeader>
        <div className="dk-formgrid">
          <Field label="Laboratorul">
            <Input value={r.lab} onChange={(e) => up('lab', e.target.value)} />
          </Field>
          <Field label="Numărul raportului">
            <Input value={r.number} onChange={(e) => up('number', e.target.value)} />
          </Field>
          <Field label="Data raportului">
            <Input type="date" value={r.date} onChange={(e) => up('date', e.target.value)} />
          </Field>
          <Field label="Metoda / standardul (opțional)">
            <Input
              value={r.method}
              onChange={(e) => up('method', e.target.value)}
              placeholder="ex. SR EN 1186"
            />
          </Field>
        </div>
        <Field label="Analizele din raport">
          <div className="dk-analyses">
            {r.analyses.map((a, i) => (
              <div key={i} className="dk-row">
                <select
                  className="native-choice"
                  value={a.kind}
                  onChange={(e) =>
                    up(
                      'analyses',
                      r.analyses.map((x, j) => (j === i ? { ...x, kind: e.target.value } : x)),
                    )
                  }
                  aria-label="Tipul analizei"
                >
                  {Object.entries(boot.kinds).map(([k, l]) => (
                    <option key={k} value={k}>
                      {l}
                    </option>
                  ))}
                </select>
                <Input
                  value={a.name || ''}
                  placeholder={boot.kinds[a.kind]}
                  onChange={(e) =>
                    up(
                      'analyses',
                      r.analyses.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)),
                    )
                  }
                  aria-label="Denumirea analizei"
                />
                <Input
                  type="date"
                  value={a.date || ''}
                  onChange={(e) =>
                    up(
                      'analyses',
                      r.analyses.map((x, j) => (j === i ? { ...x, date: e.target.value } : x)),
                    )
                  }
                  aria-label="Data analizei"
                />
                {r.analyses.length > 1 && (
                  <button
                    type="button"
                    className="dk-mini"
                    onClick={() =>
                      up(
                        'analyses',
                        r.analyses.filter((_, j) => j !== i),
                      )
                    }
                    aria-label="Șterge analiza"
                  >
                    ×
                  </button>
                )}
              </div>
            ))}
            <button
              type="button"
              className="dk-addrow"
              onClick={() => up('analyses', [...r.analyses, { kind: 'heavy_metals' }])}
            >
              <PlusIcon size={12} /> Analiză
            </button>
          </div>
        </Field>
        <div className="dk-formgrid">
          <Field label="Valabil pentru categoriile">
            <div className="dk-checklist">
              {boot.categories
                .filter((c) => c.kind === 'ppwr')
                .map((c) => (
                  <CheckboxField
                    key={c.id}
                    checked={r.categories.includes(c.id)}
                    onChange={() => toggle('categories', c.id)}
                  >
                    {c.name}
                  </CheckboxField>
                ))}
            </div>
          </Field>
          <Field label="Materialele (niciunul bifat = toate)">
            <div className="dk-checklist cols">
              {boot.materials.map((m) => (
                <CheckboxField
                  key={m}
                  checked={r.materials.includes(m)}
                  onChange={() => toggle('materials', m)}
                >
                  {m}
                </CheckboxField>
              ))}
            </div>
          </Field>
        </div>
        <Field label="Fișierul raportului (PDF original)">
          <div className="dk-row">
            {file ? (
              <a href={fileUrl(file.id)} target="_blank" rel="noopener">
                {file.name}
              </a>
            ) : (
              <span className="muted">Niciun fișier</span>
            )}
            {!(init.used && init.fileId) && (
              <FileButton
                accept="application/pdf"
                purpose="report"
                onFile={(f) => (setFile(f), up('fileId', f.id))}
              >
                {file ? 'Alt fișier' : 'Încarcă PDF-ul'}
              </FileButton>
            )}
          </div>
          {init.used && (
            <small className="dk-hint">
              Raportul apare în documente emise: fișierul nu se mai înlocuiește (adăugați un raport nou).
            </small>
          )}
        </Field>
        <Field label="Anexe (PDF, opțional)">
          <div className="dk-row wrap">
            {r.annexFileIds.map((id, i) => (
              <span key={id} className="dk-tag">
                <a href={fileUrl(id)} target="_blank" rel="noopener">
                  Anexa {i + 1}
                </a>
                <button
                  type="button"
                  className="dk-mini"
                  onClick={() =>
                    up(
                      'annexFileIds',
                      r.annexFileIds.filter((x) => x !== id),
                    )
                  }
                  aria-label="Scoate anexa"
                >
                  ×
                </button>
              </span>
            ))}
            <FileButton
              accept="application/pdf"
              purpose="report"
              onFile={(f) => up('annexFileIds', [...r.annexFileIds, f.id])}
            >
              Adaugă anexă
            </FileButton>
          </div>
        </Field>
        <CheckboxField checked={r.active} onChange={(v) => up('active', v)}>
          Activ (se folosește la reviziile noi; retras = documentele vechi rămân neschimbate)
        </CheckboxField>
        <div className="dk-dialog-actions">
          {init.id && !init.used && (
            <Button
              variant="ghost"
              onClick={() =>
                window.confirm('Ștergeți raportul?') &&
                run(() => docApi('report/delete', { id: init.id }), 'Raportul a fost șters.').then(
                  (x) => x && onSaved(),
                )
              }
            >
              Șterge
            </Button>
          )}
          <Button variant="ghost" onClick={onClose}>
            Renunță
          </Button>
          <Button
            onClick={() =>
              run(
                () =>
                  docApi('report/save', {
                    ...r,
                    fileId: r.fileId || file?.id,
                    analyses: r.analyses.map((a) => ({
                      kind: a.kind,
                      name: a.name || '',
                      date: a.date || null,
                    })),
                  }),
                (x) =>
                  'Raportul a fost salvat.' +
                  (x.affected?.length ? ' ' + x.affected.length + ' documente de actualizat.' : ''),
              ).then((x) => x && onSaved())
            }
          >
            Salvează
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function DescDialog({ title, text, initial = '', onClose, onGo }) {
  let [desc, setDesc] = React.useState(initial);
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="dk-dialog">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{text}</DialogDescription>
        </DialogHeader>
        <Field label="Ce s-a modificat (apare în istoricul reviziilor)">
          <Textarea value={desc} onChange={(e) => setDesc(e.target.value)} rows={2} autoFocus />
        </Field>
        <div className="dk-dialog-actions">
          <Button variant="ghost" onClick={onClose}>
            Renunță
          </Button>
          <Button disabled={!desc.trim()} onClick={() => onGo(desc)}>
            Continuă
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ——— Documente generale ——————————————————————————————————————————————————————————————————————————————

function GeneralView() {
  let { boot, reload } = useDocs(),
    [form, setForm] = React.useState(null),
    canEdit = boot.me.can.edit;
  return (
    <div className="dk-list">
      <section className="panel ach-list">
        <ListHeader
          icon={ArchiveIcon}
          tone="blue"
          title="Documente generale"
          count={boot.general.length}
          unit={['document', 'documente']}
          actions={
            canEdit && (
              <button
                type="button"
                className="rec-btn brand"
                onClick={() => setForm({ cat: boot.categories[0].id, lang: 'ro', active: true })}
              >
                <PlusIcon size={14} /> Document nou
              </button>
            )
          }
        >
          <p className="dk-hint">
            Catalogul, fișele aparatelor și alte PDF-uri comune categoriei. Clientul le vede în portal dacă
            are ofertat cel puțin un produs din categorie (și, unde e setat, de standardul potrivit). O
            versiune nouă a fișierului = revizie nouă.
          </p>
        </ListHeader>
      </section>
      {boot.categories.map((c) => {
        let list = boot.general.filter((g) => g.cat === c.id);
        return (
          <RecordSection key={c.id} id={'gen-' + c.id} title={c.name} count={list.length}>
            {list.length === 0 ? (
              <p className="muted ach-empty">Niciun document general pentru această categorie.</p>
            ) : (
              <table className="ach-table">
                <thead>
                  <tr>
                    <th>Document</th>
                    <th>Limba</th>
                    <th>Revizia</th>
                    <th>Pentru</th>
                    <th>Stare</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((g) => (
                    <tr
                      key={g.id}
                      data-general={g.id}
                      className={canEdit ? 'clickable' : ''}
                      onClick={(e) => canEdit && !e.target.closest('a') && setForm(g)}
                    >
                      <td>
                        <a
                          href={'api/ppwr/general/file?id=' + encodeURIComponent(g.id)}
                          target="_blank"
                          rel="noopener"
                        >
                          <b>{g.name}</b>
                        </a>
                        <small className="cell-small">{g.file?.name}</small>
                      </td>
                      <td>{LANG[g.lang]}</td>
                      <td>
                        Rev. {g.last.rev} · {dateRo(g.last.date)}
                      </td>
                      <td>
                        {g.when
                          ? Object.entries(g.when)
                              .map(
                                ([k, v]) =>
                                  k + ' ' + v.map((x) => (k === 'standard' ? '#' + x : x)).join('/'),
                              )
                              .join(', ')
                          : 'toată categoria'}
                      </td>
                      <td>
                        {g.active ? (
                          <Badge tone="green">în portal</Badge>
                        ) : (
                          <Badge tone="neutral">retras</Badge>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </RecordSection>
        );
      })}
      {form && (
        <GeneralForm
          init={form}
          onClose={() => setForm(null)}
          onSaved={async () => (setForm(null), await reload())}
        />
      )}
    </div>
  );
}

function GeneralForm({ init, onClose, onSaved }) {
  let { boot } = useDocs(),
    [g, setG] = React.useState(() => ({ name: '', ...init })),
    [file, setFile] = React.useState(null),
    [desc, setDesc] = React.useState(''),
    up = (k, v) => setG((x) => ({ ...x, [k]: v })),
    cat = boot.categories.find((c) => c.id === g.cat),
    std = cat?.fields.find((f) => f.key === 'standard');
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="dk-dialog">
        <DialogHeader>
          <DialogTitle>{init.id ? g.name : 'Document general nou'}</DialogTitle>
          <DialogDescription>
            PDF-ul se arată clienților exact cum îl încărcați. Reviziile vechi rămân în istoric.
          </DialogDescription>
        </DialogHeader>
        {!init.id && (
          <Field label="Categoria">
            <select
              className="native-choice"
              value={g.cat}
              onChange={(e) => up('cat', e.target.value)}
              aria-label="Categoria"
            >
              {boot.categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
        )}
        <Field label="Denumirea (cum o vede clientul)">
          <Input value={g.name} onChange={(e) => up('name', e.target.value)} />
        </Field>
        <div className="dk-formgrid">
          <Field label="Limba">
            <select
              className="native-choice"
              value={g.lang}
              onChange={(e) => up('lang', e.target.value)}
              aria-label="Limba"
            >
              {Object.entries(boot.langs).map(([k, l]) => (
                <option key={k} value={k}>
                  {l}
                </option>
              ))}
            </select>
          </Field>
          {std && (
            <Field label="Doar pentru clienții cu standardul">
              <select
                className="native-choice"
                value={g.when?.standard?.[0] || ''}
                onChange={(e) => up('when', e.target.value ? { standard: [e.target.value] } : null)}
                aria-label="Standardul"
              >
                <option value="">Toată categoria</option>
                {std.options.map(([k, l]) => (
                  <option key={k} value={k}>
                    {l}
                  </option>
                ))}
              </select>
            </Field>
          )}
        </div>
        <Field label={init.id ? 'Revizie nouă (alt PDF)' : 'Fișierul PDF'}>
          <div className="dk-row">
            {file ? (
              <span>{file.name}</span>
            ) : init.id ? (
              <span className="muted">
                Rev. {init.last.rev} · {init.file?.name}
              </span>
            ) : (
              <span className="muted">Niciun fișier</span>
            )}
            <FileButton accept="application/pdf" purpose="general" onFile={setFile}>
              {file || init.id ? 'Alt fișier' : 'Încarcă PDF-ul'}
            </FileButton>
          </div>
        </Field>
        {file && init.id && (
          <Field label="Ce s-a modificat (apare în istoric)">
            <Input value={desc} onChange={(e) => setDesc(e.target.value)} />
          </Field>
        )}
        {init.id && (
          <>
            <CheckboxField checked={g.active} onChange={(v) => up('active', v)}>
              Se arată în portal
            </CheckboxField>
            <ol className="dk-revs">
              {[...init.revisions].reverse().map((r) => (
                <li key={r.rev}>
                  <a
                    href={'api/ppwr/general/file?id=' + encodeURIComponent(init.id) + '&rev=' + r.rev}
                    target="_blank"
                    rel="noopener"
                  >
                    Rev. {r.rev}
                  </a>
                  <span>
                    {dateRo(r.date)} · {r.by?.name}
                  </span>
                  <small>{r.desc}</small>
                </li>
              ))}
            </ol>
          </>
        )}
        <div className="dk-dialog-actions">
          <Button variant="ghost" onClick={onClose}>
            Renunță
          </Button>
          <Button
            onClick={() =>
              run(
                () =>
                  docApi('general/save', {
                    id: init.id,
                    cat: g.cat,
                    name: g.name,
                    lang: g.lang,
                    active: g.active,
                    when: g.when ?? null,
                    fileId: file?.id,
                    desc,
                  }),
                'Documentul a fost salvat.',
              ).then((x) => x && onSaved())
            }
          >
            Salvează
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ——— Jurnalul descărcărilor ——————————————————————————————————————————————————————————————————————————

var DOC_LABEL = { report: 'Raport de încercări', zip: 'Arhivă completă', general: 'Document general' };

function LogView() {
  let { boot } = useDocs(),
    [month, setMonth] = React.useState(''),
    [q, setQ] = React.useState(''),
    [data] = useDocLoad('log' + (month ? '?month=' + month : '')),
    typeName = (e) => {
      if (DOC_LABEL[e.doc]) return DOC_LABEL[e.doc];
      for (let c of boot.categories) if (c.typeInfo[e.doc]) return c.typeInfo[e.doc].name;
      return e.doc;
    },
    rows = (data?.entries || []).filter(
      (e) => !q || JSON.stringify(e).toLowerCase().includes(q.toLowerCase()),
    );
  return (
    <section className="panel ach-list">
      <ListHeader
        icon={ActivityIcon}
        tone="slate"
        title="Jurnalul descărcărilor"
        count={data ? rows.length : null}
        unit={['descărcare', 'descărcări']}
        sort="dată"
      >
        <Input
          className="rec-search"
          placeholder="Caută client, cod, persoană…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Caută în jurnal"
        />
        <select
          className="native-choice"
          value={month || data?.month || ''}
          onChange={(e) => setMonth(e.target.value)}
          aria-label="Luna"
        >
          {(data?.months || []).map((m) => (
            <option key={m} value={m}>
              {new Date(m + '-01T00:00:00').toLocaleDateString('ro-RO', { month: 'long', year: 'numeric' })}
            </option>
          ))}
        </select>
      </ListHeader>
      {!data ? (
        <Loading />
      ) : rows.length === 0 ? (
        <p className="muted ach-empty">Nicio descărcare în această lună.</p>
      ) : (
        <table className="ach-table">
          <thead>
            <tr>
              <th>Când</th>
              <th>Cine</th>
              <th>Document</th>
              <th>Cod · revizie</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((e, i) => (
              <tr key={i}>
                <td>{dateTimeRo(e.at)}</td>
                <td>
                  {e.by?.name}
                  <small className="cell-small">
                    {e.by?.type === 'client' ? 'portalul clienților' : 'echipa ELECTRIC'}
                  </small>
                </td>
                <td>
                  {typeName(e)}
                  {e.client && e.by?.type !== 'client' && (
                    <small className="cell-small">varianta {e.client.name}</small>
                  )}
                </td>
                <td>
                  {e.code}
                  {e.rev ? ' · Rev. ' + e.rev : ''}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

// ——— Setări ————————————————————————————————————————————————————————————————————————————————————————

function SettingsView() {
  let { boot, reload } = useDocs(),
    [cfg, setCfg] = React.useState(() => structuredClone(boot.cfg)),
    canEdit = boot.me.can.edit,
    up = (path, v) =>
      setCfg((c) => {
        let n = structuredClone(c),
          o = n;
        path.slice(0, -1).forEach((k) => (o = o[k]));
        o[path[path.length - 1]] = v;
        return n;
      });
  return (
    <div className="dk-list">
      <RecordSection id="doc-set-company" title="Firma (apare în declarații și în documente)">
        <div className="dk-formgrid">
          {[
            ['name', 'Denumirea'],
            ['cui', 'Cod fiscal'],
            ['address', 'Adresa'],
            ['country', 'Țara'],
            ['contact', 'Contact'],
          ].map(([k, l]) => (
            <Field key={k} label={l}>
              <Input
                value={cfg.company[k]}
                disabled={!canEdit}
                onChange={(e) => up(['company', k], e.target.value)}
              />
            </Field>
          ))}
          <Field label="Locul emiterii">
            <Input value={cfg.place} disabled={!canEdit} onChange={(e) => up(['place'], e.target.value)} />
          </Field>
        </div>
      </RecordSection>
      <RecordSection id="doc-set-signers" title="Semnăturile (se pun automat doar pe documentele emise)">
        <div className="dk-signers">
          {['prepared', 'checked', 'approved'].map((k) => (
            <div key={k} className="dk-signer">
              <b>{cfg.signers[k].role}</b>
              <Input
                value={cfg.signers[k].name}
                disabled={!canEdit}
                onChange={(e) => up(['signers', k, 'name'], e.target.value)}
                aria-label={'Numele · ' + cfg.signers[k].role}
              />
              {canEdit ? (
                <ImageField
                  value={cfg.signers[k].fileId}
                  onChange={(id) => up(['signers', k, 'fileId'], id)}
                  label={'Semnătura · ' + cfg.signers[k].role}
                />
              ) : null}
            </div>
          ))}
          <div className="dk-signer">
            <b>Ștampila</b>
            {canEdit && (
              <ImageField
                value={cfg.stampFileId}
                onChange={(id) => up(['stampFileId'], id)}
                label="Ștampila"
              />
            )}
            <small className="dk-hint">PNG cu fundal transparent arată cel mai bine.</small>
          </div>
        </div>
        <div className="dk-formgrid">
          <Field label="Semnează declarația UE">
            <Input
              value={cfg.docSigner.name}
              disabled={!canEdit}
              onChange={(e) => up(['docSigner', 'name'], e.target.value)}
            />
          </Field>
          <Field label="Funcția">
            <Input
              value={cfg.docSigner.function}
              disabled={!canEdit}
              onChange={(e) => up(['docSigner', 'function'], e.target.value)}
            />
          </Field>
        </div>
        {canEdit && (
          <div className="dk-dialog-actions">
            <button
              type="button"
              className="rec-btn brand"
              onClick={() =>
                run(
                  () => docApi('config', cfg),
                  'Setările au fost salvate. Documentele se actualizează la următoarea revizie.',
                ).then((r) => r && reload())
              }
            >
              Salvează
            </button>
          </div>
        )}
      </RecordSection>
      {boot.categories.map((c) => (
        <CategorySettings key={c.id} c={c} />
      ))}
    </div>
  );
}

function CategorySettings({ c }) {
  let { boot, reload } = useDocs(),
    [v, setV] = React.useState(() => ({
      name: c.name,
      familyCode: c.familyCode,
      startRev: c.startRev,
      namePattern: c.namePattern,
      legacyRevisions: c.legacyRevisions || [],
    })),
    canEdit = boot.me.can.edit,
    issued = boot.dossiers.some((d) => d.cat === c.id && c.types.some((t) => d.docs[t]?.last));
  return (
    <RecordSection id={'doc-set-' + c.id} title={'Categoria · ' + c.name} defaultOpen={false}>
      <div className="dk-formgrid">
        <Field label="Denumirea categoriei">
          <Input value={v.name} disabled={!canEdit} onChange={(e) => setV({ ...v, name: e.target.value })} />
        </Field>
        {c.codeStyle !== 'key' && (
          <Field
            label="Codul familiei"
            hint={issued ? 'Nu se mai schimbă: există documente emise.' : 'ex. 283 → STP-283-01'}
          >
            <Input
              value={v.familyCode}
              disabled={!canEdit || issued}
              onChange={(e) => setV({ ...v, familyCode: e.target.value })}
            />
          </Field>
        )}
        <Field
          label="Prima revizie emisă din platformă"
          hint={issued ? 'Nu se mai schimbă: există documente emise.' : 'Continuă numerotarea fișelor vechi.'}
        >
          <Input
            inputMode="numeric"
            value={v.startRev}
            disabled={!canEdit || issued}
            onChange={(e) => setV({ ...v, startRev: e.target.value })}
          />
        </Field>
        <Field
          label="Modelul denumirii în documente"
          hint={
            'Câmpuri: ' +
            c.fields
              .filter((f) => f.type !== 'image' && f.key !== 'docName')
              .map((f) => '{' + f.key + '}')
              .join(' ')
          }
        >
          <Input
            value={v.namePattern}
            disabled={!canEdit}
            onChange={(e) => setV({ ...v, namePattern: e.target.value })}
          />
        </Field>
      </div>
      <Field label="Reviziile vechi (din fișele de dinainte de platformă)">
        <div className="dk-analyses">
          {v.legacyRevisions.map((r, i) => (
            <div key={i} className="dk-row">
              <Input
                value={r.rev}
                onChange={(e) =>
                  setV({
                    ...v,
                    legacyRevisions: v.legacyRevisions.map((x, j) =>
                      j === i ? { ...x, rev: e.target.value } : x,
                    ),
                  })
                }
                aria-label="Revizia"
                disabled={!canEdit}
              />
              <Input
                type="date"
                value={r.date}
                onChange={(e) =>
                  setV({
                    ...v,
                    legacyRevisions: v.legacyRevisions.map((x, j) =>
                      j === i ? { ...x, date: e.target.value } : x,
                    ),
                  })
                }
                aria-label="Data"
                disabled={!canEdit}
              />
              <Input
                value={r.desc}
                onChange={(e) =>
                  setV({
                    ...v,
                    legacyRevisions: v.legacyRevisions.map((x, j) =>
                      j === i ? { ...x, desc: e.target.value } : x,
                    ),
                  })
                }
                aria-label="Descrierea"
                disabled={!canEdit}
              />
              {canEdit && (
                <button
                  type="button"
                  className="dk-mini"
                  onClick={() => setV({ ...v, legacyRevisions: v.legacyRevisions.filter((_, j) => j !== i) })}
                  aria-label="Șterge rândul"
                >
                  ×
                </button>
              )}
            </div>
          ))}
          {canEdit && (
            <button
              type="button"
              className="dk-addrow"
              onClick={() =>
                setV({ ...v, legacyRevisions: [...v.legacyRevisions, { rev: '', date: today(), desc: '' }] })
              }
            >
              <PlusIcon size={12} /> Revizie veche
            </button>
          )}
        </div>
      </Field>
      {canEdit && (
        <div className="dk-dialog-actions">
          <button
            type="button"
            className="rec-btn brand"
            onClick={() =>
              run(
                () => docApi('category', { id: c.id, ...v, startRev: +v.startRev }),
                'Categoria a fost salvată.',
              ).then((r) => r && reload())
            }
          >
            Salvează
          </button>
        </div>
      )}
    </RecordSection>
  );
}
