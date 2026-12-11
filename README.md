# Politică comercială ELECTRIC SRL — versiunea 2.27.0

Platforma comercială internă (comercial.electricsrl.ro): politica de prețuri, costurile de producție și de achiziție,
ofertarea, clienții, portalul clienților (/client) și al furnizorilor (/furnizor), achizițiile și documentele.
Rulează pe server (PHP 8.2 + MariaDB) și, identic, pe laptop fără internet (Node.js + PHP 8.2 WebAssembly + SQLite).

## Structura

| Folder | Ce conține |
| --- | --- |
| `interfata/` | Interfața (React 19 + Vite). Calculul prețurilor în browser: `src/app/engine/pricing.js` |
| `server-php/server/` | Serverul PHP (API, validări, calculul prețurilor pe server: `lib/engine.php`) |
| `server-php/api.php-htdocs` | `htdocs/api.php` de pe server (trimite cererile spre `electric-private/server`) |
| `laptop/` | Pachetul pentru laptop (Windows): serverul local `runtime/server.mjs`, lansatorul, instrucțiunile |
| `CITESTE-SURSE.txt` | Harta fișierelor sursă |
| `CITESTE-INTAI-2.27.0.txt` | Ce s-a schimbat în fiecare versiune, actualizarea prin FTP, revenirea |

## Reguli de bază

- Prețul se calculează de două ori, cu aceleași formule: în browser (`interfata/src/app/engine/*.js`) și pe server
  (`server-php/server/lib/*.php`). Cele două trebuie să dea exact același rezultat (pagina „Verificare date & calcule”
  le compară).
- Datele unei ediții (politica comercială) sunt un singur document JSON, validat de `server-php/server/resources/stateSchema.json`
  și de `lib/validation.php`; legăturile dintre date (rețete, utilaje, produse) sunt verificate de `lib/integrity.php`
  (și `engine/integrity.js` în browser). Nu se adaugă tabele noi în baza de date.

## Ce aduce 2.27.0 (fișierele principale)

- Produse din cataloage: `interfata/src/app/lib/catalogs.js` (datele) și `interfata/src/app/pages/products/catalog-import.jsx`
  (completare fără dubluri: închideri, ambalaje flexibile cu grupe și culori, flacoane și canistre HDPE).
- Culori cu același preț: `interfata/src/app/engine/variants.js` (produs-culoare cu `colorOf`, prețul din produsul de bază)
  și `Engine::priceSource` în `server-php/server/lib/engine.php`.
- Achiziții în USD și transportul de la furnizor: `interfata/src/app/engine/purchase.js` (`currencyRate`, `purchaseInbound`)
  și `server-php/server/lib/purchase.php` (`purchase_currency_rate`, `purchase_inbound`).
- Prețurile țintă din ofertele HDPE (DAP Iași): `interfata/src/app/lib/price-targets.js`, `interfata/src/app/pages/target-markup.jsx`.
- Duplicarea produselor: `interfata/src/app/pages/products/product-duplicate.jsx`.

## Construire

```
cd interfata && npm ci && npm run build      # rezultatul în interfata/dist (se urcă în htdocs)
```
