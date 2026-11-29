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
  function num(v, d) { return Number(v).toLocaleString('sk-SK', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); }
  function svg(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function r2(x) { return Math.round(x * 100) / 100; }
  function plural(n, one, few, many) { return n === 1 ? one : (n >= 2 && n <= 4 ? few : many); }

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
      ['sMat', 'sThk', 'sQty', 'sCoat'].forEach(function (id) { chip(id, fromMail ? 'e-mail' : 'zadané', fromMail); });
    }

    /* --- výkres dielu ------------------------------------------------- */
    function loopPath(lp, s, bh) {
      var d = '';
      for (var i = 0; i < lp.pts.length; i++) d += (i ? 'L' : 'M') + r2(lp.pts[i][0] * s) + ' ' + r2((bh - lp.pts[i][1]) * s);
      return d + 'Z';
    }
    function drawPart() {
      var info = S.info, bw = info.bbox[2], bh = info.bbox[3];
      var s = Math.min(470 / bw, 270 / bh), W = bw * s, H = bh * s, L = 50, T = 42;
      var root = el.part;
      while (root.firstChild) root.removeChild(root.firstChild);
      root.setAttribute('viewBox', '0 0 ' + r2(W + L + 14) + ' ' + r2(H + T + 12));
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
      el.cutLbl.textContent = S.played ? 'Prehrať rez znova' : 'Spustiť rez';
    }
    function playCut() {
      if (!S.info || !S.secs) return;
      resetCut();
      S.played = true;
      if (REDUCED) { clock(S.secs); el.cutLbl.textContent = 'Prehrať rez znova'; return; }
      var pierceS = S.pierceS, total = S.secs, D = Math.max(3200, Math.min(7000, 1600 + S.cutPaths.length * 520));
      var segs = [], t = 0;
      S.cutPaths.forEach(function (c, i) {
        segs.push({ i: i, kind: 'p', a: t, b: t + pierceS }); t += pierceS;
        var d = c.len / S.speed * 60; segs.push({ i: i, kind: 'c', a: t, b: t + d }); t += d;
      });
      var scale = total / t, t0 = null, token = (S.token = (S.token || 0) + 1);
      el.cutBtn.classList.add('run'); el.cutLbl.textContent = 'Reže…';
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
        el.cutBtn.classList.remove('run'); el.cutLbl.textContent = 'Prehrať rez znova';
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
      if (!n.perSheet) { el.sheetTxt.textContent = 'Diel sa na tabuľu ' + sh.x + ' × ' + sh.y + ' mm nezmestí.'; return; }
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
      var b1 = document.createElement('b'); b1.textContent = num(n.perSheet) + ' ks';
      el.sheetTxt.appendChild(b1);
      el.sheetTxt.appendChild(document.createTextNode(' na tabuľu ' + num(sh.x) + ' × ' + num(sh.y) + ' mm, využitie ' + num(n.utilization * 100) + ' %. '));
      el.sheetTxt.appendChild(document.createElement('i'));
      el.sheetTxt.appendChild(document.createTextNode('Zákazka ' + num(q) + ' ks: ' + num(sheets) + ' ' + plural(sheets, 'tabuľa', 'tabule', 'tabúľ') + '.'));
    }

    /* --- cena ---------------------------------------------------------- */
    var GROUPS = ['Materiál', 'Výroba', 'Povrch', 'Ostatné'];
    function drawPrice() {
      var res = S.res.results, sel = Math.min(S.sel, res.length - 1);
      S.sel = sel;
      el.steps.innerHTML = '';
      res.forEach(function (r, i) {
        var b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-pressed', i === sel ? 'true' : 'false');
        var s1 = document.createElement('small'); s1.textContent = 'pri ' + num(r.quantity) + ' ks';
        var s2 = document.createElement('b'); s2.textContent = num(r.price, 2) + ' €';
        var s3 = document.createElement('span'); s3.textContent = 'spolu ' + num(r.price * r.quantity, 2) + ' €';
        b.appendChild(s1); b.appendChild(s2); b.appendChild(s3);
        b.addEventListener('click', function () { S.sel = i; drawPrice(); drawSheet(S.res.part, r.quantity); track('demo_quantity', { q: r.quantity }); });
        el.steps.appendChild(b);
      });
      var r = res[sel], sums = GROUPS.map(function (g) { return r.lines.filter(function (l) { return l.group === g; }).reduce(function (s, l) { return s + l.perBatch; }, 0) / r.quantity; });
      var parts = GROUPS.map(function (g, i) { return { name: g, v: sums[i], cls: 'g' + i }; });
      parts.push({ name: 'Marža', v: Math.max(0, r.price - r.costPiece), cls: 'g4' });
      var tot = parts.reduce(function (s, p) { return s + p.v; }, 0);
      el.split.innerHTML = ''; el.legend.innerHTML = '';
      parts.forEach(function (p) {
        if (p.v <= 0.0005) return;
        var seg = document.createElement('i'); seg.className = p.cls; seg.style.width = (p.v / tot * 100) + '%'; el.split.appendChild(seg);
        var li = document.createElement('li'); li.className = p.cls;
        var a = document.createElement('span'); a.textContent = p.name;
        var b = document.createElement('b'); b.textContent = num(p.v, 2) + ' €';
        li.appendChild(a); li.appendChild(b); el.legend.appendChild(li);
      });
    }

    /* --- prepočet ------------------------------------------------------ */
    function fail(list) {
      el.err.hidden = false; el.err.textContent = list.join(' ');
      ['mass', 'time'].forEach(function (k) { el[k].textContent = '–'; });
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
      el.coatTxt.textContent = el.coat.checked ? (S.sample ? 'RAL 9005' : 'áno') : 'nie';
      var res = window.Calc.calcItem(item, q, R, { useNesting: true });
      if (res.errors.length) { fail(res.errors); return; }
      el.err.hidden = true;
      S.res = res;
      var p = res.part, pierceS = R.laser.pierce_s[p.mat.group], lm = p.cut / p.speed + p.pierces * pierceS / 60;
      S.secs = lm * 60; S.speed = p.speed; S.pierceS = pierceS;
      el.mass.textContent = num(p.mass, 2) + ' kg';
      el.time.textContent = num(lm, 2) + ' min';
      el.cutInfo.textContent = num(p.cut) + ' mm pri ' + num(p.speed) + ' mm/min a ' + num(p.pierces) + ' ' + plural(p.pierces, 'prepich', 'prepichy', 'prepichov');
      if (!S.raf) clock(S.played ? S.secs : 0);
      el.dfm.innerHTML = '';
      S.notes.concat(window.Calc.dfm(item, p, info, R).map(function (x) { return { ok: x.ok, text: x.text }; })).forEach(function (x) {
        var li = document.createElement('li'); if (!x.ok) li.className = 'bad'; li.textContent = x.text; el.dfm.appendChild(li);
      });
      if (S.sel >= res.results.length) S.sel = 0;
      drawPrice();
      drawSheet(p, res.results[S.sel].quantity);
    }

    /* --- načítanie výkresu --------------------------------------------- */
    function load(text, name, sample) {
      var info;
      try { info = window.DXF.analyze(text); } catch (e) { info = { ok: false, error: 'Súbor sa nepodarilo prečítať ako DXF.' }; }
      if (!info || !info.ok) {
        el.err.hidden = false; el.err.textContent = (info && info.error) || 'V súbore sme nenašli obrys na rezanie.';
        track('demo_dxf_error');
        return false;
      }
      S.info = info; S.sample = !!sample; S.sel = 0; S.played = false;
      S.notes = (info.warnings || []).map(function (w) { return { ok: true, text: w }; });
      if (info.multi) S.notes.unshift({ ok: true, text: 'V súbore je ' + info.total + ' dielov, počítame najväčší z nich.' });
      el.bend.value = info.bends || 0;
      chip('sBend', 'DXF', false);
      el.fileName.textContent = name;
      el.fileNote.textContent = sample ? ' z ukážkového dopytu' : ', váš výkres ostáva vo vašom prehliadači';
      el.mail.classList.toggle('own', !sample);
      el.mailOwn.hidden = !!sample;
      var hp = $('#qtyHelp'); if (hp) hp.textContent = sample ? 'Hodnoty z e-mailu môžete prepísať. Všetko sa prepočíta.' : 'Materiál, hrúbku a množstvá zadajte tu. Všetko sa prepočíta.';
      chips(!!sample);
      S.timers.forEach(clearTimeout); S.timers = [];
      cancelAnimationFrame(S.raf); S.raf = 0;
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
    function edited(id) { return function () { if (S.sample || id === 'sBend') chip(id, 'zadané', false); compute(); }; }
    el.mat.addEventListener('change', edited('sMat'));
    el.thk.addEventListener('input', edited('sThk'));
    el.qty.addEventListener('input', edited('sQty'));
    el.coat.addEventListener('change', edited('sCoat'));
    el.bend.addEventListener('input', edited('sBend'));
    el.cutBtn.addEventListener('click', function () { playCut(); track('demo_cut_replay'); });
    $('#replay').addEventListener('click', function () { if (S.sample) intro(); else playCut(); track('demo_replay'); });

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
      if (!/\.dxf$/i.test(file.name)) { el.err.hidden = false; el.err.textContent = 'Ukážka číta len súbory DXF. PDF, sken, DWG a STEP číta celý systém.'; return; }
      if (file.size > 6 * 1024 * 1024) { el.err.hidden = false; el.err.textContent = 'Súbor je väčší ako 6 MB. Skúste DXF len s jedným dielom.'; return; }
      var fr = new FileReader();
      fr.onload = function () {
        if (load(String(fr.result), file.name, false)) {
          track('demo_dxf_loaded', { pierces: S.info.pierces });
          playCut();
          el.drop.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'center' });
        }
      };
      fr.onerror = function () { el.err.hidden = false; el.err.textContent = 'Súbor sa nepodarilo otvoriť.'; };
      fr.readAsText(file);
    }
    function pick() { el.file.value = ''; el.file.click(); }
    $('#pickDxf').addEventListener('click', pick);
    var hu = $('#heroUpload'); if (hu) hu.addEventListener('click', pick);
    el.file.addEventListener('change', function () { take(el.file.files[0]); });
    ['dragenter', 'dragover'].forEach(function (ev) { el.drop.addEventListener(ev, function (e) { e.preventDefault(); el.drop.classList.add('over'); }); });
    ['dragleave', 'drop'].forEach(function (ev) { el.drop.addEventListener(ev, function (e) { e.preventDefault(); el.drop.classList.remove('over'); }); });
    el.drop.addEventListener('drop', function (e) { if (e.dataTransfer && e.dataTransfer.files) take(e.dataTransfer.files[0]); });

    /* --- štart: ukážkový výkres ------------------------------------------ */
    function begin(text) {
      if (!load(text, 'konzola.dxf', true)) return;
      if (!('IntersectionObserver' in window)) { intro(); return; }
      var io = new IntersectionObserver(function (en) {
        if (en[0].isIntersecting) { io.disconnect(); intro(); }
      }, { threshold: 0.3 });
      io.observe(st);
    }
    if (window.__SAMPLE_DXF) begin(window.__SAMPLE_DXF);
    else fetch('/mfgi/ukazka-konzola.dxf').then(function (r) { if (!r.ok) throw 0; return r.text(); }).then(begin).catch(function () {
      el.err.hidden = false; el.err.textContent = 'Ukážkový výkres sa nenačítal. Nahrajte vlastný DXF.';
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
      $('#rSave').textContent = num(save) + ' €';
      $('#rFee').textContent = num(pk.fee) + ' €';
      if (net > 0) {
        var back = pk.setup / net;
        $('#rBack').textContent = back > 60 ? 'viac ako 5 rokov' : (back < 1 ? 'menej ako mesiac' : num(back, 1) + ' mes.');
        $('#rNote').textContent = 'Po odpočítaní poplatku ostáva ' + num(net) + ' € mesačne. Do výpočtu nevstupujú zákazky, ktoré získate rýchlejšou odpoveďou.';
      } else {
        $('#rBack').textContent = 'nevráti sa';
        $('#rNote').textContent = 'Pri týchto číslach úspora nepokryje mesačný poplatok. V takom prípade vám MFGI neodporúčame.';
      }
    }
    [d, m, r, p].forEach(function (e) {
      e.addEventListener('input', function () { run(); if (!touched) { touched = true; track('calculator_used'); } });
    });
    run();
  }

  /* ------------------------------------------------------------------ formulár */
  function form() {
    var f = $('#askForm'); if (!f) return;
    var err = $('#aErr'), btn = $('button[type="submit"]', f), label = btn.textContent, msg = $('#aMsg');
    $$('[data-plan]').forEach(function (a) {
      a.addEventListener('click', function () {
        var t = 'Záujem o balík ' + a.dataset.plan + '.';
        if (msg.value.indexOf('Záujem o balík') === 0) msg.value = msg.value.replace(/^Záujem o balík [^.]*\./, t);
        else if (!msg.value.trim()) msg.value = t;
        track('plan_interest', { plan: a.dataset.plan });
      });
    });
    function done() {
      f.hidden = true;
      var s = $('#askSent'); s.hidden = false; s.focus();
      track('generate_lead', { form: 'mfgi-dopyt' });
    }
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var d = { meno: $('#aName').value.trim(), firma: $('#aFirm').value.trim(), email: $('#aMail').value.trim(), telefon: $('#aTel').value.trim() };
      var bad = (typeof validateLead === 'function') ? validateLead(d) : [];
      if (bad.length) { err.hidden = false; err.textContent = 'Doplňte prosím: ' + bad.join(', ') + '.'; return; }
      err.hidden = true;
      var hp = $('#aHp');
      if ((hp && hp.value.trim()) || !LIVE) { done(); return; }            // robot alebo náhľad: nič sa neodosiela
      var payload = { zdroj: 'Web – MFGI jeden dopyt', meno: d.meno, firma: d.firma, email: d.email, telefon: d.telefon, web: '',
                      sprava: 'MFGI, jeden dopyt na skúšku — ' + msg.value.trim(), cas: new Date().toLocaleString('sk-SK') };
      btn.disabled = true; btn.textContent = 'Odosielam…';
      fetch(SEND_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
        .then(function (r) { return r.json(); })
        .then(function () {
          done();
          if (HOOK) fetch(HOOK, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }).catch(function () {});
        })
        .catch(function () {
          btn.disabled = false; btn.textContent = label;
          err.hidden = false; err.textContent = 'Nepodarilo sa odoslať. Skúste to znova alebo napíšte na ' + MAIL + '.';
        });
    });
  }

  /* ------------------------------------------------------------------ drobnosti */
  function misc() {
    $$('[data-cta]').forEach(function (a) { a.addEventListener('click', function () { track('cta_click', { cta: a.dataset.cta }); }); });
    var bar = $('#mcta'), cta = $('.hero .cta'), ask = $('#dopyt');
    if (bar && cta && ask && 'IntersectionObserver' in window) {
      var seen = { cta: true, ask: false };
      var upd = function () { bar.classList.toggle('show', !seen.cta && !seen.ask); };
      new IntersectionObserver(function (en) { seen.cta = en[0].isIntersecting || en[0].boundingClientRect.top > 0; upd(); }).observe(cta);
      new IntersectionObserver(function (en) { seen.ask = en[0].isIntersecting; upd(); }).observe(ask);
    }
  }

  /* Slovenská typografia: jednopísmenové predložky a čísla s jednotkou sa nezalomia na konci riadka. */
  function typo() {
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

  function init() { stage(); roi(); form(); misc(); typo(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
