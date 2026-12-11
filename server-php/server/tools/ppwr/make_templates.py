"""2.20.0 · Șabloanele PPWR pentru sacii menajeri la rolă (STP, Anexa A, Declarația UE), scrise din fișele primite.
Rulare: python3 make_templates.py → server/resources/ppwr-templates.json
Atenție: șabloanele din resursă sunt doar revizia 1 (punctul de plecare). După prima folosire, șabloanele trăiesc în baza de
date (ppwr:tpl:…) și se modifică din editorul platformei; regenerarea fișierului nu schimbă reviziile existente."""
import json
from pathlib import Path

OUT = str(Path(__file__).resolve().parents[2] / 'resources' / 'ppwr-templates.json')
seq = {}


def bid(prefix):
    seq[prefix] = seq.get(prefix, 0) + 1
    return f'{prefix}{seq[prefix]:02d}'


def h(p, text):
    return {'id': bid(p + '-h'), 't': 'h', 'text': text}


def para(p, text, **kw):
    return {'id': bid(p + '-p'), 't': 'p', 'text': text, **kw}


def ul(p, items, level=1, **kw):
    return {'id': bid(p + '-ul'), 't': 'ul', 'items': items, 'level': level, **kw}


def checks(p, items, **kw):
    return {'id': bid(p + '-ck'), 't': 'checks', 'items': [{'text': t, 'on': on} for t, on in items], **kw}


def kv(p, rows, **kw):
    return {'id': bid(p + '-kv'), 't': 'kv', 'rows': rows, **kw}


def table(p, cols, rows, **kw):
    return {'id': bid(p + '-tb'), 't': 'table', 'cols': [{'label': c[0], 'w': c[1], 'align': c[2] if len(c) > 2 else 'left'} for c in cols], 'rows': rows, **kw}


def auto(p, kind, **kw):
    return {'id': bid(p + '-au'), 't': 'auto', 'kind': kind, **kw}


HDPE = ['HDPE', 'rHDPE']
LDPE = ['LDPE', 'rLDPE']

# ── Specificația tehnică de produs ─────────────────────────────────────────────────────────────────────────────
S = 'stp'
stp = [
    {'id': 'stp-box01', 't': 'box', 'text': 'Informațiile detaliate privind proiectarea pentru reciclare, structura monomaterial, conținutul de material reciclat, '
     'codurile de deșeu, cerințele PPWR și documentele justificative sunt prezentate în **Anexa A – Conformitate și sustenabilitate** '
     '({{codeAa}}), aferentă prezentei fișe tehnice.'},
    h(S, 'Informații generale'),
    ul(S, ['Denumire produs: **{{name}}**', 'Cod intern: **{{codeStp}}**', 'Material – caracteristici: conform tabelului {{material}}']),
    table(S, [('Proprietate', 38), ('Unitate', 16, 'center'), ('HDPE virgin', 22, 'center')], [
        ['Indice de fluiditate (MFI)', 'g/10 min', '2–8'],
        ['Densitate', 'g/cm³', '0,920–0,960'],
        ['Grad de cristalinitate', '%', '70–80'],
        ['Temperatură de topire (DSC)', '°C', '125–135'],
        ['Contracție (shrinkage)', '%', '2–6'],
        ['Rezistență la impact (Izod)', 'kJ/m²', '6–12'],
        ['Rezistență la tracțiune', 'MPa', '26–34'],
        ['Modul elastic', 'MPa', '800–1200'],
        ['Alungire la rupere', '%', '500–1500'],
        ['Rezistență la fisurare (ESCR)', 'ore', '100–1000+'],
    ], when={'material': HDPE}),
    table(S, [('Proprietate', 30), ('Unitate', 11, 'center'), ('rLDPE PIR', 16, 'center'), ('rLDPE PCR', 16, 'center'), ('Valori determinate *', 18, 'center')], [
        ['Indice de fluiditate (MFI)', 'g/10 min', '0,2–6', '0,1–4', ''],
        ['Densitate', 'g/cm³', '0,915–0,930', '0,910–0,928', ''],
        ['Grad de cristalinitate', '%', '35–50', '30–45', ''],
        ['Temperatură de topire (DSC)', '°C', '102–112', '100–110', ''],
        ['Contracție (shrinkage)', '%', '2–5', '1,5–4,5', ''],
        ['Rezistență la impact (Izod)', 'kJ/m²', '15–35', '10–30', ''],
        ['Rezistență la tracțiune', 'MPa', '7–14', '6–12', '9–15'],
        ['Modul elastic', 'MPa', '140–280', '120–250', ''],
        ['Alungire la rupere', '%', '250–600', '150–500', '45–416'],
        ['Rezistență la fisurare (ESCR)', 'ore', '40–250', '20–150', ''],
    ], when={'material': LDPE}),
    para(S, '* Valori determinate în laboratorul ISIM Timișoara – LIEA, prin metoda de încercare SR EN ISO 527-1,2:2020, raport de încercare '
         'nr. 29/7/23 din 18.06.2026; incertitudine de măsurare ±1,3 MPa (k = 2).', small=True, when={'material': LDPE}),
    para(S, '**Domeniul de utilizare:**'),
    ul(S, [
        'Utilizarea principală – colectarea și transportul deșeurilor menajere și nepericuloase.',
        'Mediul de utilizare – casnic, comercial, instituțional și industrial.',
        'Compatibilitate – deșeuri solide municipale.',
        'Restricții de utilizare – nu este destinat contactului direct cu produse alimentare. Nu se utilizează pentru deșeuri periculoase, '
        'materiale fierbinți, substanțe agresive (corozive), cu excepția cazului în care produsul este proiectat și declarat în mod expres '
        'pentru astfel de aplicații; nu se utilizează pentru transportul sau colectarea de **deșeuri tăietoare sau înțepătoare** (cioburi de '
        'sticlă, tablă, cuie, sârmă, obiecte metalice ascuțite etc.) fără măsuri suplimentare de protecție și nici peste **capacitatea maximă '
        'de încărcare** recomandată.',
    ], level=2),
    ul(S, ['Culoare: **{{color}}**.']),
    h(S, 'Responsabilități – trasabilitate'),
    ul(S, ['Compoziție {{material}} – {{rawSource}}.', 'Extrudare și sudare PE – ELECTRIC SRL.', 'Dimensiuni – ELECTRIC SRL.',
           'Etichetare și declarații către retail – clientul ELECTRIC SRL.']),
    h(S, 'Materie primă'),
    ul(S, ['Granule {{material}} – 100%.', 'Masterbatch – culoare: **natur** sau, la cerere, orice culoare disponibilă la producătorul de masterbatch.']),
    para(S, 'Furnizorii de materie primă ne pun la dispoziție declarații de conformitate.'),
    h(S, 'Caracteristici fizico-mecanice'),
    ul(S, ['Aspect: neted, fără perforații sau tăieturi.', 'Sacii sunt rezistenți și fac bine față solicitărilor de perforare sau de rupere.',
           'Sacii sunt de unică folosință.', 'Fundul ambalajului este sudat fără întreruperi.', 'Ambalajele din polietilenă se pot încărca electrostatic.']),
    h(S, 'Caracteristici tehnice'),
    ul(S, ['Dimensiune, culoare, greutate – conform tabelului:']),
    table(S, [('Capacitate (L)', 14, 'center'), ('Brand', 11, 'center'), ('Material', 10.5, 'center'), ('Culoare', 11, 'center'),
              ('Saci / rolă', 8.5, 'center'), ('Lățime (mm)', 10, 'center'), ('Lungime (mm)', 11, 'center'), ('Greutate (g / rolă)', 12.5, 'center'),
              ('Grosime (µm)', 10, 'center')],
          [['{{capacity}}', '{{brand}}', '{{material}}', '{{color}}', '{{bagsPerRoll}}', '{{width}}', '{{length}}', '{{rollWeight}}', '{{thickness}}']]),
    para(S, 'Dimensiuni și simbolizare pentru produsele sudate: cu pliuri – **l + (2 × P) × L × g**; fără pliuri – **l × L × g**.'),
    ul(S, ['l – lățime; P – dimensiunea pliului; L – lungime; g – grosimea foliei.', 'Dimensiunile sunt exprimate în milimetri.',
           'Sunt admise abateri dimensionale și de greutate de până la 5%.', 'Deschiderea sacului este dispusă pe lățime.']),
    auto(S, 'drawings'),
    h(S, 'Proces tehnologic'),
    ul(S, ['Extrudare – suflare: cod TEF-PE.', 'Sudare folie: cod TSF.', 'Control calitate conform IT-E-03.']),
    h(S, 'Utilaje de lucru'),
    ul(S, ['Extruder de folie.', 'Sudeză pentru saci la rolă.']),
    h(S, 'Metodă de lucru'),
    ul(S, ['Proces tehnologic de extrudare folie, cod ELECTRIC TEF-PE.', 'Instrucțiune tehnică de lucru pentru extruderul de folie – ITL TEF PE.',
           'Instrucțiune tehnică pentru inspecții și încercări la final, cod IT-E-03.']),
    h(S, 'Analize și teste'),
    para(S, 'Valori determinate în laboratorul ISIM Timișoara – LIEA, prin metoda de încercare SR EN ISO 527-1,2:2020, raport de încercare '
         'nr. 29/7/23 din 18.06.2026; incertitudine de măsurare ±1,3 MPa (k = 2):'),
    ul(S, ['Rezistență la tracțiune: 9–15 MPa.', 'Alungire la rupere: 45–416%.']),
    h(S, 'Marcare'),
    ul(S, ['Fiecare cutie se marchează prin etichetare. Eticheta conține: produsul, numărul de bucăți, numele ambalatorului, lotul de fabricație '
           'și data. Prin acest sistem asigurăm în orice moment trasabilitatea produsului și putem furniza clienților informații despre calitatea produselor.']),
    h(S, 'Garanție'),
    ul(S, ['Se garantează parametrii de calitate pe perioada de valabilitate de 12 luni, cu respectarea condițiilor de depozitare, transport și '
           'manipulare și cu păstrarea în ambalajul original.']),
    h(S, 'Ambalare, manipulare, transport și depozitare'),
    ul(S, [
        '**Ambalare:** sacii sunt ambalați în cutii de carton, paletizați pe paleți din lemn și fixați cu folie stretch. Dimensiunea maximă a unui '
        'palet este 850 × 1250 × 1800 mm (h); greutatea maximă a paletului: {{palletWeightText}}. Fiecare palet este identificat printr-o etichetă '
        'care conține: producătorul, denumirea produsului, numărul lotului, cantitatea și operatorul responsabil.',
        '**Manipulare:** produsele se manipulează cu atenție, evitând deteriorarea ambalajului original, perforarea sau deformarea rolelor și a cutiilor.',
        '**Transport:** produsele se transportă cu mijloace de transport curate, uscate și acoperite (prelată, caroserie din fibră de sticlă sau '
        'izotermă), protejate împotriva precipitațiilor, a radiației solare directe și a temperaturilor excesive, evitând supraîncălzirea caroseriilor metalice.',
        '**Depozitare:** produsele se păstrează în ambalajul original, în spații curate, uscate și bine ventilate, ferite de razele solare directe, '
        'de surse de căldură și de intemperii, la temperaturi cuprinse între +5 °C și +35 °C.',
    ]),
    h(S, 'Conformitate legislativă'),
    para(S, 'Produsul este în conformitate cu legislația europeană aplicabilă, prezentată în Anexa A la specificația tehnică de produs ({{codeAa}}).'),
    h(S, 'Protecția mediului'),
    ul(S, [
        'Clasificarea și codificarea deșeurilor se fac conform OUG nr. 92/2021 privind regimul deșeurilor (art. 7) și Listei europene a deșeurilor '
        '(Decizia Comisiei 2000/532/CE, cu modificările ulterioare): ambalajul din polietilenă devenit deșeu – cod **15 01 02** (ambalaje de materiale '
        'plastice); resturile de polietilenă din fabricație – cod **07 02 13** (deșeuri de materiale plastice).',
        '**Ambalajele fabricate din polietilenă sunt 100% reciclabile.** Asigurați colectarea deșeurilor de ambalaje și expedierea lor pentru o nouă '
        'prelucrare și reciclare, în acord cu reglementările juridice în vigoare pentru deșeuri.',
        'Polietilena nu are efecte nocive asupra mediului. Pentru natură reprezintă o substanță străină, cu proces lent de degradare; se descompune '
        'sub influența radiației UV și este insolubilă în apă.',
    ]),
    h(S, 'Istoric revizii și aprobări'),
    auto(S, 'revisions'),
    auto(S, 'signoff'),
]

# ── Anexa A ────────────────────────────────────────────────────────────────────────────────────────────────────
A = 'aa'
chk = '{{chk:%s}}'
aa = [
    {'id': 'aa-title01', 't': 'title', 'text': 'ANEXA A LA SPECIFICAȚIA TEHNICĂ DE PRODUS {{codeStp}}'},
    para(A, 'Conform Regulamentului (UE) 2025/40 privind ambalajele și deșeurile de ambalaje (PPWR).', center=True),
    h(A, 'Informații generale'),
    kv(A, [
        ['Denumire produs', '**{{name}}**'],
        ['Destinație', '{{chk:food=no}} Contact nonalimentar     {{chk:food=yes}} Contact alimentar'],
        ['Cod produs', '{{codeStp}}'],
        ['Revizie', '{{rev}}'],
        ['Data emiterii', '{{date}}'],
        ['Material principal', ' '.join(f'{{{{chk:material={m}}}}} {m}  ' for m in ['PET', 'rPET', 'HDPE', 'rHDPE', 'LDPE', 'rLDPE', 'PP']).strip()],
        ['Proces de fabricație', '{{chk:process=injection}} Injecție  {{chk:process=pet}} Suflare PET  {{chk:process=isbm}} ISBM  '
                                 '{{chk:process=film}} Extrudare folie – sudare'],
    ]),
    h(A, 'Proiectarea ambalajului'),
    checks(A, [('Ambalajul este proiectat pentru reciclare.', True),
               ('Cantitatea de material utilizată este optimizată fără a afecta funcționalitatea produsului.', True),
               ('Ambalajul este compatibil cu fluxurile existente de reciclare.', True),
               ('Materialele utilizate permit identificarea și sortarea ambalajului.', True)]),
    h(A, 'Reutilizare'),
    checks(A, [('Ambalaj reutilizabil', False), ('Ambalaj de unică folosință', True)]),
    para(A, 'Număr estimat de reutilizări (dacă este cazul): **Nu este cazul**.'),
    h(A, 'Conformitate'),
    table(A, [('Act legislativ', 22), ('Domeniul reglementat', 27), ('Aplicabil', 10, 'center'), ('Nu este cazul', 10, 'center'), ('Document justificativ', 25)], [
        ['Regulamentul (UE) 2025/40 (PPWR)', 'Proiectarea și sustenabilitatea ambalajelor', 'X', '', 'Fișa tehnică + Anexa A (PPWR)'],
        ['Regulamentul (CE) nr. 1935/2004', 'Materiale destinate contactului cu alimentele', '', 'X', 'Declarații ale furnizorilor + teste de migrare'],
        ['Regulamentul (UE) nr. 10/2011', 'Materiale plastice pentru contact alimentar', '', 'X', 'Declarații ale furnizorilor + teste de migrare'],
        ['Regulamentul (CE) nr. 2023/2006 (GMP)', 'Bune practici de fabricație', '', 'X', 'Sistem GMP + proceduri interne'],
        ['Regulamentul (UE) 2024/3190 (BPA)', 'Restricții privind BPA și alți bisfenoli', '', 'X', 'Declarații ale furnizorilor'],
        ['Regulamentul (CE) nr. 1907/2006 (REACH)', 'Înregistrarea și restricționarea substanțelor chimice', 'X', '', 'Declarații REACH ale furnizorilor'],
        ['Regulamentul (CE) nr. 1272/2008 (CLP)', 'Clasificarea și etichetarea substanțelor și amestecurilor periculoase', '', 'X',
         'Fișe cu date de securitate (SDS), dacă este cazul'],
    ]),
    h(A, 'Analize și teste – valabile atât timp cât se păstrează materia primă / rețeta'),
    auto(A, 'reports'),
    h(A, 'Reciclare'),
    kv(A, [
        ['Proiectat pentru reciclare', '{{chk:yes}} Da   {{chk:no}} Nu'],
        ['Compatibil cu reciclarea', '{{chk:yes}} Da   {{chk:no}} Nu'],
        ['Monomaterial', '{{chk:yes}} Da   {{chk:no}} Nu'],
        ['Material virgin (%)', '{{virgin}}'],
        ['Conținut PCR (%)', '{{pcr}}'],
        ['Conținut PIR (%)', '{{pir}}'],
        ['Conținut total reciclat (%)', '{{recycled}}'],
        ['Material principal / cod material', '{{materialCode}}'],
        ['Ambalaj reciclabil', '{{chk:yes}} Da   {{chk:no}} Nu'],
        ['Flux recomandat de colectare și reciclare', '1. Colectare separată; 2. Sortare; 3. Reciclare mecanică.'],
    ]),
    h(A, 'Trasabilitate'),
    para(A, 'Trasabilitatea produsului este asigurată prin:'),
    checks(A, [('lotul de fabricație;', True), ('data fabricației;', True), ('etichetare;', True), ('înregistrări interne ELECTRIC SRL.', True)]),
    h(A, 'Declarație'),
    para(A, 'ELECTRIC SRL declară că informațiile prezentate în această anexă sunt întocmite pe baza documentației tehnice disponibile la data '
         'emiterii și sunt menținute conform Sistemului de Management al Calității implementat în cadrul societății.'),
]

# ── Declarația UE de conformitate (Anexa VIII PPWR) ───────────────────────────────────────────────────────────
D = 'doc'
doc = [
    {'id': 'doc-title01', 't': 'title', 'text': 'DECLARAȚIE UE DE CONFORMITATE'},
    para(D, 'Regulamentul (UE) 2025/40 privind ambalajele și deșeurile de ambalaje (PPWR)', center=True),
    para(D, 'Nr. declarație: **{{codeDoc}} / Rev. {{rev}}** din {{date}}', center=True),
    h(D, 'Identificarea ambalajului (modelul de ambalaj)'),
    kv(D, [
        ['Denumire', '**{{name}}**'],
        ['Cod produs', '{{codeStp}}'],
        ['Caracteristici', '{{capacity}} L · {{width}} × {{length}} mm · {{thickness}} µm · {{bagsPerRoll}} saci / rolă · {{color}}'],
        ['Lot / identificare', 'Lotul de fabricație și data fabricației, pe eticheta fiecărei cutii.'],
    ]),
    h(D, 'Producător'),
    kv(D, [
        ['Companie', '{{companyName}}'],
        ['Adresa', '{{companyAddress}}'],
        ['Țara', '{{companyCountry}}'],
        ['Cod fiscal', '{{companyCui}}'],
        ['Persoana de contact', '{{contact}}'],
    ]),
    h(D, 'Responsabilitate'),
    para(D, 'Prezenta declarație de conformitate este emisă pe răspunderea exclusivă a producătorului.'),
    h(D, 'Obiectul declarației'),
    para(D, 'Descrierea ambalajului: sac menajer din {{material}}, {{capacity}} L, culoare {{color}}, livrat la rolă ({{bagsPerRoll}} saci / rolă), '
         'ambalat în cutii de carton paletizate pe paleți din lemn și fixate cu folie stretch.'),
    para(D, 'Componentele ambalajului, materialele, cantitățile, greutățile și dimensiunile sunt identificate în documentația tehnică '
         '({{codeStp}}, {{codeAa}}) și în chestionarul PPWR aferent.'),
    h(D, 'Legislația de armonizare relevantă a Uniunii'),
    para(D, 'Obiectul declarației descris la punctul 4 este în conformitate cu legislația de armonizare relevantă a Uniunii: Regulamentul (UE) 2025/40.'),
    para(D, 'Nu a fost identificată altă legislație de armonizare relevantă a Uniunii aplicabilă ambalajului care face obiectul prezentei declarații.'),
    h(D, 'Standarde, specificații și documentație tehnică'),
    table(D, [('Cerință', 23), ('Status', 17, 'center'), ('Informație declarată', 30), ('Dovadă / referință', 30)], [
        ['Art. 5(4) – Pb + Cd + Hg + Cr(VI) ≤ 100 mg/kg', 'CONFORM', 'Concentrația metalelor grele respectă limita aplicabilă.', '{{report:heavy_metals}}'],
        ['Art. 5(5) – PFAS în ambalajele pentru contact cu alimentele', 'NU SE APLICĂ',
         'Ambalajul nu este destinat contactului cu alimentele. PFAS sub limita de cuantificare.', '{{report:pfas}}'],
        ['Art. 5(1) – substanțe care prezintă motive de îngrijorare', 'CONFORM',
         'Materii prime cu declarații REACH ale furnizorilor.', 'Declarații REACH ale furnizorilor; {{codeAa}}, pct. 4'],
        ['Art. 6 – reciclabilitate', 'INFORMATIV', 'Monomaterial {{materialBase}}, proiectat pentru reciclare, compatibil cu fluxurile existente.',
         '{{codeAa}}, pct. 2 și 6'],
        ['Art. 7 – conținut minim reciclat', 'INFORMATIV', 'Conținut reciclat total {{recycled}}% (PCR {{pcr}}%, PIR {{pir}}%).', '{{codeAa}}, pct. 6'],
        ['Art. 10 – minimizarea greutății și a volumului', 'INFORMATIV', 'Cantitatea de material este optimizată fără a afecta funcționalitatea.',
         '{{codeAa}}, pct. 2; {{codeStp}}, pct. 5'],
        ['Art. 11 – ambalaje reutilizabile', 'NU SE APLICĂ', 'Ambalaj de unică folosință.', '{{codeAa}}, pct. 3'],
        ['Art. 12 – etichetarea armonizată', 'NU ESTE ÎNCĂ OBLIGATORIE', 'Se aplică de la 12.08.2028 sau la 24 de luni de la actele de punere în aplicare.', '—'],
    ]),
    para(D, 'Celelalte specificații tehnice relevante, rapoartele de încercare și documentele justificative sunt identificate în documentația tehnică '
         'a producătorului ({{codeStp}}, {{codeAa}}) și în chestionarul PPWR.'),
    h(D, 'Organism notificat'),
    para(D, 'Nu se aplică – evaluarea conformității nu necesită intervenția unui organism notificat.'),
    h(D, 'Informații suplimentare'),
    auto(D, 'docSignature'),
]

# ── Câmpurile dosarelor (aceleași reguli în server și în interfață) ──────────────────────────────────────────────
MATS = ['PET', 'rPET', 'HDPE', 'rHDPE', 'LDPE', 'rLDPE', 'PP', 'rPP']
SACI_FIELDS = [
    {'key': 'color', 'label': 'Culoare', 'type': 'text', 'max': 60, 'required': True},
    {'key': 'brand', 'label': 'Brand', 'type': 'text', 'max': 60, 'required': True},
    {'key': 'capacity', 'label': 'Capacitate', 'unit': 'L', 'type': 'num', 'required': True},
    {'key': 'material', 'label': 'Material', 'type': 'select', 'options': [[m, m] for m in MATS], 'required': True},
    {'key': 'bagsPerRoll', 'label': 'Saci pe rolă', 'type': 'num', 'platform': 'bagsPerRoll', 'required': True},
    {'key': 'width', 'label': 'Lățime (l)', 'unit': 'mm', 'type': 'num', 'platform': 'width', 'required': True},
    {'key': 'length', 'label': 'Lungime (L)', 'unit': 'mm', 'type': 'num', 'platform': 'length', 'required': True},
    {'key': 'gusset', 'label': 'Pliu (P)', 'unit': 'mm', 'type': 'num', 'platform': 'gusset'},
    {'key': 'thickness', 'label': 'Grosime (g)', 'unit': 'µm', 'type': 'num', 'platform': 'thickness', 'required': True},
    {'key': 'rollWeight', 'label': 'Greutate rolă', 'unit': 'g', 'type': 'num', 'platform': 'rollWeight', 'required': True},
    {'key': 'palletWeight', 'label': 'Greutate maximă palet', 'unit': 'kg', 'type': 'num',
     'hint': 'Gol = „se stabilește la comandă” în fișa tehnică.'},
    {'key': 'virgin', 'label': 'Material virgin', 'unit': '%', 'type': 'percent'},
    {'key': 'pcr', 'label': 'Conținut PCR', 'unit': '%', 'type': 'percent'},
    {'key': 'pir', 'label': 'Conținut PIR', 'unit': '%', 'type': 'percent'},
    {'key': 'food', 'label': 'Destinație', 'type': 'select', 'options': [['no', 'Contact nonalimentar'], ['yes', 'Contact alimentar']], 'default': 'no'},
    {'key': 'process', 'label': 'Proces de fabricație', 'type': 'select', 'default': 'film',
     'options': [['film', 'Extrudare folie – sudare'], ['injection', 'Injecție'], ['pet', 'Suflare PET'], ['isbm', 'ISBM']]},
    {'key': 'photoFileId', 'label': 'Fotografia produsului', 'type': 'image'},
    {'key': 'docName', 'label': 'Denumirea în documente', 'type': 'text', 'max': 160,
     'hint': 'Goală = denumirea formată automat după modelul categoriei.'},
]
DOZE_FIELDS = [
    {'key': 'standard', 'label': 'Standard de închidere', 'type': 'select', 'options': [['202', '#202'], ['211', '#211']], 'platform': 'standard', 'required': True},
    {'key': 'volume', 'label': 'Volum nominal', 'unit': 'ml', 'type': 'num', 'platform': 'volumeMl', 'required': True},
    {'key': 'diameter', 'label': 'Diametru exterior', 'unit': 'mm', 'type': 'num', 'required': True},
    {'key': 'height', 'label': 'Înălțime doză', 'unit': 'mm', 'type': 'num', 'required': True},
    {'key': 'unitsPerBox', 'label': 'Bucăți / cutie', 'type': 'num', 'required': True},
    {'key': 'boxesPerPallet', 'label': 'Cutii / palet', 'type': 'num', 'required': True},
    {'key': 'unitsPerPallet', 'label': 'Bucăți / palet', 'type': 'num', 'hint': 'Gol = bucăți / cutie × cutii / palet.'},
    {'key': 'photoFileId', 'label': 'Fotografia dozei', 'type': 'image',
     'hint': 'Decupată pe conturul dozei (fundal alb); cotele ø și h se desenează automat lângă ea.'},
    {'key': 'docName', 'label': 'Denumirea în documente', 'type': 'text', 'max': 160,
     'hint': 'Goală = „Doză PET … ml #…”.'},
]

# ── Fișele de prezentare pentru doze (RO / EN): aceeași așezare, poza mare, cotele desenate vectorial ───────────────
DOZE = [(202, 250, 64, 93, 200), (202, 300, 64, 110, 165), (202, 330, 64, 114, 150), (202, 400, 64, 140, 135), (202, 450, 64, 158, 120),
        (202, 500, 64, 173, 100), (202, 600, 64, 202, 90),
        (211, 250, 68, 82, 200), (211, 300, 68, 98, 165), (211, 330, 68, 106, 150), (211, 400, 68, 123, 135), (211, 450, 68, 139, 120),
        (211, 500, 68, 154, 100), (211, 600, 68, 175, 90)]
DOZE_PRESETS = [{'label': f'#{s} · {v} ml', 'key': f'{s}-{v}', 'standard': str(s), 'volume': v, 'diameter': d, 'height': h, 'unitsPerBox': u,
                 'boxesPerPallet': 30, 'photoFileId': f'res:can-{s}-{v}.jpg'} for s, v, d, h, u in DOZE]

CAPS = {
    'ro': {'202': ('Trei variante pentru standardul #202', [('cap-202-epe', '#202 EPE', 'Easy Peel End — capac din aluminiu cu membrană care se dezlipește ușor, fără inel.'),
                                                           ('cap-202-fa', '#202 FA', 'Full Aperture — capac din aluminiu cu inel de tragere și deschidere completă.'),
                                                           ('cap-202-sot', '#202 SOT', 'Stay-On-Tab — capac din aluminiu cu cheiță care rămâne atașată după deschidere.')]),
           '211': ('Două variante pentru standardul #211', [('cap-211-epe', '#211 EPE', 'Easy Peel End — capac din aluminiu cu membrană care se dezlipește ușor, fără inel.'),
                                                           ('cap-211-fa', '#211 FA', 'Full Aperture — capac din aluminiu cu inel de tragere și deschidere completă.')])},
    'en': {'202': ('Three options for the #202 standard', [('cap-202-epe', '#202 EPE', 'Easy Peel End — aluminium lid with a peel-off membrane, no ring.'),
                                                          ('cap-202-fa', '#202 FA', 'Full Aperture — aluminium lid with pull ring and full opening.'),
                                                          ('cap-202-sot', '#202 SOT', 'Stay-On-Tab — aluminium lid with a tab that stays attached after opening.')]),
           '211': ('Two options for the #211 standard', [('cap-211-epe', '#211 EPE', 'Easy Peel End — aluminium lid with a peel-off membrane, no ring.'),
                                                        ('cap-211-fa', '#211 FA', 'Full Aperture — aluminium lid with pull ring and full opening.')])},
}
PERS = {
    'ro': [('serigrafie-1', 'Serigrafie 1 culoare'), ('serigrafie-2', 'Serigrafie 2 culori'), ('eticheta', 'Etichetă autoadezivă'),
           ('sticker', 'Sticker autoadeziv'), ('sleeve-slim', 'Etichetă Sleeve Slim'), ('sleeve-integral', 'Etichetă Sleeve integrală')],
    'en': [('serigrafie-1', 'Screen print, 1 colour'), ('serigrafie-2', 'Screen print, 2 colours'), ('eticheta', 'Self-adhesive label'),
           ('sticker', 'Self-adhesive sticker'), ('sleeve-slim', 'Slim sleeve label'), ('sleeve-integral', 'Full sleeve label')],
}
TXT = {
    'ro': {'title': 'FIȘĂ DE PREZENTARE', 'subtitle': 'Doză PET cu închidere din aluminiu', 'sub': 'Doză PET transparentă', 'spec': 'Specificații tehnice',
           'rows': [['Volum nominal', '{{volume}} ml'], ['Standard de închidere', '#{{standard}}'], ['Diametru exterior', 'ø {{diameter}} mm'],
                    ['Înălțime doză', '{{height}} mm'], ['Material', 'PET cristalin transparent'], ['Capac', 'Aluminiu, aplicat prin sertizare'],
                    ['Bucăți / cutie', '{{unitsPerBox}}'], ['Cutii / palet', '{{boxesPerPallet}}'], ['Bucăți / palet', '{{unitsPerPallet}}'],
                    ['Palet', 'Europalet 120 × 80 cm']],
           'note': 'La cerere, pentru comenzi de minimum 5 paleți, doza se poate produce și colorată. Personalizare prin serigrafie, etichetă autoadezivă sau sleeve.',
           'caps': 'Capace compatibile', 'pers': 'Modalități de personalizare', 'persSub': 'Imaginația este limita',
           'machine': 'Aparat de sertizare', 'machineHead': 'Aparat dedicat standardului #{{standard}}',
           'machineText': 'Vindem și aparatul de sertizare pentru capacele #{{standard}}. În funcție de cantitatea de doze achiziționată, oferim un preț special la aparat.',
           'footer': 'ELECTRIC SRL · Soluții complete de ambalare, fabricate în România din 1990', 'site': 'doze.electricsrl.ro'},
    'en': {'title': 'PRODUCT PRESENTATION SHEET', 'subtitle': 'PET can with aluminium closure', 'sub': 'Clear PET can', 'spec': 'Technical specifications',
           'rows': [['Nominal volume', '{{volume}} ml'], ['Closure standard', '#{{standard}}'], ['Outer diameter', 'ø {{diameter}} mm'],
                    ['Can height', '{{height}} mm'], ['Material', 'Crystal-clear PET'], ['Lid', 'Aluminium, double-seamed'],
                    ['Units / box', '{{unitsPerBox}}'], ['Boxes / pallet', '{{boxesPerPallet}}'], ['Units / pallet', '{{unitsPerPallet}}'],
                    ['Pallet', 'Euro pallet 120 × 80 cm']],
           'note': 'On request, for orders of at least 5 pallets, the can can also be produced in colour. Customisation by screen printing, self-adhesive label or sleeve.',
           'caps': 'Compatible lids', 'pers': 'Customisation options', 'persSub': 'Imagination is the limit',
           'machine': 'Seaming machine', 'machineHead': 'Dedicated machine for the #{{standard}} standard',
           'machineText': 'We also sell the seaming machine for #{{standard}} lids. Depending on the quantity of cans purchased, we offer a special price for the machine.',
           'footer': 'ELECTRIC SRL · Complete packaging solutions, made in Romania since 1990', 'site': 'doze.electricsrl.ro'},
}


def prez(lang):
    t = TXT[lang]
    p = 'fp' if lang == 'ro' else 'fpen'
    blocks = [
        {'id': f'{p}-hero01', 't': 'hero', 'text': '{{volume}} ml', 'badge': '#{{standard}}', 'sub': t['sub']},
        {'id': f'{p}-spec01', 't': 'spec', 'title': t['spec'], 'rows': t['rows'], 'note': t['note']},
    ]
    for std in ['202', '211']:
        sub, items = CAPS[lang][std]
        blocks.append({'id': f'{p}-caps{std}', 't': 'gallery', 'style': 'row', 'title': t['caps'], 'sub': sub,
                       'items': [{'img': f'res:{i}.jpg', 'title': ti, 'text': tx} for i, ti, tx in items], 'when': {'standard': [std]}})
    blocks.append({'id': f'{p}-pers01', 't': 'gallery', 'style': 'tiles', 'title': t['pers'], 'sub': t['persSub'],
                   'items': [{'img': f'res:pers-{i}.jpg', 'title': ti, 'text': ''} for i, ti in PERS[lang]]})
    blocks.append({'id': f'{p}-mach01', 't': 'feature', 'title': t['machine'], 'heading': t['machineHead'], 'text': t['machineText'],
                   'img': 'res:aparat-sertizare.jpg'})
    return {'title': t['title'], 'subtitle': t['subtitle'], 'footer': t['footer'], 'site': t['site'],
            'name': 'Fișă de prezentare (RO)' if lang == 'ro' else 'Fișă de prezentare (EN)',
            'short': 'Prezentare RO' if lang == 'ro' else 'Prezentare EN', 'code': 'FP', 'suffix': '' if lang == 'ro' else '-EN',
            'lang': lang, 'layout': 'presentation', 'signoff': 'none', 'numbered': False, 'blocks': blocks}


data = {
    'version': 2,
    'categories': [{
        'id': 'saci-menajeri-rola',
        'kind': 'ppwr',
        'name': 'Saci menajeri la rolă',
        'match': {'family': 'film', 'flexFamilyId': 'garbage'},
        'familyCode': '283',
        'codeStyle': 'index',
        'startRev': 2,
        'namePattern': 'SAC MENAJ_ROLA-{material}-{brand|upper}-{color|upper}-{capacity}L_{rollWeight} g-MEC',
        'legacyRevisions': [
            {'rev': '0', 'date': '2026-07-14', 'desc': 'Emiterea inițială SP-283_Rev0.'},
            {'rev': '1', 'date': '2026-07-30', 'desc': 'Emitere în noul format standard ELECTRIC SRL STP-283_Rev1.'},
        ],
        'fields': SACI_FIELDS,
        'presets': [
            {'label': '20 L alb · HDPE', 'capacity': 20, 'color': 'Alb', 'material': 'HDPE', 'bagsPerRoll': 20, 'width': 450, 'length': 500, 'rollWeight': 80, 'thickness': 9, 'virgin': 100, 'pcr': 0, 'pir': 0, 'index': 1},
            {'label': '35 L negru · rLDPE', 'capacity': 35, 'color': 'Negru', 'material': 'rLDPE', 'bagsPerRoll': 15, 'width': 500, 'length': 700, 'rollWeight': 200, 'thickness': 20, 'virgin': 0, 'pcr': 0, 'pir': 100, 'palletWeight': 550, 'index': 2},
            {'label': '35 L galben · rLDPE', 'capacity': 35, 'color': 'Galben', 'material': 'rLDPE', 'bagsPerRoll': 15, 'width': 500, 'length': 700, 'rollWeight': 200, 'thickness': 20, 'virgin': 0, 'pcr': 0, 'pir': 100, 'palletWeight': 550, 'index': 3},
            {'label': '35 L albastru · rLDPE', 'capacity': 35, 'color': 'Albastru', 'material': 'rLDPE', 'bagsPerRoll': 15, 'width': 500, 'length': 700, 'rollWeight': 200, 'thickness': 20, 'virgin': 0, 'pcr': 0, 'pir': 100, 'palletWeight': 550, 'index': 4},
            {'label': '35 L maro · rLDPE', 'capacity': 35, 'color': 'Maro', 'material': 'rLDPE', 'bagsPerRoll': 15, 'width': 500, 'length': 700, 'rollWeight': 200, 'thickness': 20, 'virgin': 0, 'pcr': 0, 'pir': 100, 'palletWeight': 550, 'index': 5},
            {'label': '60 L negru · rLDPE', 'capacity': 60, 'color': 'Negru', 'material': 'rLDPE', 'bagsPerRoll': 15, 'width': 600, 'length': 800, 'rollWeight': 230, 'thickness': 17, 'virgin': 0, 'pcr': 0, 'pir': 100, 'palletWeight': 410, 'index': 6},
            {'label': '60 L albastru · rLDPE', 'capacity': 60, 'color': 'Albastru', 'material': 'rLDPE', 'bagsPerRoll': 15, 'width': 600, 'length': 800, 'rollWeight': 230, 'thickness': 17, 'virgin': 0, 'pcr': 0, 'pir': 100, 'palletWeight': 410, 'index': 7},
            {'label': '60 L galben · rLDPE', 'capacity': 60, 'color': 'Galben', 'material': 'rLDPE', 'bagsPerRoll': 15, 'width': 600, 'length': 800, 'rollWeight': 230, 'thickness': 17, 'virgin': 0, 'pcr': 0, 'pir': 100, 'palletWeight': 410, 'index': 8},
            {'label': '120 L negru · rLDPE', 'capacity': 120, 'color': 'Negru', 'material': 'rLDPE', 'bagsPerRoll': 10, 'width': 700, 'length': 1140, 'rollWeight': 350, 'thickness': 22, 'virgin': 0, 'pcr': 0, 'pir': 100, 'palletWeight': 650, 'index': 9},
            {'label': '120 L albastru · rLDPE', 'capacity': 120, 'color': 'Albastru', 'material': 'rLDPE', 'bagsPerRoll': 10, 'width': 700, 'length': 1140, 'rollWeight': 350, 'thickness': 22, 'virgin': 0, 'pcr': 0, 'pir': 100, 'palletWeight': 650, 'index': 10},
        ],
        'general': [],
        'templates': {
            'stp': {'title': 'SPECIFICAȚIE TEHNICĂ DE PRODUS', 'name': 'Specificație tehnică de produs', 'short': 'Fișa tehnică', 'code': 'STP', 'layout': 'document', 'lang': 'ro', 'signoff': 'end', 'numbered': True, 'blocks': stp},
            'aa': {'title': 'ANEXĂ LA SPECIFICAȚIA TEHNICĂ DE PRODUS', 'name': 'Anexa A – Conformitate și sustenabilitate', 'short': 'Anexa A', 'code': 'AASTP', 'layout': 'document', 'lang': 'ro', 'signoff': 'page', 'numbered': True, 'blocks': aa},
            'doc': {'title': 'DECLARAȚIE UE DE CONFORMITATE', 'name': 'Declarație UE de conformitate', 'short': 'Declarația UE', 'code': 'DoC', 'layout': 'document', 'lang': 'ro', 'signoff': 'none', 'numbered': True, 'blocks': doc},
        },
    }, {
        'id': 'doze-pet',
        'kind': 'presentation',
        'name': 'Doze PET',
        'match': {'family': 'pet', 'neck': '^#?(202|211)$'},
        'familyCode': 'DZ',
        'codeStyle': 'key',
        'keyPattern': '{standard}-{volume}',
        'startRev': 1,
        'namePattern': 'Doză PET {volume} ml #{standard}',
        'legacyRevisions': [],
        'accent': {'field': 'standard', 'colors': {'202': 'red', '211': 'orange'}},
        'drawing': {'kind': 'can', 'width': 'diameter', 'height': 'height'},
        'fields': DOZE_FIELDS,
        'presets': DOZE_PRESETS,
        'general': [
            {'id': 'gen-doze-catalog-ro', 'name': 'Catalog Doze PET', 'lang': 'ro', 'file': 'res:Catalog_Doze_PET_RO.pdf', 'date': '2026-10-14'},
            {'id': 'gen-doze-aparat-202-ro', 'name': 'Fișa aparatului de sertizare #202', 'lang': 'ro', 'file': 'res:Fisa_aparat_sertizare_202_RO.pdf', 'date': '2026-10-14', 'when': {'standard': ['202']}},
            {'id': 'gen-doze-aparat-211-ro', 'name': 'Fișa aparatului de sertizare #211', 'lang': 'ro', 'file': 'res:Fisa_aparat_sertizare_211_RO.pdf', 'date': '2026-10-14', 'when': {'standard': ['211']}},
            {'id': 'gen-doze-aparat-202-en', 'name': 'Seaming machine #202 – data sheet', 'lang': 'en', 'file': 'res:Seaming_machine_202_EN.pdf', 'date': '2026-10-14', 'when': {'standard': ['202']}},
            {'id': 'gen-doze-aparat-211-en', 'name': 'Seaming machine #211 – data sheet', 'lang': 'en', 'file': 'res:Seaming_machine_211_EN.pdf', 'date': '2026-10-14', 'when': {'standard': ['211']}},
        ],
        'templates': {'fp': prez('ro'), 'fpen': prez('en')},
    }],
}

ids = [b['id'] for c in data['categories'] for t in c['templates'].values() for b in t['blocks']]
assert len(ids) == len(set(ids)), 'id-uri duplicate'
json.dump(data, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('blocuri:', len(ids), '→', OUT)
