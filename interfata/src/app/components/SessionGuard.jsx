import * as React from 'react';
import { LoaderCircleIcon, LockKeyholeIcon } from '../icons';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from './ui/button-dialog';
import { Field, Input } from './ui/form-controls';
import { apiRequest } from '../lib/format';

// 2.15.0 · Sesiunea: platforma verifică la 2 minute (și la revenirea în fereastră) dacă sesiunea mai e validă.
// Sesiunea expiră după 12 ore fără activitate; dacă a expirat, apare imediat fereastra de reautentificare.
// Autentificarea se face pe loc: pagina nu se reîncarcă, deci modificările nesalvate rămân pe ecran.

var TICK_MS = 120e3,
  ACTIVE_MS = 5 * 60e3;

export function SessionGuard({ active, user, onRelogin, onLeave }) {
  let [expired, setExpired] = React.useState(false),
    [name, setName] = React.useState(''),
    [password, setPassword] = React.useState(''),
    [busy, setBusy] = React.useState(false),
    [error, setError] = React.useState(''),
    activeRef = React.useRef(active);
  activeRef.current = active;
  // Orice cerere refuzată cu „sesiune expirată” (salvare, încărcare, verificarea periodică) deschide fereastra.
  React.useEffect(() => {
    let on = () => activeRef.current && setExpired(true);
    window.addEventListener('electric-session-expired', on);
    return () => window.removeEventListener('electric-session-expired', on);
  }, []);
  React.useEffect(() => {
    if (!active) return;
    let last = Date.now(),
      lastTick = 0,
      events = ['pointerdown', 'keydown', 'wheel', 'touchstart'],
      mark = () => (last = Date.now()),
      // Verificarea prelungește sesiunea doar dacă utilizatorul a lucrat în ultimele 5 minute.
      tick = () => {
        if (Date.now() - lastTick < 20e3) return;
        lastTick = Date.now();
        apiRequest('session', { active: Date.now() - last < ACTIVE_MS }).catch(() => {});
      },
      back = () => document.visibilityState === 'visible' && tick(),
      id = setInterval(tick, TICK_MS);
    for (let e of events) window.addEventListener(e, mark, { passive: true, capture: true });
    document.addEventListener('visibilitychange', back);
    window.addEventListener('focus', back);
    return () => {
      clearInterval(id);
      for (let e of events) window.removeEventListener(e, mark, { capture: true });
      document.removeEventListener('visibilitychange', back);
      window.removeEventListener('focus', back);
    };
  }, [active]);
  React.useEffect(() => {
    expired && (setName(user?.username || ''), setPassword(''), setError(''));
  }, [expired]);
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await apiRequest('login', { username: name, password });
      let s = await apiRequest('session', { active: true });
      // Alt cont: datele de pe ecran sunt ale celuilalt utilizator, deci pagina pornește de la zero.
      if (user?.id && s.userId !== user.id) return window.location.reload();
      setExpired(false);
      onRelogin?.();
    } catch (x) {
      setError(x.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog open={expired}>
      <DialogContent
        className="session-dialog"
        showCloseButton={false}
        onInteractOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => e.preventDefault()}
        data-session-expired
      >
        <DialogHeader>
          <DialogTitle>
            <LockKeyholeIcon size={18} /> Sesiunea a expirat
          </DialogTitle>
          <DialogDescription>
            Din motive de siguranță, platforma te deconectează după 12 ore fără activitate. Autentifică-te din
            nou: ce ai modificat și nu ai salvat rămâne pe ecran și poți salva imediat după.
          </DialogDescription>
        </DialogHeader>
        <form className="session-form" onSubmit={submit}>
          <Field label="Utilizator">
            <Input
              aria-label="Utilizator (sesiune expirată)"
              autoComplete="username"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </Field>
          <Field label="Parolă">
            <Input
              aria-label="Parolă (sesiune expirată)"
              type="password"
              autoComplete="current-password"
              autoFocus
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </Field>
          {error && (
            <p className="session-error" role="alert">
              {error}
            </p>
          )}
          <div className="session-actions">
            <Button type="button" variant="ghost" onClick={onLeave}>
              Ieși din platformă
            </Button>
            <Button type="submit" disabled={busy || !name || !password}>
              {busy && <LoaderCircleIcon className="spin" />}
              Autentifică-te și continuă
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Copia locală a modificărilor nesalvate ale ediției (doar în acest browser), pentru o sesiune întreruptă. */
export var draftKey = (userId, editionId) => 'electric:draft:' + userId + ':' + editionId;

export function readDraft(userId, editionId) {
  try {
    let v = localStorage.getItem(draftKey(userId, editionId));
    return v ? JSON.parse(v) : null;
  } catch {
    return null;
  }
}

export function writeDraft(userId, editionId, draft) {
  try {
    localStorage.setItem(draftKey(userId, editionId), JSON.stringify(draft));
    return true;
  } catch {
    return false;
  }
}

export function clearDraft(userId, editionId) {
  try {
    localStorage.removeItem(draftKey(userId, editionId));
  } catch {
    // stocarea locală indisponibilă: nu e nimic de șters
  }
}
