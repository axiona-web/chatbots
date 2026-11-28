/* Axiona Group — úvodná stránka (2026-11): živá ukážka asistenta, formuláre, kalkulačka.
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

function track(name, params){ try { if(typeof window.gtag === 'function') window.gtag('event', name, params || {}); } catch(e){} }
function hhmm(t){ return t.getHours() + ':' + ('0' + t.getMinutes()).slice(-2); }
function el(tag, cls, text){ var e = d.createElement(tag); if(cls) e.className = cls; if(text != null) e.textContent = text; return e; }
/* kedy reálne príde odpoveď: cez víkend a v piatok poobede až v pondelok */
function when(){ var n = new Date(), day = n.getDay(), h = n.getHours(); return (day === 6 || day === 0 || (day === 5 && h >= 14)) ? 'v pondelok' : 'do 24 hodín'; }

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
  var DAYS = ['Nedeľa','Pondelok','Utorok','Streda','Štvrtok','Piatok','Sobota'];
  function tick(){
    var n = new Date(), day = n.getDay(), h = n.getHours(), open = day >= 1 && day <= 5 && h >= 8 && h < 17;
    c.textContent = DAYS[day] + ' ' + hhmm(n) + '.';
    note.textContent = open ? 'Vy máte prácu, asistent odpovedá.' : 'Kancelárie majú zatvorené, asistent odpovedá.';
  }
  tick(); setInterval(tick, 20000);
})();

/* ---------- scenáre ukážky ---------- */
var S = {
  reality: {
    line: 'Nehnuteľnosti na predaj a prenájom', label: 'Realitná kancelária', bot: 'chatboty-reality',
    greet: 'Dobrý deň! Som realitný asistent. Pomôžem vám s informáciami o nehnuteľnostiach alebo dohodnutím obhliadky. Čím vám môžem pomôcť?',
    old: [['18:12','Marek Tóth','0905 ••• •••','Predaj domu, chce ocenenie'], ['19:47','Lucia Šimková','lucia@•••.sk','Prenájom 2-izbového bytu']],
    q1: 'Dobrý večer, je ešte voľný 3-izbový byt na Terase? Dala by sa obhliadka v sobotu?',
    a1: 'Dobrý večer, tu asistent firmy {N}. Áno, byt na Terase (68 m², 189 000 €) je stále v ponuke. Obhliadku v sobotu vám rád dohodnem. Nechajte mi meno a telefón, maklér vám termín ráno potvrdí.',
    q2: 'Jana Kováčová, 0903 123 456. Najlepšie poobede.',
    a2: 'Ďakujem, pani Kováčová. Odovzdal som to maklérovi, ozve sa vám zajtra do 9:00.',
    row: ['21:41','Jana Kováčová','0903 123 456','Obhliadka: 3-izbový byt Terasa']
  },
  financie: {
    line: 'Hypotéky, poistenie a investície', label: 'Financie a poistenie', bot: 'chatboty-financie',
    greet: 'Dobrý deň! Som váš AI asistent pre finančné poradenstvo. Pomôžem vám s otázkami o sporení, investovaní alebo poistení. Na čo sa chcete opýtať?',
    old: [['17:30','Zuzana Bartošová','0917 ••• •••','Životné poistenie'], ['19:05','Ján Mikula','jan@•••.sk','Sporenie na dôchodok']],
    q1: 'Dobrý večer, vo februári nám končí fixácia hypotéky. Oplatí sa refinancovať?',
    a1: 'Dobrý večer, tu asistent firmy {N}. To závisí od zostatku úveru a aktuálnych ponúk bánk. Porovnanie vám zadarmo pripraví náš špecialista. Na aké meno a telefón sa vám môže ozvať?',
    q2: 'Peter Hudák, 0911 222 333. Volajte po 16:00.',
    a2: 'Ďakujem, pán Hudák. Špecialista sa vám ozve zajtra po 16:00 aj s porovnaním.',
    row: ['21:41','Peter Hudák','0911 222 333','Refinancovanie hypotéky']
  },
  eshop: {
    line: 'Novinky a najpredávanejšie', label: 'E-shop', bot: 'chatboty-podpora',
    greet: 'Ahoj! Som tu, aby som vám pomohol s vaším nákupom alebo otázkami. Ako vám môžem pomôcť dnes?',
    old: [['17:40','Tomáš Benko','0902 ••• •••','Veľkoobchodná objednávka'], ['20:15','Eva Rusnáková','eva@•••.sk','Otázka k reklamácii']],
    q1: 'Dobrý večer, ak objednám dnes, kedy mi tovar príde? A dá sa vrátiť?',
    a1: 'Dobrý večer, tu asistent obchodu {N}. Objednávky odosielame nasledujúci pracovný deň a doručenie trvá 1 až 2 dni. Tovar môžete vrátiť do 14 dní. Ak chcete poradiť s výberom, nechajte mi meno a e-mail.',
    q2: 'Lucia Bartová, lucia.bartova@example.sk',
    a2: 'Ďakujem, pani Bartová. Kolegyňa sa vám ozve zajtra dopoludnia.',
    row: ['21:41','Lucia Bartová','lucia.bartova@…','Poradiť s výberom']
  },
  sluzby: {
    line: 'Služby, cenník a referencie', label: 'Služby', bot: 'chatboty-podpora',
    greet: 'Ahoj! Som tu, aby som vám pomohol s vaším nákupom alebo otázkami. Ako vám môžem pomôcť dnes?',
    old: [['16:55','Peter Gajdoš','0915 ••• •••','Termín na budúci týždeň'], ['20:20','Anna Vargová','anna@•••.sk','Otázka k cenníku']],
    q1: 'Dobrý večer, potrebovala by som cenovú ponuku. Stíhate to ešte tento mesiac?',
    a1: 'Dobrý večer, tu asistent firmy {N}. Tento mesiac ešte voľné termíny máme. Cenovú ponuku pripravíme do jedného pracovného dňa. Napíšte mi stručne, o čo ide, a nechajte meno a telefón.',
    q2: 'Ide o menšiu zákazku pre firmu. Mária Olejárová, 0908 444 555.',
    a2: 'Ďakujem, pani Olejárová. Kolega sa vám ozve zajtra dopoludnia.',
    row: ['21:41','Mária Olejárová','0908 444 555','Cenová ponuka pre firmu']
  }
};

/* ---------- stav a prvky ukážky ---------- */
var stage = $('#ukazka');
if(stage){ demo(); }
function demo(){
  var st = { seg: 'reality', segManual: false, domain: '', name: 'Vaša firma', custom: '', mode: 'script', step: 0, busy: false, liveCount: 0, live: [], timers: [], sent: '' };   // sent = doména, pre ktorú už dopyt odišiel
  var site = $('#site'), siteErr = $('#siteErr'), browser = $('#browser'), chat = $('#chat'), msgs = $('#msgs'),
      leadForm = $('#leadForm'), chatForm = $('#chatForm'), chatInput = $('#chatInput'),
      rows = $('#rows'), sheetCap = $('#sheetCap'), sheetCount = $('#sheetCount'), typing = null;

  function cleanDomain(v){ return (v || '').trim().toLowerCase().replace(/^[a-z]+:\/\//, '').replace(/^www\./, '').split(/[\/?#\s]/)[0].replace(/[^a-z0-9.\-]/g, ''); }
  function validDomain(v){ return v.length <= 80 && /^[a-z0-9]([a-z0-9\-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9\-]*[a-z0-9])?)+$/.test(v); }
  function niceName(dm){ var n = dm.split('.')[0].replace(/[-_]+/g, ' ').trim(); return n.replace(/(^|\s)\S/g, function(c){ return c.toUpperCase(); }) || 'Vaša firma'; }
  function guessSeg(dm){
    if(/real|byt|dom|nehnut|makler|estate|immo/.test(dm)) return 'reality';
    if(/fin|poist|hypo|invest|uver|broker|sporen/.test(dm)) return 'financie';
    if(/shop|obchod|store|eshop|predaj/.test(dm)) return 'eshop';
    return null;
  }

  function identity(){
    $('#siteName').textContent = st.name;
    $('#chatTitle').textContent = st.mode === 'live' ? 'Živý ukážkový asistent' : 'Asistent firmy ' + st.name;
    $('#chatSub').textContent = st.mode === 'live' ? 'odpovedá naozaj, práve teraz' : 'odpovedá hneď, aj večer a cez víkend';
    $('#avatar').textContent = (st.name.charAt(0) || 'A').toUpperCase();
    $('#siteLine').textContent = S[st.seg].line;
    $$('.seg button').forEach(function(b){ b.setAttribute('aria-pressed', b.getAttribute('data-seg') === st.seg ? 'true' : 'false'); });
  }

  function toBottom(){ msgs.scrollTop = msgs.scrollHeight; }
  function addMsg(kind, text, time){
    var m = el('div', 'm ' + kind, text);
    if(time) m.appendChild(el('time', '', time));
    msgs.appendChild(m); toBottom(); return m;
  }
  function setTyping(on){
    if(typing){ typing.remove(); typing = null; }
    if(on){ typing = el('div', 'typing'); typing.setAttribute('aria-hidden', 'true'); typing.innerHTML = '<i></i><i></i><i></i>'; msgs.appendChild(typing); toBottom(); }
  }
  function stopScript(){ st.timers.forEach(clearTimeout); st.timers = []; setTyping(false); }
  function at(ms, fn){ st.timers.push(setTimeout(fn, ms)); }

  function rowEl(r, cls){
    var tr = el('tr', cls);
    r.forEach(function(v, i){ var td = el('td', i === 2 ? 'k' : '', v); tr.appendChild(td); });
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
    while(rows.children.length > 4) rows.removeChild(rows.firstChild);
    count();
  }

  /* nahraná scéna: zákazník sa pýta, asistent odpovie, kontakt pribudne v tabuľke */
  function play(fast, pitch){
    stopScript();
    st.mode = 'script'; st.live = []; st.busy = false;
    if(leadForm.parentNode === msgs){ leadForm.hidden = true; chat.insertBefore(leadForm, chatForm); }
    chat.classList.remove('has-form');
    msgs.textContent = '';
    identity(); resetSheet();
    var sc = S[st.seg], a1 = sc.a1.replace('{N}', st.name);
    if(reduce){
      addMsg('you', sc.q1, '21:40'); addMsg('bot', a1, '21:40'); addMsg('you', sc.q2, '21:41'); addMsg('bot', sc.a2, '21:41'); addRow(sc.row);
      if(pitch) showPitch();
      msgs.scrollTop = pitch ? msgs.scrollHeight : 0;
      return;
    }
    var k = fast ? .55 : 1;
    at(500 * k,  function(){ addMsg('you', sc.q1, '21:40'); });
    at(1500 * k, function(){ setTyping(true); });
    at(2900 * k, function(){ setTyping(false); addMsg('bot', a1, '21:40'); });
    at(4700 * k, function(){ addMsg('you', sc.q2, '21:41'); });
    at(5500 * k, function(){ setTyping(true); });
    at(6500 * k, function(){ setTyping(false); addMsg('bot', sc.a2, '21:41'); });
    at(7200 * k, function(){ addRow(sc.row); });
    if(pitch) at(8600 * k, showPitch);
    else at(8800, function(){ var u = $('#urlBox'); if(u && d.activeElement !== site && !site.value){ u.classList.remove('nudge'); void u.offsetWidth; u.classList.add('nudge'); } });
  }

  /* po zadaní adresy: asistent sa obráti na návštevníka a vypýta si kontakt */
  function showPitch(){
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
      leadForm.hidden = true; chat.insertBefore(leadForm, chatForm); chat.classList.remove('has-form');
      var now = hhmm(new Date());
      addMsg('you', data.meno + ', ' + data.telefon, now);
      addMsg('bot', 'Ďakujem. Odkaz na vášho asistenta príde na ' + data.email + ' ' + when() + '.' + (audit ? ' Pribalíme aj rýchly audit webu.' : '') + ' Váš dopyt sa práve zapísal do tabuľky, presne ako by sa zapísal dopyt vášho zákazníka.', now);
      if(res && res.preview) addMsg('sys', 'Náhľad: z tohto súboru sa nič neodoslalo.');
      addRow([now, data.meno, data.telefon, 'Ukážka asistenta pre ' + st.domain]);
      sheetCap.textContent = 'Posledný riadok je váš dopyt. Rovnako budú pribúdať dopyty vašich zákazníkov.'; sheetCap.hidden = false;
      track('generate_lead', { form: 'ukazka', segment: st.seg });
    }).catch(function(){
      lf.err.textContent = 'Nepodarilo sa odoslať. Skúste to znova alebo napíšte na ' + MAIL + '.'; lf.err.hidden = false; toBottom();
    }).then(function(){ lf.btn.disabled = false; lf.btn.textContent = label; });
  });

  /* ---------- živý asistent: návštevník píše sám ---------- */
  chatForm.addEventListener('submit', function(e){
    e.preventDefault();
    var text = chatInput.value.trim();
    if(!text || st.busy) return;
    chatInput.value = '';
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
  });

  /* ---------- štart: odkaz s predvyplneným webom, inak všeobecná scéna ---------- */
  var qp; try { qp = new URLSearchParams(location.search); } catch(e){ qp = null; }
  var qWeb = qp ? cleanDomain(qp.get('web') || '') : '', qTyp = qp ? (qp.get('typ') || '') : '', qFirma = qp ? (qp.get('firma') || '') : '';
  if(S.hasOwnProperty(qTyp)){ st.seg = qTyp; st.segManual = true; }
  qFirma = qFirma.replace(/[<>]/g, '').trim().slice(0, 60);
  if(qFirma) st.custom = qFirma;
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

/* ---------- kalkulačka ---------- */
(function(){
  var h = $('#h'), r = $('#r'), l = $('#l'); if(!h) return;
  var used = false, msg = $('#cMsg'), auto = '';
  function fmt(n){ return Math.round(n).toLocaleString('sk-SK'); }
  function calc(){
    var hrs = +h.value * 52, eur = hrs * +r.value, lost = +l.value * 12;
    $('#hO').textContent = h.value + ' h'; $('#rO').textContent = r.value + ' €'; $('#lO').textContent = l.value;
    $('#total').textContent = fmt(eur) + ' €'; $('#hours').textContent = fmt(hrs) + ' h';
    $('#weeks').textContent = fmt(hrs / 40); $('#lost').textContent = fmt(lost);
    var n = +l.value, word = n === 1 ? 'dopyt' : (n >= 2 && n <= 4) ? 'dopyty' : 'dopytov';
    return 'Z kalkulačky: ' + h.value + ' h týždenne po ' + r.value + ' € je ' + fmt(eur) + ' € ročne, ' + n + ' ' + word + ' mesačne bez rýchlej odpovede. Chcem návrh, čo sa dá automatizovať.';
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
      sent.textContent = 'Ďakujeme. Ozveme sa vám písomne ' + when() + '.' + (res && res.preview ? ' (Náhľad: nič sa neodoslalo.)' : '');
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
})();
