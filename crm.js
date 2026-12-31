/* Axiona Group — ukážka CRM. Všetky údaje sú vymyslené, žijú len v pamäti stránky a nikam sa neodosielajú. */
(function () {
  'use strict';
  var root = document.getElementById('crm');
  if (!root) return;
  var LANG = (document.documentElement.lang || 'sk').slice(0, 2);
  var T = {
    sk: {
      st: ['Nové', 'Kontaktované', 'Ponuka', 'Objednané', 'Stratené'], loc: 'sk-SK',
      open: 'otvorené dopyty', value: 'hodnota otvorených dopytov', due: 'úlohy na dnes', today: 'Na dnes', none: 'Na dnes je všetko hotové.',
      d0: 'dnes', d1: 'zajtra', dm: 'včera', done: 'Hotovo', edit: 'Otvoriť', deal: 'Dopyt', contact: 'Kontakt', city: 'Miesto', src: 'Prišlo cez', mail: 'E-mail', tel: 'Telefón',
      stage: 'Fáza', next: 'Ďalší krok', date: 'Termín', val: 'Hodnota v €', hist: 'História', note: 'Pridať poznámku', add: 'Uložiť', close: 'Zavrieť',
      nw: 'Nový dopyt', what: 'O čo ide', who: 'Meno zákazníka', create: 'Pridať dopyt', manual: 'ručné zadanie',
      web: 'formulár na webe', email: 'e-mail', phone: 'telefón', bot: 'AI asistenta na webe',
      moved: 'Presunuté do fázy', auto: 'CRM samo naplánovalo', came: 'Dopyt prišiel cez', conf: 'Zákazníkovi automaticky odišlo potvrdenie', task: 'CRM vytvorilo úlohu', taskDone: 'Hotovo',
      tNew: 'Prišiel nový dopyt. CRM ho zapísalo, poslalo zákazníkovi potvrdenie a vytvorilo úlohu zavolať.', drag: 'Ťahajte myšou, šípkami vľavo a vpravo zmeníte fázu, Enter otvorí detail.', tap: 'Ťuknite na dopyt a v detaile zmeňte jeho fázu.',
      nx: ['Zavolať', 'Poslať cenovú ponuku', 'Pripomenúť ponuku', 'Dohodnúť termín montáže', ''], call: 'Zavolať', reset: 'Ukážka je znova od začiatku.', need: 'Doplňte, o čo ide a meno zákazníka.', noteNone: 'Bez ďalšieho kroku',
      deals: [
        ['Výmena okien, rodinný dom', 'Jana V.', 'Levoča', 'web', 4200, 0, 0, 'Zavolať'],
        ['Vchodové dvere', 'Martin K.', 'Poprad', 'email', 1350, 0, 0, 'Zistiť rozmery'],
        ['Okná do bytu, 3 ks', 'Eva S.', 'Košice', 'phone', 1900, 1, 1, 'Dohodnúť zameranie'],
        ['Balkónová zostava', 'Tomáš B.', 'Prešov', 'bot', 1650, 1, 2, 'Zameranie na mieste'],
        ['Žalúzie do kancelárií', 'Lucia M.', 'Spišská Nová Ves', 'web', 2800, 1, 4, 'Poslať vzorkovník'],
        ['Okná, bytový dom', 'Správca domu', 'Kežmarok', 'email', 18600, 2, -1, 'Pripomenúť ponuku'],
        ['Posuvné dvere na terasu', 'Peter H.', 'Poprad', 'web', 3900, 2, 3, 'Pripomenúť ponuku'],
        ['Výmena okien, škola', 'Riaditeľka školy', 'Gelnica', 'phone', 9400, 2, 5, 'Osobné stretnutie'],
        ['Strešné okná, 4 ks', 'Anna R.', 'Levoča', 'web', 2650, 3, 6, 'Montáž'],
        ['Garážová brána', 'Jozef L.', 'Krompachy', 'bot', 1980, 3, 9, 'Montáž'],
        ['Okná do chaty', 'Milan D.', 'Mlynky', 'web', 2100, 4, null, '']
      ],
      inc: [['Výmena okien, 6 ks', 'Katarína P.', 'Rožňava', 'web', 3400], ['Sieťky proti hmyzu', 'Andrej N.', 'Košice', 'bot', 320], ['Bezpečnostné dvere', 'Zuzana T.', 'Prešov', 'web', 980]],
      lost: 'Dôvod: zákazník si vybral lacnejšiu ponuku', first: 'Zákazník chce ponuku do konca týždňa.'
    },
    en: {
      st: ['New', 'Contacted', 'Quote sent', 'Ordered', 'Lost'], loc: 'en-GB',
      open: 'open enquiries', value: 'value of open enquiries', due: 'tasks for today', today: 'For today', none: 'Everything for today is done.',
      d0: 'today', d1: 'tomorrow', dm: 'yesterday', done: 'Done', edit: 'Open', deal: 'Enquiry', contact: 'Contact', city: 'Place', src: 'Came through', mail: 'E-mail', tel: 'Phone',
      stage: 'Stage', next: 'Next step', date: 'Due date', val: 'Value in €', hist: 'History', note: 'Add a note', add: 'Save', close: 'Close',
      nw: 'New enquiry', what: 'What it is about', who: 'Customer name', create: 'Add enquiry', manual: 'manual entry',
      web: 'website form', email: 'e-mail', phone: 'phone', bot: 'AI assistant on the website',
      moved: 'Moved to stage', auto: 'The CRM scheduled', came: 'Received through:', conf: 'The customer automatically received a confirmation', task: 'The CRM created a task', taskDone: 'Done',
      tNew: 'A new enquiry has arrived. The CRM saved it, sent the customer a confirmation and created a task to call.', drag: 'Drag with the mouse, use the left and right arrow keys to change the stage, press Enter to open.', tap: 'Tap an enquiry and change its stage in the details.',
      nx: ['Call', 'Send a quote', 'Follow up on the quote', 'Agree the installation date', ''], call: 'Call', reset: 'The demo has been reset.', need: 'Please fill in what it is about and the customer name.', noteNone: 'No next step',
      deals: [
        ['Window replacement, family house', 'Jana V.', 'Levoča', 'web', 4200, 0, 0, 'Call'],
        ['Front door', 'Martin K.', 'Poprad', 'email', 1350, 0, 0, 'Ask for dimensions'],
        ['Windows for a flat, 3 pcs', 'Eva S.', 'Košice', 'phone', 1900, 1, 1, 'Arrange a site survey'],
        ['Balcony door set', 'Tomáš B.', 'Prešov', 'bot', 1650, 1, 2, 'Site survey'],
        ['Office blinds', 'Lucia M.', 'Spišská Nová Ves', 'web', 2800, 1, 4, 'Send samples'],
        ['Windows, apartment block', 'Building manager', 'Kežmarok', 'email', 18600, 2, -1, 'Follow up on the quote'],
        ['Sliding patio door', 'Peter H.', 'Poprad', 'web', 3900, 2, 3, 'Follow up on the quote'],
        ['Window replacement, school', 'Head teacher', 'Gelnica', 'phone', 9400, 2, 5, 'Meeting in person'],
        ['Roof windows, 4 pcs', 'Anna R.', 'Levoča', 'web', 2650, 3, 6, 'Installation'],
        ['Garage door', 'Jozef L.', 'Krompachy', 'bot', 1980, 3, 9, 'Installation'],
        ['Cottage windows', 'Milan D.', 'Mlynky', 'web', 2100, 4, null, '']
      ],
      inc: [['Window replacement, 6 pcs', 'Katarína P.', 'Rožňava', 'web', 3400], ['Insect screens', 'Andrej N.', 'Košice', 'bot', 320], ['Security door', 'Zuzana T.', 'Prešov', 'web', 980]],
      lost: 'Reason: the customer chose a cheaper quote', first: 'The customer wants a quote by the end of the week.'
    },
    de: {
      st: ['Neu', 'Kontaktiert', 'Angebot', 'Beauftragt', 'Verloren'], loc: 'de-DE',
      open: 'offene Anfragen', value: 'Wert der offenen Anfragen', due: 'Aufgaben für heute', today: 'Für heute', none: 'Für heute ist alles erledigt.',
      d0: 'heute', d1: 'morgen', dm: 'gestern', done: 'Erledigt', edit: 'Öffnen', deal: 'Anfrage', contact: 'Kontakt', city: 'Ort', src: 'Eingang über', mail: 'E-Mail', tel: 'Telefon',
      stage: 'Phase', next: 'Nächster Schritt', date: 'Termin', val: 'Wert in €', hist: 'Verlauf', note: 'Notiz hinzufügen', add: 'Speichern', close: 'Schließen',
      nw: 'Neue Anfrage', what: 'Worum geht es', who: 'Name des Kunden', create: 'Anfrage hinzufügen', manual: 'manuelle Eingabe',
      web: 'Website-Formular', email: 'E-Mail', phone: 'Telefon', bot: 'KI-Assistent auf der Website',
      moved: 'Verschoben in Phase', auto: 'Das CRM hat geplant', came: 'Eingegangen über:', conf: 'Der Kunde hat automatisch eine Bestätigung erhalten', task: 'Das CRM hat eine Aufgabe angelegt', taskDone: 'Erledigt',
      tNew: 'Eine neue Anfrage ist da. Das CRM hat sie gespeichert, dem Kunden eine Bestätigung gesendet und die Aufgabe „Anrufen“ angelegt.', drag: 'Mit der Maus ziehen, mit den Pfeiltasten links und rechts die Phase ändern, Enter öffnet die Details.', tap: 'Tippen Sie auf eine Anfrage und ändern Sie die Phase in den Details.',
      nx: ['Anrufen', 'Angebot senden', 'An das Angebot erinnern', 'Montagetermin vereinbaren', ''], call: 'Anrufen', reset: 'Die Demo beginnt wieder von vorn.', need: 'Bitte ergänzen Sie, worum es geht, und den Namen des Kunden.', noteNone: 'Kein nächster Schritt',
      deals: [
        ['Fenstertausch, Einfamilienhaus', 'Jana V.', 'Levoča', 'web', 4200, 0, 0, 'Anrufen'],
        ['Haustür', 'Martin K.', 'Poprad', 'email', 1350, 0, 0, 'Maße erfragen'],
        ['Wohnungsfenster, 3 Stück', 'Eva S.', 'Košice', 'phone', 1900, 1, 1, 'Aufmaß vereinbaren'],
        ['Balkontür mit Fenster', 'Tomáš B.', 'Prešov', 'bot', 1650, 1, 2, 'Aufmaß vor Ort'],
        ['Jalousien für Büros', 'Lucia M.', 'Spišská Nová Ves', 'web', 2800, 1, 4, 'Muster senden'],
        ['Fenster, Mehrfamilienhaus', 'Hausverwaltung', 'Kežmarok', 'email', 18600, 2, -1, 'An das Angebot erinnern'],
        ['Terrassenschiebetür', 'Peter H.', 'Poprad', 'web', 3900, 2, 3, 'An das Angebot erinnern'],
        ['Fenstertausch, Schule', 'Schulleiterin', 'Gelnica', 'phone', 9400, 2, 5, 'Persönliches Treffen'],
        ['Dachfenster, 4 Stück', 'Anna R.', 'Levoča', 'web', 2650, 3, 6, 'Montage'],
        ['Garagentor', 'Jozef L.', 'Krompachy', 'bot', 1980, 3, 9, 'Montage'],
        ['Fenster für ein Ferienhaus', 'Milan D.', 'Mlynky', 'web', 2100, 4, null, '']
      ],
      inc: [['Fenstertausch, 6 Stück', 'Katarína P.', 'Rožňava', 'web', 3400], ['Insektenschutz', 'Andrej N.', 'Košice', 'bot', 320], ['Sicherheitstür', 'Zuzana T.', 'Prešov', 'web', 980]],
      lost: 'Grund: Der Kunde hat ein günstigeres Angebot gewählt', first: 'Der Kunde möchte bis Ende der Woche ein Angebot.'
    }
  }[LANG] || null;
  if (!T) return;

  var $ = function (s, r) { return (r || document).querySelector(s); };
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function add(p) { for (var i = 1; i < arguments.length; i++) if (arguments[i]) p.appendChild(arguments[i]); return p; }
  var DAY = 864e5, mid = new Date(); mid.setHours(12, 0, 0, 0);
  function dayOf(n) { return new Date(mid.getTime() + n * DAY); }
  function iso(n) { var d = dayOf(n); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function off(s) { var p = s.split('-'); return Math.round((new Date(+p[0], p[1] - 1, +p[2], 12) - mid) / DAY); }
  function when(n) { return n === 0 ? T.d0 : n === 1 ? T.d1 : n === -1 ? T.dm : dayOf(n).toLocaleDateString(T.loc, { day: 'numeric', month: LANG === 'en' ? 'short' : 'numeric' }); }
  function eur(v) { return new Intl.NumberFormat(LANG === 'en' ? 'en-IE' : T.loc, { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(v).replace(/^(\d)(\d{3})(\D)/, LANG === 'sk' ? '$1 $2$3' : '$1$2$3'); }

  var deals, seq, incoming, query = '', board = $('#crmBoard'), dlg = $('#crmDlg'), live = $('#crmLive'), fresh = null;
  function log(d, t, n) { d.log.unshift({ t: t.replace(/\.\.$/, '.'), n: n || 0 }); }   // „3. 1.“ už bodku má
  function start() {
    seq = 0; incoming = 0; fresh = null;
    deals = T.deals.map(function (a) {
      var d = { id: ++seq, what: a[0], who: a[1], city: a[2], src: a[3], val: a[4], st: a[5], due: a[6], next: a[7], log: [] };
      log(d, T.came + ' ' + T[a[3]] + '.', -2 - (a[5] * 3));
      if (a[3] === 'web' || a[3] === 'bot') log(d, T.conf + '.', -2 - (a[5] * 3));
      if (seq === 1) log(d, T.first, -1);
      if (d.st) log(d, T.moved + ': ' + T.st[d.st] + '.', -1);
      if (d.st === 4) log(d, T.lost + '.', -1);
      return d;
    });
  }
  function get(id) { for (var i = 0; i < deals.length; i++) if (deals[i].id === id) return deals[i]; }

  /* ---------- vykreslenie ---------- */
  function draw() {
    var open = deals.filter(function (d) { return d.st < 3; }), due = deals.filter(function (d) { return d.st < 4 && d.next && d.due != null && d.due <= 0; }).sort(function (a, b) { return a.due - b.due; });
    $('#crmOpen').textContent = open.length;
    $('#crmVal').textContent = eur(open.reduce(function (s, d) { return s + d.val; }, 0));
    $('#crmDue').textContent = due.length;
    var tl = $('#crmToday'); tl.textContent = '';
    if (!due.length) tl.appendChild(el('p', null, T.none));
    else {
      var ul = el('ul');
      due.slice(0, 4).forEach(function (d) {
        var li = el('li'), c = el('input'), b = el('button', null, d.next + ': ' + d.what + ', ' + d.who);
        c.type = 'checkbox'; c.setAttribute('aria-label', T.done + ': ' + d.next + ', ' + d.what); b.type = 'button';
        c.addEventListener('change', function () { log(d, T.taskDone + ': ' + d.next + '.'); d.next = ''; d.due = null; draw(); live.textContent = T.taskDone; });
        b.addEventListener('click', function () { detail(d.id); });
        ul.appendChild(add(li, c, b, el('small', d.due < 0 ? 'late' : '', when(d.due))));
      });
      tl.appendChild(ul);
    }
    var q = query.trim().toLowerCase();
    board.textContent = '';
    T.st.forEach(function (name, i) {
      var all = deals.filter(function (d) { return d.st === i; });
      var list = q ? all.filter(function (d) { return (d.what + ' ' + d.who + ' ' + d.city).toLowerCase().indexOf(q) >= 0; }) : all;
      var col = el('section', 'col'); col.dataset.st = i; col.setAttribute('aria-label', name);
      add(col, add(el('div', 'col-h'), el('h3', null, name), el('span', null, String(list.length)), el('span', null, list.length ? eur(list.reduce(function (s, d) { return s + d.val; }, 0)) : '')));
      var ul = el('ul');
      list.forEach(function (d) { ul.appendChild(add(el('li'), card(d))); });
      col.appendChild(ul);
      col.addEventListener('dragover', function (e) { e.preventDefault(); col.classList.add('over'); });
      col.addEventListener('dragleave', function (e) { if (!col.contains(e.relatedTarget)) col.classList.remove('over'); });
      col.addEventListener('drop', function (e) { e.preventDefault(); col.classList.remove('over'); var id = +e.dataTransfer.getData('text/plain'); if (id) move(id, i); });
      board.appendChild(col);
    });
  }
  function card(d) {
    var c = el('div', 'deal' + (d.id === fresh ? ' fresh' : '')); c.draggable = true; c.tabIndex = 0; c.dataset.id = d.id;
    c.setAttribute('role', 'button'); c.setAttribute('aria-label', d.what + ', ' + d.who + ', ' + eur(d.val) + ', ' + T.st[d.st]); c.setAttribute('aria-describedby', 'crmHelp');
    add(c, el('b', null, d.what), el('span', null, d.who + ', ' + d.city), el('span', 'val', eur(d.val)));
    if (d.next) { var n = el('span', 'nx'); if (d.due != null) n.appendChild(el('i', d.due < 0 && d.st < 4 ? 'late' : '', when(d.due))); n.appendChild(document.createTextNode(d.next)); c.appendChild(n); }
    c.addEventListener('dragstart', function (e) { e.dataTransfer.setData('text/plain', String(d.id)); e.dataTransfer.effectAllowed = 'move'; setTimeout(function () { c.classList.add('drag'); }, 0); });
    c.addEventListener('dragend', function () { c.classList.remove('drag'); });
    c.addEventListener('click', function () { detail(d.id); });
    c.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); detail(d.id); }
      var s = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (s && d.st + s >= 0 && d.st + s < 5) { e.preventDefault(); move(d.id, d.st + s); var f = $('.deal[data-id="' + d.id + '"]', board); if (f) f.focus(); }
    });
    return c;
  }

  /* ---------- akcie ---------- */
  var tt;
  function toast(t) { var b = $('#crmToast'); if (dlg.open) dlg.appendChild(b); else document.body.appendChild(b); t = t.replace(/\.\.$/, '.'); b.textContent = t; b.hidden = false; live.textContent = t; clearTimeout(tt); tt = setTimeout(function () { b.hidden = true; }, 5200); }
  function move(id, st, silent) {
    var d = get(id); if (!d || d.st === st) return;
    d.st = st; fresh = null; log(d, T.moved + ': ' + T.st[st] + '.');
    var n = T.nx[st], days = [0, 1, 3, 2, null][st];
    d.next = n; d.due = n ? days : null;
    if (n) log(d, T.auto + ': ' + n + ', ' + when(days) + '.');
    draw();
    if (!silent) toast(d.what + ': ' + T.st[st] + '.' + (n ? ' ' + T.auto + ': ' + n + ', ' + when(days) + '.' : ''));
  }
  function arrive() {
    var a = T.inc[incoming % T.inc.length]; incoming++;
    var d = { id: ++seq, what: a[0], who: a[1], city: a[2], src: a[3], val: a[4], st: 0, due: 0, next: T.call, log: [] };
    log(d, T.came + ' ' + T[a[3]] + '.'); log(d, T.conf + '.'); log(d, T.task + ': ' + T.call + ', ' + when(0) + '.');
    deals.unshift(d); fresh = d.id; query = ''; $('#crmQ').value = ''; draw(); board.scrollLeft = 0; toast(T.tNew);
  }
  function field(label, input) { return add(el('label'), document.createTextNode(label), input); }
  function inp(type, v) { var i = el('input'); i.type = type; if (v != null) i.value = v; return i; }
  function head(title) { var x = el('button', 'dlg-x', '×'), h = el('h3', null, title); h.id = 'crmDlgH'; x.type = 'button'; x.setAttribute('aria-label', T.close); x.addEventListener('click', function () { dlg.close(); }); return add(el('div', 'dlg-h'), h, x); }
  function show(form) { $('#crmToast').hidden = true; document.body.appendChild($('#crmToast')); dlg.textContent = ''; dlg.appendChild(form); if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; }
  function detail(id) {
    var d = get(id), f = el('form'); f.addEventListener('submit', function (e) { e.preventDefault(); });
    var dl = el('dl');
    [[T.contact, d.who], [T.city, d.city], [T.src, T[d.src]], [T.tel, '+421 9•• ••• •••'], [T.mail, '••••••@example.com']].forEach(function (r) { if (r[1]) dl.appendChild(add(el('div'), el('dt', null, r[0]), el('dd', null, r[1]))); });
    var st = el('select'); T.st.forEach(function (n, i) { var o = el('option', null, n); o.value = i; st.appendChild(o); }); st.value = d.st;
    var val = inp('number', d.val), nx = inp('text', d.next), dt = inp('date', d.due == null ? '' : iso(d.due)); val.min = 0; val.step = 10;
    st.addEventListener('change', function () { move(id, +st.value, true); detail(id); $('select', dlg).focus(); });
    val.addEventListener('change', function () { d.val = Math.max(0, Math.round(+val.value || 0)); draw(); });
    nx.addEventListener('change', function () { d.next = nx.value.trim(); if (d.next && d.due == null) { d.due = 1; dt.value = iso(1); } draw(); });
    dt.addEventListener('change', function () { d.due = dt.value ? off(dt.value) : null; draw(); });
    var note = inp('text', ''), nb = el('button', 'btn btn-sm', T.add); nb.type = 'submit'; note.maxLength = 200;
    f.addEventListener('submit', function () { var v = note.value.trim(); if (!v) return; log(d, v); detail(id); var i = $('.dlg-note input', dlg); if (i) i.focus(); });
    var ul = el('ul', 'log');
    d.log.forEach(function (l) { ul.appendChild(add(el('li'), el('small', null, when(l.n)), document.createTextNode(l.t))); });
    add(f, head(d.what), dl, add(el('div', 'dlg-2'), field(T.stage, st), field(T.val, val), field(T.next, nx), field(T.date, dt)), el('h4', null, T.hist), add(el('div', 'dlg-note'), field(T.note, note), nb), ul);
    show(f);
  }
  function create() {
    var f = el('form'), w = inp('text'), p = inp('text'), c = inp('text'), v = inp('number', 1000), b = el('button', 'btn', T.create), er = el('p', 'form-err'); er.hidden = true; er.setAttribute('role', 'alert'); b.type = 'submit'; v.min = 0; v.step = 10; f.noValidate = true;
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!w.value.trim() || !p.value.trim()) { er.textContent = T.need; er.hidden = false; (w.value.trim() ? p : w).focus(); return; }
      var d = { id: ++seq, what: w.value.trim().slice(0, 80), who: p.value.trim().slice(0, 60), city: c.value.trim().slice(0, 40), src: 'manual', val: Math.max(0, Math.round(+v.value || 0)), st: 0, due: 0, next: T.call, log: [] };
      log(d, T.came + ' ' + T.manual + '.'); log(d, T.task + ': ' + T.call + ', ' + when(0) + '.');
      deals.unshift(d); fresh = d.id; dlg.close(); draw(); toast(T.task + ': ' + T.call + ', ' + when(0) + '.');
    });
    add(f, head(T.nw), field(T.what, w), field(T.who, p), add(el('div', 'dlg-2'), field(T.city, c), field(T.val, v)), er, b);
    show(f); w.focus();
  }

  /* ---------- spustenie ---------- */
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  $('#crmQ').addEventListener('input', function (e) { query = e.target.value; draw(); });
  $('#crmIn').addEventListener('click', arrive);
  $('#crmNew').addEventListener('click', create);
  $('#crmReset').addEventListener('click', function () { start(); $('#crmQ').value = query = ''; draw(); toast(T.reset); });
  $('#crmHelp').textContent = window.matchMedia && matchMedia('(pointer:coarse)').matches ? T.tap : T.drag;
  start(); draw(); root.dataset.ready = '1';
})();
