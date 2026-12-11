import * as React from 'react';
import { toast } from 'sonner';
import { LoaderCircleIcon, MailIcon, PlugZapIcon, ShieldCheckIcon } from '../icons';
import { Button } from '../components/ui/button-dialog';
import { apiRequest } from '../lib/format';
import { Field, Input } from '../components/ui/form-controls';

export var defaultSmtpSettings = {
  host: '',
  port: 587,
  security: 'starttls',
  username: '',
  password: '',
  name: 'ELECTRIC SRL',
  from: '',
  replyTo: '',
  configured: false,
  passwordConfigured: false,
};
export function EmailSettingsForm() {
  let [e, t] = React.useState(defaultSmtpSettings),
    [n, r] = React.useState(false),
    [i, a] = React.useState(false),
    [o, s] = React.useState(true),
    [c, l] = React.useState(false),
    [u, d] = React.useState(''),
    [f, p] = React.useState({
      host: '',
      username: '',
    });
  function m(e) {
    (t({
      ...defaultSmtpSettings,
      ...e,
      password: '',
    }),
      p({
        host: e.host,
        username: e.username,
      }),
      l(false));
  }
  React.useEffect(() => {
    apiRequest('email/settings')
      .then(m)
      .catch((e) => toast.error(e.message))
      .finally(() => s(false));
  }, []);
  let h = (e, n) => {
      (t((t) => ({
        ...t,
        [e]: n,
      })),
        l(true),
        d(''));
    },
    g = e.host.trim().toLowerCase() !== f.host || e.username.trim() !== f.username;
  return (
    <section
      className="panel"
      style={{
        maxWidth: 900,
      }}
    >
      <div className="panel-title">
        <div>
          <h2>E-mail · SMTP</h2>
          <p className="muted">Ofertele pleacă din contul firmei, cu PDF-ul atașat.</p>
        </div>
        <span className={'chip ' + (e.configured ? 'green' : 'amber')}>
          {e.configured ? 'Configurat' : 'De conectat'}
        </span>
      </div>
      <div className="panel-pad">
        <div
          className="info-note"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            marginTop: 0,
          }}
        >
          <ShieldCheckIcon size={18} />
          <span>
            <b>Port 587 · STARTTLS</b>
            {' · Conexiune criptată, cu verificarea certificatului.'}
          </span>
        </div>
        <form
          onSubmit={async (t) => {
            (t.preventDefault(), r(true), d(''));
            try {
              (await apiRequest('email/settings', e),
                m(await apiRequest('email/settings')),
                toast.success('Setările SMTP au fost salvate.'));
            } catch (e) {
              toast.error(e.message);
            } finally {
              r(false);
            }
          }}
        >
          <fieldset
            disabled={n || i || o}
            style={{
              border: 0,
              padding: 0,
              margin: 0,
            }}
          >
            <div className="form-grid">
              <Field label="Server SMTP" hint="Numele serverului primit de la IT, fără port sau https://.">
                <Input
                  required={true}
                  autoComplete="off"
                  placeholder="smtp.exemplu.ro"
                  value={e.host}
                  onChange={(e) => h('host', e.target.value)}
                />
              </Field>
              <Field label="Utilizator SMTP">
                <Input
                  required={true}
                  autoComplete="off"
                  placeholder="oferte@electricsrl.ro"
                  value={e.username}
                  onChange={(e) => h('username', e.target.value)}
                />
              </Field>
              <Field
                label="Parolă SMTP"
                hint={
                  g
                    ? 'Serverul sau utilizatorul s-a schimbat. Introdu parola acestui cont.'
                    : e.passwordConfigured
                      ? 'Lasă gol pentru a păstra parola salvată.'
                      : 'Parola contului sau parola de aplicație furnizată de IT.'
                }
              >
                <Input
                  type="password"
                  required={!e.passwordConfigured || g}
                  autoComplete="new-password"
                  value={e.password}
                  placeholder={e.passwordConfigured ? 'Parolă salvată' : ''}
                  onChange={(e) => h('password', e.target.value)}
                />
              </Field>
              <Field label="Numele expeditorului">
                <Input
                  required={true}
                  maxLength={100}
                  value={e.name}
                  onChange={(e) => h('name', e.target.value)}
                />
              </Field>
              <Field label="Adresa expeditorului">
                <Input
                  type="email"
                  required={true}
                  placeholder="oferte@electricsrl.ro"
                  value={e.from}
                  onChange={(e) => h('from', e.target.value)}
                />
              </Field>
              <Field label="Adresa pentru răspunsuri">
                <Input
                  type="email"
                  required={true}
                  placeholder="oferte@electricsrl.ro"
                  value={e.replyTo}
                  onChange={(e) => h('replyTo', e.target.value)}
                />
              </Field>
            </div>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 8,
                marginTop: 12,
              }}
            >
              <Button type="submit">
                {n ? <LoaderCircleIcon className="spin" /> : <MailIcon />}Salvează setările
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={!e.configured || c}
                onClick={async () => {
                  (a(true), d(''));
                  try {
                    (d((await apiRequest('email/check', {})).message),
                      toast.success('Conexiunea SMTP funcționează.'));
                  } catch (e) {
                    toast.error(e.message);
                  } finally {
                    a(false);
                  }
                }}
              >
                {i ? <LoaderCircleIcon className="spin" /> : <PlugZapIcon />}Verifică conexiunea
              </Button>
            </div>
          </fieldset>
        </form>
        <p className="help-text">
          {c ? 'Salvează modificările înainte de verificare. ' : ''}Verificarea testează conexiunea și
          autentificarea, fără să trimită e-mailuri. Parola nu apare în exportul datelor comerciale.
        </p>
        {u && (
          <p role="status" className="info-note">
            {u}
          </p>
        )}
      </div>
    </section>
  );
}
export var EmailSettingsPage = EmailSettingsForm;
