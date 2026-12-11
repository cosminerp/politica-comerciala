import * as React from 'react';

// Încărcare la cerere a unei pagini. După prima încărcare (sau preîncărcare) pagina se afișează
// sincron, fără pâlpâire; până atunci zona paginii rămâne goală o fracțiune de secundă.
export function lazyPage(loader, name) {
  let Component = null,
    promise = null;
  const load = () =>
    (promise ??= loader().then((m) => {
      Component = m[name];
      return Component;
    }));
  const Lazy = React.lazy(() => load().then(() => ({ default: Component })));
  function Page(props) {
    // Varianta se alege o singură dată, la montare: dacă pagina s-ar comuta din Lazy în componenta
    // încărcată la următoarea randare, React ar remonta-o și i-ar pierde starea (ex. fila deschisă).
    let [Direct] = React.useState(() => Component);
    return Direct ? (
      <Direct {...props} />
    ) : (
      <React.Suspense fallback={null}>
        <Lazy {...props} />
      </React.Suspense>
    );
  }
  Page.preload = load;
  Page.displayName = name;
  return Page;
}
