import * as React from 'react';
import '../pages/clients/clients.css';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from './ui/button-dialog';
import {
  CheckboxField,
  Field,
  Input,
  NativeSelect,
  UnitNumberInput,
  foldSearchText,
} from './ui/form-controls';
import { apiRequest, formatNumber } from '../lib/format';
import {
  flexApplyRecipe,
  flexGeometry,
  flexIdentity,
  flexMinimum,
  flexMinimumCheck,
  flexSpecText,
  flexUnits,
} from '../engine/flex';
import { flexDrawingSvg } from '../engine/drawing';
import { FlexConfigFields, FlexWeights } from '../pages/flex-ui';

// Reper flexibil configurat la ofertare: familia → dimensiuni, material, imprimare → gramaj și minim calculate pe loc.
// Agentul introduce cantitatea în unitatea cerută de client (buc, set, kg); aplicația arată echivalentul în kg.
// Reperele deja configurate (ale clientului, ofertate altor clienți, din catalog) apar întâi: se aleg, nu se
// reintroduc; o configurație identică cu un reper existent folosește reperul existent (fără duplicate).

var listNames = (clients, max = 3) =>
  clients
    .slice(0, max)
    .map((c) => c.name)
    .join(', ') + (clients.length > max ? ' și încă ' + (clients.length - max) : '');

/** Lista reperelor existente: ale clientului întâi, apoi ofertate altor clienți și catalogul. */
function LibraryPicker({ items, families, familyId, client, onPick }) {
  let [q, setQ] = React.useState(''),
    [only, setOnly] = React.useState(false),
    fam = (id) => families.find((f) => f.id === id),
    shown = items
      .filter(
        (x) =>
          (!only || x.familyId === familyId) &&
          fam(x.familyId) &&
          foldSearchText(x.name + ' ' + x.spec + ' ' + x.clients.map((c) => c.name).join(' ')).includes(
            foldSearchText(q),
          ),
      )
      .slice(0, 80);
  return (
    <div className="flex-library">
      <div className="flex-library-tools">
        <Input
          aria-label="Caută în reperele existente"
          placeholder="Caută: dimensiuni, denumire, client…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <CheckboxField checked={only} onChange={setOnly}>
          Doar familia aleasă
        </CheckboxField>
      </div>
      {!shown.length ? (
        <p className="muted flex-library-empty">
          {q
            ? 'Niciun reper găsit.'
            : only
              ? 'Niciun reper configurat încă în această familie.'
              : 'Niciun reper configurat încă.'}
        </p>
      ) : (
        <div className="flex-library-list" role="list">
          {shown.map((x) => {
            let f = fam(x.familyId),
              thumb = flexDrawingSvg(f, x.config, '', false);
            return (
              <button
                key={x.key}
                type="button"
                role="listitem"
                className="flex-library-item"
                onClick={() => onPick(x)}
              >
                {thumb && <span className="flex-library-thumb" dangerouslySetInnerHTML={{ __html: thumb }} />}
                <span className="flex-library-text">
                  <b>{x.name}</b>
                  <small>{x.spec || f.name}</small>
                  <span className="flex-library-tags">
                    {x.clientProduct && <em className="tag own">produs al clientului</em>}
                    {!x.clientProduct && x.own && <em className="tag own">ofertat clientului</em>}
                    {x.clients.filter((c) => c.id !== client?.id).length > 0 && (
                      <em className="tag">
                        {x.own ? 'și la ' : 'ofertat la '}
                        {listNames(x.clients.filter((c) => c.id !== client?.id))}
                      </em>
                    )}
                    {x.catalog && <em className="tag catalog">catalog</em>}
                    {!only && <em className="tag">{f.name}</em>}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function FlexItemDialog({
  catalog,
  open,
  initial,
  client,
  onClose,
  onSave,
  onUseCatalog,
  mode = 'offer',
}) {
  let families = catalog?.families || [],
    [cfg, setCfg] = React.useState(null),
    [name, setName] = React.useState(''),
    [unit, setUnit] = React.useState(''),
    [qty, setQty] = React.useState(null),
    [saveToClient, setSaveToClient] = React.useState(false),
    [library, setLibrary] = React.useState(null),
    [picking, setPicking] = React.useState(false),
    [picked, setPicked] = React.useState(0),
    [autoBase, setAutoBase] = React.useState(false),
    // Reperul salvat cu rețetă: amestecul se ia din rețeta actuală (dacă între timp s-a modificat).
    fresh = (c) => {
      try {
        return flexApplyRecipe({ recipes: catalog?.recipes || [] }, c);
      } catch {
        return { ...c, recipeId: null };
      }
    },
    // 2.22.0 · Politica de preț pe kg: reperul cu dimensiuni își ia prețul pe kg din produsul la kilogram al familiei
    // (aceeași imprimare; întâi cel cu aceeași rețetă). Reperul nou pornește pe politica familiei (dacă există);
    // reperele deja configurate își păstrează felul calculului (cele de dinainte: calculate pe reper).
    kgBases = catalog?.kgBases || [],
    basesFor = (c) => kgBases.filter((b) => b.familyId === c.familyId && !!b.printed === !!c.printed),
    withBase = (c, b) => ({
      ...c,
      priceFromId: b.id,
      materials: structuredClone(b.materials),
      recipeId: b.recipeId ?? null,
    }),
    fitBase = (c, auto) => {
      if (!c) return c;
      let rest = { ...c };
      delete rest.priceFromId;
      if (c.perKg) return rest;
      let list = basesFor(c),
        cur = list.find((b) => b.id === c.priceFromId);
      // Pe politica pe kg: amestecul actual al produsului la kg (sau cel potrivit noii familii / imprimări).
      if (cur) return withBase(c, cur);
      if (c.priceFromId || auto) {
        let next = list.find((b) => c.recipeId && b.recipeId === c.recipeId) || list[0];
        if (next) return withBase(c, next);
      }
      return rest;
    };
  React.useEffect(() => {
    if (!open) return;
    let fam = families.find((f) => f.id === initial?.config?.familyId) || families[0];
    // Reper salvat cu rețetă: amestecul se ia din rețeta actuală (dacă între timp s-a modificat).
    setCfg(
      fitBase(
        initial?.config
          ? fresh({ ...initial.config })
          : fam
            ? { familyId: fam.id, ...structuredClone(fam.defaults), printed: false, colors: null }
            : null,
        !initial?.config,
      ),
    );
    setAutoBase(!initial?.config);
    setName(initial?.name || '');
    setUnit(initial?.unit || '');
    setQty(initial?.quantity ?? null);
    setSaveToClient(!!client && mode === 'offer' && !initial?.clientProductId);
    setLibrary(null);
    setPicking(!initial?.config);
    let stop = false;
    apiRequest('flex/library' + (client?.id ? '?clientId=' + encodeURIComponent(client.id) : ''))
      .then((r) => stop || setLibrary(r.items || []))
      .catch(() => stop || setLibrary([]));
    return () => {
      stop = true;
    };
  }, [open]);
  let fam = cfg && families.find((f) => f.id === cfg.familyId),
    fs = { materials: catalog?.materials || [], recipes: catalog?.recipes || [] },
    geo = null,
    error = '';
  if (fam)
    try {
      geo = flexGeometry(fs, fam, cfg);
    } catch (e) {
      error = e.message;
    }
  let units = geo ? flexUnits(fam, geo) : ['kg'],
    defUnit = geo?.pieces && units.includes('buc') ? 'buc' : units[0],
    min = fam && cfg ? flexMinimum(fam, { flex: { ...cfg, madeToOrder: true } }) : null,
    check = geo && qty > 0 && units.includes(unit) ? flexMinimumCheck(geo, min, unit, qty) : null,
    autoName = fam && geo ? fam.name + ' ' + flexSpecText(fs, fam, cfg, null).split(' · ')[0] : '',
    // Același reper deja configurat (la acest client, la alți clienți sau în catalog).
    ids = React.useMemo(
      () =>
        new Map(
          (library || []).map((x) => [
            flexIdentity(
              families.find((f) => f.id === x.familyId),
              x.config,
            ),
            x,
          ]),
        ),
      [library],
    ),
    match = fam && cfg && library ? ids.get(flexIdentity(fam, cfg)) || null : null,
    linkedId = match?.clientProduct?.id ?? initial?.clientProductId ?? null,
    others = match ? match.clients.filter((c) => c.id !== client?.id) : [],
    suggested = match?.name || autoName,
    canSave = !!geo && (mode !== 'offer' || (qty > 0 && units.includes(unit) && check?.ok));
  React.useEffect(() => {
    // Unitatea implicită: bucata la produsele cu bucată (prețul pe bucată în ofertă), altfel kilogramul.
    geo && (!unit || !units.includes(unit)) && setUnit(defUnit);
  }, [units.join(), !!geo, open, unit]);
  React.useEffect(() => {
    // Cantitatea implicită = minimul de fabricație, exprimat în unitatea aleasă.
    if (!open || !geo || qty != null || mode !== 'offer' || !units.includes(unit)) return;
    let c = flexMinimumCheck(geo, min, unit, 1);
    setQty((min ? c.minInUnit : null) ?? 1000);
  }, [open, !!geo, unit, picked]);
  function pick(x) {
    let nf = families.find((f) => f.id === x.familyId);
    if (!nf) return;
    // Denumirea rămâne sugestia (a reperului ales, cât timp configurația este aceeași); se poate scrie alta.
    setCfg(fitBase(fresh({ ...nf.defaults, ...x.config, familyId: nf.id }), false));
    setAutoBase(false);
    setName('');
    setQty(null);
    setPicked((n) => n + 1);
    setPicking(false);
  }
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="admin-dialog flex-item-dialog">
        <DialogHeader>
          <DialogTitle>{mode === 'offer' ? 'Reper flexibil configurat' : 'Produs al clientului'}</DialogTitle>
          <DialogDescription>
            Alegi un reper existent sau introduci dimensiunile. Gramajul (sau grosimea, din gramaj), minimul
            de fabricație și desenul tehnic se calculează pe loc.
          </DialogDescription>
        </DialogHeader>
        {!families.length ? (
          <p className="info-note">
            Calculul pe kilogram pentru ambalaje flexibile nu este încă activat în ediție.
          </p>
        ) : (
          cfg && (
            <div className="flex-item-body">
              <div className="flex-config-grid">
                <Field label="Familia">
                  <NativeSelect
                    label="Familia reperului"
                    value={cfg.familyId}
                    options={families.map((f) => ({ value: f.id, label: f.name }))}
                    onChange={(v) => {
                      let nf = families.find((f) => f.id === v);
                      setCfg((c) =>
                        fitBase(
                          nf.geometry === fam?.geometry
                            ? { ...c, familyId: v, printed: nf.printable === false ? false : c.printed }
                            : {
                                familyId: v,
                                ...structuredClone(nf.defaults),
                                printed: false,
                                colors: null,
                                ...(c.perKg ? { perKg: true } : {}),
                              },
                          autoBase,
                        ),
                      );
                    }}
                  />
                </Field>
                <Field label="Denumire în ofertă">
                  <Input
                    aria-label="Denumirea reperului"
                    value={name}
                    maxLength={250}
                    placeholder={suggested || 'Denumire'}
                    onChange={(e) => setName(e.target.value)}
                  />
                </Field>
                {!cfg.perKg && basesFor(cfg).length > 0 && (
                  <div className="flex-price-pick">
                    <Field label="Prețul pe kilogram">
                      <NativeSelect
                        label="Prețul pe kilogram"
                        value={cfg.priceFromId || ''}
                        options={[
                          { value: '', label: 'Calculat pe reper' },
                          ...basesFor(cfg).map((b) => ({ value: b.id, label: 'Politica pe kg: ' + b.name })),
                        ]}
                        onChange={(v) => {
                          let b = kgBases.find((x) => x.id === v);
                          setAutoBase(!!b);
                          setCfg((c) => (b ? withBase(c, b) : fitBase({ ...c, priceFromId: null }, false)));
                        }}
                      />
                    </Field>
                  </div>
                )}
                <div className="flex-library-toggle">
                  <Button
                    size="sm"
                    variant={picking ? 'secondary' : 'outline'}
                    onClick={() => setPicking((v) => !v)}
                  >
                    {picking ? 'Ascunde reperele existente' : 'Alege din reperele existente'}
                    {library && <small> ({library.length})</small>}
                  </Button>
                </div>
              </div>
              {picking &&
                (library ? (
                  <LibraryPicker
                    items={library}
                    families={families}
                    familyId={cfg.familyId}
                    client={client}
                    onPick={pick}
                  />
                ) : (
                  <p className="muted">Se încarcă reperele existente…</p>
                ))}
              <FlexConfigFields
                fs={fs}
                fam={fam}
                cfg={cfg}
                title={name.trim() || suggested}
                onChange={(patch) => setCfg((c) => fitBase({ ...c, ...patch }, autoBase))}
                kgMode
                priceBase={kgBases.find((b) => b.id === cfg.priceFromId) || null}
              />
              <FlexWeights fs={fs} fam={fam} cfg={cfg} product={{ flex: { ...cfg, madeToOrder: true } }} />
              {match && !(mode === 'client' && match.clientProduct?.id === initial?.clientProductId) && (
                <div className="flex-match">
                  {match.clientProduct ? (
                    <p>
                      <b>Reper existent al clientului:</b> „{match.clientProduct.name}”.{' '}
                      {mode === 'offer'
                        ? 'Oferta folosește produsul existent, nu se creează altul.'
                        : 'Nu se creează un duplicat.'}
                    </p>
                  ) : match.own ? (
                    <p>
                      <b>Același reper a mai fost ofertat acestui client</b> („{match.name}”).
                    </p>
                  ) : others.length ? (
                    <p>
                      <b>Același reper a mai fost ofertat</b> la {listNames(others)} („{match.name}”). Se
                      folosește aceeași configurație și denumire.
                    </p>
                  ) : null}
                  {match.catalog && (
                    <p>
                      <b>Reperul există în catalog:</b> „{match.catalog.name}”.{' '}
                      {onUseCatalog && mode === 'offer' && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => onUseCatalog(match.catalog.id, unit || defUnit, qty)}
                        >
                          Adaugă produsul din catalog
                        </Button>
                      )}
                    </p>
                  )}
                </div>
              )}
              {mode === 'offer' && (
                <div className="flex-item-qty">
                  <Field label="Unitatea ofertei">
                    <NativeSelect
                      label="Unitatea ofertei"
                      value={units.includes(unit) ? unit : defUnit}
                      options={units.map((u) => ({
                        value: u,
                        label: u === 'buc' ? 'buc (preț pe bucată)' : u,
                      }))}
                      onChange={(u) => {
                        setUnit(u);
                        setQty(null);
                      }}
                    />
                  </Field>
                  <Field label="Cantitate">
                    <UnitNumberInput unit={unit} label="Cantitatea reperului" value={qty} onChange={setQty} />
                  </Field>
                  {check && (
                    <p className={check.ok ? 'muted' : 'flex-warn'}>
                      {'≈ '}
                      {formatNumber(check.kg, 1)}
                      {' kg'}
                      {check.pieces != null
                        ? ' · ' + formatNumber(Math.floor(check.pieces + 1e-6), 0) + ' buc'
                        : ''}
                      {check.ok
                        ? ''
                        : ' · sub minim: ' +
                          formatNumber(check.minInUnit, 0) +
                          ' ' +
                          unit +
                          ' minim pentru acest reper.'}
                    </p>
                  )}
                  {client && !linkedId && (
                    <CheckboxField checked={saveToClient} onChange={setSaveToClient}>
                      Salvează ca produs al clientului {client.name}
                    </CheckboxField>
                  )}
                </div>
              )}
              {error && <p className="flex-warn">{error}</p>}
              <div className="flex-item-actions">
                <Button variant="outline" onClick={onClose}>
                  Renunță
                </Button>
                <Button
                  disabled={!canSave}
                  onClick={() =>
                    onSave({
                      config: cfg,
                      name: name.trim() || suggested,
                      unit,
                      quantity: qty,
                      saveToClient: saveToClient && !linkedId,
                      clientProductId: linkedId,
                      key: initial?.key,
                    })
                  }
                >
                  {mode === 'offer'
                    ? initial?.key
                      ? 'Actualizează în ofertă'
                      : 'Adaugă în ofertă'
                    : 'Salvează produsul'}
                </Button>
              </div>
            </div>
          )
        )}
      </DialogContent>
    </Dialog>
  );
}
