import * as React from 'react';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '../../components/ui/button-dialog';
import { CheckboxField, Field } from '../../components/ui/form-controls';
import { apiRequest } from '../../lib/format';
import { run } from './docs-common';

// ——— Echipă & acces: rolul în documentație ——————————————————————————————————————————————————————————

export function docsRoleSummary(team, u) {
  let r = team?.docs?.[u.id];
  if (u.role === 'admin') return 'Administrator';
  if (!r?.role) return r?.only ? 'Fără acces · cont blocat' : 'Fără acces';
  return (team.docsRoles?.[r.role] || r.role) + (r.only ? ' · doar documentație' : '');
}

var DOC_HINTS = {
  '': 'Nu vede modulul Documentație.',
  manager:
    'Dosarele PPWR, fișele de prezentare, șabloanele și reviziile (generale, pe produs, pe client), rapoartele de încercări, documentele generale și jurnalul descărcărilor.',
  viewer: 'Vede documentele, reviziile și jurnalul, fără modificări.',
};

export function DocsRoleDialog({ user, team, onClose, onSaved }) {
  let cur = team?.docs?.[user.id] || {},
    [role, setRole] = React.useState(user.role === 'admin' ? 'admin' : cur.role || ''),
    [only, setOnly] = React.useState(!!cur.only),
    [busy, setBusy] = React.useState(false);
  async function save(e) {
    e.preventDefault();
    setBusy(true);
    let r = await run(
      () => apiRequest('users/ppwr', { id: user.id, role: role || null, only }),
      'Accesul la Documentație a fost actualizat.' +
        (user.role !== 'admin' ? ' Colegul se autentifică din nou.' : ''),
    );
    setBusy(false);
    r && onSaved();
  }
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="ach-dialog">
        <DialogHeader>
          <DialogTitle>Documentație · {user.name}</DialogTitle>
          <DialogDescription>
            Rolul în modulul de documentație al produselor (PPWR, fișe de prezentare, șabloane, revizii).
          </DialogDescription>
        </DialogHeader>
        <form className="ach-dialog-form" onSubmit={save}>
          <Field
            label="Rol în documentație"
            hint={DOC_HINTS[role] || 'Tot modulul. Administratorii platformei au automat acest rol.'}
          >
            <select
              className="native-choice"
              value={role}
              disabled={user.role === 'admin'}
              onChange={(e) => setRole(e.target.value)}
              aria-label="Rol în documentație"
            >
              <option value="">Fără acces</option>
              {user.role === 'admin' && <option value="admin">Administrator</option>}
              {Object.entries(team?.docsRoles || {}).map(([k, l]) => (
                <option key={k} value={k}>
                  {l}
                </option>
              ))}
            </select>
          </Field>
          {user.role !== 'admin' && (role || only || cur.only) && (
            <CheckboxField checked={only} onChange={setOnly}>
              Cont doar pentru documentație (nu vede prețurile, clienții și ofertele)
            </CheckboxField>
          )}
          <div className="ach-dialog-actions">
            <Button type="button" variant="ghost" onClick={onClose}>
              Renunță
            </Button>
            <Button type="submit" disabled={busy}>
              Salvează
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
