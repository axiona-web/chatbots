/* Axiona Group — úvodná stránka MFGI (2026-11-29)
   Ukážka počíta tými istými súbormi ako kalkulačka MFGI (/mfgi/dxf.js, /mfgi/calc.js). Všetko beží v prehliadači,
   nahratý DXF sa nikam neodosiela. Mimo domény axiona-group.sk formulár nič neodosiela (náhľadový režim). */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var LIVE = /(^|\.)axiona-group\.sk$/.test(location.hostname);
  var SEND_URL = 'https://api.axiona-group.sk/send.php';
  var HOOK = (typeof WEBHOOK !== 'undefined') ? WEBHOOK : '';
  var MAIL = (typeof EMAIL !== 'undefined') ? EMAIL : 'office@axiona-group.sk';
  var REDUCED = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var NS = 'http://www.w3.org/2000/svg';

  function track(name, params) { try { if (typeof window.gtag === 'function') window.gtag('event', name, params || {}); } catch (e) {} }
  function num(v, d) { return Number(v).toLocaleString(LOCALE, { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); }
  function svg(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function r2(x) { return Math.round(x * 100) / 100; }
  function plural(n, one, few, many) { return n === 1 ? one : (n >= 2 && n <= 4 ? few : many); }

  /* ------------------------------------------------------------------ jazyk stránky (sk, en, de) */
  var LANG = (document.documentElement.lang || 'sk').slice(0, 2);
  if (!{ sk: 1, en: 1, de: 1 }[LANG]) LANG = 'sk';
  var LOCALE = { sk: 'sk-SK', en: 'en-GB', de: 'de-DE' }[LANG];
  var I = {
    sk: {
      pcs: 'ks', sample: 'konzola.dxf', chipMail: 'e-mail', chipSet: 'zadané', cutAgain: 'Prehrať rez znova', cutStart: 'Spustiť rez', cutRun: 'Reže…',
      noFit: function (x, y) { return 'Diel sa na tabuľu ' + x + ' × ' + y + ' mm nezmestí.'; },
      sheetTxt: function (x, y, u) { return ' na tabuľu ' + x + ' × ' + y + ' mm, využitie ' + u + ' %. '; },
      job: function (q, n) { return 'Zákazka ' + q + ' ks: ' + n + ' ' + plural(Number(String(n).replace(/\D/g, '')), 'tabuľa', 'tabule', 'tabúľ') + '.'; },
      stepAt: function (q) { return 'pri ' + q + ' ks'; }, total: 'spolu ',
      groups: { 'Materiál': 'Materiál', 'Výroba': 'Výroba', 'Povrch': 'Povrch', 'Ostatné': 'Ostatné' }, margin: 'Marža',
      batch: function (q) { return 'dávka ' + q + ' ks'; }, sumBatch: function (q) { return 'Náklady na dávku ' + q + ' ks'; }, sumPiece: 'Náklad na kus',
      sumPrice: function (m, r) { return 'Cena za kus s maržou ' + m + ' %, zaokrúhlená na ' + r; },
      yes: 'áno', no: 'nie',
      cutInfo: function (c, v, n) { return c + ' mm pri ' + v + ' mm/min a ' + n + ' ' + plural(n, 'prepich', 'prepichy', 'prepichov'); },
      multi: function (n) { return 'V súbore je ' + n + ' dielov, počítame najväčší z nich.'; },
      fromSample: ' z ukážkového dopytu', own: ', váš výkres ostáva vo vašom prehliadači',
      helpSample: 'Hodnoty z e-mailu môžete prepísať. Všetko sa prepočíta.', helpOwn: 'Materiál, hrúbku a množstvá zadajte tu. Všetko sa prepočíta.',
      shaped: function (n) { return n + ' ' + plural(n, 'tvarový', 'tvarové', 'tvarových'); }, none: 'žiadne',
      errRead: 'Súbor sa nepodarilo prečítať ako DXF.', errNoOutline: 'V súbore sme nenašli obrys na rezanie.',
      errOnlyDxf: 'Ukážka číta len súbory DXF. PDF, sken, DWG a STEP číta celý systém.', errBig: 'Súbor je väčší ako 6 MB. Skúste DXF len s jedným dielom.',
      errOpen: 'Súbor sa nepodarilo otvoriť.', errSample: 'Ukážkový výkres sa nenačítal. Nahrajte vlastný DXF.',
      over5: 'viac ako 5 rokov', under1: 'menej ako mesiac', months: function (x) { return x + ' mes.'; }, never: 'nevráti sa',
      noteOk: function (net) { return 'Po odpočítaní poplatku ostáva ' + net + ' mesačne. Do výpočtu nevstupujú zákazky, ktoré získate rýchlejšou odpoveďou.'; },
      noteNo: 'Pri týchto číslach úspora nepokryje mesačný poplatok. V takom prípade vám MFGI neodporúčame.',
      interest: function (p) { return 'Záujem o balík ' + p + '.'; }, interestRe: /^Záujem o balík [^.]*\./, fill: function (l) { return 'Doplňte prosím: ' + l + '.'; }, sending: 'Odosielam…',
      fail: function (m) { return 'Nepodarilo sa odoslať. Skúste to znova alebo napíšte na ' + m + '.'; },
      mats: { steel: 'Oceľ', stainless_steel: 'Nerez', aluminium: 'Hliník' }, cap1: 'Laser: rýchlosť rezu', head1: ['Materiál', 'Hrúbka', 'Rýchlosť rezu', 'Prepich'],
      cap2: 'Operácie a sadzby', head2: ['Operácia', 'Sadzba', 'Príprava', 'Čas'], ops: ['Rezanie laserom', 'Ohraňovanie', 'Závity', 'Prášková farba'],
      byTable: 'podľa tabuľky', perBend: ' s na ohyb', perPiece: ' s na kus', noSetup: 'žiadna', atLeast: function (x) { return 'najmenej ' + x; },
      over: function (a, b) { return 'nad ' + a + ' do ' + b + ' mm'; }, range: function (a, b) { return a + ' až ' + b + ' mm'; },
      foot: function (x, y, m, g, lo, loId, hi, hiId, o, mk, r) { return 'Tabuľa ' + x + ' × ' + y + ' mm, okraj ' + m + ' mm, medzera medzi dielmi ' + g + ' mm. Materiál od ' + lo + '/kg (' + loId + ') po ' + hi + '/kg (' + hiId + '). Réžia ' + o + ' %, marža ' + mk + ' %, cena zaokrúhlená na ' + r + '.'; },
      key: 'Riadky, s ktorými práve počíta ukážka',
      calc: [[/^Vyber materiál\.$/, 'Vyberte materiál.'], [/^Zadaj /, 'Zadajte '], [/ — počítam v mm\./, ', počítame v mm.'], [/nahraj DXF/, 'nahrajte DXF'], [/daj ich do vrstvy/, 'dajte ich do vrstvy'], [/odstráň\./, 'odstráňte.'], [/doplň počet/, 'doplňte počet'], [/ — /g, ', '], [/(\d+) ohyb\(y\)/, function (m, n) { return n + ' ' + plural(Number(n), 'ohyb', 'ohyby', 'ohybov'); }]]
    },
    en: {
      names: { 'meno a priezvisko': 'full name', 'názov firmy': 'company name', 'platný e-mail': 'a valid e-mail', 'platné telefónne číslo': 'a valid phone number' },
      pcs: 'pcs', sample: 'bracket.dxf', chipMail: 'e-mail', chipSet: 'entered', cutAgain: 'Replay the cut', cutStart: 'Start the cut', cutRun: 'Cutting…',
      noFit: function (x, y) { return 'The part does not fit a ' + x + ' × ' + y + ' mm sheet.'; },
      sheetTxt: function (x, y, u) { return ' per ' + x + ' × ' + y + ' mm sheet, utilisation ' + u + ' %. '; },
      job: function (q, n) { return 'Order of ' + q + ' pcs: ' + n + (String(n) === '1' ? ' sheet.' : ' sheets.'); },
      stepAt: function (q) { return 'at ' + q + ' pcs'; }, total: 'total ',
      groups: { 'Materiál': 'Material', 'Výroba': 'Production', 'Povrch': 'Finish', 'Ostatné': 'Other' }, margin: 'Margin',
      batch: function (q) { return 'batch of ' + q + ' pcs'; }, sumBatch: function (q) { return 'Cost of a ' + q + '-piece batch'; }, sumPiece: 'Cost per piece',
      sumPrice: function (m, r) { return 'Price per piece with a ' + m + ' % margin, rounded to ' + r; },
      yes: 'yes', no: 'no',
      cutInfo: function (c, v, n) { return c + ' mm at ' + v + ' mm/min and ' + n + (n === 1 ? ' pierce' : ' pierces'); },
      multi: function (n) { return 'The file holds ' + n + ' parts; we calculate the largest one.'; },
      fromSample: ' from the sample enquiry', own: ', your drawing stays in your browser',
      helpSample: 'You can overwrite the values from the e-mail. Everything recalculates.', helpOwn: 'Enter material, thickness and quantities here. Everything recalculates.',
      shaped: function (n) { return n + ' shaped'; }, none: 'none',
      errRead: 'The file could not be read as DXF.', errNoOutline: 'We found no cutting outline in the file.',
      errOnlyDxf: 'The demo reads DXF files only. The full system reads PDF, scans, DWG and STEP.', errBig: 'The file is larger than 6 MB. Try a DXF with a single part.',
      errOpen: 'The file could not be opened.', errSample: 'The sample drawing did not load. Upload your own DXF.',
      over5: 'more than 5 years', under1: 'under a month', months: function (x) { return x + ' months'; }, never: 'no payback',
      noteOk: function (net) { return 'After the fee, ' + net + ' a month remains. Orders you win by answering faster are not included.'; },
      noteNo: 'With these numbers the saving does not cover the monthly fee. In that case we do not recommend MFGI.',
      interest: function (p) { return 'Interested in the ' + p + ' package.'; }, interestRe: /^Interested in the [^.]* package\./, fill: function (l) { return 'Please complete: ' + l + '.'; }, sending: 'Sending…',
      fail: function (m) { return 'Sending failed. Try again or write to ' + m + '.'; },
      mats: { steel: 'Steel', stainless_steel: 'Stainless', aluminium: 'Aluminium' }, cap1: 'Laser: cutting speed', head1: ['Material', 'Thickness', 'Cutting speed', 'Pierce'],
      cap2: 'Operations and rates', head2: ['Operation', 'Rate', 'Setup', 'Time'], ops: ['Laser cutting', 'Bending', 'Tapping', 'Powder coating'],
      byTable: 'from the table', perBend: ' s per bend', perPiece: ' s per piece', noSetup: 'none', atLeast: function (x) { return 'at least ' + x; },
      over: function (a, b) { return 'over ' + a + ' to ' + b + ' mm'; }, range: function (a, b) { return a + ' to ' + b + ' mm'; },
      foot: function (x, y, m, g, lo, loId, hi, hiId, o, mk, r) { return 'Sheet ' + x + ' × ' + y + ' mm, margin ' + m + ' mm, gap between parts ' + g + ' mm. Material from ' + lo + '/kg (' + loId + ') to ' + hi + '/kg (' + hiId + '). Overhead ' + o + ' %, margin ' + mk + ' %, price rounded to ' + r + '.'; },
      key: 'Rows the demo is using right now',
      calc: [[/^Materiál$/, 'Material'], [/^Odpad z tabule$/, 'Sheet scrap'], [/^Laser — príprava$/, 'Laser: setup'], [/^Laser — rezanie$/, 'Laser: cutting'], [/^Ohýbanie — príprava$/, 'Bending: setup'], [/^Ohýbanie$/, 'Bending'],
        [/^Závity — príprava$/, 'Tapping: setup'], [/^Závity$/, 'Tapping'], [/^Prášková farba$/, 'Powder coating'], [/^Balenie$/, 'Packaging'], [/^Doprava$/, 'Delivery'], [/^Réžia$/, 'Overhead'],
        [/materiál × \(1\/využitie − 1\), využitie tabule (\d+) % \((\d+) ks na tabuľu\)/, 'material × (1/utilisation − 1), sheet utilisation $1 % ($2 pcs per sheet)'], [/materiál × \(1\/využitie − 1\), využitie (\d+) %/, 'material × (1/utilisation − 1), utilisation $1 %'],
        [/\b1 ohybov/, '1 bend'], [/(\d+) ohybov/, '$1 bends'], [/\(obe strany\)/, '(both sides)'], [/^za dávku$/, 'per batch'], [/% zo všetkých nákladov/, '% of all costs'], [/ ks\b/g, ' pcs'], [/\/ks\b/g, '/pc'], [/(\d),(\d)/g, '$1.$2'], [/(\d[\d.]*) €/g, '€$1'],
        [/^Laser: (.+) je v rozsahu stroja$/, 'Laser: $1 is within the machine range'], [/^Rozmer (.+) mm sa zmestí na stôl (.+) mm$/, 'Size $1 mm fits the $2 mm table'], [/^Najmenší otvor (.+) mm ≥ hrúbka plechu$/, 'Smallest hole $1 mm ≥ sheet thickness'],
        [/^Otvor (.+) mm je menší ako hrúbka (.+) mm — .*$/, 'Hole $1 mm is smaller than the $2 mm thickness; the laser may not cut it cleanly (consider drilling)'], [/^Diel je menší ako 10 mm — .*$/, 'The part is smaller than 10 mm and may fall through the slats (micro-joints)'],
        [/^(\d+) ohyb\(y\) na ohraňovacom lise do (\d+) mm$/, '$1 bend(s) on the press brake, up to $2 mm'], [/^Prášková farba: dĺžka do (\d+) mm$/, 'Powder coating: length up to $1 mm'],
        [/^Vyber materiál\.$/, 'Choose a material.'], [/^Zadaj hrúbku plechu \(mm\)\.$/, 'Enter the sheet thickness (mm).'], [/^Zadaj rozmery dielu.*$/, 'Enter the part size (length × width in mm).'],
        [/^Laser nereže (.+) hrúbky (.+) mm \(podľa ukážkových strojov\)\.$/, 'The laser does not cut $1 at $2 mm (according to the sample machines).'], [/^Diel je väčší ako stôl lasera (.+) mm\.$/, 'The part is larger than the $1 mm laser table.'],
        [/^Ohraňovací lis neohne (.+) mm \/ (.+) mm\.$/, 'The press brake cannot bend $1 mm / $2 mm.'], [/^Diel je dlhší ako lakovňa \((\d+) mm\)\.$/, 'The part is longer than the paint line ($1 mm).'], [/^Diel sa nezmestí na tabuľu\.$/, 'The part does not fit the sheet.'],
        [/^DXF neuvádza jednotky — počítam v mm\.$/, 'The DXF states no units; calculating in mm.'], [/^(\d+) duplicitných čiar sa počíta raz\.$/, '$1 duplicate lines are counted once.'],
        [/^V DXF nie je žiadny obrys na rezanie.*$/, 'The DXF holds no cutting outline (only text, dimensions or excluded layers).'], [/^Vnútri dielu je (\d+) voľných čiar \(vrstva (.+?)\).*$/, 'There are $1 loose lines inside the part (layer $2). They may be bends or marking. If they are not cut, move them to a BEND / MARK layer or remove them from the DXF.'],
        [/^Obrys v DXF nie je uzavretý.*$/, 'The outline in the DXF is not closed (gaps between lines), so the cutting length would be unreliable.'], [/^DXF obsahuje rám alebo pohľady.*$/, 'The DXF holds a frame or views (an outline inside a hole). Upload a DXF with parts only, without the drawing frame.'],
        [/^V súbore je (\d+) ohybových čiar — .*$/, 'The file holds $1 bend lines; with several parts they are not assigned, add the bend count to the part.']]
    },
    de: {
      names: { 'meno a priezvisko': 'Vor- und Nachname', 'názov firmy': 'Firmenname', 'platný e-mail': 'eine gültige E-Mail-Adresse', 'platné telefónne číslo': 'eine gültige Telefonnummer' },
      pcs: 'Stk.', sample: 'konsole.dxf', chipMail: 'E-Mail', chipSet: 'eingegeben', cutAgain: 'Schnitt erneut abspielen', cutStart: 'Schnitt starten', cutRun: 'Schneidet…',
      noFit: function (x, y) { return 'Das Teil passt nicht auf eine Tafel ' + x + ' × ' + y + ' mm.'; },
      sheetTxt: function (x, y, u) { return ' pro Tafel ' + x + ' × ' + y + ' mm, Ausnutzung ' + u + ' %. '; },
      job: function (q, n) { return 'Auftrag ' + q + ' Stk.: ' + n + (String(n) === '1' ? ' Tafel.' : ' Tafeln.'); },
      stepAt: function (q) { return 'bei ' + q + ' Stk.'; }, total: 'gesamt ',
      groups: { 'Materiál': 'Material', 'Výroba': 'Fertigung', 'Povrch': 'Oberfläche', 'Ostatné': 'Sonstiges' }, margin: 'Marge',
      batch: function (q) { return 'Los ' + q + ' Stk.'; }, sumBatch: function (q) { return 'Kosten für das Los von ' + q + ' Stk.'; }, sumPiece: 'Kosten pro Stück',
      sumPrice: function (m, r) { return 'Stückpreis mit ' + m + ' % Marge, gerundet auf ' + r; },
      yes: 'ja', no: 'nein',
      cutInfo: function (c, v, n) { return c + ' mm bei ' + v + ' mm/min und ' + n + (n === 1 ? ' Einstich' : ' Einstichen'); },
      multi: function (n) { return 'Die Datei enthält ' + n + ' Teile, berechnet wird das größte.'; },
      fromSample: ' aus der Beispielanfrage', own: ', Ihre Zeichnung bleibt in Ihrem Browser',
      helpSample: 'Die Werte aus der E-Mail können Sie überschreiben. Alles wird neu berechnet.', helpOwn: 'Material, Dicke und Mengen hier eingeben. Alles wird neu berechnet.',
      shaped: function (n) { return n + (n === 1 ? ' Formloch' : ' Formlöcher'); }, none: 'keine',
      errRead: 'Die Datei ließ sich nicht als DXF lesen.', errNoOutline: 'In der Datei wurde keine Schneidkontur gefunden.',
      errOnlyDxf: 'Die Demo liest nur DXF-Dateien. PDF, Scan, DWG und STEP liest das Gesamtsystem.', errBig: 'Die Datei ist größer als 6 MB. Versuchen Sie eine DXF mit nur einem Teil.',
      errOpen: 'Die Datei ließ sich nicht öffnen.', errSample: 'Die Beispielzeichnung wurde nicht geladen. Laden Sie eine eigene DXF hoch.',
      over5: 'mehr als 5 Jahre', under1: 'unter einem Monat', months: function (x) { return x + ' Mon.'; }, never: 'rechnet sich nicht',
      noteOk: function (net) { return 'Nach Abzug der Gebühr bleiben ' + net + ' im Monat. Aufträge, die Sie durch schnellere Antwort gewinnen, sind nicht eingerechnet.'; },
      noteNo: 'Bei diesen Zahlen deckt die Ersparnis die Monatsgebühr nicht. In diesem Fall empfehlen wir MFGI nicht.',
      interest: function (p) { return 'Interesse am Paket ' + p + '.'; }, interestRe: /^Interesse am Paket [^.]*\./, fill: function (l) { return 'Bitte ergänzen: ' + l + '.'; }, sending: 'Wird gesendet…',
      fail: function (m) { return 'Senden fehlgeschlagen. Versuchen Sie es erneut oder schreiben Sie an ' + m + '.'; },
      mats: { steel: 'Stahl', stainless_steel: 'Edelstahl', aluminium: 'Aluminium' }, cap1: 'Laser: Schneidgeschwindigkeit', head1: ['Material', 'Dicke', 'Geschwindigkeit', 'Einstich'],
      cap2: 'Arbeitsgänge und Sätze', head2: ['Arbeitsgang', 'Satz', 'Rüsten', 'Zeit'], ops: ['Laserschneiden', 'Abkanten', 'Gewindeschneiden', 'Pulverbeschichtung'],
      byTable: 'laut Tabelle', perBend: ' s pro Biegung', perPiece: ' s pro Stück', noSetup: 'kein', atLeast: function (x) { return 'mindestens ' + x; },
      over: function (a, b) { return 'über ' + a + ' bis ' + b + ' mm'; }, range: function (a, b) { return a + ' bis ' + b + ' mm'; },
      foot: function (x, y, m, g, lo, loId, hi, hiId, o, mk, r) { return 'Tafel ' + x + ' × ' + y + ' mm, Rand ' + m + ' mm, Abstand zwischen Teilen ' + g + ' mm. Material von ' + lo + '/kg (' + loId + ') bis ' + hi + '/kg (' + hiId + '). Gemeinkosten ' + o + ' %, Marge ' + mk + ' %, Preis gerundet auf ' + r + '.'; },
      key: 'Zeilen, mit denen die Demo gerade rechnet',
      calc: [[/^Materiál$/, 'Material'], [/^Odpad z tabule$/, 'Verschnitt'], [/^Laser — príprava$/, 'Laser: Rüsten'], [/^Laser — rezanie$/, 'Laser: Schneiden'], [/^Ohýbanie — príprava$/, 'Abkanten: Rüsten'], [/^Ohýbanie$/, 'Abkanten'],
        [/^Závity — príprava$/, 'Gewindeschneiden: Rüsten'], [/^Závity$/, 'Gewindeschneiden'], [/^Prášková farba$/, 'Pulverbeschichtung'], [/^Balenie$/, 'Verpackung'], [/^Doprava$/, 'Transport'], [/^Réžia$/, 'Gemeinkosten'],
        [/materiál × \(1\/využitie − 1\), využitie tabule (\d+) % \((\d+) ks na tabuľu\)/, 'Material × (1/Ausnutzung − 1), Tafelausnutzung $1 % ($2 Stk. pro Tafel)'], [/materiál × \(1\/využitie − 1\), využitie (\d+) %/, 'Material × (1/Ausnutzung − 1), Ausnutzung $1 %'],
        [/\b1 ohybov/, '1 Biegung'], [/(\d+) ohybov/, '$1 Biegungen'], [/\(obe strany\)/, '(beide Seiten)'], [/^za dávku$/, 'pro Los'], [/% zo všetkých nákladov/, '% aller Kosten'], [/ ks\b/g, ' Stk.'], [/\/ks\b/g, '/Stk.'], [/min\. (\d)/, 'mind. $1'],
        [/^Laser: (.+) je v rozsahu stroja$/, 'Laser: $1 liegt im Bereich der Maschine'], [/^Rozmer (.+) mm sa zmestí na stôl (.+) mm$/, 'Abmessungen $1 mm passen auf den Tisch $2 mm'], [/^Najmenší otvor (.+) mm ≥ hrúbka plechu$/, 'Kleinstes Loch $1 mm ≥ Blechdicke'],
        [/^Otvor (.+) mm je menší ako hrúbka (.+) mm — .*$/, 'Loch $1 mm ist kleiner als die Dicke $2 mm; der Laser schneidet es womöglich nicht sauber (Bohren erwägen)'], [/^Diel je menší ako 10 mm — .*$/, 'Das Teil ist kleiner als 10 mm und kann durch den Rost fallen (Mikrostege)'],
        [/^(\d+) ohyb\(y\) na ohraňovacom lise do (\d+) mm$/, '$1 Biegung(en) auf der Abkantpresse, bis $2 mm'], [/^Prášková farba: dĺžka do (\d+) mm$/, 'Pulverbeschichtung: Länge bis $1 mm'],
        [/^Vyber materiál\.$/, 'Material wählen.'], [/^Zadaj hrúbku plechu \(mm\)\.$/, 'Blechdicke eingeben (mm).'], [/^Zadaj rozmery dielu.*$/, 'Teilemaße eingeben (Länge × Breite in mm).'],
        [/^Laser nereže (.+) hrúbky (.+) mm \(podľa ukážkových strojov\)\.$/, 'Der Laser schneidet $1 in $2 mm nicht (laut Beispielmaschinen).'], [/^Diel je väčší ako stôl lasera (.+) mm\.$/, 'Das Teil ist größer als der Lasertisch $1 mm.'],
        [/^Ohraňovací lis neohne (.+) mm \/ (.+) mm\.$/, 'Die Abkantpresse biegt $1 mm / $2 mm nicht.'], [/^Diel je dlhší ako lakovňa \((\d+) mm\)\.$/, 'Das Teil ist länger als die Lackieranlage ($1 mm).'], [/^Diel sa nezmestí na tabuľu\.$/, 'Das Teil passt nicht auf die Tafel.'],
        [/^DXF neuvádza jednotky — počítam v mm\.$/, 'Die DXF nennt keine Einheiten; gerechnet wird in mm.'], [/^(\d+) duplicitných čiar sa počíta raz\.$/, '$1 doppelte Linien werden einmal gezählt.'],
        [/^V DXF nie je žiadny obrys na rezanie.*$/, 'Die DXF enthält keine Schneidkontur (nur Text, Maße oder ausgeschlossene Layer).'], [/^Vnútri dielu je (\d+) voľných čiar \(vrstva (.+?)\).*$/, 'Im Teil liegen $1 offene Linien (Layer $2). Es können Biegelinien oder Markierungen sein. Werden sie nicht geschnitten, legen Sie sie auf den Layer BEND / MARK oder entfernen Sie sie.'],
        [/^Obrys v DXF nie je uzavretý.*$/, 'Die Kontur in der DXF ist nicht geschlossen (Lücken zwischen Linien), die Schnittlänge wäre unzuverlässig.'], [/^DXF obsahuje rám alebo pohľady.*$/, 'Die DXF enthält einen Rahmen oder Ansichten (Kontur in einem Loch). Laden Sie eine DXF nur mit Teilen hoch, ohne Zeichnungsrahmen.'],
        [/^V súbore je (\d+) ohybových čiar — .*$/, 'Die Datei enthält $1 Biegelinien; bei mehreren Teilen werden sie nicht zugeordnet, ergänzen Sie die Biegezahl beim Teil.']]
    }
  }[LANG];
  function tc(t) { t = String(t); if (!I.calc) return t; for (var i = 0; i < I.calc.length; i++) t = t.replace(I.calc[i][0], I.calc[i][1]); return t; }
  function eur(v, d) { return LANG === 'en' ? '€' + num(v, d) : num(v, d) + ' €'; }

  /* ------------------------------------------------------------------ úvodná scéna: laser reže diel z tabule */
  var SC = null;
  function scene() {
    var box = $('#scene'), cv = $('#sceneCv');
    if (!box || !cv || !cv.getContext) return null;
    var ctx = cv.getContext('2d'), bg = document.createElement('canvas'), bctx = bg.getContext('2d');
    var W = 0, H = 0, dpr = 1, raf = 0, visible = false, prev = 0, T = 0, sparks = [];
    var A = 0.46, CA = Math.cos(A), SA = Math.sin(A), K = 0.54, s = 1, cx = 0, cy = 0;
    var SH = { w: 580, d: 380, t: 8 }, CELL = [[-250, -150], [10, -150], [-250, 10], [10, 10]], ACT = 3;
    var PIERCE = 0.2, DUR = 8.4, HOLD = 2.8, HOT = 48;
    var part = null, data = { cut: 0, secs: 0, price: null, qty: 50 };
    var el = { cut: $('#hCut'), time: $('#hTime'), price: $('#hPrice'), qty: $('#hQty'), file: $('#hFile'), mat: $('#hMat') };

    function pr(X, Y, Z) { var xr = X * CA - Y * SA, yr = X * SA + Y * CA; return [cx + xr * s, cy + yr * s * K - (Z || 0) * s]; }
    function corners(z) { var w = SH.w / 2, d = SH.d / 2; return [pr(-w, -d, z), pr(w, -d, z), pr(w, d, z), pr(-w, d, z)]; }
    function poly(c, pts) { c.beginPath(); for (var i = 0; i < pts.length; i++) c[i ? 'lineTo' : 'moveTo'](pts[i][0], pts[i][1]); c.closePath(); }
    function pathLoop(c, k, lp) {
      var o = CELL[k]; c.beginPath();
      for (var i = 0; i < lp.pts.length; i++) { var p = pr(o[0] + lp.pts[i][0], o[1] + lp.pts[i][1], 0); c[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }
    }
    function pointAt(lp, d) {
      var cum = lp.cum, lo = 0, hi = cum.length - 1;
      if (d <= 0) return { x: lp.pts[0][0], y: lp.pts[0][1], idx: 0 };
      if (d >= lp.len) return { x: lp.pts[hi][0], y: lp.pts[hi][1], idx: hi - 1 };
      while (lo < hi - 1) { var m = (lo + hi) >> 1; if (cum[m] <= d) lo = m; else hi = m; }
      var f = (d - cum[lo]) / ((cum[hi] - cum[lo]) || 1), a = lp.pts[lo], b = lp.pts[hi];
      return { x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f, idx: lo };
    }
    function range(c, k, lp, d0, d1) {
      var o = CELL[k], a = pointAt(lp, d0), b = pointAt(lp, d1), p = pr(o[0] + a.x, o[1] + a.y, 0);
      c.beginPath(); c.moveTo(p[0], p[1]);
      for (var i = a.idx + 1; i <= b.idx; i++) { p = pr(o[0] + lp.pts[i][0], o[1] + lp.pts[i][1], 0); c.lineTo(p[0], p[1]); }
      p = pr(o[0] + b.x, o[1] + b.y, 0); c.lineTo(p[0], p[1]);
    }
    function kerf(c, k, lp, d0, d1) {
      range(c, k, lp, d0, d1); c.strokeStyle = 'rgba(8,18,25,.92)'; c.lineWidth = Math.max(1.3, 1.9 * s); c.stroke();
      c.save(); c.translate(0, 1.1); range(c, k, lp, d0, d1); c.strokeStyle = 'rgba(255,255,255,.38)'; c.lineWidth = 0.8; c.stroke(); c.restore();
    }
    function hot(c, k, lp, d) {
      var n = 9, from = Math.max(0, d - HOT);
      if (d - from < 0.5) return;
      c.save(); c.shadowColor = 'rgba(255,150,40,.9)'; c.shadowBlur = 12;
      for (var i = 0; i < n; i++) {
        var t0 = i / n, t1 = (i + 1) / n, a = from + (d - from) * t0, b = from + (d - from) * t1 + 0.4;
        var r = 255, g = Math.round(70 + 175 * t1 * t1), bl = Math.round(20 + 190 * t1 * t1 * t1);
        range(c, k, lp, a, Math.min(d, b));
        c.strokeStyle = 'rgba(' + r + ',' + g + ',' + bl + ',' + (0.15 + 0.85 * t1) + ')'; c.lineWidth = Math.max(1.6, (1.6 + 2.2 * t1) * s); c.stroke();
      }
      c.restore();
    }

    /* Rošt rezacieho stola: lamely so zubami, na ktorých tabuľa leží. */
    function slats(c, zt, k) {
      var y0 = -SH.d / 2 - 58, y1 = SH.d / 2 + 84, zb = zt - 24, x, y, i, p;
      function teeth() {
        c.beginPath();
        for (y = y0, i = 0; y <= y1; y += 9, i++) { p = pr(x, y, zt - (i % 2 ? 8 : 0)); c[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }
      }
      function fade(a) {
        var p0 = pr(x, y0, zt), p1 = pr(x, y1, zt), g = c.createLinearGradient(p0[0], p0[1], p1[0], p1[1]);
        g.addColorStop(0, 'rgba(132,158,175,0)'); g.addColorStop(0.2, 'rgba(132,158,175,' + a + ')'); g.addColorStop(0.82, 'rgba(132,158,175,' + a + ')'); g.addColorStop(1, 'rgba(132,158,175,0)');
        return g;
      }
      c.lineJoin = 'round';
      for (x = -SH.w / 2 - 44; x < SH.w / 2 + 110; x += 58) {
        teeth(); p = pr(x, y1, zb); c.lineTo(p[0], p[1]); p = pr(x, y0, zb); c.lineTo(p[0], p[1]); c.closePath();
        c.fillStyle = fade(0.2 * k); c.fill();
        teeth(); c.strokeStyle = fade(0.5 * k); c.lineWidth = 1; c.stroke();
      }
    }
    /* Značenie z hute natlačené v rovine tabule: akosť a formát. */
    function stamp(c) {
      if (!data.mat) return;
      var txt = data.mat + '    ' + num(data.t, data.t % 1 ? 1 : 0) + ' × ' + (data.sheet || '1500 × 3000');
      c.save();
      c.setTransform(dpr * CA * s, dpr * SA * s * K, -dpr * SA * s, dpr * CA * s * K, dpr * cx, dpr * cy);
      c.font = '700 15px Onest, system-ui, sans-serif'; c.textBaseline = 'alphabetic';
      c.fillStyle = 'rgba(14,30,41,.5)';
      c.fillText(txt, -272, 178); c.fillText(txt, 30, -160);
      c.restore();
    }

    function paintStatic() {
      var c = bctx; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
      var g = c.createRadialGradient(W * 0.6, H * 0.25, 0, W * 0.6, H * 0.25, Math.max(W, H) * 0.8);
      g.addColorStop(0, 'rgba(130,170,198,.26)'); g.addColorStop(0.5, 'rgba(60,96,122,.10)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      var top = corners(0), bot = corners(-SH.t);
      c.save(); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 40; c.shadowOffsetY = 22 * s; c.fillStyle = 'rgba(0,0,0,.55)'; poly(c, corners(-SH.t - 2)); c.fill(); c.restore();
      slats(c, -SH.t - 1, 1);
      c.fillStyle = '#56646E'; poly(c, [top[3], top[2], bot[2], bot[3]]); c.fill();
      c.fillStyle = '#75838D'; poly(c, [top[2], top[1], bot[1], bot[2]]); c.fill();
      var lg = c.createLinearGradient(top[0][0], top[0][1], top[2][0], top[2][1]);
      lg.addColorStop(0, '#E2E8EC'); lg.addColorStop(0.42, '#B3BEC6'); lg.addColorStop(0.7, '#CAD3D9'); lg.addColorStop(1, '#93A0A9');
      c.fillStyle = lg; poly(c, top); c.fill();
      c.save(); poly(c, top); c.clip();
      var seed = 11; function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
      for (var i = 0; i < 260; i++) {
        var y = -SH.d / 2 + rnd() * SH.d, x0 = -SH.w / 2 + rnd() * SH.w * 0.7, x1 = Math.min(SH.w / 2, x0 + SH.w * (0.15 + rnd() * 0.6));
        var a = pr(x0, y, 0), b = pr(x1, y, 0);
        c.strokeStyle = rnd() > 0.5 ? 'rgba(255,255,255,' + (0.05 + rnd() * 0.17) + ')' : 'rgba(18,33,43,' + (0.03 + rnd() * 0.09) + ')';
        c.lineWidth = 0.5 + rnd() * 0.9; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke();
      }
      var hg = c.createLinearGradient(top[3][0], top[3][1], top[1][0], top[1][1]);
      hg.addColorStop(0, 'rgba(255,255,255,0)'); hg.addColorStop(0.46, 'rgba(255,255,255,.30)'); hg.addColorStop(0.6, 'rgba(255,255,255,.04)'); hg.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = hg; c.fillRect(0, 0, W, H);
      c.restore();
      c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 1; c.beginPath(); c.moveTo(top[3][0], top[3][1]); c.lineTo(top[2][0], top[2][1]); c.lineTo(top[1][0], top[1][1]); c.stroke();
      stamp(c);
      if (!part) return;
      c.lineJoin = 'round'; c.lineCap = 'round';
      var outer = part.order[part.order.length - 1];
      // jeden diel je už vybratý (diera so stenou hrúbky plechu, pod ňou vidno rošt), dva sú vyrezané a ležia v tabuli
      c.save(); pathLoop(c, 0, outer); c.clip(); c.fillStyle = '#74828C'; c.fillRect(0, 0, W, H);
      c.translate(0, SH.t * s); pathLoop(c, 0, outer); c.fillStyle = '#0A161D'; c.fill();
      pathLoop(c, 0, outer); c.clip(); slats(c, -1, 1.5); c.restore();
      pathLoop(c, 0, outer); c.strokeStyle = 'rgba(8,18,25,.7)'; c.lineWidth = 1; c.stroke();
      [1, 2].forEach(function (k) {
        pathLoop(c, k, outer); c.fillStyle = 'rgba(9,20,27,.10)'; c.fill();
        part.order.forEach(function (lp) { kerf(c, k, lp, 0, lp.len); });
      });
    }

    function timeline() {
      var v = part.total / Math.max(1, DUR - part.order.length * PIERCE), t = T, done = 0;
      for (var i = 0; i < part.order.length; i++) {
        if (t < PIERCE) return { i: i, d: 0, done: done, pierce: t / PIERCE };
        t -= PIERCE;
        var dt = part.order[i].len / v;
        if (t < dt) return { i: i, d: t * v, done: done + t * v, pierce: 1 };
        t -= dt; done += part.order[i].len;
      }
      return { i: part.order.length, d: 0, done: part.total, pierce: 1, end: t };
    }
    function emit(head, dt, rate) {
      var n = rate * 170 * dt + Math.random();
      for (var i = 0; i < n && sparks.length < 280; i++) {
        var up = Math.random() < 0.16, ang = up ? -(0.3 + Math.random() * 2.5) : (0.25 + Math.random() * 2.65), sp = (90 + Math.random() * 260) * (0.6 + s * 0.5), life = 0.22 + Math.random() * 0.5;
        sparks.push({ x: head[0], y: head[1], vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp * 0.75, life: life, max: life });
      }
    }
    function stepSparks(c, dt) {
      c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
      for (var i = sparks.length - 1; i >= 0; i--) {
        var p = sparks[i]; p.vy += 640 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
        if (p.life <= 0) { sparks.splice(i, 1); continue; }
        var r = p.life / p.max;
        c.strokeStyle = r > 0.62 ? 'rgba(255,244,205,' + Math.min(1, r * 1.5) + ')' : (r > 0.3 ? 'rgba(255,182,72,' + (r * 1.6) + ')' : 'rgba(255,104,36,' + (r * 2.2) + ')');
        c.lineWidth = 1 + r * 0.9;
        c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * 0.032, p.y - p.vy * 0.032); c.stroke();
      }
      c.restore();
    }
    function glow(c, h, k) {
      var r = (26 + 20 * s) * (0.5 + 0.5 * k);
      c.save(); c.globalCompositeOperation = 'lighter';
      var g = c.createRadialGradient(h[0], h[1], 0, h[0], h[1], r * 3.2);
      g.addColorStop(0, 'rgba(255,190,90,.34)'); g.addColorStop(1, 'rgba(255,150,40,0)'); c.fillStyle = g; c.fillRect(h[0] - r * 3.2, h[1] - r * 3.2, r * 6.4, r * 6.4);
      g = c.createRadialGradient(h[0], h[1], 0, h[0], h[1], r);
      g.addColorStop(0, 'rgba(255,248,224,1)'); g.addColorStop(0.22, 'rgba(255,214,130,.85)'); g.addColorStop(0.55, 'rgba(255,140,40,.3)'); g.addColorStop(1, 'rgba(255,120,30,0)');
      c.fillStyle = g; c.fillRect(h[0] - r, h[1] - r, r * 2, r * 2);
      c.restore();
    }
    function nozzle(c, h) {
      var x = h[0], y = h[1], u = Math.max(0.7, s), y1 = y - 11 * u, y2 = y - 42 * u, y3 = y - 100 * u, r1 = 3.6 * u, r2 = 16 * u;
      c.strokeStyle = 'rgba(255,238,196,.95)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y1); c.stroke();
      var g2 = c.createLinearGradient(0, y3 - 120 * u, 0, y3); g2.addColorStop(0, 'rgba(22,34,43,0)'); g2.addColorStop(1, '#22313C');
      c.fillStyle = g2; c.fillRect(x - r2 * 0.6, y3 - 120 * u, r2 * 1.2, 120 * u);
      var g = c.createLinearGradient(x - r2, 0, x + r2, 0);
      g.addColorStop(0, '#18242D'); g.addColorStop(0.32, '#5B6B77'); g.addColorStop(0.58, '#2C3B46'); g.addColorStop(1, '#101A21');
      c.fillStyle = g; c.beginPath(); c.moveTo(x - r1, y1); c.lineTo(x + r1, y1); c.lineTo(x + r2, y2); c.lineTo(x + r2, y3); c.lineTo(x - r2, y3); c.lineTo(x - r2, y2); c.closePath(); c.fill();
      c.fillStyle = '#F2B544'; c.fillRect(x - r2, y2 - 6 * u, r2 * 2, 3.4 * u);
      c.fillStyle = '#3A4A55'; c.beginPath(); c.ellipse(x, y3, r2, r2 * 0.34, 0, 0, Math.PI * 2); c.fill();
    }
    function hud(tl, finished) {
      var f = part.total ? tl.done / part.total : 0;
      if (el.cut) el.cut.textContent = num(data.cut * f) + ' mm';
      var sec = Math.round(data.secs * f);
      if (el.time) el.time.textContent = Math.floor(sec / 60) + ':' + (sec % 60 < 10 ? '0' : '') + (sec % 60);
      box.classList.toggle('priced', f > 0.55 && data.price != null);
      box.classList.toggle('done', !!finished);
    }
    function draw(dt) {
      var c = ctx; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); c.drawImage(bg, 0, 0); c.setTransform(dpr, 0, 0, dpr, 0, 0);
      var tl = timeline(), o = CELL[ACT], head = null, n = part.order.length;
      c.lineJoin = 'round'; c.lineCap = 'round';
      for (var i = 0; i < n; i++) {
        var lp = part.order[i];
        if (i < tl.i) kerf(c, ACT, lp, 0, lp.len);
        else if (i === tl.i) {
          if (tl.d > 0) { kerf(c, ACT, lp, 0, tl.d); hot(c, ACT, lp, tl.d); }
          var pt = pointAt(lp, tl.d); head = pr(o[0] + pt.x, o[1] + pt.y, 0);
        }
      }
      var finished = tl.i >= n;
      if (finished) { pathLoop(c, ACT, part.order[n - 1]); c.fillStyle = 'rgba(9,20,27,' + Math.min(0.12, (tl.end || 0) * 0.3) + ')'; c.fill(); }
      if (head && dt > 0 && tl.pierce > 0.35) emit(head, dt, tl.pierce < 1 ? 0.45 : 1);
      if (head) glow(c, head, tl.pierce);
      stepSparks(c, dt);
      if (head) nozzle(c, head);
      hud(tl, finished);
      if (finished && tl.end > HOLD) T = 0;
    }
    function frame(now) {
      raf = 0;
      if (!visible || !part || document.hidden) return;
      var dt = Math.min(0.05, Math.max(0, (now - prev) / 1000)); prev = now; T += dt;
      draw(dt);
      raf = requestAnimationFrame(frame);
    }
    function wake() {
      if (!part || !W) return;
      if (REDUCED) { T = DUR + 1; draw(0); return; }
      if (!raf && visible) { prev = performance.now(); raf = requestAnimationFrame(frame); }
    }
    function fit() {
      var r = box.getBoundingClientRect(); W = Math.max(10, r.width); H = Math.max(10, r.height); dpr = Math.min(2, window.devicePixelRatio || 1);
      [cv, bg].forEach(function (x) { x.width = Math.round(W * dpr); x.height = Math.round(H * dpr); });
      s = 1; cx = 0; cy = 0;
      var c = corners(0), xs = c.map(function (p) { return p[0]; }), ys = c.map(function (p) { return p[1]; });
      var bw = Math.max.apply(null, xs) - Math.min.apply(null, xs), bh = Math.max.apply(null, ys) - Math.min.apply(null, ys), narrow = W < 560;
      s = Math.min(W * (narrow ? 1.02 : 0.9) / bw, H * 0.74 / bh);
      cx = W * (narrow ? 0.5 : 0.55); cy = H * (narrow ? 0.6 : 0.58);
      paintStatic();
      if (part) { if (REDUCED) { T = DUR + 1; draw(0); } else if (!raf) draw(0); }
    }
    function setPart(info) {
      var bw = info.bbox[2], bh = info.bbox[3], f = Math.min(240 / bw, 140 / bh), ox = (240 - bw * f) / 2, oy = (140 - bh * f) / 2;
      var loops = info.loops.map(function (lp) {
        var step = lp.pts.length > 150 ? Math.ceil(lp.pts.length / 110) : 1, pts = [];
        for (var i = 0; i < lp.pts.length; i += step) pts.push([ox + lp.pts[i][0] * f, oy + (bh - lp.pts[i][1]) * f]);
        pts.push([pts[0][0], pts[0][1]]);
        var cum = [0];
        for (var j = 1; j < pts.length; j++) cum.push(cum[j - 1] + Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]));
        return { pts: pts, cum: cum, len: cum[cum.length - 1], outer: !!lp.outer };
      });
      var order = loops.filter(function (l) { return !l.outer; }).concat(loops.filter(function (l) { return l.outer; }));
      part = { order: order, total: order.reduce(function (a, l) { return a + l.len; }, 0) };
      T = 0; sparks = []; box.classList.remove('done', 'priced');
      if (W) { paintStatic(); wake(); }
    }
    function setData(d) {
      var re = d.mat !== data.mat || d.t !== data.t || d.sheet !== data.sheet;
      data = d;
      if (el.price) el.price.textContent = d.price != null ? eur(d.price, 2) : '–';
      if (el.qty) el.qty.textContent = num(d.qty);
      if (el.file) el.file.textContent = d.name;
      if (el.mat) el.mat.textContent = d.mat + ', ' + num(d.t, d.t % 1 ? 1 : 0) + ' mm';
      if (re && W) { paintStatic(); if (part && !raf && !REDUCED) draw(0); }
      if (REDUCED && part && W) { T = DUR + 1; draw(0); }
    }

    fit();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () {      // značenie na tabuli až s načítaným písmom
      if (W && data.mat) { paintStatic(); if (part && (!raf || REDUCED)) { if (REDUCED) T = DUR + 1; draw(0); } }
    });
    if ('ResizeObserver' in window) new ResizeObserver(function () { fit(); }).observe(box); else window.addEventListener('resize', fit);
    if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { visible = en[0].isIntersecting; wake(); }, { threshold: 0.05 }).observe(box);
    else { visible = true; }
    document.addEventListener('visibilitychange', wake);
    return { setPart: setPart, setData: setData };
  }

  /* ------------------------------------------------------------------ ukážková knižnica výroby
     Tabuľky sa skladajú z tých istých čísel, s ktorými počíta ukážka (Calc.DEMO_RATES), takže sa nemôžu rozísť. */
  var LIB = null;
  function library() {
    var box = $('#lib');
    if (!box || !window.Calc) return null;
    var R = window.Calc.DEMO_RATES, G = I.mats;
    function mk(tag, text, cls) { var n = document.createElement(tag); if (text != null) n.textContent = text; if (cls) n.className = cls; return n; }
    function table(caption, head, rows) {
      var t = mk('table'), cap = mk('caption', caption), th = mk('thead'), hr = mk('tr'), tb = mk('tbody');
      head.forEach(function (h, i) { var c = mk('th', h, i ? 'n' : ''); c.scope = 'col'; hr.appendChild(c); });
      th.appendChild(hr); t.appendChild(cap); t.appendChild(th);
      rows.forEach(function (r) {
        var tr = mk('tr');
        r.cells.forEach(function (c, i) { tr.appendChild(mk('td', c, i ? 'n' : '')); });
        if (r.key) tr.dataset.key = r.key;
        if (r.data) for (var k in r.data) tr.dataset[k] = r.data[k];
        tb.appendChild(tr);
      });
      t.appendChild(tb); box.appendChild(t);
      return t;
    }
    function span(a, b) {
      var hi = num(b, b % 1 ? 1 : 0);
      return Math.abs(a - Math.floor(a) - 0.01) < 0.001 ? I.over(num(Math.floor(a)), hi) : I.range(num(a, a % 1 ? 1 : 0), hi);
    }
    var L = R.laser, B = R.bending, Th = R.threading, C = R.coating, S = R.sheet;
    table(I.cap1, I.head1, L.speed.map(function (r) {
      return { cells: [G[r[0]] || r[0], span(r[1], r[2]), num(r[3]) + ' mm/min', num(L.pierce_s[r[0]], L.pierce_s[r[0]] % 1 ? 1 : 0) + ' s'], data: { g: r[0], a: r[1], b: r[2] } };
    }));
    table(I.cap2, I.head2, [
      { key: 'laser', cells: [I.ops[0], eur(L.rate) + '/h', num(L.setup_min) + ' min', I.byTable] },
      { key: 'bend', cells: [I.ops[1], eur(B.rate) + '/h', num(B.setup_min) + ' min', num(B.per_bend_s) + I.perBend] },
      { key: 'thread', cells: [I.ops[2], eur(Th.rate) + '/h', num(Th.setup_min) + ' min', num(Th.per_piece_s) + I.perPiece] },
      { key: 'coat', cells: [I.ops[3], eur(C.per_m2) + '/m²', I.noSetup, I.atLeast(eur(C.min_charge))] }
    ]);
    var lo = R.materials.reduce(function (a, m) { return m.price < a.price ? m : a; }), hi = R.materials.reduce(function (a, m) { return m.price > a.price ? m : a; });
    box.appendChild(mk('p', I.foot(num(S.x), num(S.y), num(S.margin), num(S.gap), eur(lo.price, 2), lo.id, eur(hi.price, 2), hi.id, num(R.overhead_pct), num(R.markup_pct), eur(R.rounding, 2)), 'lib-foot'));
    box.appendChild(mk('p', I.key, 'lib-key'));
    return {
      mark: function (group, t, bends, coat) {
        $$('tr', box).forEach(function (tr) {
          var d = tr.dataset, on = false;
          if (d.g) on = d.g === group && t >= Number(d.a) && t <= Number(d.b);
          else if (d.key) on = d.key === 'laser' || (d.key === 'bend' && bends) || (d.key === 'coat' && coat);
          tr.classList.toggle('use', on);
        });
      }
    };
  }

  /* ------------------------------------------------------------------ živá ukážka */
  function stage() {
    var st = $('#stage');
    if (!st || !window.DXF || !window.Calc) return;
    var R = window.Calc.DEMO_RATES;
    var el = {
      part: $('#part'), sheet: $('#sheet'), sheetTxt: $('#sheetTxt'), steps: $('#steps'), split: $('#split'), legend: $('#legend'),
      mat: $('#iMat'), thk: $('#iThk'), qty: $('#iQty'), coat: $('#iCoat'), bend: $('#iBend'), coatTxt: $('#coatTxt'),
      dim: $('#vDim'), cut: $('#vCut'), pierce: $('#vPierce'), mass: $('#vMass'), time: $('#vTime'),
      clock: $('#cutClock'), cutInfo: $('#cutInfo'), cutBtn: $('#cutBtn'), cutLbl: $('#cutLbl'),
      err: $('#drawErr'), dfm: $('#dfm'), mail: $('#mail'), mailOwn: $('#mailOwn'),
      fileName: $('#fileName'), fileNote: $('#fileNote'), file: $('#dxfFile'), drop: $('#drop')
    };
    var S = { info: null, sample: true, res: null, sel: 0, raf: 0, timers: [], cutPaths: [], secs: 0, played: false, notes: [] };

    R.materials.forEach(function (m) {
      var o = document.createElement('option'); o.value = m.id; o.textContent = m.id; el.mat.appendChild(o);
    });
    el.mat.value = 'S235JR';

    function chip(id, text, mailed) {
      var e = $('#' + id); if (!e) return;
      e.textContent = text; e.classList.toggle('mailed', !!mailed);
    }
    function chips(fromMail) {
      ['sMat', 'sThk', 'sQty', 'sCoat'].forEach(function (id) { chip(id, fromMail ? I.chipMail : I.chipSet, fromMail); });
    }

    /* --- výkres dielu ------------------------------------------------- */
    function loopPath(lp, s, bh) {
      var d = '';
      for (var i = 0; i < lp.pts.length; i++) d += (i ? 'L' : 'M') + r2(lp.pts[i][0] * s) + ' ' + r2((bh - lp.pts[i][1]) * s);
      return d + 'Z';
    }
    /* Kruhové otvory: obrys, ktorého body ležia na kružnici. Vracia stredy a polomery v mm. */
    function rounds(info) {
      var out = [];
      info.loops.forEach(function (lp) {
        if (lp.outer) return;
        var p = lp.pts, n = p.length, i, cx = 0, cy = 0, r = 0, dev = 0;
        if (n > 3 && Math.abs(p[n - 1][0] - p[0][0]) < 1e-6 && Math.abs(p[n - 1][1] - p[0][1]) < 1e-6) n--;
        if (n < 8) return;
        for (i = 0; i < n; i++) { cx += p[i][0]; cy += p[i][1]; }
        cx /= n; cy /= n;
        for (i = 0; i < n; i++) r += Math.hypot(p[i][0] - cx, p[i][1] - cy);
        r /= n;
        for (i = 0; i < n; i++) dev = Math.max(dev, Math.abs(Math.hypot(p[i][0] - cx, p[i][1] - cy) - r));
        if (r > 0.2 && dev <= Math.max(0.02, r * 0.01)) out.push({ x: cx, y: cy, r: r });
      });
      return out;
    }
    function holeGroups(list) {
      var m = {};
      list.forEach(function (c) { var k = String(Math.round(c.r * 20) / 10); (m[k] = m[k] || []).push(c); });
      return Object.keys(m).map(function (k) {
        var a = m[k].slice().sort(function (p, q) { return (q.x - p.x) || (q.y - p.y); }), d = Number(k);
        return { d: d, n: a.length, c: a[0], label: (a.length > 1 ? a.length + '× ' : '') + '⌀' + num(d, d % 1 ? 1 : 0) };
      }).sort(function (a, b) { return a.d - b.d; });
    }

    function drawPart() {
      var info = S.info, bw = info.bbox[2], bh = info.bbox[3];
      // výkres sa kreslí v skutočných pixeloch (1 jednotka = 1 px), aby kóty ostali čitateľné aj na telefóne
      var cw = Math.max(240, Math.min(620, (el.part.parentNode.clientWidth || 506) - 28)), L = 46, T = 40;
      var calls = cw < 400 ? [] : S.groups.slice().sort(function (a, b) { return b.n - a.n; }).slice(0, 4), RM = calls.length ? 78 : 12;
      var s = Math.min((cw - L - RM) / bw, 262 / bh), W = bw * s, H = bh * s;
      var root = el.part;
      S.cw = cw;
      while (root.firstChild) root.removeChild(root.firstChild);
      root.setAttribute('viewBox', '0 0 ' + r2(W + L + RM) + ' ' + r2(H + T + 12));
      root.style.maxWidth = Math.ceil(W + L + RM) + 'px';
      var g = svg('g', { transform: 'translate(' + L + ' ' + T + ')' }, root);
      var order = info.loops.slice(1).concat([info.loops[0]]);      // najprv vnútorné obrysy, vonkajší nakoniec
      var all = info.loops.map(function (lp) { return loopPath(lp, s, bh); });
      svg('path', { 'class': 'p-fill', 'fill-rule': 'evenodd', d: all.join('') }, g);
      info.loops.forEach(function (lp, i) { svg('path', { 'class': 'p-line', d: all[i] }, g); });

      // kóty
      var dim = svg('g', { 'class': 'dim' }, g);
      svg('path', { d: 'M0 -6V-26M' + r2(W) + ' -6V-26M0 -19H' + r2(W) }, dim);
      svg('path', { 'class': 'arr', d: 'M0 -19l8 -3v6zM' + r2(W) + ' -19l-8 -3v6z' }, dim);
      svg('text', { x: r2(W / 2), y: -25 }, dim).textContent = num(bw, bw % 1 ? 1 : 0);
      svg('path', { d: 'M-6 0H-26M-6 ' + r2(H) + 'H-26M-19 0V' + r2(H) }, dim);
      svg('path', { 'class': 'arr', d: 'M-19 0l-3 8h6zM-19 ' + r2(H) + 'l-3 -8h6z' }, dim);
      svg('text', { x: -25, y: r2(H / 2), transform: 'rotate(-90 -25 ' + r2(H / 2) + ')' }, dim).textContent = num(bh, bh % 1 ? 1 : 0);

      // ohybové čiary z vrstvy ohybov
      if (info.bendLines && info.bendLines.length) {
        var bd = '';
        info.bendLines.forEach(function (ln) {
          for (var i = 0; i < ln.length; i++) bd += (i ? 'L' : 'M') + r2(ln[i][0] * s) + ' ' + r2((bh - ln[i][1]) * s);
        });
        svg('path', { 'class': 'p-bend', d: bd }, g);
      }

      // osi kruhových otvorov a odkazy s priemerom, ako na výkrese
      if (S.rounds.length) {
        var ad = '';
        S.rounds.forEach(function (c) {
          var X = c.x * s, Y = (bh - c.y) * s, e = c.r * s + 5;
          ad += 'M' + r2(X - e) + ' ' + r2(Y) + 'H' + r2(X + e) + 'M' + r2(X) + ' ' + r2(Y - e) + 'V' + r2(Y + e);
        });
        svg('path', { 'class': 'p-axis', d: ad }, g);
        var call = svg('g', { 'class': 'dim call' }, g), prevY = -1e9;
        calls.map(function (gr) { return { gr: gr, X: gr.c.x * s, Y: (bh - gr.c.y) * s, R: gr.c.r * s }; })
          .sort(function (a, b) { return a.Y - b.Y; })
          .forEach(function (o) {
            var ly = Math.max(14, Math.min(H - 2, o.Y - 14));
            if (ly < prevY + 21) ly = prevY + 21;
            prevY = ly;
            var ax = W + 14, dx = ax - o.X, dy = ly - o.Y, len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len;
            var sx = o.X + ux * o.R, sy = o.Y + uy * o.R, nx = -uy, ny = ux;
            var t = svg('text', { x: r2(ax + 3), y: r2(ly - 4) }, call), tw = 0;
            t.textContent = o.gr.label;
            try { tw = t.getComputedTextLength(); } catch (e) {}
            if (!tw) tw = o.gr.label.length * 7.4;
            svg('path', { d: 'M' + r2(sx) + ' ' + r2(sy) + 'L' + r2(ax) + ' ' + r2(ly) + 'H' + r2(ax + 6 + tw) }, call);
            svg('path', { 'class': 'arr', d: 'M' + r2(sx) + ' ' + r2(sy) + 'L' + r2(sx + ux * 8 + nx * 2.6) + ' ' + r2(sy + uy * 8 + ny * 2.6) + 'L' + r2(sx + ux * 8 - nx * 2.6) + ' ' + r2(sy + uy * 8 - ny * 2.6) + 'Z' }, call);
          });
      }

      // dráha rezu
      var starts = order.map(function (lp) { return [lp.pts[0][0] * s, (bh - lp.pts[0][1]) * s]; });
      S.move = svg('polyline', { 'class': 'p-move', points: starts.map(function (p) { return r2(p[0]) + ',' + r2(p[1]); }).join(' ') }, g);
      S.cutPaths = order.map(function (lp) {
        var p = svg('path', { 'class': 'p-cut', d: loopPath(lp, s, bh), pathLength: 1, 'stroke-dasharray': '1 1', 'stroke-dashoffset': 1 }, g);
        return { node: p, len: lp.len };
      });
      S.pierces = starts.map(function (p) { return svg('circle', { 'class': 'p-pierce', cx: r2(p[0]), cy: r2(p[1]), r: 3.4 }, g); });
      S.head = svg('circle', { 'class': 'p-head', r: 4.6 }, g);
    }

    /* --- animácia rezu ------------------------------------------------ */
    function clock(sec) {
      var m = Math.floor(sec / 60), s = sec - m * 60;
      el.clock.textContent = m + ':' + (s < 10 ? '0' : '') + num(Math.floor(s * 10) / 10, 1);
    }
    function resetCut() {
      cancelAnimationFrame(S.raf); S.raf = 0;
      S.cutPaths.forEach(function (c) { c.node.setAttribute('stroke-dashoffset', 1); });
      S.pierces.forEach(function (p) { p.classList.remove('on'); });
      if (S.head) S.head.classList.remove('on');
      if (S.move) S.move.style.opacity = 0;
      el.cutBtn.classList.remove('run');
      el.cutLbl.textContent = S.played ? I.cutAgain : I.cutStart;
    }
    function playCut() {
      if (!S.info || !S.secs) return;
      resetCut();
      S.played = true;
      if (REDUCED) { clock(S.secs); el.cutLbl.textContent = I.cutAgain; return; }
      var pierceS = S.pierceS, total = S.secs, D = Math.max(3200, Math.min(7000, 1600 + S.cutPaths.length * 520));
      var segs = [], t = 0;
      S.cutPaths.forEach(function (c, i) {
        segs.push({ i: i, kind: 'p', a: t, b: t + pierceS }); t += pierceS;
        var d = c.len / S.speed * 60; segs.push({ i: i, kind: 'c', a: t, b: t + d }); t += d;
      });
      var scale = total / t, t0 = null, token = (S.token = (S.token || 0) + 1);
      el.cutBtn.classList.add('run'); el.cutLbl.textContent = I.cutRun;
      S.move.style.opacity = .7; S.head.classList.add('on');
      function frame(now) {
        if (t0 === null) t0 = now;
        var k = Math.min(1, (now - t0) / D), cur = k * t;
        for (var j = 0; j < segs.length; j++) {
          var sg = segs[j], c = S.cutPaths[sg.i];
          if (cur >= sg.b) { if (sg.kind === 'c') c.node.setAttribute('stroke-dashoffset', 0); else S.pierces[sg.i].classList.add('on'); continue; }
          if (cur < sg.a) break;
          var f = (cur - sg.a) / (sg.b - sg.a), L = c.node.getTotalLength();
          if (sg.kind === 'p') { S.pierces[sg.i].classList.add('on'); f = 0; }
          else c.node.setAttribute('stroke-dashoffset', r2(1 - f) < 0 ? 0 : (1 - f));
          var pt = c.node.getPointAtLength(f * L);
          S.head.setAttribute('cx', r2(pt.x)); S.head.setAttribute('cy', r2(pt.y));
          break;
        }
        clock(cur * scale);
        if (k < 1) { S.raf = requestAnimationFrame(frame); return; }
        clock(total);
        S.head.classList.remove('on');
        el.cutBtn.classList.remove('run'); el.cutLbl.textContent = I.cutAgain;
        S.raf = 0;
        S.timers.push(setTimeout(function () { if (S.token === token && !S.raf) { resetCut(); clock(total); } }, 1400));
      }
      S.raf = requestAnimationFrame(frame);
    }

    /* --- tabuľa -------------------------------------------------------- */
    function drawSheet(part, q) {
      var info = S.info, n = part.nesting, sh = n.sheet, root = el.sheet;
      while (root.firstChild) root.removeChild(root.firstChild);
      root.setAttribute('viewBox', '-4 -4 ' + (sh.x + 8) + ' ' + (sh.y + 8));
      svg('rect', { 'class': 's-sheet', x: 0, y: 0, width: sh.x, height: sh.y }, root);
      if (!n.perSheet) { el.sheetTxt.textContent = I.noFit(sh.x, sh.y); return; }
      var bw = info.bbox[2], bh = info.bbox[3], natLong = bw >= bh, longX = !n.rotated, rot = natLong !== longX;
      var a = longX ? part.L : part.W, b = longX ? part.W : part.L;
      var cols = Math.floor((sh.x - 2 * sh.margin + sh.gap) / (a + sh.gap)), rows = Math.floor((sh.y - 2 * sh.margin + sh.gap) / (b + sh.gap));
      var defs = svg('defs', {}, root), sym = svg('g', { id: 'pSym' }, defs), d = '';
      info.loops.forEach(function (lp) {
        for (var i = 0; i < lp.pts.length; i += (lp.pts.length > 120 ? 3 : 1)) d += (i ? 'L' : 'M') + Math.round(lp.pts[i][0] * 10) / 10 + ' ' + Math.round((bh - lp.pts[i][1]) * 10) / 10;
        d += 'Z';
      });
      svg('path', { 'fill-rule': 'evenodd', d: d }, sym);
      var cap = 600, drawn = 0, job = Math.min(q, n.perSheet);
      for (var r = 0; r < rows && drawn < cap; r++) for (var c = 0; c < cols && drawn < cap; c++) {
        var x = sh.margin + c * (a + sh.gap), y = sh.margin + r * (b + sh.gap);
        svg('use', { href: '#pSym', 'class': 's-part' + (drawn < job ? ' job' : ''), transform: rot ? 'translate(' + r2(x + a) + ' ' + r2(y) + ') rotate(90)' : 'translate(' + r2(x) + ' ' + r2(y) + ')' }, root);
        drawn++;
      }
      var sheets = Math.ceil(q / n.perSheet);
      el.sheetTxt.innerHTML = '';
      var b1 = document.createElement('b'); b1.textContent = num(n.perSheet) + ' ' + I.pcs;
      el.sheetTxt.appendChild(b1);
      el.sheetTxt.appendChild(document.createTextNode(I.sheetTxt(num(sh.x), num(sh.y), num(n.utilization * 100))));
      el.sheetTxt.appendChild(document.createElement('i'));
      el.sheetTxt.appendChild(document.createTextNode(I.job(num(q), num(sheets))));
    }

    /* --- cena ---------------------------------------------------------- */
    var GROUPS = ['Materiál', 'Výroba', 'Povrch', 'Ostatné'];
    function drawPrice() {
      var res = S.res.results, sel = Math.min(S.sel, res.length - 1);
      S.sel = sel;
      el.steps.innerHTML = '';
      res.forEach(function (r, i) {
        var b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-pressed', i === sel ? 'true' : 'false');
        var s1 = document.createElement('small'); s1.textContent = I.stepAt(num(r.quantity));
        var s2 = document.createElement('b'); s2.textContent = eur(r.price, 2);
        var s3 = document.createElement('span'); s3.textContent = I.total + eur(r.price * r.quantity, 2);
        b.appendChild(s1); b.appendChild(s2); b.appendChild(s3);
        b.addEventListener('click', function () { S.sel = i; drawPrice(); drawSheet(S.res.part, r.quantity); track('demo_quantity', { q: r.quantity }); });
        el.steps.appendChild(b);
      });
      var r = res[sel], sums = GROUPS.map(function (g) { return r.lines.filter(function (l) { return l.group === g; }).reduce(function (s, l) { return s + l.perBatch; }, 0) / r.quantity; });
      var parts = GROUPS.map(function (g, i) { return { name: I.groups[g], v: sums[i], cls: 'g' + i }; });
      parts.push({ name: I.margin, v: Math.max(0, r.price - r.costPiece), cls: 'g4' });
      var tot = parts.reduce(function (s, p) { return s + p.v; }, 0);
      el.split.innerHTML = ''; el.legend.innerHTML = '';
      parts.forEach(function (p) {
        if (p.v <= 0.0005) return;
        var seg = document.createElement('i'); seg.className = p.cls; seg.style.width = (p.v / tot * 100) + '%'; el.split.appendChild(seg);
        var li = document.createElement('li'); li.className = p.cls;
        var a = document.createElement('span'); a.textContent = p.name;
        var b = document.createElement('b'); b.textContent = eur(p.v, 2);
        li.appendChild(a); li.appendChild(b); el.legend.appendChild(li);
      });
      drawTrace(r);
    }

    /* --- výpočet riadok po riadku: tie isté riadky a vzorce, z ktorých vznikla cena ---- */
    var GCLS = { 'Materiál': 'g0', 'Výroba': 'g1', 'Povrch': 'g2', 'Ostatné': 'g3' };
    function nice(t) {
      if (LANG !== 'sk') return tc(t);
      return String(t).replace(/\s—\s/g, ': ').replace(/^Ohýbanie/, 'Ohraňovanie').replace(/(\d+) ohybov/, function (m, n) { return n + ' ' + plural(Number(n), 'ohyb', 'ohyby', 'ohybov'); });
    }
    function drawTrace(r) {
      var list = $('#trace'), sum = $('#traceSum'), q = $('#traceQ');
      if (!list || !sum) return;
      list.innerHTML = ''; sum.innerHTML = '';
      if (q) q.textContent = I.batch(num(r.quantity));
      r.lines.forEach(function (l) {
        var li = document.createElement('li'); li.className = GCLS[l.group] || 'g3';
        var a = document.createElement('span'), n = document.createElement('b'), f = document.createElement('small'), v = document.createElement('b');
        n.textContent = nice(l.label); f.textContent = nice(l.formula); v.textContent = eur(l.perBatch, 2);
        a.appendChild(n); a.appendChild(f); li.appendChild(a); li.appendChild(v); list.appendChild(li);
      });
      [[I.sumBatch(num(r.quantity)), eur(r.costBatch, 2)],
       [I.sumPiece, eur(r.costPiece, 2)],
       [I.sumPrice(num(R.markup_pct), eur(R.rounding, 2)), eur(r.price, 2)]].forEach(function (x) {
        var d = document.createElement('p'), a = document.createElement('span'), b = document.createElement('b');
        a.textContent = x[0]; b.textContent = x[1]; d.appendChild(a); d.appendChild(b); sum.appendChild(d);
      });
    }

    /* --- prepočet ------------------------------------------------------ */
    function fail(list) {
      el.err.hidden = false; el.err.textContent = list.map(tc).join(' ');
      ['mass', 'time'].forEach(function (k) { el[k].textContent = '–'; });
      tb('tbMass', '–');
      ['trace', 'traceSum'].forEach(function (id) { var n = $('#' + id); if (n) n.innerHTML = ''; });
      el.steps.innerHTML = ''; el.split.innerHTML = ''; el.legend.innerHTML = ''; el.dfm.innerHTML = '';
      el.sheetTxt.textContent = ''; while (el.sheet.firstChild) el.sheet.removeChild(el.sheet.firstChild);
      S.secs = 0; el.cutInfo.textContent = ''; clock(0);
    }
    function compute() {
      var info = S.info; if (!info) return;
      var item = { material: el.mat.value, thickness: el.thk.value, length: info.length, width: info.width, area: info.area,
                   cut_length: info.cut_length, pierces: info.pierces, bends: el.bend.value, coating: el.coat.checked };
      var q = window.Calc.parseQuantities(el.qty.value).slice(0, 4); if (!q.length) q = [1];
      el.dim.textContent = num(info.length, info.length % 1 ? 1 : 0) + ' × ' + num(info.width, info.width % 1 ? 1 : 0) + ' mm';
      el.cut.textContent = num(info.cut_length) + ' mm';
      el.pierce.textContent = num(info.pierces);
      el.coatTxt.textContent = el.coat.checked ? (S.sample ? 'RAL 9005' : I.yes) : I.no;
      var sw = $('#coatSw'); if (sw) sw.hidden = !(el.coat.checked && S.sample);
      tb('tbMat', el.mat.value); tb('tbThk', num(Number(String(el.thk.value).replace(',', '.')) || 0, 1).replace(/,0$/, '') + ' mm');
      var res = window.Calc.calcItem(item, q, R, { useNesting: true });
      if (res.errors.length) { fail(res.errors); return; }
      el.err.hidden = true;
      S.res = res;
      var p = res.part, pierceS = R.laser.pierce_s[p.mat.group], lm = p.cut / p.speed + p.pierces * pierceS / 60;
      S.secs = lm * 60; S.speed = p.speed; S.pierceS = pierceS;
      el.mass.textContent = num(p.mass, 2) + ' kg';
      tb('tbMass', num(p.mass, 2) + ' kg');
      if (LIB) LIB.mark(p.mat.group, p.t, p.bends > 0, !!item.coating);
      el.time.textContent = num(lm, 2) + ' min';
      el.cutInfo.textContent = I.cutInfo(num(p.cut), num(p.speed), p.pierces);
      if (!S.raf) clock(S.played ? S.secs : 0);
      el.dfm.innerHTML = '';
      S.notes.concat(window.Calc.dfm(item, p, info, R).map(function (x) {
        return { ok: x.ok, text: tc(x.text) };
      })).forEach(function (x) {
        var li = document.createElement('li'); if (!x.ok) li.className = 'bad'; li.textContent = x.text; el.dfm.appendChild(li);
      });
      if (S.sel >= res.results.length) S.sel = 0;
      drawPrice();
      drawSheet(p, res.results[S.sel].quantity);
      if (SC) SC.setData({ cut: p.cut, secs: S.secs, price: res.results[0].price, qty: res.results[0].quantity, name: el.fileName.textContent, mat: p.mat.id, t: p.t,
                           sheet: p.nesting.sheet.y + ' × ' + p.nesting.sheet.x });
    }
    function tb(id, text) { var n = $('#' + id); if (n) n.textContent = text; }

    /* --- načítanie výkresu --------------------------------------------- */
    function load(text, name, sample) {
      var info;
      try { info = window.DXF.analyze(text); } catch (e) { info = { ok: false, error: I.errRead }; }
      if (!info || !info.ok) {
        el.err.hidden = false; el.err.textContent = tc((info && info.error) || I.errNoOutline);
        track('demo_dxf_error');
        return false;
      }
      S.info = info; S.sample = !!sample; S.sel = 0; S.played = false;
      S.rounds = rounds(info); S.groups = holeGroups(S.rounds);
      var other = Math.max(0, (info.holes || 0) - S.rounds.length), hl = S.groups.map(function (x) { return x.label; });
      if (other) hl.push(I.shaped(other));
      tb('tbName', String(name).replace(/\.dxf$/i, '')); tb('tbHoles', hl.length ? hl.join(', ') : I.none);
      S.notes = (info.warnings || []).map(function (w) { return { ok: true, text: tc(w) }; });
      if (info.multi) S.notes.unshift({ ok: true, text: I.multi(info.total) });
      el.bend.value = info.bends || 0;
      chip('sBend', 'DXF', false);
      el.fileName.textContent = name;
      el.fileNote.textContent = sample ? I.fromSample : I.own;
      el.mail.classList.toggle('own', !sample);
      el.mailOwn.hidden = !!sample;
      var hp = $('#qtyHelp'); if (hp) hp.textContent = sample ? I.helpSample : I.helpOwn;
      chips(!!sample);
      S.timers.forEach(clearTimeout); S.timers = [];
      cancelAnimationFrame(S.raf); S.raf = 0;
      if (SC) SC.setPart(info);
      drawPart(); compute();
      return true;
    }

    /* --- úvodné prehratie: zvýrazňovač v e-maile, potom rez -------------- */
    function intro() {
      S.timers.forEach(clearTimeout); S.timers = [];
      var marks = $$('mark', el.mail);
      marks.forEach(function (m) { m.classList.remove('on'); });
      $$('.row', st).forEach(function (r) { r.classList.remove('hot'); });
      resetCut(); clock(0);
      if (REDUCED) { marks.forEach(function (m) { m.classList.add('on'); }); S.played = true; clock(S.secs); return; }
      marks.forEach(function (m, i) {
        S.timers.push(setTimeout(function () {
          m.classList.add('on');
          var row = $('.row[data-t="' + m.dataset.k + '"]', st);
          if (row) { row.classList.add('hot'); S.timers.push(setTimeout(function () { row.classList.remove('hot'); }, 620)); }
        }, 350 + i * 430));
      });
      S.timers.push(setTimeout(playCut, 350 + marks.length * 430 + 350));
    }

    /* --- ovládanie ------------------------------------------------------ */
    function edited(id) { return function () { if (S.sample || id === 'sBend') chip(id, I.chipSet, false); compute(); }; }
    el.mat.addEventListener('change', edited('sMat'));
    el.thk.addEventListener('input', edited('sThk'));
    el.qty.addEventListener('input', edited('sQty'));
    el.coat.addEventListener('change', edited('sCoat'));
    el.bend.addEventListener('input', edited('sBend'));
    el.cutBtn.addEventListener('click', function () { playCut(); track('demo_cut_replay'); });
    $('#replay').addEventListener('click', function () { if (S.sample) intro(); else playCut(); track('demo_replay'); });
    if ('ResizeObserver' in window) new ResizeObserver(function () {      // iná šírka okna: výkres sa prekreslí v novej mierke
      if (!S.info) return;
      var cw = Math.max(240, Math.min(620, (el.part.parentNode.clientWidth || 506) - 28));
      if (Math.abs(cw - (S.cw || 0)) < 8) return;
      cancelAnimationFrame(S.raf); S.raf = 0; S.token = (S.token || 0) + 1;
      drawPart(); resetCut(); clock(S.played ? S.secs : 0);
    }).observe(el.drop);

    $$('.row', st).forEach(function (row) {
      var t = row.dataset.t;
      row.addEventListener('mouseenter', function () { st.dataset.hl = t; });
      row.addEventListener('mouseleave', function () { delete st.dataset.hl; });
      row.addEventListener('focusin', function () { st.dataset.hl = t; });
      row.addEventListener('focusout', function () { delete st.dataset.hl; });
    });
    $$('mark', el.mail).forEach(function (m) {
      var row = $('.row[data-t="' + m.dataset.k + '"]', st); if (!row) return;
      m.addEventListener('mouseenter', function () { row.classList.add('hot'); st.dataset.hl = m.dataset.k; });
      m.addEventListener('mouseleave', function () { row.classList.remove('hot'); delete st.dataset.hl; });
    });

    function take(file) {
      if (!file) return;
      if (!/\.dxf$/i.test(file.name)) { el.err.hidden = false; el.err.textContent = I.errOnlyDxf; return; }
      if (file.size > 6 * 1024 * 1024) { el.err.hidden = false; el.err.textContent = I.errBig; return; }
      var fr = new FileReader();
      fr.onload = function () {
        if (load(String(fr.result), file.name, false)) {
          track('demo_dxf_loaded', { pierces: S.info.pierces });
          playCut();
          el.drop.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'center' });
        }
      };
      fr.onerror = function () { el.err.hidden = false; el.err.textContent = I.errOpen; };
      fr.readAsText(file);
    }
    function pick() { el.file.value = ''; el.file.click(); }
    $('#pickDxf').addEventListener('click', pick);
    var hu = $('#heroUpload'); if (hu) hu.addEventListener('click', pick);
    var tu = $('#tryUpload'); if (tu) tu.addEventListener('click', pick);
    el.file.addEventListener('change', function () { take(el.file.files[0]); });
    ['dragenter', 'dragover'].forEach(function (ev) { el.drop.addEventListener(ev, function (e) { e.preventDefault(); el.drop.classList.add('over'); }); });
    ['dragleave', 'drop'].forEach(function (ev) { el.drop.addEventListener(ev, function (e) { e.preventDefault(); el.drop.classList.remove('over'); }); });
    el.drop.addEventListener('drop', function (e) { if (e.dataTransfer && e.dataTransfer.files) take(e.dataTransfer.files[0]); });

    /* --- štart: ukážkový výkres ------------------------------------------ */
    function begin(text) {
      if (!load(text, I.sample, true)) return;
      if (!('IntersectionObserver' in window)) { intro(); return; }
      var io = new IntersectionObserver(function (en) {
        if (en[0].isIntersecting) { io.disconnect(); intro(); }
      }, { threshold: 0.35 });
      io.observe(el.mail);            // e-mail je prvé, čo návštevník z ukážky uvidí (na mobile je celá ukážka vyššia než obrazovka)
    }
    if (window.__SAMPLE_DXF) begin(window.__SAMPLE_DXF);
    else fetch('/mfgi/ukazka-konzola.dxf?v=20261129c').then(function (r) { if (!r.ok) throw 0; return r.text(); }).then(begin).catch(function () {
      el.err.hidden = false; el.err.textContent = I.errSample;
    });
  }

  /* ------------------------------------------------------------------ návratnosť */
  function roi() {
    var f = $('#roi'); if (!f) return;
    var P = { start: { setup: 4900, fee: 349 }, profi: { setup: 9490, fee: 699 } };
    var d = $('#rD'), m = $('#rM'), r = $('#rR'), p = $('#rP'), touched = false;
    function val(e, lo, hi) { var v = Number(String(e.value).replace(',', '.')); if (!isFinite(v)) v = 0; return Math.max(lo, Math.min(hi, v)); }
    function run() {
      var pk = P[p.value] || P.profi, save = val(d, 0, 500) * (val(m, 0, 240) / 60) * val(r, 0, 200) * 4.3, net = save - pk.fee;
      $('#rSave').textContent = eur(save);
      $('#rFee').textContent = eur(pk.fee);
      if (net > 0) {
        var back = pk.setup / net;
        $('#rBack').textContent = back > 60 ? I.over5 : (back < 1 ? I.under1 : I.months(num(back, 1)));
        $('#rNote').textContent = I.noteOk(eur(net));
      } else {
        $('#rBack').textContent = I.never;
        $('#rNote').textContent = I.noteNo;
      }
    }
    [d, m, r, p].forEach(function (e) {
      e.addEventListener('input', function () { run(); if (!touched) { touched = true; track('calculator_used'); } });
    });
    run();
  }

  /* ------------------------------------------------------------------ formulár */
  /* E-mail (send.php) aj tabuľka (Make) naraz. send.php vracia HTTP 200 aj pri zlyhaní e-mailu, preto rozhoduje ok:true v odpovedi. */
  function send(payload) {
    function post(url, needsOk) {
      return fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
        .then(function (r) { return !r.ok ? false : needsOk ? r.json().then(function (d) { return !!(d && d.ok === true); }) : true; })
        .catch(function () { return false; });
    }
    return Promise.all([post(SEND_URL, true), HOOK ? post(HOOK, false) : false]).then(function (res) { return res[0] || res[1]; });
  }
  function form() {
    var f = $('#askForm'); if (!f) return;
    var err = $('#aErr'), btn = $('button[type="submit"]', f), label = btn.textContent, msg = $('#aMsg');
    $$('[data-plan]').forEach(function (a) {
      a.addEventListener('click', function () {
        var t = I.interest(a.dataset.plan);
        if (I.interestRe.test(msg.value)) msg.value = msg.value.replace(I.interestRe, t);
        else if (!msg.value.trim()) msg.value = t;
        track('plan_interest', { plan: a.dataset.plan });
      });
    });
    function done() {
      f.hidden = true;
      var s = $('#askSent'); s.hidden = false; s.focus();
      track('generate_lead', { form: f.dataset.zdroj || 'mfgi-dopyt' });
    }
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var d = { meno: $('#aName').value.trim(), firma: $('#aFirm').value.trim(), email: $('#aMail').value.trim(), telefon: $('#aTel').value.trim() };
      var bad = (typeof validateLead === 'function') ? validateLead(d) : [];
      if (bad.length) { err.hidden = false; err.textContent = I.fill(bad.map(function (x) { return (I.names && I.names[x]) || x; }).join(', ')); return; }
      err.hidden = true;
      var hp = $('#aHp');
      if ((hp && hp.value.trim()) || !LIVE) { done(); return; }            // robot alebo náhľad: nič sa neodosiela
      var payload = { zdroj: f.dataset.zdroj || 'Web' + (LANG === 'sk' ? '' : ' ' + LANG.toUpperCase()) + ' – MFGI jeden dopyt', meno: d.meno, firma: d.firma, email: d.email, telefon: d.telefon, web: '',
                      sprava: (f.dataset.pred || 'MFGI, jeden dopyt na skúšku') + ' — ' + msg.value.trim(), cas: new Date().toLocaleString('sk-SK') };
      btn.disabled = true; btn.textContent = I.sending;
      send(payload).then(function (ok) {                                   // úspech, len ak dopyt prijal e-mail alebo tabuľka
        if (ok) { done(); return; }
        btn.disabled = false; btn.textContent = label;
        err.hidden = false; err.textContent = I.fail(MAIL);
      });
    });
  }

  /* ------------------------------------------------------------------ drobnosti */
  function misc() {
    $$('[data-cta]').forEach(function (a) { a.addEventListener('click', function () { track('cta_click', { cta: a.dataset.cta }); }); });
    var tr = $('#traceBox');                                   // na úzkej obrazovke je rozpis zbalený, aby ukážka nebola príliš dlhá
    if (tr && window.matchMedia && matchMedia('(max-width:720px)').matches) tr.open = false;
    var more = $('.nav-more');                                  // ponuka ďalších služieb sa zavrie klikom mimo alebo klávesom Esc
    if (more) {
      document.addEventListener('click', function (e) { if (more.open && !more.contains(e.target)) more.open = false; });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && more.open) { more.open = false; $('summary', more).focus(); } });
    }
    var bar = $('#mcta'), cta = $('.hero .cta'), ask = $('#dopyt') || $('#kontakt');
    if (bar && cta && ask && 'IntersectionObserver' in window) {
      var seen = { cta: true, ask: false };
      var upd = function () { bar.classList.toggle('show', !seen.cta && !seen.ask); };
      new IntersectionObserver(function (en) { seen.cta = en[0].isIntersecting || en[0].boundingClientRect.top > 0; upd(); }).observe(cta);
      new IntersectionObserver(function (en) { seen.ask = en[0].isIntersecting; upd(); }).observe(ask);
    }
  }

  /* Slovenská typografia: jednopísmenové predložky a čísla s jednotkou sa nezalomia na konci riadka. */
  function typo() {
    if (LANG !== 'sk') return;
    var skip = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, INPUT: 1, SELECT: 1, OPTION: 1, CODE: 1, svg: 1 };
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        for (var p = n.parentNode; p && p !== document.body; p = p.parentNode) if (skip[p.nodeName]) return NodeFilter.FILTER_REJECT;
        return /\S/.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      }
    });
    var nodes = [], n;
    while ((n = w.nextNode())) nodes.push(n);
    nodes.forEach(function (t) {
      var s = t.nodeValue, o = s;
      for (var i = 0; i < 2; i++) s = s.replace(/(^|[\s(„])([aikosuvzAIKOSUVZ]) (?=\S)/g, '$1$2 ');
      s = s.replace(/(\d) (?=(€|%|mm|ks|kg|min|h|kB|dní|týždne|týždňa|hodín|hodiny|mes\.)(?![\wáäčďéíĺľňóôŕšťúýž]))/g, '$1 ');
      s = s.replace(/(\d) (?=\d{3}(?!\d))/g, '$1 ');
      if (s !== o) t.nodeValue = s;
    });
  }

  function init() { SC = scene(); LIB = library(); stage(); roi(); form(); misc(); typo(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
