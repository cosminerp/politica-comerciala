import * as React from 'react';
import { Button } from './ui/button-dialog';

// Recuperarea parolei există doar în varianta desktop (window.electricDesktop); pe web nu afișează nimic.
export function ForgotPasswordButton() {
  let [e, t] = React.useState(false),
    [n, r] = React.useState(false),
    [i, a] = React.useState('');
  return (
    React.useEffect(() => {
      t(!!window.electricDesktop);
    }, []),
    e ? (
      <>
        <Button
          type="button"
          variant="ghost"
          className="w-full mt-2"
          disabled={n}
          onClick={async () => {
            (r(true), a(''));
            try {
              await window.electricDesktop.openRecovery();
            } catch {
              a('Deschide meniul Aplicație → Recuperează parola administratorului.');
            } finally {
              r(false);
            }
          }}
        >
          Am uitat parola
        </Button>
        {i && (
          <p className="error-banner" role="alert">
            {i}
          </p>
        )}
      </>
    ) : null
  );
}
