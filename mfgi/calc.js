/* Webová kalkulačka — rovnaké vzorce ako src/mfgi/costing/engine.py (material_cost/v1, laser_cutting/v1, …).
   Sadzby sú UKÁŽKOVÉ (knowledge_demo, D-043). Parita s enginom: tests/unit/test_web_calc.py. */
(function (root) {
  "use strict";

  const DEMO_RATES = {
    currency: "EUR",
    materials: [
      { id: "S235JR", group: "steel", density: 7850, price: 1.2 },
      { id: "S355J2+N", group: "steel", density: 7850, price: 1.4 },
      { id: "DC01", group: "steel", density: 7850, price: 1.3 },
      { id: "1.4301", group: "stainless_steel", density: 7900, price: 4.5 },
      { id: "EN AW-5754", group: "aluminium", density: 2670, price: 5.0 },
    ],
    laser: {
      rate: 90, setup_min: 15, max_x: 3000, max_y: 1500,
      // [skupina, hrúbka od, do, rýchlosť mm/min]
      speed: [["steel", 0.5, 3, 4000], ["steel", 3.01, 8, 2000], ["steel", 8.01, 20, 800],
              ["stainless_steel", 0.5, 12, 1500], ["aluminium", 0.5, 10, 2500]],
      pierce_s: { steel: 1.5, stainless_steel: 2, aluminium: 1 },
    },
    bending: { rate: 50, setup_min: 20, per_bend_s: 15, max_thickness: 10, max_length: 3000 },
    threading: { rate: 40, setup_min: 10, per_piece_s: 30 },
    coating: { per_m2: 12, min_charge: 40, max_length: 2500 },
    utilization: 0.75,
    sheet: { x: 3000, y: 1500, margin: 10, gap: 8 },
    packaging_per_piece: 0.3,
    logistics_per_batch: 25,
    overhead_pct: 15,
    markup_pct: 20,
    rounding: 0.05,
    vat_pct: 23,
  };

  const r4 = (x) => Math.round(x * 10000) / 10000;
  const fmt = (x, d = 2) => Number(x).toLocaleString("sk-SK", { minimumFractionDigits: d, maximumFractionDigits: d });

  /** Rozmery a odhady dielu — čo zadal človek a čo sa dopočítalo (odhad je vždy označený). */
  function prepare(item, R) {
    const errors = [], estimates = [], notes = [];
    const mat = R.materials.find((m) => m.id === item.material);
    if (!mat) errors.push("Vyber materiál.");
    const t = num(item.thickness), L = num(item.length), W = num(item.width);
    if (!(t > 0)) errors.push("Zadaj hrúbku plechu (mm).");
    if (!(L > 0) || !(W > 0)) errors.push("Zadaj rozmery dielu (dĺžka × šírka v mm).");
    if (errors.length) return { errors };
    let area = num(item.area);
    if (!(area > 0)) { area = L * W; estimates.push(`plocha = celý obdĺžnik ${fmt(L, 0)} × ${fmt(W, 0)} mm (bez otvorov)`); }
    let mass = num(item.weight);
    if (!(mass > 0)) {
      mass = r4(area * t * mat.density / 1e9);
      (num(item.area) > 0 ? notes : estimates).push(`hmotnosť = plocha × hrúbka × hustota = ${fmt(mass, 3)} kg`);
    }
    let cut = num(item.cut_length);
    if (!(cut > 0)) { cut = 2 * (L + W); estimates.push(`dĺžka rezu = obvod obdĺžnika ${fmt(cut, 0)} mm (bez otvorov)`); }
    let pierces = num(item.pierces);
    if (!(pierces >= 1)) { pierces = 1; estimates.push("1 prepich (len vonkajší obrys)"); }
    const bends = Math.max(0, Math.round(num(item.bends) || 0));
    const long = Math.max(L, W), short = Math.min(L, W);
    const laser = R.laser;
    const row = laser.speed.find(([g, a, b]) => g === mat.group && t >= a && t <= b);
    if (!row) errors.push(`Laser nereže ${mat.id} hrúbky ${fmt(t, 1)} mm (podľa ukážkových strojov).`);
    if (long > laser.max_x || short > laser.max_y) errors.push(`Diel je väčší ako stôl lasera ${laser.max_x} × ${laser.max_y} mm.`);
    if (bends && (t > R.bending.max_thickness || long > R.bending.max_length)) errors.push(`Ohraňovací lis neohne ${fmt(t, 1)} mm / ${fmt(long, 0)} mm.`);
    if (item.coating && long > R.coating.max_length) errors.push(`Diel je dlhší ako lakovňa (${R.coating.max_length} mm).`);
    const nesting = nest(L, W, area, R);
    return { errors, estimates, notes, mat, t, L, W, area, mass, cut, pierces, bends, speed: row && row[3], nesting };
  }

  /** Rozloženie na tabuľu podľa obdĺžnika okolo dielu (oba smery), využitie = plocha dielov / plocha tabule. */
  function nest(length, width, area, R) {
    const S = R.sheet || DEMO_RATES.sheet;
    const fit = (a, b) => Math.max(0, Math.floor((S.x - 2 * S.margin + S.gap) / (a + S.gap))) * Math.max(0, Math.floor((S.y - 2 * S.margin + S.gap) / (b + S.gap)));
    const n1 = fit(length, width), n2 = fit(width, length);
    const rotated = n2 > n1, perSheet = Math.max(n1, n2);
    return { perSheet, rotated, utilization: perSheet ? (perSheet * area) / (S.x * S.y) : 0, sheet: S };
  }

  function num(v) {
    if (v === null || v === undefined || v === "") return NaN;
    return Number(String(v).replace(/\s/g, "").replace(",", "."));
  }

  /** Jeden diel × jedno množstvo → riadky nákladov, náklad/ks, cena/ks. */
  function calcQuantity(p, item, q, R, opts) {
    const lines = [];
    const add = (group, label, formula, perBatch, machine = null, minutes = 0) => lines.push({ group, label, formula, perBatch, machine, minutes });
    const perMin = (rate) => rate / 60;
    const material = p.mass * p.mat.price * q;
    add("Materiál", "Materiál", `${fmt(p.mass, 3)} kg × ${fmt(p.mat.price)} €/kg × ${q} ks`, material);
    const u = opts.useNesting && p.nesting.utilization > 0 ? Math.min(0.95, p.nesting.utilization) : R.utilization;
    const uLabel = opts.useNesting && p.nesting.utilization > 0 ? `využitie tabule ${fmt(u * 100, 0)} % (${p.nesting.perSheet} ks na tabuľu)` : `využitie ${fmt(u * 100, 0)} %`;
    add("Materiál", "Odpad z tabule", `materiál × (1/využitie − 1), ${uLabel}`, material * (1 / u - 1));
    const L = R.laser;
    add("Výroba", "Laser — príprava", `${L.setup_min} min × ${fmt(L.rate)} €/h`, L.setup_min * perMin(L.rate), "Laser", L.setup_min);
    const lm = p.cut / p.speed + p.pierces * L.pierce_s[p.mat.group] / 60;
    add("Výroba", "Laser — rezanie", `${fmt(lm, 3)} min/ks × ${fmt(L.rate)} €/h × ${q} ks`, lm * perMin(L.rate) * q, "Laser", lm * q);
    if (p.bends) {
      const B = R.bending, bm = p.bends * B.per_bend_s / 60;
      add("Výroba", "Ohýbanie — príprava", `${B.setup_min} min × ${fmt(B.rate)} €/h`, B.setup_min * perMin(B.rate), "Ohraňovací lis", B.setup_min);
      add("Výroba", "Ohýbanie", `${p.bends} ohybov × ${B.per_bend_s} s × ${q} ks`, bm * perMin(B.rate) * q, "Ohraňovací lis", bm * q);
    }
    if (item.threading) {
      const T = R.threading, tm = T.per_piece_s / 60;
      add("Výroba", "Závity — príprava", `${T.setup_min} min × ${fmt(T.rate)} €/h`, T.setup_min * perMin(T.rate), "Závitovačka", T.setup_min);
      add("Výroba", "Závity", `${T.per_piece_s} s/ks × ${q} ks`, tm * perMin(T.rate) * q, "Závitovačka", tm * q);
    }
    if (item.coating) {
      const C = R.coating, m2 = 2 * p.area / 1e6, raw = m2 * C.per_m2 * q;
      add("Povrch", "Prášková farba", `${fmt(m2, 4)} m² (obe strany) × ${fmt(C.per_m2)} €/m² × ${q} ks, min. ${fmt(C.min_charge)} €`, Math.max(raw, C.min_charge));
    }
    add("Ostatné", "Balenie", `${fmt(R.packaging_per_piece)} € × ${q} ks`, R.packaging_per_piece * q);
    add("Ostatné", "Doprava", "za dávku", R.logistics_per_batch);
    const base = lines.reduce((s, l) => s + l.perBatch, 0);
    add("Ostatné", "Réžia", `${R.overhead_pct} % zo všetkých nákladov`, base * R.overhead_pct / 100);
    const costBatch = lines.reduce((s, l) => s + l.perBatch, 0);
    const costPiece = costBatch / q;
    const step = R.rounding;
    const price = Math.round((costPiece * (1 + R.markup_pct / 100)) / step + 1e-9) * step;
    return { quantity: q, lines, costBatch, costPiece, price: Math.round(price * 100) / 100 };
  }

  function calcItem(item, quantities, R = DEMO_RATES, opts = {}) {
    const p = prepare(item, R);
    if (p.errors.length) return { errors: p.errors, estimates: p.estimates || [], results: [] };
    if (opts.useNesting && p.nesting.perSheet === 0) return { errors: ["Diel sa nezmestí na tabuľu."], estimates: p.estimates, results: [] };
    return { errors: [], estimates: p.estimates, notes: p.notes, part: p, results: quantities.map((q) => calcQuantity(p, item, q, R, opts)) };
  }

  function parseQuantities(text) {
    return [...new Set(String(text).split(/[\s,;/]+/).map(Number).filter((n) => Number.isInteger(n) && n > 0))].sort((a, b) => a - b);
  }

  /** Kontrola vyrobiteľnosti (DFM) — len to, čo vieme overiť z údajov a ukážkových strojov. */
  function dfm(item, part, dxfInfo, R = DEMO_RATES) {
    const out = [];
    if (!part) return out;
    const t = part.t;
    out.push({ ok: true, text: `Laser: ${part.mat.id} ${fmt(t, 1)} mm je v rozsahu stroja` });
    out.push({ ok: true, text: `Rozmer ${fmt(part.L, 0)} × ${fmt(part.W, 0)} mm sa zmestí na stôl ${R.laser.max_x} × ${R.laser.max_y} mm` });
    if (dxfInfo && dxfInfo.minHole != null) {
      out.push(dxfInfo.minHole >= t
        ? { ok: true, text: `Najmenší otvor ⌀${fmt(dxfInfo.minHole, 1)} mm ≥ hrúbka plechu` }
        : { ok: false, text: `Otvor ⌀${fmt(dxfInfo.minHole, 1)} mm je menší ako hrúbka ${fmt(t, 1)} mm — laser ho nemusí vyrezať čisto (zvážiť vŕtanie)` });
    }
    if (Math.min(part.L, part.W) < 10) out.push({ ok: false, text: "Diel je menší ako 10 mm — môže prepadnúť roštom (mikrospoje)" });
    if (part.bends) out.push({ ok: true, text: `${part.bends} ohyb(y) na ohraňovacom lise do ${R.bending.max_thickness} mm` });
    if (item.coating) out.push({ ok: true, text: `Prášková farba: dĺžka do ${R.coating.max_length} mm` });
    return out;
  }

  /* D-047: rovnaké označenie ako aplikácia, PDF a Excel. Verejná kalkulačka nemá ako sadzbu overiť —
     zmena sadzby v prehliadači ju neoverí, preto stav nikdy nie je VERIFIED a označenie je vždy. */
  const LABEL_SK = "DEMONŠTRAČNÁ KALKULÁCIA – NIE JE ZÁVÄZNOU CENOVOU PONUKOU";
  const LABEL_EN = "DEMO CALCULATION – NOT A COMMERCIAL QUOTATION";
  const leaves = (o, p = "") => Object.entries(o).flatMap(([k, v]) => (v && typeof v === "object" && !Array.isArray(v) ? leaves(v, p + k + ".") : [[p + k, v]]));
  /** { status: "DEMO" | "UNVERIFIED", changed, total, text } — DEMO kým ostáva aspoň jedna ukážková sadzba. */
  function rateStatus(R = DEMO_RATES) {
    const demo = Object.fromEntries(leaves(DEMO_RATES).map(([k, v]) => [k, JSON.stringify(v)]));
    const all = leaves(R).filter(([k]) => k in demo);
    const changed = all.filter(([k, v]) => JSON.stringify(v) !== demo[k]).length;
    const total = Object.keys(demo).length;
    const status = changed < total ? "DEMO" : "UNVERIFIED";
    const text = status === "DEMO"
      ? (changed ? `Sadzby: DEMO — ${total - changed} z ${total} sú ukážkové (vymyslené), ${changed} upravené v prehliadači a neoverené.` : "Sadzby: DEMO — vymyslené ukážkové čísla, nie ceny žiadnej firmy.")
      : "Sadzby: NEOVERENÉ — zadané v prehliadači, nepotvrdila ich oprávnená osoba.";
    return { status, changed, total, text, labelled: true };
  }

  const api = { DEMO_RATES, calcItem, parseQuantities, fmt, nest, dfm, rateStatus, LABEL_SK, LABEL_EN };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Calc = api;
})(typeof window !== "undefined" ? window : globalThis);
