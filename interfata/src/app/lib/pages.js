// 2.15.0 · Descrierile paginilor (titlul paginii și Privirea de ansamblu) și secțiunile fluxului de lucru.

export var PAGE_INFO = {
  assistant: 'Descrie cererea sau importă lista clientului. Verifică produsele și calculează oferta.',
  flexible:
    'Familii: formula gramajului, trasee de producție, minime și ambalarea în cutie. Calcul pe kilogram.',
  overview:
    'Harta platformei: fluxul de lucru, fiecare secție cu paginile și filele ei și ce e de completat.',
  expenses:
    'Introduci cheltuielile o singură dată: personal, energie, materii prime și rețete (comune), ambalaje, transport. Produsele le preiau automat.',
  machines: 'Mașini, consumuri și productivități. Alegerea utilajului îți aparține.',
  catalog: 'Selectează exact produsele de care are nevoie clientul.',
  offers: 'Ofertele emise păstrează prețurile și condițiile de la data salvării.',
  negotiations:
    'Prețurile negociate sub politica comercială: pe client și produs, cu evoluția de la o variantă a politicii la alta.',
  clients:
    'Clienții, produsele lor, ofertele cu revizii, comenzile și ultimele prețuri. Categoria clientului este internă.',
  costs: 'Toate familiile de produse. Costuri defalcate și preț de fabrică actualizat pe loc.',
  preforms: 'Tarife pe standard, gramaje și transportul până la fabrică.',
  policies: 'Controlează adaosul pe categorie comercială, județ și familie.',
  transfer: 'Mută datele între versiuni și calculatoare, cu verificare și copie de siguranță.',
  versions: 'Reviziile noi păstrează intacte edițiile și ofertele anterioare.',
  accounts:
    'Toate conturile: colegii (rol, ofertare, negociere, Achiziții, Documentație), clienții și furnizorii din portaluri. Accesul se dă și se retrage de aici.',
  team: 'Conturi individuale și acces separat la costuri și vânzare.',
  email: 'Oferte cu PDF atașat și un expeditor al companiei.',
  verify:
    'Prețurile, ofertele, clienții și achizițiile, recalculate independent; legăturile dintre date. Doar citire.',
  analysis:
    'Tot lanțul prețului unui produs, de la materia primă la prețul clientului. Fiecare valoare duce la pagina unde se setează.',
  formulas: 'Descrii costurile. Verifici formula propusă. O aplici în ediția în lucru.',
  purchases:
    'Produsele cumpărate: furnizori, prețuri de achiziție, indexarea după materia primă și aprobarea prețurilor recalculate.',
  'ach-home':
    'Comenzi de materii prime, ambalaje și produse cumpărate de la alți producători: ce e de aprobat, de trimis, de confirmat și de recepționat.',
  'ach-orders':
    'Ciornă → aprobare → la furnizor → confirmată → recepție → finalizată. Furnizorul confirmă din link sau din portal.',
  'ach-suppliers':
    'Date, contacte, prețuri, comenzi, performanța livrărilor și accesul în portalul furnizorilor.',
  'ach-products':
    'Materiale și produse cumpărate, cu specificațiile categoriei, comparatorul de prețuri și prețul din politica comercială.',
  'ach-prices': 'Prețurile furnizorilor și propunerile lor (valabile doar după acceptare).',
  'ach-reports':
    'Achizițiile față de politica comercială, valoarea comandată, evoluția prețurilor, diferențele la recepție și exporturi CSV.',
  'ach-settings': 'Parametri, datele de pe comandă, puncte de livrare, categorii și date demonstrative.',
  'doc-home':
    'Dosarele PPWR și fișele de prezentare ale produselor: datele produsului, documentele cu reviziile lor și variantele pe client.',
  'doc-templates':
    'Textul comun al fiecărui tip de document. Ciorna devine revizie generală (pentru toate produsele și clienții) doar la aprobare.',
  'doc-reports':
    'Rapoartele laboratoarelor, păstrate neschimbate, valabile pe categorii și materiale; apar în Anexa A și în Declarația UE.',
  'doc-general':
    'Cataloage, fișele aparatelor și alte PDF-uri comune categoriei, cu revizii; clienții le văd în portal.',
  'doc-contracts':
    'Contractele clienților din șabloane cu revizii: generare, trimitere (portal / e-mail), semnare în portal, acte adiționale la fiecare revizie nouă și jurnalul.',
  'doc-clients':
    'Documentele încărcate de echipă sau de clienți: certificate CUI, contracte semnate, alte documente.',
  'doc-log': 'Cine a descărcat ce document, ce revizie și când (echipa și clienții din portal).',
  'doc-settings': 'Datele firmei, semnatarii, semnăturile scanate, ștampila și codurile categoriilor.',
};

/**
 * Fluxul de lucru „logic”: fiecare secție folosește numai ce s-a stabilit în secțiunile dinaintea ei.
 * Costurile nu depind de vânzare; politica comercială se aplică peste costuri; achizițiile se compară cu politica;
 * ofertele folosesc ediția activă a politicii; clienții adună ofertele și comenzile; administrarea le susține pe toate.
 * Meniul principal are aceeași ordine.
 */
export var FLOW_SECTIONS = {
  costs: {
    step: 1,
    title: 'Costuri',
    what: 'Cât ne costă să producem sau să cumpărăm fiecare produs.',
    detail:
      'Ordinea de completare pentru toate secțiile de producție: Cheltuieli (personal, energie, materii prime și rețete comune, ambalaje, transport) → Preforme & furnizori → Utilaje → familiile flexibile → Produse pe secții → produsele cumpărate. O schimbare aici se vede în prețurile tuturor produselor.',
  },
  policy: {
    step: 2,
    title: 'Politică comercială',
    what: 'Cum vindem: adaosul peste costuri.',
    detail:
      'Adaosul pe categorii de clienți, județe, produse și cantități, ponderea cheltuielilor în preț și formulele. Se salvează ca ediție; ofertarea folosește doar ediția activă.',
  },
  ach: {
    step: 3,
    title: 'Achiziții',
    what: 'Ce cumpărăm și cu cât, față de politica comercială.',
    detail:
      'Comenzile la furnizori (aprobare, trimitere, confirmare, recepție), furnizorii, materialele, prețurile lor și rapoartele. Prețurile de achiziție se compară cu cele din politica comercială.',
  },
  sales: {
    step: 4,
    title: 'Ofertare',
    what: 'Prețuri către clienți, din ediția activă a politicii.',
    detail:
      'Asistentul de ofertare, lista de prețuri, ofertele salvate (cu PDF) și prețurile negociate sub politică. Ofertele se emit doar pentru clienți verificați la ANAF, cu adresa de livrare completă.',
  },
  clients: {
    step: 5,
    title: 'Clienți',
    what: 'Dosarul fiecărui client.',
    detail:
      'Datele verificate la ANAF, adresa de livrare, reperele configurate, ofertele cu reviziile lor, comenzile confirmate, ultimele prețuri și portalul clientului.',
  },
  docs: {
    step: 6,
    title: 'Documente',
    what: 'Documentația tehnică a produselor, contractele și documentele clienților.',
    detail:
      'Documentația tehnică: fișa tehnică, Anexa A și Declarația UE (PPWR), fișele de prezentare RO / EN, șabloanele cu revizii, rapoartele de încercări. Contractele din șabloane cu revizii și actele adiționale, semnate în portal; documentele clienților (certificat CUI, contracte, altele) și jurnalul.',
  },
  admin: {
    step: 7,
    title: 'Administrare',
    what: 'Echipa, documentele și siguranța datelor.',
    detail:
      'Conturile și drepturile, e-mailul și documentele, exportul și importul datelor, verificarea completă a datelor și a calculelor.',
  },
};
