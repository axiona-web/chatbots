/* Axiona Group — úvodná stránka (2026-11): živá ukážka asistenta, týždeň v hodinách, formuláre, kalkulačka.
   Načítava sa po site.js (odtiaľ: validateLead, EMAIL, WEBHOOK, cookies, menu).

   Odkaz s predvyplnenou ukážkou (napr. do oslovovacích e-mailov):
     https://axiona-group.sk/?web=vasafirma.sk&typ=reality&firma=Vaša%20firma
     typ = reality | financie | eshop | sluzby (nepovinné), firma = názov do ukážky (nepovinné).
   Do adresy nikdy nedávať meno ani e-mail osoby.

   Mimo domény axiona-group.sk (náhľad zo súboru) sa formuláre len tvária, že odoslali — nič neodíde. */
(function(){
'use strict';
var d = document;
function $(s, r){ return (r || d).querySelector(s); }
function $$(s, r){ return Array.prototype.slice.call((r || d).querySelectorAll(s)); }

var LIVE     = /(^|\.)axiona-group\.sk$/i.test(location.hostname);
var SEND_URL = 'https://api.axiona-group.sk/send.php';
var HOOK     = typeof WEBHOOK === 'string' ? WEBHOOK : '';
var MAIL     = typeof EMAIL === 'string' ? EMAIL : 'office@axiona-group.sk';
var WORKER   = 'https://axiona-proxy.office-450.workers.dev/chat';
var MAX_LIVE = 6;   // koľko otázok môže návštevník položiť živému asistentovi na jedno načítanie
var reduce   = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
var DAYS     = ['nedeľa','pondelok','utorok','streda','štvrtok','piatok','sobota'];

function track(name, params){ try { if(typeof window.gtag === 'function') window.gtag('event', name, params || {}); } catch(e){} }
function hhmm(t){ return t.getHours() + ':' + ('0' + t.getMinutes()).slice(-2); }
function cap(s){ return s.charAt(0).toUpperCase() + s.slice(1); }
function el(tag, cls, text){ var e = d.createElement(tag); if(cls) e.className = cls; if(text != null) e.textContent = text; return e; }
/* kedy reálne príde odpoveď: cez víkend a v piatok poobede až v pondelok */
function when(){ var n = new Date(), day = n.getDay(), h = n.getHours(); return (day === 6 || day === 0 || (day === 5 && h >= 14)) ? 'v pondelok' : 'do 24 hodín'; }

/* ---------- slovenská typografia ----------
   Jednopísmenová predložka alebo spojka nezostane na konci riadka, číslo sa neoddelí od jednotky ani tisícok.
   Robí sa to pri načítaní (a pri každej správe v ukážke), aby sa na to pri úprave textov nedalo zabudnúť. */
var ONE = /(^|[\s („])([AaIiKkOoSsUuVvZz]) (?=\S)/g;
function nb(s){
  return s.replace(ONE, '$1$2 ').replace(ONE, '$1$2 ')
    .replace(/(\d) (?=\d{3}(?!\d))/g, '$1 ')
    .replace(/(\d\.) (?=\d)/g, '$1 ')
    .replace(/(\d) (?=(?:hod[ií]n|hodiny|dn[ií]|rokov|mesiac|týžd|pracovn|izieb|riad|€|%|m²|h(?![a-zá-ž])))/g, '$1 ');
}
function typoAll(root){
  if(!d.createTreeWalker) return;
  var w = d.createTreeWalker(root || d.body, 4 /* SHOW_TEXT */, null), n, skip = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, CODE: 1 };
  while((n = w.nextNode())){
    if(skip[n.parentNode.nodeName] || !/\S/.test(n.nodeValue)) continue;
    var v = nb(n.nodeValue); if(v !== n.nodeValue) n.nodeValue = v;
  }
}

/* ---------- lišta s kreditom: počet dní do konca, po termíne zmizne ---------- */
(function(){
  var end = new Date(2026, 11, 31, 23, 59, 59), days = Math.ceil((end - new Date()) / 864e5);
  if(days <= 0){ $$('.promo, [data-kredit]').forEach(function(e){ e.hidden = true; }); return; }
  var left = $('#promoLeft');
  if(left && days <= 60) left.textContent = days === 1 ? ' Posledný deň.' : ' Ešte ' + days + ' ' + (days < 5 ? 'dni' : 'dní') + '.';
})();

/* ---------- hodiny nad ukážkou ---------- */
(function(){
  var c = $('#clock'), note = $('#clockNote'); if(!c) return;
  function tick(){
    var n = new Date(), day = n.getDay(), h = n.getHours(), open = day >= 1 && day <= 5 && h >= 8 && h < 17;
    c.textContent = cap(DAYS[day]) + ' ' + hhmm(n) + '.';
    note.textContent = open ? 'Vy máte prácu, asistent odpovedá.' : 'Kancelárie majú zatvorené, asistent odpovedá.';
  }
  tick(); setInterval(tick, 20000);
})();

/* ---------- ikony (len pevné reťazce, nikdy údaje od návštevníka) ---------- */
var IC = {
  flat:    '<rect x="5" y="3" width="14" height="18" rx="1.5"/><path d="M9 7.5h2M13 7.5h2M9 11.5h2M13 11.5h2M9 15.5h2M13 15.5h2"/>',
  house:   '<path d="M3.5 11.5 12 4.5l8.5 7"/><path d="M5.5 10v10h13V10"/><path d="M10 20v-5h4v5"/>',
  key:     '<circle cx="8" cy="15.5" r="3.5"/><path d="m10.6 13 9-9M17 6.6l2.4 2.4M14.4 9.2l1.8 1.8"/>',
  percent: '<path d="M18.5 5.5 5.5 18.5"/><circle cx="7.5" cy="7.5" r="2.5"/><circle cx="16.5" cy="16.5" r="2.5"/>',
  shield:  '<path d="M12 3.5 5 6.2v4.9c0 4.3 2.9 7.6 7 9.4 4.1-1.8 7-5.1 7-9.4V6.2l-7-2.7Z"/><path d="m9 12 2.2 2.2L15 10.4"/>',
  chart:   '<path d="M5 20v-8M11 20V5M17 20v-6M3 20h18"/>',
  truck:   '<path d="M3 6.5h10.5v9.5H3zM13.5 9.5h3.7l3.3 3.2V16h-7"/><circle cx="7.5" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>',
  back:    '<path d="M4.5 8.5h10a5 5 0 0 1 0 10H8.5"/><path d="M8.5 4.5l-4 4 4 4"/>',
  chat:    '<path d="M4 5h16v11H9l-5 4V5Z"/><path d="M8 9.5h8M8 12.5h5"/>',
  doc:     '<path d="M7 3.5h7l4 4V20.5H7z"/><path d="M14 3.5v4h4M10 12.5h5M10 16h5"/>',
  cal:     '<rect x="4" y="5.5" width="16" height="14.5" rx="2"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
  star:    '<path d="m12 4.2 2.4 4.9 5.4.8-3.9 3.8.9 5.4L12 16.6l-4.8 2.5.9-5.4-3.9-3.8 5.4-.8L12 4.2Z"/>',
  link:    '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  table:   '<rect x="3.5" y="5" width="17" height="14" rx="2"/><path d="M3.5 10h17M3.5 14.5h17M9.5 5v14"/>',
  globe:   '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.6 2.7 2.6 14.3 0 17M12 3.5c-2.6 2.7-2.6 14.3 0 17"/>'
};
function icon(name){ return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[name] + '</svg>'; }

/* ---------- scenáre ukážky: vzorový web, rozhovor a riadok v tabuľke pre každý typ firmy ---------- */
var S = {
  reality: {
    label: 'Realitná kancelária', bot: 'chatboty-reality',
    greet: 'Dobrý deň! Som realitný asistent. Pomôžem vám s informáciami o nehnuteľnostiach alebo dohodnutím obhliadky. Čím vám môžem pomôcť?',
    line: 'Nehnuteľnosti na predaj a prenájom', menu: ['Ponuka', 'Predaj', 'Kontakt'], cta: 'Pozrieť ponuku',
    cards: [['flat', '3-izbový byt, Terasa', '68 m², 189 000 €'], ['house', 'Rodinný dom, Ťahanovce', '5 izieb, 245 000 €'], ['key', '2-izbový byt, centrum', 'prenájom 620 € mesačne']],
    src: [0], sugg: ['Máte byty do 150 000 €?', 'Riešite aj prenájmy?'],
    old: [['18:12', 'Marek Tóth', '0905 ••• •••', 'Predaj domu, chce ocenenie'], ['19:47', 'Lucia Šimková', 'lucia@•••.sk', 'Prenájom 2-izbového bytu']],
    q1: 'Dobrý večer, je ešte voľný 3-izbový byt na Terase? Dala by sa obhliadka v sobotu?',
    a1: 'Dobrý večer, tu asistent firmy {N}. Áno, byt na Terase (68 m², 189 000 €) je stále v ponuke. Obhliadku v sobotu vám rád dohodnem. Nechajte mi meno a telefón, maklér vám termín ráno potvrdí.',
    q2: 'Jana Kováčová, 0903 123 456. Najlepšie poobede.',
    a2: 'Ďakujem, pani Kováčová. Odovzdal som to maklérovi, ozve sa vám zajtra do 9:00.',
    row: ['21:41', 'Jana Kováčová', '0903 123 456', 'Obhliadka: 3-izbový byt Terasa']
  },
  financie: {
    label: 'Financie a poistenie', bot: 'chatboty-financie',
    greet: 'Dobrý deň! Som váš AI asistent pre finančné poradenstvo. Pomôžem vám s otázkami o sporení, investovaní alebo poistení. Na čo sa chcete opýtať?',
    line: 'Hypotéky, poistenie a investície', menu: ['Hypotéky', 'Poistenie', 'Kontakt'], cta: 'Dohodnúť konzultáciu',
    cards: [['percent', 'Refinancovanie hypotéky', 'porovnanie bánk zadarmo'], ['shield', 'Životné poistenie', 'kontrola vašej zmluvy'], ['chart', 'Sporenie na dôchodok', 'II. a III. pilier']],
    src: [0], sugg: ['Oplatí sa refinancovať hypotéku?', 'S čím mi viete pomôcť?'],
    old: [['17:30', 'Zuzana Bartošová', '0917 ••• •••', 'Životné poistenie'], ['19:05', 'Ján Mikula', 'jan@•••.sk', 'Sporenie na dôchodok']],
    q1: 'Dobrý večer, vo februári nám končí fixácia hypotéky. Oplatí sa refinancovať?',
    a1: 'Dobrý večer, tu asistent firmy {N}. To závisí od zostatku úveru a aktuálnych ponúk bánk. Porovnanie vám zadarmo pripraví náš špecialista. Na aké meno a telefón sa vám môže ozvať?',
    q2: 'Peter Hudák, 0911 222 333. Volajte po 16:00.',
    a2: 'Ďakujem, pán Hudák. Špecialista sa vám ozve zajtra po 16:00 aj s porovnaním.',
    row: ['21:41', 'Peter Hudák', '0911 222 333', 'Refinancovanie hypotéky']
  },
  eshop: {
    label: 'E-shop', bot: 'chatboty-podpora',
    greet: 'Ahoj! Som tu, aby som vám pomohol s vaším nákupom alebo otázkami. Ako vám môžem pomôcť dnes?',
    line: 'Novinky a najpredávanejšie', menu: ['Novinky', 'Doprava', 'Kontakt'], cta: 'Nakupovať',
    cards: [['truck', 'Doprava', 'odosielame do 1 pracovného dňa'], ['back', 'Vrátenie tovaru', 'do 14 dní'], ['chat', 'Poradíme s výberom', 'e‑mailom aj telefonicky']],
    src: [0, 1], sugg: ['Kedy mi príde objednávka?', 'Ako vrátim tovar?'],
    old: [['17:40', 'Tomáš Benko', '0902 ••• •••', 'Veľkoobchodná objednávka'], ['20:15', 'Eva Rusnáková', 'eva@•••.sk', 'Otázka k reklamácii']],
    q1: 'Dobrý večer, ak objednám dnes, kedy mi tovar príde? A dá sa vrátiť?',
    a1: 'Dobrý večer, tu asistent obchodu {N}. Objednávky odosielame nasledujúci pracovný deň a doručenie trvá 1 až 2 dni. Tovar môžete vrátiť do 14 dní. Ak chcete poradiť s výberom, nechajte mi meno a e-mail.',
    q2: 'Lucia Bartová, lucia.bartova@example.sk',
    a2: 'Ďakujem, pani Bartová. Kolegyňa sa vám ozve zajtra dopoludnia.',
    row: ['21:41', 'Lucia Bartová', 'lucia.bartova@…', 'Poradiť s výberom']
  },
  sluzby: {
    label: 'Služby', bot: 'chatboty-podpora',
    greet: 'Ahoj! Som tu, aby som vám pomohol s vaším nákupom alebo otázkami. Ako vám môžem pomôcť dnes?',
    line: 'Služby, cenník a referencie', menu: ['Služby', 'Cenník', 'Kontakt'], cta: 'Vyžiadať ponuku',
    cards: [['doc', 'Cenová ponuka', 'do 1 pracovného dňa'], ['cal', 'Voľné termíny', 'ešte tento mesiac'], ['star', 'Referencie', 'firmy aj domácnosti']],
    src: [0, 1], sugg: ['Ako vás môžem kontaktovať?', 'S čím mi viete pomôcť?'],
    old: [['16:55', 'Peter Gajdoš', '0915 ••• •••', 'Termín na budúci týždeň'], ['20:20', 'Anna Vargová', 'anna@•••.sk', 'Otázka k cenníku']],
    q1: 'Dobrý večer, potrebovala by som cenovú ponuku. Stíhate to ešte tento mesiac?',
    a1: 'Dobrý večer, tu asistent firmy {N}. Tento mesiac ešte voľné termíny máme. Cenovú ponuku pripravíme do jedného pracovného dňa. Napíšte mi stručne, o čo ide, a nechajte meno a telefón.',
    q2: 'Ide o menšiu zákazku pre firmu. Mária Olejárová, 0908 444 555.',
    a2: 'Ďakujem, pani Olejárová. Kolega sa vám ozve zajtra dopoludnia.',
    row: ['21:41', 'Mária Olejárová', '0908 444 555', 'Cenová ponuka pre firmu']
  }
};

/* ---------- živá ukážka ---------- */
if($('#ukazka')) demo();
function demo(){
  /* sent = doména, pre ktorú už dopyt odišiel */
  var st = { seg: 'reality', segManual: false, domain: '', name: 'Vaša firma', custom: '', mode: 'script', step: 0, busy: false, liveCount: 0, live: [], timers: [], sent: '', fav: '', favToken: 0, drawn: '' };
  var site = $('#site'), siteErr = $('#siteErr'), browser = $('#browser'), chat = $('#chat'), msgs = $('#msgs'),
      leadForm = $('#leadForm'), chatForm = $('#chatForm'), chatInput = $('#chatInput'), sugg = $('#sugg'),
      rows = $('#rows'), sheetCap = $('#sheetCap'), sheetCount = $('#sheetCount'),
      urlFav = $('#urlFav'), siteLogo = $('#siteLogo'), avatar = $('#avatar'), siteCards = $('#siteCards'), typing = null;

  function cleanDomain(v){ return (v || '').trim().toLowerCase().replace(/^[a-z]+:\/\//, '').replace(/^www\./, '').split(/[\/?#\s]/)[0].replace(/[^a-z0-9.\-]/g, ''); }
  function validDomain(v){ return v.length <= 80 && /^[a-z0-9]([a-z0-9\-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9\-]*[a-z0-9])?)+$/.test(v); }
  function niceName(dm){ var n = dm.split('.')[0].replace(/[-_]+/g, ' ').trim(); return n.replace(/(^|\s)\S/g, function(c){ return c.toUpperCase(); }) || 'Vaša firma'; }
  function guessSeg(dm){
    if(/real|byt|dom|nehnut|makler|estate|immo/.test(dm)) return 'reality';
    if(/fin|poist|hypo|invest|uver|broker|sporen/.test(dm)) return 'financie';
    if(/shop|obchod|store|eshop|predaj/.test(dm)) return 'eshop';
    return null;
  }
  function initial(){ return (st.name.charAt(0) || 'A').toUpperCase(); }

  /* vzorový web v okne prehliadača */
  function drawSite(){
    var sc = S[st.seg];
    $('#siteLine').textContent = nb(sc.line);
    $('#siteCta').textContent = sc.cta;
    var menu = $('#siteMenu'); menu.textContent = '';
    sc.menu.forEach(function(m){ menu.appendChild(el('i', '', m)); });
    siteCards.textContent = '';
    sc.cards.forEach(function(c){
      var card = el('div', 'sc'); card.innerHTML = icon(c[0]);
      card.appendChild(el('b', '', c[1])); card.appendChild(el('span', '', nb(c[2])));
      siteCards.appendChild(card);
    });
    st.drawn = st.seg;
  }
  function cite(on){ $$('.sc', siteCards).forEach(function(c, i){ c.classList.toggle('cite', !!on && S[st.seg].src.indexOf(i) !== -1); }); }

  function identity(){
    $('#siteName').textContent = st.name;
    $('#chatTitle').textContent = st.mode === 'live' ? 'Živý ukážkový asistent' : 'Asistent firmy ' + st.name;
    $('#chatSub').textContent = st.mode === 'live' ? 'odpovedá naozaj, práve teraz' : 'odpovedá hneď, aj večer a cez víkend';
    if(!st.fav){ avatar.textContent = initial(); siteLogo.textContent = initial(); }
    if(st.drawn !== st.seg) drawSite();
    $$('.seg button').forEach(function(b){ b.setAttribute('aria-pressed', b.getAttribute('data-seg') === st.seg ? 'true' : 'false'); });
  }

  /* ikona webu návštevníka: prehliadač si ju vypýta priamo z jeho domény, nikam inam sa adresa neposiela */
  function setFav(src){
    st.fav = src || '';
    [urlFav, siteLogo, avatar].forEach(function(box){
      box.textContent = '';
      box.classList.toggle('has-img', !!src);
      if(src){ var i = new Image(); i.alt = ''; i.referrerPolicy = 'no-referrer'; i.src = src; box.appendChild(i); }
      else if(box === urlFav) box.innerHTML = icon('globe');
      else box.textContent = initial();
    });
  }
  function loadFav(domain){
    var token = ++st.favToken, tries = ['https://' + domain + '/favicon.ico', 'https://' + domain + '/apple-touch-icon.png'];
    setFav('');
    (function next(){
      var src = tries.shift(); if(!src) return;
      var img = new Image(); img.referrerPolicy = 'no-referrer';
      img.onload = function(){ if(token !== st.favToken) return; if(img.naturalWidth >= 16) setFav(src); else next(); };
      img.onerror = function(){ if(token === st.favToken) next(); };
      img.src = src;
    })();
  }

  function toBottom(){ msgs.scrollTop = msgs.scrollHeight; }
  /* odpoveď živého asistenta môže obsahovať jednoduché formátovanie (**tučné**, odrážky, riadky).
     Skladá sa z textových uzlov, nikdy nie cez innerHTML, takže sa do stránky nedostane cudzí kód. */
  function rich(box, text){
    nb(text).replace(/\r/g, '').replace(/\n{3,}/g, '\n\n').trim().split('\n').forEach(function(line, i){
      if(i) box.appendChild(d.createElement('br'));
      line = line.replace(/^\s*#{1,6}\s+/, '').replace(/^\s*[-*•]\s+/, '•\u00a0');
      line.split(/\*\*(.+?)\*\*/).forEach(function(part, j){
        if(!part) return;
        box.appendChild(j % 2 ? el('b', '', part) : d.createTextNode(part.replace(/(^|\s)\*(\S[^*]*?)\*(?=\s|[.,!?]|$)/g, '$1$2')));
      });
    });
  }
  function addMsg(kind, text, time){
    var m = el('div', 'm ' + kind);
    if(kind === 'bot') rich(m, text); else m.textContent = nb(text);
    if(time) m.appendChild(el('time', '', time));
    msgs.appendChild(m); toBottom(); return m;
  }
  /* poznámka k scéne: čo sa práve stalo (nie je to správa asistenta) */
  function addNote(ic, text){
    var m = el('div', 'm note'); m.innerHTML = icon(ic); m.appendChild(d.createTextNode(nb(text)));
    msgs.appendChild(m); toBottom();
  }
  function setTyping(on){
    if(typing){ typing.remove(); typing = null; }
    if(on){ typing = el('div', 'typing'); typing.setAttribute('aria-hidden', 'true'); typing.innerHTML = '<i></i><i></i><i></i>'; msgs.appendChild(typing); toBottom(); }
  }
  function stopScript(){ st.timers.forEach(clearTimeout); st.timers = []; setTyping(false); }
  function at(ms, fn){ st.timers.push(setTimeout(fn, ms)); }

  function rowEl(r, cls){
    var tr = el('tr', cls);
    r.forEach(function(v, i){ tr.appendChild(el('td', i === 2 ? 'k' : '', v)); });
    return tr;
  }
  function count(){ var n = rows.children.length; sheetCount.textContent = n + (n === 1 ? ' riadok' : n < 5 ? ' riadky' : ' riadkov'); }
  function resetSheet(){
    rows.textContent = '';
    S[st.seg].old.forEach(function(r){ rows.appendChild(rowEl(r, 'old')); });
    sheetCap.hidden = true; count();
  }
  function addRow(r){
    $$('tr.new', rows).forEach(function(tr){ tr.className = 'old'; });
    rows.appendChild(rowEl(r, 'new'));
    while(rows.children.length > 3) rows.removeChild(rows.firstChild);
    count();
  }

  /* navrhnuté otázky pre živého asistenta */
  function showSugg(){
    if(st.mode === 'live' || chatInput.disabled) return;
    sugg.textContent = '';
    S[st.seg].sugg.forEach(function(q){
      var b = el('button', '', q); b.type = 'button';
      b.addEventListener('click', function(){ ask(q); });
      sugg.appendChild(b);
    });
    sugg.hidden = false;
  }
  function hideSugg(){ sugg.hidden = true; }

  /* nahraná scéna: zákazník sa pýta, asistent odpovie z ponuky na webe, kontakt pribudne v tabuľke */
  function play(fast, pitch){
    stopScript();
    st.mode = 'script'; st.live = []; st.busy = false;
    if(leadForm.parentNode === msgs){ leadForm.hidden = true; chat.insertBefore(leadForm, sugg); }
    chat.classList.remove('has-form');
    msgs.textContent = ''; hideSugg();
    identity(); cite(false); resetSheet();
    var sc = S[st.seg], a1 = sc.a1.replace('{N}', st.name);
    if(reduce){
      addMsg('you', sc.q1, '21:40'); addMsg('bot', a1, '21:40'); cite(true); addNote('link', 'Odpovedal z ponuky na webe');
      addMsg('you', sc.q2, '21:41'); addMsg('bot', sc.a2, '21:41'); addRow(sc.row); addNote('table', 'Kontakt zapísaný do tabuľky');
      if(pitch) showPitch(); else showSugg();
      msgs.scrollTop = pitch ? msgs.scrollHeight : 0;
      return;
    }
    var k = fast ? .55 : 1;
    at(500 * k,  function(){ addMsg('you', sc.q1, '21:40'); });
    at(1500 * k, function(){ setTyping(true); });
    at(2900 * k, function(){ setTyping(false); addMsg('bot', a1, '21:40'); cite(true); });
    at(3500 * k, function(){ addNote('link', 'Odpovedal z ponuky na webe'); });
    at(5200 * k, function(){ addMsg('you', sc.q2, '21:41'); });
    at(6000 * k, function(){ setTyping(true); });
    at(7000 * k, function(){ setTyping(false); addMsg('bot', sc.a2, '21:41'); });
    at(7700 * k, function(){ addRow(sc.row); addNote('table', 'Kontakt zapísaný do tabuľky'); });
    if(pitch) at(9300 * k, showPitch);
    else {
      at(8600, showSugg);
      at(9600, function(){ var u = $('#urlBox'); if(u && d.activeElement !== site && !site.value){ u.classList.remove('nudge'); void u.offsetWidth; u.classList.add('nudge'); } });
    }
  }

  /* po zadaní adresy: asistent sa obráti na návštevníka a vypýta si kontakt */
  function showPitch(){
    hideSugg();
    if(st.sent === st.domain){ addMsg('bot', 'Vašu ukážku pre ' + st.domain + ' už pripravujeme. Odkaz príde e-mailom ' + when() + '.', hhmm(new Date())); return; }
    var pm = addMsg('bot', 'Takto by odpovedal na ' + st.domain + '. Skutočného, s vašou ponukou a cenami, vám pripravíme ' + when() + '. Zadarmo a bez záväzku. Kam ho máme poslať?', hhmm(new Date()));
    if(!$('#lFirm').value) $('#lFirm').value = st.name;
    leadForm.hidden = false; msgs.appendChild(leadForm); chat.classList.add('has-form');
    /* ak sa zmestí, nechať viditeľnú aj správu nad formulárom */
    msgs.scrollTop = Math.max(0, Math.min(pm.offsetTop - 14, msgs.scrollHeight));
  }

  /* ---------- krok 1: adresa webu ---------- */
  function start(domain, quiet){
    st.domain = domain; st.name = st.custom || niceName(domain); st.step = 1;
    if(!st.segManual){ var g = guessSeg(domain); if(g) st.seg = g; }
    site.value = domain; siteErr.hidden = true; site.removeAttribute('aria-invalid');
    browser.classList.remove('loading'); void browser.offsetWidth; browser.classList.add('loading');
    loadFav(domain);
    play(true, true);
    if(!quiet){
      track('demo_web_entered', { segment: st.seg });
      setTimeout(function(){
        var r = chat.getBoundingClientRect();
        if(r.bottom > window.innerHeight || r.top < 0) chat.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: r.height > window.innerHeight - 80 ? 'start' : 'center' });
      }, 350);
    }
  }
  $('#tryForm').addEventListener('submit', function(e){
    e.preventDefault();
    var dm = cleanDomain(site.value);
    if(!validDomain(dm)){ siteErr.hidden = false; site.setAttribute('aria-invalid', 'true'); site.focus(); return; }
    site.blur();
    start(dm, false);
  });
  var deb;
  site.addEventListener('input', function(){
    siteErr.hidden = true; site.removeAttribute('aria-invalid');
    clearTimeout(deb);
    deb = setTimeout(function(){
      var dm = cleanDomain(site.value);
      if(st.step === 0 && st.mode === 'script'){ st.name = dm ? niceName(dm) : 'Vaša firma'; identity(); }
    }, 300);
  });

  /* ---------- typ firmy ---------- */
  $$('.seg button').forEach(function(b){
    b.addEventListener('click', function(){
      st.seg = b.getAttribute('data-seg'); st.segManual = true;
      play(st.step > 0, st.step > 0);
      track('demo_segment', { segment: st.seg });
    });
  });

  /* ---------- krok 2: kontakt v okne asistenta ---------- */
  var lf = { name: $('#lName'), firm: $('#lFirm'), tel: $('#lTel'), mail: $('#lMail'), err: $('#lErr'), btn: $('button', leadForm) };
  lf.firm.addEventListener('input', function(){ var v = lf.firm.value.trim(); if(v && st.mode === 'script'){ st.name = v; identity(); } });
  leadForm.addEventListener('submit', function(e){
    e.preventDefault();
    var data = { meno: lf.name.value.trim(), firma: lf.firm.value.trim(), email: lf.mail.value.trim(), telefon: lf.tel.value.trim() };
    if(!checkLead(data, { 'meno a priezvisko': lf.name, 'názov firmy': lf.firm, 'platný e-mail': lf.mail, 'platné telefónne číslo': lf.tel }, lf.err)){ toBottom(); return; }
    var audit = $('#lAudit').checked;
    var payload = {
      zdroj: 'Web – Ukážka asistenta',
      meno: data.meno, firma: data.firma, email: data.email, telefon: data.telefon, web: st.domain,
      sprava: 'Ukážka asistenta pre ' + st.domain + ' — typ firmy: ' + S[st.seg].label + (audit ? '; pribaliť rýchly audit webu' : ''),
      cas: new Date().toLocaleString('sk-SK')
    };
    var label = lf.btn.textContent; lf.btn.disabled = true; lf.btn.textContent = 'Odosielam…';
    sendLead(payload, $('#lHp')).then(function(res){
      st.sent = st.domain;
      leadForm.hidden = true; chat.insertBefore(leadForm, sugg); chat.classList.remove('has-form');
      var now = hhmm(new Date());
      addMsg('you', data.meno + ', ' + data.telefon, now);
      addMsg('bot', 'Ďakujem. Odkaz na vášho asistenta príde na ' + data.email + ' ' + when() + '.' + (audit ? ' Pribalíme aj rýchly audit webu.' : '') + ' Váš dopyt sa práve zapísal do tabuľky, presne ako by sa zapísal dopyt vášho zákazníka.', now);
      if(res && res.preview) addMsg('sys', 'Náhľad: z tohto súboru sa nič neodoslalo.');
      addRow([now, data.meno, data.telefon, 'Ukážka asistenta pre ' + st.domain]);
      sheetCap.textContent = nb('Posledný riadok je váš dopyt. Rovnako budú pribúdať dopyty vašich zákazníkov.'); sheetCap.hidden = false;
      track('generate_lead', { form: 'ukazka', segment: st.seg });
    }).catch(function(){
      lf.err.textContent = 'Nepodarilo sa odoslať. Skúste to znova alebo napíšte na ' + MAIL + '.'; lf.err.hidden = false; toBottom();
    }).then(function(){ lf.btn.disabled = false; lf.btn.textContent = label; });
  });

  /* ---------- živý asistent: návštevník píše sám ---------- */
  function ask(text){
    text = (text || '').trim();
    if(!text || st.busy || chatInput.disabled) return;
    chatInput.value = ''; hideSugg();
    if(st.mode !== 'live'){
      stopScript(); st.mode = 'live'; st.live = [{ role: 'assistant', content: S[st.seg].greet }];
      identity();
      addMsg('sys', 'Odteraz píšete vy. Odpovedá živý ukážkový asistent.');
    }
    addMsg('you', text, hhmm(new Date()));
    st.live.push({ role: 'user', content: text }); st.liveCount++; st.busy = true; setTyping(true);
    track('demo_chat_message', { segment: st.seg, n: st.liveCount });
    /* ak asistent do 25 s neodpovie, požiadavku zrušiť, aby okno nezostalo visieť */
    var ctl = ('AbortController' in window) ? new AbortController() : null, kill = setTimeout(function(){ if(ctl) ctl.abort(); }, 25000);
    fetch(WORKER, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ bot: S[st.seg].bot, messages: st.live }), signal: ctl ? ctl.signal : undefined })
      .then(function(r){ return r.json(); })
      .then(function(data){
        var reply = (data && data.content && data.content[0] && data.content[0].text) || (data && data.message);
        if(!reply) throw new Error('empty');
        st.live.push({ role: 'assistant', content: reply });
        setTyping(false); addMsg('bot', reply, hhmm(new Date()));
        if(st.liveCount === 2 && st.step === 0) addMsg('sys', 'Takto vie odpovedať aj z vašej ponuky. Stačí hore napísať adresu webu.');
      })
      .catch(function(){
        st.live.pop();
        setTyping(false); addMsg('bot', st.sent ? 'Živé spojenie sa teraz nepodarilo. Vašu ukážku už pripravujeme, odkaz príde e-mailom.' : 'Živé spojenie sa teraz nepodarilo. Napíšte hore adresu svojho webu a ukážku vám pošleme e-mailom.', hhmm(new Date()));
      })
      .then(function(){
        clearTimeout(kill); st.busy = false;
        if(st.liveCount >= MAX_LIVE){
          addMsg('sys', 'To bola krátka ukážka. Vlastného asistenta dostanete zadarmo, stačí hore napísať adresu webu.');
          chatInput.disabled = true; $('button', chatForm).disabled = true; chatInput.placeholder = 'Ukážka sa skončila';
        }
      });
  }
  chatForm.addEventListener('submit', function(e){ e.preventDefault(); ask(chatInput.value); });

  /* ---------- štart: odkaz s predvyplneným webom, inak všeobecná scéna ---------- */
  var qp; try { qp = new URLSearchParams(location.search); } catch(e){ qp = null; }
  var qWeb = qp ? cleanDomain(qp.get('web') || '') : '', qTyp = qp ? (qp.get('typ') || '') : '', qFirma = qp ? (qp.get('firma') || '') : '';
  if(S.hasOwnProperty(qTyp)){ st.seg = qTyp; st.segManual = true; }
  qFirma = qFirma.replace(/[<>]/g, '').trim().slice(0, 60);
  if(qFirma) st.custom = qFirma;
  setFav('');
  if(validDomain(qWeb)){ start(qWeb, true); track('demo_web_link', { segment: st.seg }); }
  else play(false, false);

  /* tlačidlá „Ukážka zadarmo“ vedú k políčku s adresou */
  $$('a[href="#ukazka"]').forEach(function(a){
    a.addEventListener('click', function(){
      track('cta_click', { place: a.getAttribute('data-cta') || 'stranka' });
      setTimeout(function(){ if(!st.sent) site.focus({ preventScroll: true }); }, reduce ? 0 : 500);
    });
  });
}

/* ---------- spoločné: kontrola a odoslanie dopytu ---------- */
function checkLead(data, fields, errEl){
  var err = typeof validateLead === 'function' ? validateLead(data) : [];
  Object.keys(fields).forEach(function(k){ if(err.indexOf(k) === -1) fields[k].removeAttribute('aria-invalid'); else fields[k].setAttribute('aria-invalid', 'true'); });
  if(err.length){
    errEl.textContent = 'Doplňte prosím: ' + err.join(', ') + '.'; errEl.hidden = false;
    fields[err[0]].focus();
    return false;
  }
  errEl.hidden = true; return true;
}
function sendLead(payload, honeypot){
  /* robot (vyplnené skryté pole) alebo náhľad mimo ostrého webu: nič neodoslať, vrátiť bežné potvrdenie */
  if((honeypot && honeypot.value.trim()) || !LIVE){
    return new Promise(function(res){ setTimeout(function(){ res({ preview: !LIVE }); }, 500); });
  }
  return fetch(SEND_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
    .then(function(r){ return r.json(); })
    .then(function(){
      if(HOOK) fetch(HOOK, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }).catch(function(){});
      return {};
    });
}

/* ---------- týždeň v hodinách: kedy má kancelária otvorené a kedy odpovedá len asistent ---------- */
(function(){
  var grid = $('#wkGrid'); if(!grid) return;
  var from = $('#wkFrom'), to = $('#wkTo'), sat = $('#wkSat'), cells = [], SHORT = ['Po', 'Ut', 'St', 'Št', 'Pi', 'So', 'Ne'], used = false;
  grid.textContent = '';
  grid.appendChild(el('span', 'corner'));
  ['0:00', '6:00', '12:00', '18:00'].forEach(function(t){ grid.appendChild(el('span', 'hh', t)); });
  for(var day = 0; day < 7; day++){
    grid.appendChild(el('span', 'dd', SHORT[day]));
    for(var h = 0; h < 24; h++){
      var c = el('i', 'c'); c.style.setProperty('--i', h + day);
      cells.push({ el: c, d: day, h: h }); grid.appendChild(c);
    }
  }
  function isOpen(dy, hr){ var f = +from.value, t = +to.value; return (dy < 5 && hr >= f && hr < t) || (dy === 5 && sat.checked && hr >= f && hr < 12); }
  function now(){
    var n = new Date(), dy = (n.getDay() + 6) % 7, hr = n.getHours(), open = isOpen(dy, hr);
    cells.forEach(function(x){ x.el.classList.toggle('now', x.d === dy && x.h === hr); });
    $('#wkNow').textContent = nb('Práve teraz je ' + DAYS[n.getDay()] + ' ' + hhmm(n) + '. ' + (open ? 'Máte otvorené, asistent berie to, čo nestíhate.' : 'Máte zatvorené, odpovedá len asistent.'));
  }
  function paint(){
    var open = 0;
    cells.forEach(function(x){ var o = isOpen(x.d, x.h); x.el.classList.toggle('open', o); if(o) open++; });
    var rest = 168 - open;
    $('#wkOpen').textContent = open; $('#wkRest').textContent = rest; $('#wkPct').textContent = Math.round(rest / 168 * 100);
    grid.setAttribute('aria-label', 'Týždeň po hodinách: ' + open + ' hodín má kancelária otvorené, ' + rest + ' hodín odpovedá len asistent.');
    now();
  }
  [from, to, sat].forEach(function(x){ x.addEventListener('change', function(){ paint(); if(!used){ used = true; track('week_used'); } }); });
  paint(); setInterval(now, 30000);
  /* hodiny sa vyfarbia, keď sa mriežka prvý raz dostane na obrazovku */
  if(!reduce && 'IntersectionObserver' in window){
    grid.classList.add('pre');
    var io = new IntersectionObserver(function(en){ if(en[0].isIntersecting){ grid.classList.remove('pre'); io.disconnect(); } }, { threshold: .35 });
    io.observe(grid);
  }
})();

/* ---------- kalkulačka ---------- */
(function(){
  var h = $('#h'), r = $('#r'), l = $('#l'); if(!h) return;
  var used = false, msg = $('#cMsg'), auto = '';
  function fmt(n){ return Math.round(n).toLocaleString('sk-SK'); }
  function calc(){
    var hrs = +h.value * 52, eur = hrs * +r.value, lost = +l.value * 12;
    $('#hO').textContent = h.value + ' h'; $('#rO').textContent = r.value + ' €'; $('#lO').textContent = l.value;
    $('#total').textContent = fmt(eur) + ' €'; $('#hours').textContent = fmt(hrs) + ' h';
    $('#weeks').textContent = fmt(hrs / 40); $('#lost').textContent = fmt(lost);
    var n = +l.value, word = n === 1 ? 'dopyt' : (n >= 2 && n <= 4) ? 'dopyty' : 'dopytov';
    return 'Z kalkulačky: ' + h.value + ' h týždenne po ' + r.value + ' € je ' + Math.round(eur) + ' € ročne, ' + n + ' ' + word + ' mesačne bez rýchlej odpovede. Chcem návrh, čo sa dá automatizovať.';
  }
  [h, r, l].forEach(function(x){ x.addEventListener('input', function(){ calc(); if(!used){ used = true; track('calculator_used'); } }); });
  calc();
  $('#calcCta').addEventListener('click', function(){
    if(msg && (!msg.value.trim() || msg.value === auto)){ auto = calc(); msg.value = auto; }
    track('cta_click', { place: 'kalkulacka' });
  });
})();

/* ---------- ceny: záujem o balík predvyplní správu ---------- */
$$('[data-plan]').forEach(function(a){
  a.addEventListener('click', function(){
    var msg = $('#cMsg'), plan = a.getAttribute('data-plan');
    if(msg && (!msg.value.trim() || /^Mám záujem o balík /.test(msg.value))) msg.value = 'Mám záujem o balík ' + plan + '.';
    track('plan_interest', { plan: plan });
    setTimeout(function(){ var n = $('#cName'); if(n) n.focus({ preventScroll: true }); }, reduce ? 0 : 500);
  });
});

/* ---------- kontaktný formulár ---------- */
(function(){
  var form = $('#contactForm'); if(!form) return;
  var f = { name: $('#cName'), firm: $('#cFirm'), mail: $('#cMail'), tel: $('#cTel'), web: $('#cWeb'), msg: $('#cMsg'), err: $('#cErr'), btn: $('button', form) };
  form.addEventListener('submit', function(e){
    e.preventDefault();
    var data = { meno: f.name.value.trim(), firma: f.firm.value.trim(), email: f.mail.value.trim(), telefon: f.tel.value.trim() };
    if(!checkLead(data, { 'meno a priezvisko': f.name, 'názov firmy': f.firm, 'platný e-mail': f.mail, 'platné telefónne číslo': f.tel }, f.err)) return;
    var payload = {
      zdroj: 'Web – Axiona Group',
      meno: data.meno, firma: data.firma, email: data.email, telefon: data.telefon, web: f.web.value.trim(),
      sprava: 'Axiona Group — ' + f.msg.value.trim(),
      cas: new Date().toLocaleString('sk-SK')
    };
    var label = f.btn.textContent; f.btn.disabled = true; f.btn.textContent = 'Odosielam…';
    sendLead(payload, $('#cHp')).then(function(res){
      form.hidden = true;
      var sent = $('#contactSent');
      sent.textContent = nb('Ďakujeme. Ozveme sa vám písomne ' + when() + '.' + (res && res.preview ? ' (Náhľad: nič sa neodoslalo.)' : ''));
      sent.hidden = false;
      track('generate_lead', { form: 'kontakt' });
    }).catch(function(){
      f.err.textContent = 'Nepodarilo sa odoslať. Skúste to znova alebo napíšte na ' + MAIL + '.'; f.err.hidden = false;
    }).then(function(){ f.btn.disabled = false; f.btn.textContent = label; });
  });
})();

/* ---------- mobil: tlačidlo dole, keď ukážka ani kontakt nie sú na obrazovke ---------- */
(function(){
  var bar = $('#mcta'), a = $('#ukazka'), b = $('#kontakt');
  if(!bar || !a || !b || !('IntersectionObserver' in window)) return;
  var seen = { a: true, b: false };
  function upd(){ bar.classList.toggle('show', !seen.a && !seen.b); }
  new IntersectionObserver(function(en){ seen.a = en[0].isIntersecting; upd(); }).observe(a);
  new IntersectionObserver(function(en){ seen.b = en[0].isIntersecting; upd(); }).observe(b);
})();

typoAll();
})();
