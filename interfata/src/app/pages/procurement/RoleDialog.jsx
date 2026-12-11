import * as React from 'react';
import { toast } from 'sonner';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '../../components/ui/button-dialog';
import { CheckboxField, Field, Input } from '../../components/ui/form-controls';
import { apiRequest } from '../../lib/format';

// Echipă & acces → rolul colegului în Achiziții, contul „doar achiziții” și adresa pentru notificări.

var HINTS = {
  '': 'Nu vede modulul Achiziții.',
  admin: 'Tot modulul, inclusiv setările. Administratorii platformei au automat acest rol.',
  buyer:
    'Creează comenzi, le trimite furnizorilor, înregistrează confirmări și recepții, gestionează furnizori și prețuri. Nu aprobă.',
  approver: 'Aprobă sau respinge comenzile; vede tot, nu modifică furnizori sau prețuri.',
  viewer: 'Vede comenzile, furnizorii, prețurile și rapoartele, fără modificări.',
};

export function achRoleSummary(team, u) {
  let r = team?.procurement?.[u.id];
  if (u.role === 'admin') return 'Administrator' + (r?.email ? ' · ' + r.email : '');
  if (!r?.role) return r?.only ? 'Fără acces · cont blocat' : 'Fără acces';
  return (
    (team.procurementRoles?.[r.role] || r.role) +
    (r.only ? ' · doar achiziții' : '') +
    (r.email ? ' · ' + r.email : '')
  );
}

export function ProcurementRoleDialog({ user, team, onClose, onSaved }) {
  let cur = team?.procurement?.[user.id] || {},
    [role, setRole] = React.useState(user.role === 'admin' ? 'admin' : cur.role || ''),
    [only, setOnly] = React.useState(!!cur.only),
    [email, setEmail] = React.useState(cur.email || ''),
    [busy, setBusy] = React.useState(false),
    roles = team?.procurementRoles || {};
  async function save(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await apiRequest('users/procurement', { id: user.id, role: role || null, only, email });
      toast.success(
        'Accesul la Achiziții a fost actualizat.' +
          (user.role !== 'admin' ? ' Colegul se autentifică din nou.' : ''),
      );
      onSaved();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="ach-dialog">
        <DialogHeader>
          <DialogTitle>Achiziții · {user.name}</DialogTitle>
          <DialogDescription>
            Rolul în modulul de achiziții și adresa la care primește notificările (aprobări, confirmări,
            mesaje).
          </DialogDescription>
        </DialogHeader>
        <form className="ach-dialog-form" onSubmit={save}>
          <Field label="Rol în achiziții" hint={HINTS[role]}>
            <select
              className="native-choice"
              value={role}
              disabled={user.role === 'admin'}
              onChange={(e) => setRole(e.target.value)}
              aria-label="Rol în achiziții"
            >
              <option value="">Fără acces</option>
              {Object.entries(roles).map(([k, l]) => (
                <option key={k} value={k}>
                  {l}
                </option>
              ))}
            </select>
          </Field>
          {user.role !== 'admin' && (role || only || cur.only) && (
            <CheckboxField checked={only} onChange={setOnly}>
              Cont doar pentru achiziții (nu vede prețurile comerciale, clienții și ofertele)
            </CheckboxField>
          )}
          {user.role !== 'admin' && !role && only && (
            <p className="ach-hint">
              Contul rămâne blocat: nu vede nici achizițiile, nici restul platformei. Debifează doar dacă
              trebuie să devină un cont obișnuit al platformei.
            </p>
          )}
          <Field
            label="E-mail pentru notificări"
            hint="Opțional. Fără adresă, colegul vede noutățile doar în platformă."
          >
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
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
