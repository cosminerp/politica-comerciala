import * as React from 'react';
import { PencilIcon } from '../../icons';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '../../components/ui/button-dialog';
import { Field, Input } from '../../components/ui/form-controls';
import {
  DEFAULT_FAMILY_NAMES,
  DEFAULT_SECTION_NAMES,
  SECTIONS,
  familyNames,
  sectionNames,
} from '../../lib/format';

// 2.16.0 · Secțiile de producție (Ambalaje flexibile, Flacoane PET, Flacoane PE/PP, Injecție) și familiile lor se pot
// redenumi. Numele noi apar peste tot: meniu, produse, ofertare, portal, verificare. Gol = numele implicit.

export function SectionLabelsButton({ state, edit, locked }) {
  let [open, setOpen] = React.useState(false),
    set = (kind, key, value) =>
      edit((s) => {
        let field = kind === 'section' ? 'sectionLabels' : 'familyLabels';
        s[field] = { ...(s[field] || {}) };
        value.trim() ? (s[field][key] = value) : delete s[field][key];
      });
  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)} data-section-labels>
        <PencilIcon />
        Secții și denumiri
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="admin-dialog section-labels-dialog" saveScope="edition">
          <DialogHeader>
            <DialogTitle>Secțiile de producție și familiile lor</DialogTitle>
            <DialogDescription>
              Denumirile apar peste tot: în meniu, la produse, în ofertare și în portalul clienților. Câmp gol
              = denumirea implicită.
            </DialogDescription>
          </DialogHeader>
          <div className="section-labels">
            {SECTIONS.map((sec) => (
              <fieldset key={sec.key} className="section-labels-row">
                <Field label="Secția">
                  <Input
                    aria-label={'Denumirea secției ' + sectionNames[sec.key]}
                    disabled={locked}
                    maxLength={80}
                    placeholder={DEFAULT_SECTION_NAMES[sec.key]}
                    value={state.sectionLabels?.[sec.key] ?? ''}
                    onChange={(e) => set('section', sec.key, e.target.value)}
                  />
                </Field>
                {sec.families.map((f) => (
                  <Field key={f} label="Familie de produse">
                    <Input
                      aria-label={'Denumirea familiei ' + familyNames[f]}
                      disabled={locked}
                      maxLength={80}
                      placeholder={DEFAULT_FAMILY_NAMES[f]}
                      value={state.familyLabels?.[f] ?? ''}
                      onChange={(e) => set('family', f, e.target.value)}
                    />
                  </Field>
                ))}
              </fieldset>
            ))}
          </div>
          <div className="row-actions">
            <Button onClick={() => setOpen(false)}>Gata</Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
