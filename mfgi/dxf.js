/* Čítanie DXF v prehliadači — rovnaké pravidlá ako src/mfgi/dxf/geometry.py:
   vrstvy kót/textov/rámu/ohybov sa nerežú, duplicitné čiary sa počítajú raz, úseky sa spájajú do obrysov (tolerancia 0,01),
   dĺžka rezu = súčet všetkých obrysov, prepichy = uzavreté obrysy, plocha = vonkajší obrys − otvory. Výsledok v mm.
   Overenie: tests/unit/test_web_calc.py (syntetické DXF so známou geometriou). */
(function (root) {
  "use strict";

  const NON_CUT = /(dim|kot|text|txt|annot|center|centre|stred|hidden|skryt|title|border|frame|ram|rahmen|hatch|defpoints|etch|grav|mark|bend|ohyb|fold|biege|kant|tangent|sketch)/i;
  const BEND = /(bend|ohyb|fold|biege|kant)/i;
  const TOL = 0.01;
  const UNITS = { 0: [1, null], 1: [25.4, "in"], 2: [304.8, "ft"], 4: [1, "mm"], 5: [10, "cm"], 6: [1000, "m"] };

  // ---------------------------------------------------------------- čítanie skupín (kód, hodnota)
  function pairs(text) {
    const lines = text.split(/\r?\n/);
    const out = [];
    for (let i = 0; i + 1 < lines.length; i += 2) out.push([parseInt(lines[i].trim(), 10), lines[i + 1].trim()]);
    return out;
  }

  function sections(P) {
    const res = { header: {}, blocks: {}, entities: [] };
    let i = 0;
    while (i < P.length) {
      if (P[i][0] === 0 && P[i][1] === "SECTION" && P[i + 1] && P[i + 1][0] === 2) {
        const name = P[i + 1][1];
        i += 2;
        const start = i;
        while (i < P.length && !(P[i][0] === 0 && P[i][1] === "ENDSEC")) i++;
        const body = P.slice(start, i);
        if (name === "HEADER") readHeader(body, res.header);
        else if (name === "BLOCKS") readBlocks(body, res.blocks);
        else if (name === "ENTITIES") res.entities = readEntities(body);
      }
      i++;
    }
    return res;
  }

  function readHeader(body, h) {
    for (let i = 0; i < body.length; i++) {
      if (body[i][0] === 9 && body[i][1] === "$INSUNITS" && body[i + 1]) h.insunits = parseInt(body[i + 1][1], 10);
    }
  }

  /** Rozdelí telo na entity: [{type, codes: [[kód, hodnota], …]}]; POLYLINE si zoberie svoje VERTEXy. */
  function readEntities(body) {
    const ents = [];
    let cur = null;
    for (const [c, v] of body) {
      if (c === 0) {
        if (v === "VERTEX" && cur && cur.type === "POLYLINE") { cur.vertices.push([]); continue; }
        if (v === "SEQEND" && cur && cur.type === "POLYLINE") { cur.done = true; continue; }
        cur = { type: v, codes: [], vertices: [] };
        ents.push(cur);
      } else if (cur) {
        if (cur.type === "POLYLINE" && cur.vertices.length && !cur.done) cur.vertices[cur.vertices.length - 1].push([c, v]);
        else cur.codes.push([c, v]);
      }
    }
    return ents;
  }

  function readBlocks(body, blocks) {
    let i = 0;
    while (i < body.length) {
      if (body[i][0] === 0 && body[i][1] === "BLOCK") {
        const head = []; i++;
        while (i < body.length && body[i][0] !== 0) head.push(body[i++]);
        const start = i;
        while (i < body.length && !(body[i][0] === 0 && body[i][1] === "ENDBLK")) i++;
        const name = (head.find(([c]) => c === 2) || [])[1];
        const bx = num(head, 10), by = num(head, 20);
        if (name) blocks[name] = { base: [bx || 0, by || 0], entities: readEntities(body.slice(start, i)) };
      }
      i++;
    }
  }

  const num = (codes, c, d = null) => { const x = codes.find(([k]) => k === c); return x ? parseFloat(x[1]) : d; };
  const all = (codes, c) => codes.filter(([k]) => k === c).map(([, v]) => parseFloat(v));
  const str = (codes, c, d = "") => { const x = codes.find(([k]) => k === c); return x ? x[1] : d; };

  // ---------------------------------------------------------------- geometria entít
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  function arcSteps(r, sweep) { const a = r > TOL ? 2 * Math.acos(Math.max(-1, 1 - 0.0005 / r)) : sweep; return Math.min(1440, Math.max(8, Math.ceil(Math.abs(sweep) / (a || sweep)))); }
  function arcPts(cx, cy, r, a0, sweep) {
    const n = arcSteps(r, sweep), pts = [];
    for (let k = 0; k <= n; k++) { const a = a0 + (sweep * k) / n; pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
    return pts;
  }
  function bulgePts(p1, p2, b) {
    const c = dist(p1, p2);
    if (Math.abs(b) < 1e-12 || c === 0) return { pts: [p1, p2], len: c };
    const theta = 4 * Math.atan(b);                       // znamienko = smer (kladný proti smeru hodín)
    const r = (c * (1 + b * b)) / (4 * Math.abs(b));
    const ux = (p2[0] - p1[0]) / c, uy = (p2[1] - p1[1]) / c;
    const h = (c / 2) * (1 - b * b) / (2 * b);            // vzdialenosť stredu od stredu tetivy (vľavo = kladná)
    const cx = (p1[0] + p2[0]) / 2 - uy * h, cy = (p1[1] + p2[1]) / 2 + ux * h;
    const pts = arcPts(cx, cy, r, Math.atan2(p1[1] - cy, p1[0] - cx), theta);
    pts[0] = p1; pts[pts.length - 1] = p2;
    return { pts, len: r * Math.abs(theta) };
  }

  /** Jedna entita → úsek {pts, len, closed, circle, layer} v jednotkách výkresu, s transformáciou bloku. */
  function segment(e, T) {
    const C = e.codes, layer = str(C, 8, "0");
    const tf = (p) => T(p);
    switch (e.type) {
      case "LINE": {
        const a = [num(C, 10), num(C, 20)], b = [num(C, 11), num(C, 21)];
        return { pts: [tf(a), tf(b)], len: dist(a, b) * T.s, closed: false, layer, type: e.type };
      }
      case "CIRCLE": {
        const r = num(C, 40), pts = arcPts(num(C, 10), num(C, 20), r, 0, 2 * Math.PI).map(tf);
        return { pts, len: 2 * Math.PI * r * T.s, closed: true, circle: r * T.s, layer, type: e.type };
      }
      case "ARC": {
        const r = num(C, 40), s = num(C, 50) * Math.PI / 180, en = num(C, 51) * Math.PI / 180;
        let sweep = (en - s) % (2 * Math.PI); if (sweep <= 0) sweep += 2 * Math.PI;
        return { pts: arcPts(num(C, 10), num(C, 20), r, s, sweep).map(tf), len: r * sweep * T.s, closed: false, layer, type: e.type };
      }
      case "LWPOLYLINE": {
        const closed = (num(C, 70, 0) & 1) === 1;
        const vs = [];
        for (const [c, v] of C) {
          if (c === 10) vs.push([parseFloat(v), null, 0]);
          else if (c === 20 && vs.length) vs[vs.length - 1][1] = parseFloat(v);
          else if (c === 42 && vs.length) vs[vs.length - 1][2] = parseFloat(v);
        }
        return poly(vs, closed, layer, tf, T.s, e.type);
      }
      case "POLYLINE": {
        const closed = (num(C, 70, 0) & 1) === 1;
        const vs = e.vertices.map((vc) => [num(vc, 10), num(vc, 20), num(vc, 42, 0)]);
        return poly(vs, closed, layer, tf, T.s, e.type);
      }
      case "ELLIPSE": {
        const cx = num(C, 10), cy = num(C, 20), mx = num(C, 11), my = num(C, 21), ratio = num(C, 40, 1);
        let t0 = num(C, 41, 0), t1 = num(C, 42, 2 * Math.PI); if (t1 <= t0) t1 += 2 * Math.PI;
        const a = Math.hypot(mx, my), rot = Math.atan2(my, mx), n = 720, pts = [];
        for (let k = 0; k <= n; k++) {
          const t = t0 + (t1 - t0) * k / n, x = a * Math.cos(t), y = a * ratio * Math.sin(t);
          pts.push(tf([cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)]));
        }
        const full = Math.abs(t1 - t0 - 2 * Math.PI) < 1e-9;
        return { pts, len: plen(pts), closed: full, layer, type: e.type };
      }
      case "SPLINE": {
        const pts = splinePts(C);
        if (!pts || pts.length < 2) return null;
        const tp = pts.map(tf);
        const closed = (num(C, 70, 0) & 1) === 1 || dist(tp[0], tp[tp.length - 1]) <= TOL;
        return { pts: tp, len: plen(tp), closed, layer, type: e.type };
      }
      default:
        return null;
    }
  }
  function poly(vs, closed, layer, tf, s, type) {
    if (vs.length < 2) return null;
    const loop = closed ? [...vs, vs[0]] : vs;
    let pts = [], len = 0;
    for (let i = 0; i + 1 < loop.length; i++) {
      const b = bulgePts([loop[i][0], loop[i][1]], [loop[i + 1][0], loop[i + 1][1]], loop[i][2] || 0);
      len += b.len;
      pts = pts.concat(i === 0 ? b.pts : b.pts.slice(1));
    }
    const isClosed = closed || (dist(pts[0], pts[pts.length - 1]) <= TOL && pts.length > 2);
    return { pts: pts.map(tf), len: len * s, closed: isClosed, layer, type };
  }
  /** NURBS krivka (de Boor v homogénnych súradniciach); bez riadiacich bodov len lomená čiara cez fit body. */
  function splinePts(C) {
    const p = num(C, 71, 3), knots = all(C, 40), w = all(C, 41);
    const cx = all(C, 10), cy = all(C, 20);
    if (cx.length > p && knots.length === cx.length + p + 1) {
      const P = cx.map((x, i) => { const wi = w.length === cx.length ? w[i] : 1; return [x * wi, cy[i] * wi, wi]; });
      const n = P.length, t0 = knots[p], t1 = knots[n], steps = (n - p) * 200, out = [];
      for (let s = 0; s <= steps; s++) {
        const t = s === steps ? t1 - 1e-12 * (t1 - t0) : t0 + ((t1 - t0) * s) / steps;
        let k = p; while (k < n - 1 && knots[k + 1] <= t) k++;
        const d = []; for (let j = 0; j <= p; j++) d.push([...P[j + k - p]]);
        for (let r = 1; r <= p; r++) for (let j = p; j >= r; j--) {
          const i = j + k - p, den = knots[i + p - r + 1] - knots[i], a = den ? (t - knots[i]) / den : 0;
          for (let c = 0; c < 3; c++) d[j][c] = (1 - a) * d[j - 1][c] + a * d[j][c];
        }
        out.push([d[p][0] / d[p][2], d[p][1] / d[p][2]]);
      }
      return out;
    }
    const fx = all(C, 11), fy = all(C, 21);
    return fx.length > 1 ? fx.map((x, i) => [x, fy[i]]) : null;
  }
  const plen = (pts) => pts.slice(1).reduce((s, p, i) => s + dist(p, pts[i]), 0);

  /** Prejde entity vrátane vložených blokov (INSERT, aj vnorené). */
  function* walk(ents, blocks, T, layerOverride, depth = 0) {
    for (const e of ents) {
      if (e.type === "INSERT") {
        const b = blocks[str(e.codes, 2)];
        if (!b || depth > 8) continue;
        const ix = num(e.codes, 10, 0), iy = num(e.codes, 20, 0), sx = num(e.codes, 41, 1), sy = num(e.codes, 42, sx);
        const rot = num(e.codes, 50, 0) * Math.PI / 180, cr = Math.cos(rot), sr = Math.sin(rot);
        const inner = (p) => { const x = (p[0] - b.base[0]) * sx, y = (p[1] - b.base[1]) * sy; return T([ix + x * cr - y * sr, iy + x * sr + y * cr]); };
        inner.s = T.s * Math.abs(sx);
        const lay = str(e.codes, 8, "0");
        yield* walk(b.entities, blocks, inner, lay, depth + 1);
      } else {
        if (layerOverride && str(e.codes, 8, "0") === "0") e.codes.push([8, layerOverride]);
        yield [e, T];
      }
    }
  }

  // ---------------------------------------------------------------- obrysy
  function key(s) {
    if (s.circle) {
      const xs = s.pts.map((p) => p[0]), ys = s.pts.map((p) => p[1]);
      return `C${((Math.min(...xs) + Math.max(...xs)) / 2).toFixed(3)},${((Math.min(...ys) + Math.max(...ys)) / 2).toFixed(3)},${s.circle.toFixed(3)}`;
    }
    let pts = s.pts.map((p) => `${p[0].toFixed(3)},${p[1].toFixed(3)}`);
    if (s.closed) {
      if (pts.length > 1 && pts[0] === pts[pts.length - 1]) pts = pts.slice(0, -1);
      const k = pts.indexOf([...pts].sort()[0]);
      const fwd = pts.slice(k).concat(pts.slice(0, k));
      const rev = [...fwd].reverse(); rev.unshift(rev.pop());
      return "L" + [fwd.join(";"), rev.join(";")].sort()[0];
    }
    const a = pts.join(";"), b = [...pts].reverse().join(";");
    return "O" + (a < b ? a : b);
  }

  function chain(segs) {
    const loops = [], open = [];
    for (const s of segs) {
      if (s.closed) {
        const pts = dist(s.pts[0], s.pts[s.pts.length - 1]) <= TOL ? s.pts : [...s.pts, s.pts[0]];
        loops.push({ pts, len: s.len, closed: true, circle: s.circle });
      } else open.push(s);
    }
    // index koncových bodov na mriežke TOL → spájanie v lineárnom čase aj pri tisícoch čiar
    const cell = (p) => `${Math.round(p[0] / TOL)},${Math.round(p[1] / TOL)}`;
    const grid = new Map();
    const put = (p, k) => { const c = cell(p); if (!grid.has(c)) grid.set(c, []); grid.get(c).push(k); };
    open.forEach((s, k) => { put(s.pts[0], k); put(s.pts[s.pts.length - 1], k); });
    const near = (p) => {
      const gx = Math.round(p[0] / TOL), gy = Math.round(p[1] / TOL), out = [];
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) { const l = grid.get(`${gx + dx},${gy + dy}`); if (l) out.push(...l); }
      return out;
    };
    const used = new Array(open.length).fill(false);
    for (let i = 0; i < open.length; i++) {
      if (used[i]) continue;
      used[i] = true;
      let pts = [...open[i].pts], len = open[i].len, grown = true;
      while (dist(pts[0], pts[pts.length - 1]) > TOL && grown) {
        grown = false;
        for (const j of [...near(pts[pts.length - 1]), ...near(pts[0])]) {
          if (used[j]) continue;
          const s = open[j], end = pts[pts.length - 1];
          if (dist(end, s.pts[0]) <= TOL) pts = pts.concat(s.pts.slice(1));
          else if (dist(end, s.pts[s.pts.length - 1]) <= TOL) pts = pts.concat([...s.pts].reverse().slice(1));
          else if (dist(pts[0], s.pts[s.pts.length - 1]) <= TOL) pts = s.pts.slice(0, -1).concat(pts);
          else if (dist(pts[0], s.pts[0]) <= TOL) pts = [...s.pts].reverse().slice(0, -1).concat(pts);
          else continue;
          used[j] = true; len += s.len; grown = true;
          break;
        }
      }
      loops.push({ pts, len, closed: dist(pts[0], pts[pts.length - 1]) <= TOL && pts.length > 3 });
    }
    return loops;
  }

  const area = (pts) => Math.abs(pts.reduce((s, p, i) => { const q = pts[(i + 1) % pts.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
  const bbox = (pts) => pts.reduce((b, p) => [Math.min(b[0], p[0]), Math.min(b[1], p[1]), Math.max(b[2], p[0]), Math.max(b[3], p[1])], [Infinity, Infinity, -Infinity, -Infinity]);
  function inPoly(p, poly) {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[i], b = poly[j];
      if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
    }
    return c;
  }
  function inside(inner, outer) {
    const a = inner.bbox, b = outer.bbox;
    if (a[0] < b[0] - TOL || a[1] < b[1] - TOL || a[2] > b[2] + TOL || a[3] > b[3] + TOL) return false;
    if (a[0] === b[0] && a[1] === b[1] && a[2] === b[2] && a[3] === b[3]) return false;
    return inPoly(inner.pts[0], outer.pts);
  }

  /** Hlavná funkcia: text DXF → {ok, error?, warnings, length, width, cut_length, pierces, area, holes, minHole, bends, loops (mm)}. */
  function analyze(text) {
    const D = sections(pairs(text));
    const [scale, unit] = UNITS[D.header.insunits ?? 0] || [1, null];
    const warnings = [];
    if (!unit) warnings.push("DXF neuvádza jednotky — počítam v mm.");
    const T = (p) => [p[0] * scale, p[1] * scale];
    T.s = scale;
    let segs = [], bends = 0;
    const bendSegs = [];   // web: geometria ohybových čiar len na vykreslenie vo výkrese, výpočet sa nemení
    for (const [e, tr] of walk(D.entities, D.blocks, T)) {
      const layer = str(e.codes, 8, "0");
      if (BEND.test(layer) && ["LINE", "LWPOLYLINE", "POLYLINE"].includes(e.type)) {
        bends++;
        const b = segment(e, tr);
        if (b && b.pts.length >= 2 && b.pts.every((p) => Number.isFinite(p[0]) && Number.isFinite(p[1]))) bendSegs.push(b.pts);
        continue;
      }
      if (NON_CUT.test(layer)) continue;
      const s = segment(e, tr);
      if (s && s.pts.length >= 2 && s.pts.every((p) => Number.isFinite(p[0]) && Number.isFinite(p[1]))) segs.push(s);
    }
    const seen = new Set(), before = segs.length;
    segs = segs.filter((s) => { const k = key(s); if (seen.has(k)) return false; seen.add(k); return true; });
    if (segs.length < before) warnings.push(`${before - segs.length} duplicitných čiar sa počíta raz.`);
    if (!segs.length) return { ok: false, error: "V DXF nie je žiadny obrys na rezanie (len texty, kóty alebo vylúčené vrstvy).", warnings };
    const loops = chain(segs);
    for (const lp of loops) lp.bbox = bbox(lp.pts);
    const closed = loops.filter((l) => l.closed), openL = loops.filter((l) => !l.closed);
    if (openL.length) {
      // voľné čiary vnútri jedného uzavretého dielu = pomocné čiary / ohyby / značenie, nie medzera v obryse
      const outers = closed.filter((l) => !closed.some((o) => o !== l && inside(l, o)));
      const within = outers.length === 1 && openL.every((l) => { const k = Math.floor((l.pts.length - 1) / 2), a = l.pts[k], b = l.pts[k + 1] || a; return inPoly([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], outers[0].pts); });
      if (within) {
        const lays = [...new Set(segs.filter((sg) => !sg.closed).map((sg) => sg.layer))].join(", ");
        return { ok: false, error: `Vnútri dielu je ${openL.length} voľných čiar (vrstva ${lays}) — môžu to byť ohyby alebo značenie. Ak sa nerežú, daj ich do vrstvy BEND / MARK alebo ich z DXF odstráň.`, warnings, loops };
      }
      return { ok: false, error: "Obrys v DXF nie je uzavretý (medzery medzi čiarami) — dĺžka rezu by bola nespoľahlivá.", warnings, loops };
    }
    for (const l of closed) l.depth = closed.filter((o) => o !== l && inside(l, o)).length;
    const top = closed.filter((l) => l.depth === 0);
    if (closed.some((l) => l.depth >= 2)) {
      return { ok: false, error: "DXF obsahuje rám alebo pohľady (obrys vnútri otvoru) — nahraj DXF len s dielmi, bez rámu výkresu.", warnings, loops: closed };
    }
    const parts = top.map((outer) => partOf(outer, closed.filter((l) => l.depth === 1 && inside(l, outer))));
    if (parts.length === 1) {
      const [ox, oy] = top[0].bbox;
      const bendLines = bendSegs.map((pts) => pts.map((p) => [p[0] - ox, p[1] - oy]));
      return { ok: true, warnings, unit: unit || "mm", ...parts[0], bends, bendLines, parts: [{ ...parts[0], bends, count: 1 }] };
    }
    // viac dielov (napr. rozloženie na tabuľu): rovnaké diely spolu, poradie od najväčšieho
    const groups = new Map();
    for (const p of parts) {
      const k = [p.length.toFixed(1), p.width.toFixed(1), Math.round(p.cut_length), p.pierces, Math.round(p.area / 10)].join("|");
      if (groups.has(k)) groups.get(k).count++; else groups.set(k, { ...p, bends: 0, count: 1 });
    }
    if (bends) warnings.push(`V súbore je ${bends} ohybových čiar — pri viacerých dieloch sa nepriraďujú, doplň počet ohybov pri dieli.`);
    const uniq = [...groups.values()].sort((a, b) => b.area - a.area);
    return { ok: true, multi: true, warnings, unit: unit || "mm", ...uniq[0], bends: 0, parts: uniq, total: parts.length };
  }

  /** Jeden diel: vonkajší obrys + jeho otvory → rozmery, rez, prepichy, plocha, obrysy posunuté do 0,0. */
  function partOf(outer, holes) {
    const [x0, y0, x1, y1] = outer.bbox;
    const round = holes.filter((h) => h.circle);
    return {
      length: Math.max(x1 - x0, y1 - y0), width: Math.min(x1 - x0, y1 - y0), bbox: [0, 0, x1 - x0, y1 - y0],
      cut_length: outer.len + holes.reduce((s, h) => s + h.len, 0),
      pierces: 1 + holes.length,
      area: area(outer.pts) - holes.reduce((s, h) => s + area(h.pts), 0),
      holes: holes.length, roundHoles: round.length,
      minHole: round.length ? Math.min(...round.map((h) => 2 * h.circle)) : null,
      loops: [outer, ...holes].map((l) => ({ pts: l.pts.map((p) => [p[0] - x0, p[1] - y0]), outer: l === outer, len: l.len })),
    };
  }

  const api = { analyze };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.DXF = api;
})(typeof window !== "undefined" ? window : globalThis);
