// 2.27.0 · Produsele din cataloagele ELECTRIC (lista de prețuri pentru închideri, cataloagele de capace / pompițe /
// triggere, catalogul de folii, catalogul de saci menajeri și ofertele de flacoane și canistre HDPE).
// Datele de aici se aplică o singură dată, din Produse → „Produse din cataloage”: ce există deja se completează
// (nu se dublează), ce lipsește se adaugă. Costurile (furnizor, rețetă, utilaj) le completează utilizatorul.

var fold = (s) =>
  String(s || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

/** Denumirea pentru comparare: fără diacritice, fără „(28mm)”, fără spații și semne. */
export var nameKey = (s) =>
  fold(s)
    .replace(/\(\s*\d+(?:[.,]\d+)?\s*mm\s*\)/g, '')
    .replace(/[^a-z0-9]+/g, '');

const PCO_COLORS = ['Alb', 'Galben', 'Auriu', 'Verde', 'Albastru', 'Roșu'],
  BRC_COLORS = ['Alb', 'Galben', 'Verde', 'Albastru', 'Roșu'];

// ── Închideri ─────────────────────────────────────────────────────────────────────────────────────────────
// family: closures (capace, mânere — fabricate) / dosing (pompițe, pulverizatoare, triggere — cumpărate).
// std = standardul filetului (cheia din CLOSURE_STANDARDS), mm = diametrul; box = buc / cutie, pallet = cutii / palet.
var C = (key, family, kind, name, std, mm, o = {}) => ({ key, family, kind, name, std, mm, ...o });
export var CLOSURE_CATALOG = [
  // Lista de prețuri (36 de produse). Denumirile sunt cele din platformă.
  C('c-18410', 'closures', 'cap', 'Capac 18/410 (18mm)', '18/410', 18),
  C('d-pulv-18410', 'dosing', 'dosing', 'Pulverizator 18/410 (18mm)', '18/410', 18),
  C('c-24410-flip', 'closures', 'cap', 'Capac 24/410 (24mm) Flip TOP', '24/410', 24),
  C('d-pulv-24410', 'dosing', 'dosing', 'Pulverizator 24/410 (24mm)', '24/410', 24, {
    box: 1500,
    pallet: 20,
    colors: ['Negru', 'Alb'],
    note: 'Dozaj 0,10–0,12 ml · striații.',
  }),
  C('d-trig-mini-24410', 'dosing', 'dosing', 'Trigger Mini 24/410 (24mm) F-5850', '24/410', 24, {
    box: 500,
    pallet: 20,
    colors: ['Negru', 'Verde', 'Alb'],
    note: '0,5 ml. În catalog, mini-triggerul pe 24 mm apare ca F-5100 (F-5850 este pe 28 mm): de verificat codul.',
  }),
  C('d-crema-sp24', 'dosing', 'dosing', 'Pompita Crema 24/410 (24mm) SP-24', '24/410', 24, {
    box: 1000,
    pallet: 20,
    note: 'SP-24 Full Cap · dozaj 0,10–0,12 ml · striații, neted.',
  }),
  C('c-24410-disc', 'closures', 'cap', 'Capac 24/410 (24mm) Disc TOP', '24/410', 24),
  C('c-pco1810', 'closures', 'cap', 'Capac PCO 1810 (28mm)', 'PCO1810', 28, {
    box: 5000,
    pallet: 20,
    colors: PCO_COLORS,
  }),
  C('c-pco1881', 'closures', 'cap', 'Capac PCO 1881 (28mm)', 'PCO1881', 28, {
    box: 7000,
    pallet: 20,
    colors: PCO_COLORS,
  }),
  C('c-pco1810-garnitura', 'closures', 'cap', 'Capac Garnitura PCO 1810 (28mm)', 'PCO1810', 28),
  C('h-28410', 'closures', 'handle', 'Maner 28/410 (28mm)', '28/410', 28, {
    box: 1000,
    pallet: 20,
    colors: ['Roșu', 'Galben', 'Albastru', 'Alb'],
  }),
  C('d-fp2600', 'dosing', 'dosing', 'Pompita 28/410 (28mm) FP-2600', '28/410', 28, {
    box: 1250,
    pallet: 20,
    note: 'Lotion pump · On/Off · 1,3–1,5 ml · striații, neted, metalic · există și pe 24/410.',
  }),
  C('d-ft5600', 'dosing', 'dosing', 'Trigger Clasic 28/410 (28mm) FT-5600', '28/410', 28, {
    box: 500,
    pallet: 20,
    colors: ['Alb', 'Negru', 'Albastru', 'Verde', 'Roșu', 'Galben'],
    note: '0,8 ml · Spray / Stream / Off.',
  }),
  C('d-trig-mini-28410', 'dosing', 'dosing', 'Trigger Mini 28/410 (28mm) F-5800', '28/410', 28, {
    box: 500,
    pallet: 20,
    colors: ['Albastru', 'Roșu', 'Portocaliu'],
    note: '0,5 ml. În catalog, mini-triggerul pe 28 mm apare ca F-5850: de verificat codul.',
  }),
  C('d-f5450-spumare', 'dosing', 'dosing', 'Trigger Premium 28/410 (28mm) F-5450 Spumare', '28/410', 28, {
    pallet: 20,
    colors: ['Albastru'],
    note: '1,3–1,4 ml. Catalogul scrie 50 buc/cutie (probabil 500): completează bucățile pe cutie.',
  }),
  C('d-f5450-jet', 'dosing', 'dosing', 'Trigger Premium 28/410 (28mm) F-5450 Jet', '28/410', 28, {
    pallet: 20,
    colors: ['Albastru'],
    note: '1,3–1,4 ml. Catalogul scrie 50 buc/cutie (probabil 500): completează bucățile pe cutie.',
  }),
  C('d-f5900', 'dosing', 'dosing', 'Trigger Professional 28/410 (28mm) F-5900', '28/410', 28),
  C('d-pulv-28410', 'dosing', 'dosing', 'Pulverizator 28/410 (28mm)', '28/410', 28, {
    box: 1500,
    pallet: 20,
    colors: ['Negru', 'Alb'],
    note: 'Dozaj 0,10–0,12 ml · striații.',
  }),
  C('c-pco1810-sport', 'closures', 'cap', 'Capac PCO 1810 (28mm) Sport Cap', 'PCO1810', 28, {
    box: 2800,
    pallet: 20,
    colors: ['Alb', 'Albastru'],
  }),
  C('c-pco1810-pushpull', 'closures', 'cap', 'Capac PCO 1810 (28mm) Push PULL', 'PCO1810', 28, {
    box: 4000,
    pallet: 20,
  }),
  C('c-pco1810-flip', 'closures', 'cap', 'Capac PCO 1810 (28mm) Flip TOP', 'PCO1810', 28, {
    box: 4000,
    pallet: 20,
  }),
  C('c-pco1810-picurator', 'closures', 'cap', 'Capac PCO 1810 (28mm) Picurator', 'PCO1810', 28, {
    box: 4500,
    pallet: 20,
    colors: ['Negru'],
  }),
  C('c-oil-ele', 'closures', 'cap', 'Capac Oil 29/21 ELE', 'OIL29/21', 29, {
    box: 7500,
    pallet: 20,
    colors: ['Verde', 'Galben', 'Roșu', 'Albastru'],
  }),
  C('c-oil-bericap', 'closures', 'cap', 'Capac Oil 29/21 Bericap', 'OIL29/21', 29),
  C('c-oil-picurator', 'closures', 'cap', 'Capac Oil 29/21 Picurator', 'OIL29/21', 29),
  C('c-brc38-cpp', 'closures', 'cap', 'Capac BRC 38 (38mm) CPP', 'BRC38', 38),
  C('c-brc38-ele', 'closures', 'cap', 'Capac BRC 38 (38mm) ELE', 'BRC38', 38, {
    box: 3700,
    pallet: 20,
    colors: BRC_COLORS,
  }),
  C('c-brc38-bericap', 'closures', 'cap', 'Capac BRC 38 (38mm) Bericap', 'BRC38', 38),
  // În platformă erau două „Maner BRC 38 (38mm)” fără denumire: primul devine CPP, al doilea ELE.
  C('h-brc38-cpp', 'closures', 'handle', 'Maner BRC 38 (38mm) CPP', 'BRC38', 38, { alias: ['Maner BRC 38'] }),
  C('h-brc38-ele', 'closures', 'handle', 'Maner BRC 38 (38mm) ELE', 'BRC38', 38, {
    alias: ['Maner BRC 38'],
    box: 4000,
    pallet: 20,
    colors: ['Roșu', 'Negru'],
  }),
  C('c-brc48-cpp', 'closures', 'cap', 'Capac BRC 48 (48mm) CPP', 'BRC48', 48),
  C('c-brc48-ele', 'closures', 'cap', 'Capac BRC 48 (48mm) ELE', 'BRC48', 48, {
    box: 2000,
    pallet: 20,
    colors: BRC_COLORS,
  }),
  C('c-brc48-bericap', 'closures', 'cap', 'Capac BRC 48 (48mm) Bericap', 'BRC48', 48),
  C('h-brc48-harplast', 'closures', 'handle', 'Maner BRC 48 (48mm) Harplast', 'BRC48', 48),
  C('h-brc48-cpp', 'closures', 'handle', 'Maner BRC 48 (48mm) CPP', 'BRC48', 48),
  C('h-brc48-bericap', 'closures', 'handle', 'Maner BRC 48 (48mm) Bericap', 'BRC48', 48),
  // Din cataloagele de capace, pompițe și triggere (nu erau în lista de prețuri).
  C('d-pompita-24410', 'dosing', 'dosing', 'Pompita 24/410 (24mm)', '24/410', 24, {
    box: 1800,
    pallet: 25,
    colors: ['Alb', 'Negru'],
    note: 'Dozaj 1,3–1,5 ml · striații.',
  }),
  C('d-fp2500', 'dosing', 'dosing', 'Pompita 28/410 (28mm) FP-2500', '28/410', 28, {
    box: 1250,
    pallet: 20,
    note: 'Lotion pump · On/Off · 1,3–1,5 ml · striații, neted, metalic · există și pe 24/410.',
  }),
  C('d-fp2700', 'dosing', 'dosing', 'Pompita 28/410 (28mm) FP-2700', '28/410', 28, {
    box: 1250,
    pallet: 20,
    note: 'Lotion pump · On/Off · 1,3–1,5 ml · striații, neted, metalic · există și pe 24/410.',
  }),
  C('d-np33', 'dosing', 'dosing', 'Pompita Nail Polish 33/400 (33mm) NP-33', '33/400', 33, {
    box: 2800,
    pallet: 25,
    colors: ['Negru', 'Transparent'],
    note: 'Pompiță pentru demachiant unghii · 0,4–0,5 ml · neted.',
  }),
  C('d-ky40', 'dosing', 'dosing', 'Pompita Spumare 40/400 (40mm) KY-40', '40/400', 40, {
    box: 500,
    pallet: 20,
    note: 'Foamer pump · On/Off · 0,7–0,8 ml · neted.',
  }),
  C('d-e24', 'dosing', 'dosing', 'Pulverizator 24/410 (24mm) E-24', '24/410', 24, {
    box: 1000,
    pallet: 20,
    note: 'Finger sprayer · 0,10–0,12 ml · striații, neted, metalic (auriu, argintiu).',
  }),
  C('d-f6000', 'dosing', 'dosing', 'Trigger 28/410 (28mm) F-6000 Foam & Stream', '28/410', 28, {
    box: 500,
    pallet: 20,
    colors: ['Negru', 'Roșu', 'Albastru'],
    note: '0,8 ml · Foam & Stream.',
  }),
  C('d-ft5400', 'dosing', 'dosing', 'Trigger 28/410 (28mm) FT-5400 Spray & Stream', '28/410', 28, {
    box: 500,
    pallet: 20,
    colors: ['Roșu'],
    note: '0,8 ml · Spray & Stream.',
  }),
  C('d-berry-spumare', 'dosing', 'dosing', 'Trigger Spumare Berry 28/410 (28mm)', '28/410', 28, {
    colors: ['Roșu', 'Albastru', 'Alb', 'Negru'],
    note: 'Berry Global · trigger cu spumare. Catalogul nu scrie filetul și ambalarea: de verificat.',
  }),
  C('c-pco1810-tethered', 'closures', 'cap', 'Capac PCO 1810 (28mm) Tethered', 'PCO1810', 28, {
    box: 5000,
    pallet: 20,
    colors: PCO_COLORS,
    note: 'Capac atașat de flacon (tethered).',
  }),
  C('c-flip28-3000', 'closures', 'cap', 'Capac Flip TOP 28mm (3000 buc/cutie)', 'PCO1810', 28, {
    box: 3000,
    pallet: 20,
    colors: ['Alb', 'Negru', 'Roșu'],
    note: 'Al doilea model de Flip Top 28 mm din catalog (3000 buc/cutie; cel de 4000 buc/cutie este „Capac PCO 1810 Flip TOP”).',
  }),
  C('c-disc28', 'closures', 'cap', 'Capac 28/410 (28mm) Disc TOP', '28/410', 28, { box: 4000, pallet: 20 }),
  C('c-pardoseala28', 'closures', 'cap', 'Capac Pardoseala 28/410 (28mm)', '28/410', 28, {
    box: 1750,
    pallet: 20,
    colors: ['Galben', 'Roșu', 'Mov', 'Verde'],
  }),
  C('c-canistra38-1800', 'closures', 'cap', 'Capac Canistra 38mm (1800 buc/cutie)', '38MM', 38, {
    box: 1800,
    pallet: 24,
    colors: ['Alb'],
  }),
  C('c-canistra38-2500', 'closures', 'cap', 'Capac Canistra 38mm (2500 buc/cutie)', '38MM', 38, {
    box: 2500,
    pallet: 20,
    colors: ['Verde', 'Albastru', 'Alb'],
  }),
  C('c-canistra42', 'closures', 'cap', 'Capac Canistra 42mm', '42MM', 42, {
    box: 1500,
    pallet: 20,
    colors: ['Alb', 'Negru', 'Roșu'],
  }),
  C('c-canistra45', 'closures', 'cap', 'Capac Canistra 45mm', '45MM', 45, {
    box: 1100,
    pallet: 20,
    colors: ['Roșu', 'Albastru'],
  }),
  C('c-canistra60', 'closures', 'cap', 'Capac Canistra 60mm', '60MM', 60, {
    box: 550,
    pallet: 20,
    colors: ['Negru', 'Natur'],
  }),
  C('c-detergent38', 'closures', 'cap', 'Capac Detergent / Balsam 38mm', '38MM', 38, {
    box: 1000,
    pallet: 20,
    colors: ['Auriu'],
  }),
  C('c-detergent48-500', 'closures', 'cap', 'Capac Detergent / Balsam 48mm cu supracapac', '48MM', 48, {
    box: 500,
    pallet: 20,
    colors: ['Alb', 'Maro', 'Roșu', 'Verde'],
  }),
  C('c-detergent48-600', 'closures', 'cap', 'Capac Detergent / Balsam 48mm', '48MM', 48, { box: 600, pallet: 20 }),
  C('c-detergent50', 'closures', 'cap', 'Capac Detergent / Balsam 50mm', '50MM', 50, { box: 600, pallet: 20 }),
  // Din oferta de flacoane HDPE.
  C('c-hdpe-dmic', 'closures', 'cap', 'Capac flacon HDPE D mic', null, null, {
    note: 'Din oferta de flacoane HDPE (diametru mic).',
  }),
  C('c-hdpe-dmare', 'closures', 'cap', 'Capac flacon HDPE D mare', null, null, {
    note: 'Din oferta de flacoane HDPE (diametru mare).',
  }),
  C('c-hdpe-2piese', 'closures', 'cap', 'Capac flacon HDPE 2 piese', null, null, {
    note: 'Din oferta de flacoane HDPE.',
  }),
];

// ── Ambalaje flexibile ──────────────────────────────────────────────────────────────────────────────────────
// Grupele (familii flexibile) și produsele din catalogul de folii și din catalogul de saci menajeri. Produsele se
// calculează pe kilogram; unitățile de vânzare (rolă, set, bucată) vin din greutatea lor. Lista de unități a grupei
// este cea în care se poate oferta (de ex. saci: rolă și kg; folii cu tub de carton: doar kg).
export var FLEX_GROUPS = [
  { id: 'cat-folii-mini', name: 'Folii construcții · mini role', geometry: 'film', units: ['rolă', 'kg'], from: 'films' },
  { id: 'cat-folii-tub', name: 'Folii construcții · tub de carton', geometry: 'film', units: ['kg'], from: 'films' },
  { id: 'cat-folii-uv', name: 'Folii UV pentru solarii', geometry: 'film', units: ['kg'], from: 'films' },
  { id: 'cat-stretch', name: 'Folii stretch pentru paletare', geometry: 'film', units: ['rolă', 'kg'], from: 'films' },
  { id: 'cat-huse-palet', name: 'Huse (capișoane) pentru paleți', geometry: 'bag', units: ['buc', 'kg'], from: 'sacks' },
  { id: 'cat-saci-menajeri', name: 'Saci menajeri pe rolă', geometry: 'bag', units: ['rolă', 'kg'], from: 'garbage' },
  { id: 'cat-pungi-alimentare', name: 'Pungi alimentare la set', geometry: 'bag', units: ['set', 'kg'], from: 'food-sets' },
];

// Materiile prime (aproximare pentru gramaj, până se alege rețeta): id-urile din Ambalaje flexibile.
var LDPE = 'ldpe',
  RLDPE_COLOR = 'rldpe-color',
  RLDPE_BLACK = 'rldpe-black',
  RLDPE_TR = 'ldpe-rec',
  HDPE = 'hdpe';
var film = (key, group, name, mat, widthM, um, o = {}) => ({
  key,
  group,
  name,
  materialId: mat,
  cfg: { structure: 'flat', widthMm: Math.round(widthM * 1000), thicknessUm: um, rollLengthM: o.lengthM ?? null },
  ...o,
});
var bag = (key, group, name, mat, w, l, um, o = {}) => ({
  key,
  group,
  name,
  materialId: mat,
  cfg: { widthMm: w, lengthMm: l, thicknessUm: um, sideGussetMm: o.gusset ?? 0, piecesPerRoll: o.perRoll ?? null, piecesPerSet: o.perSet ?? null },
  ...o,
});
var mini = (key, name, mat, lengthM, colors) =>
  film(key, 'cat-folii-mini', name, mat, 4, 100, {
    lengthM,
    colors,
    note: `Rolă 4 × ${lengthM} m (${lengthM * 4} m²) · 100 µm · 368 g/m liniar · 4 m²/m liniar.`,
  });
var tub = (key, name, mat, widthM, um, catalogG, colors) =>
  film(key, 'cat-folii-tub', name, mat, widthM, um, {
    colors,
    note: `Pe tub de carton, la kg · lățime ${String(widthM).replace('.', ',')} m · ${um} µm · ${catalogG} g/m liniar în catalog.`,
  });
var uv = (key, widthM, catalogG) =>
  film(key, 'cat-folii-uv', `Folie LDPE cu aditiv UV ${String(widthM).replace('.', ',')} m · 150 µm`, LDPE, widthM, 150, {
    note: `Pentru solarii și sere · pe tub de carton, la kg · ${catalogG} g/m liniar în catalog.`,
  });
var stretch = (key, name, netKg, grossKg, desc) => ({
  key,
  group: 'cat-stretch',
  name,
  materialId: 'lldpe',
  perKg: true,
  rollKg: netKg,
  note: `Rolă ${String(grossKg).replace('.', ',')} kg brut (${String(netKg).replace('.', ',')} kg net, tub de carton 300 g) · 23 µm · ${desc}`,
});
var husa = (key, um, mat, matText) =>
  bag(key, 'cat-huse-palet', `Capișon de palet 1270 + (2×560) × 880 · ${um} µm · ${matText}`, mat, 1270, 880, um, {
    gusset: 560,
    note: `Pentru paleți standard 1200 × 800 mm · ${um} µm · ${matText}. Dimensiuni 1270 + (2 × 560) × 880 mm: lățime 1270, pliu lateral 560 pe fiecare parte, lungime 880 (de verificat notația).`,
  });
var sac = (key, name, mat, w, l, um, perRoll, catalogG, colors, extra = '') =>
  bag(key, 'cat-saci-menajeri', name, mat, w, l, um, {
    perRoll,
    colors,
    note: `${perRoll} saci/rolă · ${w} × ${l} mm · ${um} µm · ${catalogG} g/rolă în catalog${extra}.`,
  });
var CLR = ['Galben', 'Albastru', 'Verde', 'Roșu'];
var pungi = (key, kg, w, l, setG) =>
  bag(key, 'cat-pungi-alimentare', `Pungi alimentare ${kg} kg · ${w} × ${l} mm · set 100 buc`, LDPE, w, l, Math.round((setG / 100 / ((2 * w * l) / 1e6) / 0.92) * 10) / 10, {
    perSet: 100,
    note: `LDPE virgin · natur · 100 buc/set · ${setG} g/set în catalog (grosimea este calculată din gramaj: de verificat) · pentru congelare, contact cu alimentele.`,
  });

export var FLEX_CATALOG = [
  // Folii LDPE pentru construcții · mini role (la rolă)
  mini('f-mini-color-100', 'Folie LDPE Reciclat Color 100 m² (4 × 25 m) · 100 µm', RLDPE_COLOR, 25, ['Albastru', 'Verde']),
  mini('f-mini-color-200', 'Folie LDPE Reciclat Color 200 m² (4 × 50 m) · 100 µm', RLDPE_COLOR, 50, ['Albastru', 'Verde']),
  mini('f-mini-natur-100', 'Folie LDPE Natur 100 m² (4 × 25 m) · 100 µm', LDPE, 25),
  mini('f-mini-transparent-100', 'Folie LDPE Reciclat Transparent 100 m² (4 × 25 m) · 100 µm', RLDPE_TR, 25),
  // Folii LDPE pentru construcții cu tub de carton (la kg)
  tub('f-tub-negru-42', 'Folie LDPE Reciclat Color Negru 4,2 m · 120 µm', RLDPE_BLACK, 4.2, 120, 463),
  tub('f-tub-negru-62', 'Folie LDPE Reciclat Color Negru 6,2 m · 120 µm', RLDPE_BLACK, 6.2, 120, 684),
  tub('f-tub-premium-42', 'Folie LDPE Reciclat Color Premium 4,2 m · 130 µm', RLDPE_COLOR, 4.2, 130, 502, ['Albastru', 'Verde']),
  tub('f-tub-premium-62', 'Folie LDPE Reciclat Color Premium 6,2 m · 130 µm', RLDPE_COLOR, 6.2, 130, 742, ['Albastru', 'Verde']),
  tub('f-tub-rnatur-42', 'Folie LDPE Reciclat Natur 4,2 m · 140 µm', RLDPE_TR, 4.2, 140, 541),
  tub('f-tub-rnatur-62', 'Folie LDPE Reciclat Natur 6,2 m · 140 µm', RLDPE_TR, 6.2, 140, 799),
  tub('f-tub-natur-42', 'Folie LDPE Natur 4,2 m · 140 µm', LDPE, 4.2, 140, 541),
  tub('f-tub-natur-62', 'Folie LDPE Natur 6,2 m · 140 µm', LDPE, 6.2, 140, 799),
  tub('f-tub-premium-tr-42', 'Folie LDPE Natur Premium (transparent) 4,2 m · 140 µm', LDPE, 4.2, 140, 541),
  tub('f-tub-premium-tr-62', 'Folie LDPE Natur Premium (transparent) 6,2 m · 140 µm', LDPE, 6.2, 140, 799),
  // Folii LDPE cu aditiv UV pentru solarii (la kg)
  uv('f-uv-42', 4.2, 580),
  uv('f-uv-62', 6.2, 856),
  uv('f-uv-82', 8.2, 1132),
  uv('f-uv-102', 10.2, 1408),
  uv('f-uv-12', 12, 1656),
  // Folii stretch manuale (la rolă)
  stretch('f-stretch-07', 'Folie stretch Standard 23 µm · rolă 0,7 kg net', 0.7, 1, 'utilizări ușoare, paleți mici și medii.'),
  stretch('f-stretch-11', 'Folie stretch Standard 23 µm · rolă 1,1 kg net', 1.1, 1.4, 'sarcini mai solicitante.'),
  stretch('f-stretch-negru-12', 'Folie stretch Neagră 23 µm · rolă 1,2 kg net', 1.2, 1.5, 'discreție, protecție la lumină.'),
  stretch('f-stretch-alb-12', 'Folie stretch Albă 23 µm · rolă 1,2 kg net', 1.2, 1.5, 'barieră la praf (alimentar, farmaceutic).'),
  stretch('f-stretch-265', 'Folie stretch Standard 23 µm · rolă 2,65 kg net', 2.65, 2.95, 'utilizări industriale, paleți mari.'),
  // Huse (capișoane) pentru paleți (la bucată)
  husa('f-husa-100-color', 100, RLDPE_COLOR, 'LDPE reciclat color'),
  husa('f-husa-100-natur', 100, LDPE, 'LDPE natur'),
  husa('f-husa-60-color', 60, RLDPE_COLOR, 'LDPE reciclat color'),
  husa('f-husa-60-transparent', 60, RLDPE_TR, 'LDPE reciclat transparent'),
  husa('f-husa-60-natur', 60, LDPE, 'LDPE natur'),
  // Saci menajeri cu șnur Mr Elephant (cutie / rolă)
  sac('s-elephant-cutie-20', 'Saci menajeri cu șnur Mr Elephant Cutie 20 L', HDPE, 470, 550, 29, 20, 280, ['Galben'], ' · HDPE virgin · rola vine în cutie'),
  sac('s-elephant-cutie-35', 'Saci menajeri cu șnur Mr Elephant Cutie 35 L', HDPE, 500, 600, 36, 15, 300, ['Galben'], ' · HDPE virgin · rola vine în cutie'),
  sac('s-elephant-cutie-60', 'Saci menajeri cu șnur Mr Elephant Cutie 60 L', HDPE, 600, 700, 27, 15, 320, ['Galben'], ' · HDPE virgin · rola vine în cutie'),
  sac('s-elephant-rola-35', 'Saci menajeri cu șnur Mr Elephant Rolă 35 L', HDPE, 500, 600, 36, 10, 200, ['Galben', 'Albastru', 'Negru'], ' · HDPE virgin'),
  sac('s-elephant-rola-60', 'Saci menajeri cu șnur Mr Elephant Rolă 60 L', HDPE, 600, 700, 27, 10, 210, ['Galben', 'Albastru', 'Negru'], ' · HDPE virgin'),
  // Saci menajeri Acasă și Industrial (color)
  sac('s-acasa-20', 'Saci menajeri Acasă și Industrial 20 L', HDPE, 450, 500, 10, 20, 80, ['Negru', 'Albastru', 'Verde', 'Galben'], ' · HDPE virgin'),
  sac('s-acasa-35', 'Saci menajeri Acasă și Industrial 35 L', RLDPE_COLOR, 500, 700, 23, 15, 220, CLR, ' · rLDPE (reciclat)'),
  sac('s-acasa-60', 'Saci menajeri Acasă și Industrial 60 L', RLDPE_COLOR, 600, 800, 19, 15, 260, CLR, ' · rLDPE (reciclat)'),
  sac('s-acasa-120', 'Saci menajeri Acasă și Industrial 120 L', RLDPE_COLOR, 700, 1140, 24, 10, 350, CLR, ' · rLDPE (reciclat)'),
  sac('s-acasa-160', 'Saci menajeri Acasă și Industrial 160 L', RLDPE_COLOR, 900, 1140, 22, 10, 420, CLR, ' · rLDPE (reciclat)'),
  sac('s-acasa-240', 'Saci menajeri Acasă și Industrial 240 L', RLDPE_COLOR, 1100, 1250, 25, 10, 650, CLR, ' · rLDPE (reciclat)'),
  // Saci menajeri Acasă și Industrial Negru
  sac('s-negru-35-23', 'Saci menajeri Acasă și Industrial Negru 35 L · 23 µm', RLDPE_BLACK, 500, 700, 23, 15, 220, null, ' · rLDPE (reciclat)'),
  sac('s-negru-60-19', 'Saci menajeri Acasă și Industrial Negru 60 L · 19 µm', RLDPE_BLACK, 600, 800, 19, 15, 260, null, ' · rLDPE (reciclat)'),
  sac('s-negru-120-24', 'Saci menajeri Acasă și Industrial Negru 120 L · 24 µm', RLDPE_BLACK, 700, 1140, 24, 10, 350, null, ' · rLDPE (reciclat)'),
  sac('s-negru-160-22', 'Saci menajeri Acasă și Industrial Negru 160 L · 22 µm', RLDPE_BLACK, 900, 1140, 22, 10, 420, null, ' · rLDPE (reciclat)'),
  sac('s-negru-240-25', 'Saci menajeri Acasă și Industrial Negru 240 L · 25 µm', RLDPE_BLACK, 1100, 1250, 25, 10, 650, null, ' · rLDPE (reciclat)'),
  sac('s-negru-35-30', 'Saci menajeri Acasă și Industrial Negru 35 L · 30 µm', RLDPE_BLACK, 500, 600, 30, 15, 250, null, ' · rLDPE (reciclat) · gama groasă'),
  sac('s-negru-60-26', 'Saci menajeri Acasă și Industrial Negru 60 L · 26 µm', RLDPE_BLACK, 600, 700, 26, 15, 300, null, ' · rLDPE (reciclat) · gama groasă'),
  sac('s-negru-120-27', 'Saci menajeri Acasă și Industrial Negru 120 L · 27 µm', RLDPE_BLACK, 700, 1140, 27, 10, 400, null, ' · rLDPE (reciclat) · gama groasă'),
  sac('s-negru-240-31', 'Saci menajeri Acasă și Industrial Negru 240 L · 31 µm', RLDPE_BLACK, 1100, 1250, 31, 10, 800, null, ' · rLDPE (reciclat) · gama groasă'),
  sac('s-negru-320-30', 'Saci menajeri Acasă și Industrial Negru 320 L · 30 µm', RLDPE_BLACK, 1250, 1450, 30, 10, 1000, null, ' · rLDPE (reciclat) · gama groasă'),
  // Saci menajeri Recycle Bin și saci cu mâner VEXY
  sac('s-recycle-35', 'Saci menajeri Recycle Bin 35 L', HDPE, 500, 600, 6, 50, 170, ['Negru', 'Verde', 'Roșu', 'Galben', 'Albastru', 'Transparent'], ' · HDPE virgin'),
  sac('s-recycle-60', 'Saci menajeri Recycle Bin 60 L', HDPE, 600, 700, 6, 50, 250, ['Negru', 'Verde', 'Roșu', 'Galben', 'Albastru', 'Transparent'], ' · HDPE virgin'),
  sac('s-vexy-35', 'Saci cu mâner VEXY 35 L', HDPE, 450, 500, 18, 30, 225, ['Verde'], ' · HDPE virgin'),
  sac('s-vexy-60', 'Saci cu mâner VEXY 60 L', HDPE, 450, 500, 25, 20, 210, ['Mov'], ' · HDPE virgin · dimensiunile sunt cele din catalog (450 × 500 mm): de verificat'),
  // Pungi alimentare (set de 100 buc)
  pungi('p-alimentare-1', 1, 200, 300, 270),
  pungi('p-alimentare-2', 2, 250, 350, 380),
  pungi('p-alimentare-3', 3, 300, 400, 450),
];

// ── Flacoane și canistre HDPE (ofertele 2026: EXW Focșani și DAP Iași, lei fără TVA / buc) ────────────────────
var fl = (l, g, exw, dap) => ({
  key: 'h-flacon-' + String(l).replace('.', '_') + '-' + g,
  kind: 'flacon',
  name: `Flacon HDPE ${String(l).replace('.', ',')} L · ${g} g`,
  volumeMl: Math.round(l * 1000),
  grams: g,
  exw,
  dap,
});
var cn = (prefix, l, extra, g, exw, dap) => ({
  key: 'h-canistra-' + prefix + '-' + l + (extra ? '-' + nameKey(extra) : '') + '-' + g,
  kind: 'canistra',
  name: `Canistră ${prefix}. ${l} L${extra ? ' ' + extra : ''} · ${g} g`,
  volumeMl: l * 1000,
  grams: g,
  tags: nameKey(extra || ''),
  exw,
  dap,
});
export var HDPE_CATALOG = [
  fl(0.25, 40, 0.7913, 0.8199),
  fl(0.5, 45, 0.9464, 1.002),
  fl(0.5, 50, 0.9613, 1.0168),
  fl(0.5, 55, 1.0574, 1.113),
  fl(0.75, 50, 0.9613, 1.0446),
  fl(0.75, 55, 0.9763, 1.0596),
  fl(0.75, 60, 1.1568, 1.2402),
  fl(1, 50, 1.1236, 1.2347),
  fl(1, 55, 1.1401, 1.2513),
  fl(1, 60, 1.1568, 1.268),
  fl(1, 65, 1.2497, 1.3608),
  fl(1, 75, 1.3973, 1.5084),
  fl(1, 85, 1.5226, 1.6337),
  fl(1.5, 85, 1.5784, 1.745),
  fl(1.5, 95, 1.7037, 1.8703),
  fl(1.5, 105, 1.8178, 1.9845),
  fl(2, 80, 1.6459, 1.8681),
  fl(2, 90, 1.6596, 1.8818),
  fl(2, 100, 1.7838, 2.006),
  fl(2, 110, 1.8859, 2.1081),
  fl(3, 130, 2.3886, 2.7219),
  fl(3, 140, 2.4907, 2.824),
  fl(3, 150, 2.5817, 2.9151),
  fl(3.5, 130, 2.3886, 2.7886),
  fl(3.5, 140, 2.4907, 2.8907),
  fl(3.5, 150, 2.5817, 2.9817),
  fl(4, 150, 2.7338, 3.1505),
  fl(4, 160, 2.8241, 3.2408),
  fl(4, 170, 2.8925, 3.3092),
  fl(5, 200, 3.6451, 4.0895),
  fl(5, 220, 3.8804, 4.3249),
  fl(5, 240, 4.0829, 4.5274),
  cn('e', 5, '', 150, 2.4823, 2.9267),
  cn('e', 5, '', 170, 2.8191, 3.2636),
  cn('e', 5, '', 190, 3.1169, 3.5614),
  cn('e', 5, '', 200, 3.2839, 3.7283),
  cn('e', 5, '', 220, 3.6828, 4.1272),
  cn('e', 5, 'EURO', 200, 3.3429, 3.7873),
  cn('e', 5, 'EURO', 220, 3.6828, 4.1272),
  cn('e', 5, 'EURO', 240, 4.0115, 4.4559),
  cn('i', 5, 'EURO AdBlue', 220, 6.3056, 6.75),
  cn('e', 10, 'EURO', 400, 7.2782, 8.1872),
  cn('e', 10, 'EURO', 420, 7.606, 8.5151),
  cn('e', 10, 'EURO', 440, 7.9339, 8.8429),
  cn('i', 10, 'EURO AdBlue', 460, 9.7624, 10.6715),
  cn('i', 20, 'EURO', 850, 14.1989, 16.2191),
  cn('i', 20, 'EURO AdBlue', 870, 15.9004, 17.9206),
  cn('i', 20, 'EURO negru', 920, 12.2857, 14.3059),
];
export var HDPE_CAP_PRICES = [
  { key: 'c-hdpe-dmic', exw: 0.2912, dap: 0.3328 },
  { key: 'c-hdpe-dmare', exw: 0.6032, dap: 0.6448 },
  { key: 'c-hdpe-2piese', exw: 0.9152, dap: 0.9776 },
];

/** Culorile din catalog ale unui produs (pentru adăugarea rapidă). */
export function catalogColors(key) {
  if (!key) return [];
  let e = CLOSURE_CATALOG.find((x) => x.key === key) || FLEX_CATALOG.find((x) => x.key === key);
  return e?.colors || [];
}
