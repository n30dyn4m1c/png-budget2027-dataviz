/* Following the kina: fiscal tools (edition 2027.3, phase 5).
   Plain D3 v7 (site/vendor/), no build step. Loaded after site/paper.js and before site/router.js.
   Data: window.PAPER.tools (scripts/build_paper_data.py, section 11), built from data/source/ and, for the few
   inputs the Budget tables do not print, data/source/external_context.csv (each with its verification_status).

   Components (each a figure card, class "fig xcard", built by site/figure-card.js: Save image PNG 2x / SVG,
   audit tray with Table / Sources & checks / Notes / Export):
     bridge     #fig-bridge    gross appropriation (Vol 2A T1) -> net total expenditure (Vol 1 T7), horizontal
                               waterfall; every step from a printed table; D36 is the only balancing item
     stress     #fig-stress    "What breaks the K250m surplus?": presets, five sliders, Reset, live balance,
                               debt-to-GDP, driver waterfall and the exact formula with today's numbers (D37, D38)
                               anchor #stress-test
     arrears    #fig-arrears   2027 provision for past liabilities against arrears paid, and Table 23's
                               appropriated-vs-paid history; acknowledged stocks appear only from external_context
                               rows named arrears_stock_* (none yet), flagged ⚑ while unverified (D39)
     tax        #fig-tax       personal income tax under the 2026 and 2027 schedules, an illustrative GST
                               exemption estimate and "Your 2027 tax receipt" from Table 22 shares (D40, D41)
                               anchor #tax-calculator
   Fiscal-cycle hooks: rows in data/source/actuals_history.csv (PAPER.tools.reality) switch on "Budget vs reality"
   markers here (stress-tester) and in the explorer's plan small multiples (site/explorer-viz.js); no code change.

   API (window.KINA): tools.stress.set(presetId | {g, mv, el, sw, ar}), tools.stress.state(), tools.tax.set(annual),
   tools.tax.state(), tools.formula(state) -> result object (same formula as build_paper_data.stress()). */
(function () {
  "use strict";
  var K = window.KINA = window.KINA || {};
  var P = window.PAPER || {}, T = P.tools;
  if (!window.d3 || !T) return;

  var C = {
    ink: "#191919", ink2: "#5c5c5c", grey: "#8a8a8a", light: "#d9d9d9", blue: "#257de0", sky: "#7fb7ef",
    aqua: "#009e7f", violet: "#6a4ce2", ochre: "#b7791f", green: "#008a17", red: "#ec4647", orange: "#e0601f",
    up: "#0f6b7a", down: "#8b1e5b"
  };
  var f0 = d3.format(",.0f"), f1 = d3.format(",.1f"), f2 = d3.format(",.2f");
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function byId(id) { return document.getElementById(id); }
  function num(v) { return typeof v === "number" && isFinite(v) ? v : 0; }
  function km(v, dp) { // kina millions, signed with a true minus
    if (v == null || !isFinite(v)) return "–";
    return (v < 0 ? "−" : "") + "K" + (dp === 0 ? f0 : f1)(Math.abs(v)) + "m";
  }
  function kbn(v) { return (v < 0 ? "−" : "") + "K" + f1(Math.abs(v) / 1000) + "bn"; }
  function sk(v, dp) { return (v > 0 ? "+" : v < 0 ? "−" : "±") + "K" + (dp === 0 ? f0 : f1)(Math.abs(v)) + "m"; }
  function kina(v) { return (v < 0 ? "−" : "") + "K" + f0(Math.abs(v)); }
  function pp(v) { return (v > 0 ? "+" : v < 0 ? "−" : "±") + f1(Math.abs(v)) + "pp"; }
  function tip(evt, html) { if (K.showTip) K.showTip(evt, html); }
  function untip() { if (K.hideTip) K.hideTip(); }
  function UN() { return K.units || null; }
  function cv(v, ctx) { return UN() ? UN().convert(v, ctx) : v; }
  function fo(c, ctx) { return UN() ? UN().fmt.out(c, ctx) : km(c); }
  function tk(ctx, max) { // the units tick, but in millions when the axis stops below K5bn (avoids "K1bn, K1bn")
    var u = UN() ? UN().current() : "nominal";
    if (max != null && Math.abs(max) < 5000 && (u === "nominal" || u === "real" || u === "usd")) {
      var pre = u === "usd" ? "US$" : "K";
      return function (v) { return (v < 0 ? "−" : "") + pre + f0(Math.abs(v)) + "m"; };
    }
    return UN() ? UN().tick(ctx) : function (v) { return km(v, 0); };
  }
  function flag(status) {
    return status === "needs_author_verification" ? ' <span class="ft-flag" title="Not from a Budget table in data/source/: awaiting the author\'s check (external_context.csv)">⚑ unverified</span>' : "";
  }
  function wrap(t, n) {
    var out = [], line = "";
    String(t).split(/\s+/).forEach(function (w) {
      if ((line + " " + w).trim().length > n && line) { out.push(line); line = w; } else line = (line + " " + w).trim();
    });
    if (line) out.push(line);
    return out;
  }
  function seg(hostEl, label, opts, val, onChange) {
    var w = d3.select(hostEl).append("div").attr("class", "xseg");
    w.append("span").attr("class", "xseg-k").text(label);
    var g = w.append("div").attr("class", "seg").attr("role", "group").attr("aria-label", label);
    opts.forEach(function (o) {
      g.append("button").attr("type", "button").attr("data-v", o.value).attr("aria-pressed", String(o.value === val)).text(o.label)
        .on("click", function () { g.selectAll("button").attr("aria-pressed", "false"); d3.select(this).attr("aria-pressed", "true"); onChange(o.value); });
    });
    return { el: w, set: function (v) { g.selectAll("button").attr("aria-pressed", function () { return String(this.getAttribute("data-v") === String(v)); }); } };
  }
  function table(id, cols, rows, caption) {
    var h = byId(id);
    if (!h) return;
    h.innerHTML = '<table class="tbl">' + (caption ? "<caption>" + esc(caption) + "</caption>" : "") + "<thead><tr>" +
      cols.map(function (c) { return '<th scope="col"' + (c.num ? ' class="num"' : "") + ">" + esc(c.label) + "</th>"; }).join("") + "</tr></thead><tbody>" +
      rows.map(function (r) { return "<tr" + (r._cls ? ' class="' + r._cls + '"' : "") + ">" + cols.map(function (c) { var v = c.get(r); return "<td" + (c.num ? ' class="num"' : "") + ">" + (v == null ? "–" : v) + "</td>"; }).join("") + "</tr>"; }).join("") +
      "</tbody></table>";
    if (K.tableSort) K.tableSort(h.querySelector("table"));
  }
  var redraws = [];
  function onRedraw(fn) {
    redraws.push(fn);
  }
  var lastW = window.innerWidth, rt;
  window.addEventListener("resize", function () {
    if (window.innerWidth === lastW) return;
    lastW = window.innerWidth;
    clearTimeout(rt);
    rt = setTimeout(function () { redraws.forEach(function (f) { try { f(); } catch (e) { if (window.console) console.error(e); } }); }, 160);
  });
  if (UN()) UN().onChange(function () { redraws.forEach(function (f) { try { f(); } catch (e) { if (window.console) console.error(e); } }); });
  function hatch(svg, id) {
    var p = svg.append("defs").append("pattern").attr("id", id).attr("patternUnits", "userSpaceOnUse")
      .attr("width", 6).attr("height", 6).attr("patternTransform", "rotate(45)");
    p.append("rect").attr("width", 6).attr("height", 6).attr("fill", "#f1f1f1");
    p.append("line").attr("x1", 0).attr("y1", 0).attr("x2", 0).attr("y2", 6).attr("stroke", "#b5b5b5").attr("stroke-width", 2);
  }

  /* ------------------------------------------------------------------ horizontal waterfall (bridge and stress drivers)
     rows: [{label, value, kind: "total"|"subtotal"|"step", color, note, src}]; values in the chart's own unit.
     Each row: label above, bar below, connector to the next row. Returns {svg, x, rowY(i), W, H}. */
  function waterfall(el, rows, opt) {
    opt = opt || {};
    var W = el.clientWidth || 680, narrow = W < 560;
    var lab = narrow ? 16 : 17, bh = narrow ? 15 : 18, gap = narrow ? 9 : 11, rh = lab + bh + gap;
    var top = opt.top || 6, H = top + rows.length * rh + (opt.axis === false ? 4 : 26);
    var run = 0, segs = rows.map(function (r) {
      var a, b;
      if (r.kind === "total" || r.kind === "subtotal") { a = 0; b = r.value; run = r.value; }
      else { a = run; b = run + r.value; run = b; }
      return { r: r, a: a, b: b };
    });
    var lo = d3.min(segs, function (s) { return Math.min(s.a, s.b); }), hi = d3.max(segs, function (s) { return Math.max(s.a, s.b); });
    if (opt.domain) { lo = Math.min(lo, opt.domain[0]); hi = Math.max(hi, opt.domain[1]); }
    var x = d3.scaleLinear().domain([Math.min(0, lo), Math.max(0, hi)]).nice().range([opt.padL || 4, W - (narrow ? 64 : 84)]);
    var svg = d3.select(el).append("svg").attr("viewBox", [0, 0, W, H]).attr("role", "img").attr("aria-label", opt.aria || "Waterfall chart");
    hatch(svg, opt.hatchId || "ft-hatch");
    var ticks = x.ticks(narrow ? 4 : 6);
    svg.append("g").attr("class", "grid").selectAll("line").data(ticks).join("line").attr("x1", x).attr("x2", x).attr("y1", top).attr("y2", H - 22);
    if (opt.axis !== false) {
      svg.append("g").attr("class", "axis").selectAll("text").data(ticks).join("text").attr("x", x).attr("y", H - 8).attr("text-anchor", "middle").text(opt.tick || String);
    }
    if (x.domain()[0] < 0) svg.append("line").attr("class", "zero").attr("x1", x(0)).attr("x2", x(0)).attr("y1", top).attr("y2", H - 22);
    var rowY = function (i) { return top + i * rh; };
    var g = svg.append("g").selectAll("g").data(segs).join("g").attr("class", "ft-wf-row")
      .attr("transform", function (s, i) { return "translate(0," + rowY(i) + ")"; });
    g.append("text").attr("class", function (s) { return "lab ft-wf-lab" + (s.r.kind !== "step" ? " tot" : ""); }).attr("x", 4).attr("y", lab - 3)
      .text(function (s) { return s.r.label; })
      .each(function () { // shorten labels that do not fit
        var t = d3.select(this), s = t.text(), full = s;
        while (this.getComputedTextLength && this.getComputedTextLength() > W - 8 && s.length > 8) { s = s.slice(0, -2); t.text(s + "…"); }
        if (s !== full) t.append("title").text(full);
      });
    g.append("rect").attr("y", lab).attr("height", bh).attr("rx", 1.5)
      .attr("x", function (s) { return x(Math.min(s.a, s.b)); })
      .attr("width", function (s) { return Math.max(1.5, Math.abs(x(s.b) - x(s.a))); })
      .attr("fill", function (s) { return s.r.fill || s.r.color || C.grey; })
      .attr("stroke", function (s) { return s.r.stroke || null; }).attr("stroke-width", function (s) { return s.r.stroke ? 1.2 : null; });
    g.append("text").attr("class", "val").attr("y", lab + bh / 2).attr("dy", "0.33em")
      .attr("x", function (s) { return x(Math.max(s.a, s.b)) + 5; })
      .text(function (s) { return s.r.text != null ? s.r.text : (s.r.kind === "step" ? (s.r.value > 0 ? "+" : "") : "") + (opt.fmt || String)(s.r.value); });
    // Connectors: the running total carried from one row to the next.
    segs.forEach(function (s, i) {
      if (i === segs.length - 1) return;
      var nx = segs[i + 1], xv = x(nx.r.kind === "step" ? nx.a : s.b);
      if (nx.r.kind !== "step") return;
      svg.append("line").attr("class", "ft-conn").attr("x1", xv).attr("x2", xv).attr("y1", rowY(i) + lab + bh).attr("y2", rowY(i + 1) + lab);
    });
    g.on("pointermove", function (evt, s) {
      tip(evt, "<b>" + esc(s.r.label) + "</b>" + (s.r.tip || (opt.fmt || String)(s.r.value)) + (s.r.note ? "<br>" + esc(s.r.note) : "") + (s.r.src ? '<span class="tiprow">' + esc(s.r.src) + "</span>" : ""));
    }).on("pointerleave", untip);
    return { svg: svg, x: x, rowY: rowY, W: W, H: H, lab: lab, bh: bh, segs: segs };
  }

  /* ================================================================== 1. appropriation bridge */
  function bridge() {
    var fig = byId("bridge-chart");
    if (!fig) return;
    var B = T.bridge, COL = [C.ink2, C.grey, C.grey, C.light, C.ochre, C.violet, C.light, C.ink];
    function draw() {
      fig.innerHTML = "";
      var ctx = { year: 2027 };
      var rows = B.map(function (b, i) {
        var c = cv(b.value, ctx);
        return {
          label: b.step, value: c, kind: b.kind, note: b.note,
          fill: i === 1 || i === 2 ? "url(#ft-hatch-b)" : i === 6 ? "#efefef" : COL[i], stroke: i === 1 || i === 2 ? C.grey : i === 3 || i === 6 ? C.grey : null,
          src: b.doc + (b.table ? ", " + b.table : "") + (b.page ? ", p. " + b.page : ""), tip: fo(c, ctx) + (UN() && UN().current() !== "nominal" ? " (" + km(b.value) + " as printed)" : "")
        };
      });
      var wf = waterfall(fig, rows, { aria: "Waterfall from the K52,844.3 million gross appropriation to K33,123.2 million of net total expenditure", fmt: function (v) { return fo(v, ctx); }, tick: tk(ctx, 1e9), hatchId: "ft-hatch-b" });
      // Callouts: why Figure 1 leaves the rollover out; the end point is Figure 1's total.
      var s1 = wf.segs[1], s2 = wf.segs[2], last = wf.segs[wf.segs.length - 1];
      if (K.annotate) {
        var narrow = wf.W < 560;
        K.annotate(wf.svg, [
          { x: wf.x((s1.a + s1.b) / 2), y: wf.rowY(1) + wf.lab + wf.bh, dx: narrow ? 0 : 40, dy: narrow ? 0 : 3.2 * (wf.lab + wf.bh + 10), wrap: 40,
            text: "K21.8bn repays loans, mostly Treasury bills refinanced within the year: financing, not spending, so Figure 1 leaves it out" },
          { x: wf.x(last.b), y: wf.rowY(wf.segs.length - 1) + wf.lab + wf.bh / 2, dx: narrow ? 0 : 110, dy: narrow ? 0 : -4, wrap: 30, text: "= Figure 1's spending total" }
        ]);
      }
      if (K.figUnit) K.figUnit("fig-bridge", ctx);
      table("bridge-table", [
        { label: "Step", get: function (b) { return esc(b.step); } },
        { label: "K million", num: true, get: function (b) { return (b.kind === "step" && b.value > 0 ? "+" : "") + f1(b.value).replace("-", "−"); } },
        { label: "Running total", num: true, get: function (b) { return f1(b._run); } },
        { label: "Source", get: function (b) { return esc(b.doc + (b.table ? ", " + b.table : "") + (b.page ? ", p. " + b.page : "")); } }
      ], (function () { var run = 0; return B.map(function (b) { run = b.kind === "step" ? run + b.value : b.value; return Object.assign({ _run: run, _cls: b.kind !== "step" ? "tot" : null }, b); }); })(),
      "Kina millions as printed. The steps add exactly to Volume 1's total (checked).");
    }
    draw();
    onRedraw(draw);
  }

  /* ================================================================== 2. stress-tester */
  var S = T.stress, SB = S.base;
  function formula(st) {
    var dTax = SB.tax_ex_mpt * SB.buoyancy * st.g / 100, dMpt = SB.mpt * st.mv, dSwap = -(1 - st.sw) * SB.swap;
    var dRev = dTax + dMpt + dSwap, dExp = st.el + st.ar + dSwap;
    var bal = SB.balance + dRev - dExp, gdp = SB.gdp + SB.nrgdp * st.g / 100, debt = SB.debt - (bal - SB.balance);
    return { dTax: dTax, dMpt: dMpt, dSwap: dSwap, dRev: dRev, dExp: dExp, revenue: SB.revenue + dRev, spending: SB.spending + dExp,
      balance: bal, gdp: gdp, debt: debt, debt_pct: 100 * debt / gdp, base_pct: 100 * SB.debt / SB.gdp, owed: (1 - st.sw) * SB.swap };
  }
  K.tools = K.tools || {};
  K.tools.formula = formula;
  function stress() {
    var root = byId("stress-ui"), fig = byId("stress-chart");
    if (!root || !fig) return;
    var presets = S.presets, st = {};
    var SL = [
      { k: "g", label: "Non-resource GDP growth shock", unit: "pp", min: -3, max: 2, step: 0.1,
        help: "Percentage points against Treasury's " + f1(SB.nr_real_growth) + "% real (" + f1(SB.nr_nominal_growth) + "% nominal) non-resource growth for 2027",
        show: function (v) { return (v > 0 ? "+" : v < 0 ? "−" : "") + f1(Math.abs(v)) + " pp"; } },
      { k: "mv", label: "Mining and petroleum tax variance", unit: "%", min: -30, max: 20, step: 1, scale: 100,
        help: "Against the K" + f1(SB.mpt) + "m budgeted (Vol 1 Table 11)", show: function (v) { return (v > 0 ? "+" : v < 0 ? "−" : "") + f0(Math.abs(v * 100)) + "%"; } },
      { k: "el", label: "Election spending overrun", unit: "K m", min: 0, max: 600, step: 1,
        help: "Kina millions above the K" + f1(SB.election.value) + "m election allocation", flag: SB.election.status, show: function (v) { return "K" + f0(v) + "m"; } },
      { k: "sw", label: "K785m tax-debt swap realised", unit: "%", min: 0, max: 100, step: 5, scale: 100,
        help: "Share of the swap that goes ahead (Vol 1 Table 7)", show: function (v) { return f0(v * 100) + "%"; } },
      { k: "ar", label: "Unbudgeted arrears or personnel overrun", unit: "K m", min: 0, max: 1000, step: 10,
        help: "Kina millions of spending above budget on past bills or wages; 2025's was K" + f0(SB.overrun_2025) + "m", show: function (v) { return "K" + f0(v) + "m"; } }
    ];
    root.innerHTML = "";
    var ctl = d3.select(root);
    var pbar = ctl.append("div").attr("class", "ft-presets").attr("role", "group").attr("aria-label", "Scenario presets");
    pbar.append("span").attr("class", "xseg-k").text("Scenario");
    var pseg = pbar.append("div").attr("class", "seg ft-seg-wrap");
    presets.forEach(function (p) {
      pseg.append("button").attr("type", "button").attr("data-p", p.id).attr("aria-pressed", "false").text(p.label)
        .on("click", function () { setPreset(p.id); });
    });
    var why = ctl.append("p").attr("class", "ft-why").attr("aria-live", "polite");
    var grid = ctl.append("div").attr("class", "ft-sliders");
    var inputs = {};
    SL.forEach(function (s) {
      var row = grid.append("div").attr("class", "ft-slider");
      var id = "ft-s-" + s.k;
      var lab = row.append("label").attr("for", id);
      lab.append("span").attr("class", "ft-s-name").html(esc(s.label) + (s.flag ? flag(s.flag) : ""));
      var out = lab.append("output").attr("class", "ft-s-val").attr("for", id);
      var inp = row.append("input").attr("type", "range").attr("id", id).attr("min", s.min).attr("max", s.max).attr("step", s.step)
        .attr("aria-describedby", id + "-h")
        .on("input", function () { st[s.k] = +this.value / (s.scale || 1); st.preset = null; update(); });
      row.append("span").attr("class", "ft-s-help").attr("id", id + "-h").text(s.help);
      inputs[s.k] = { inp: inp, out: out, s: s };
    });
    var bar = ctl.append("div").attr("class", "ft-actions");
    bar.append("button").attr("type", "button").attr("class", "ft-reset").text("Reset to Treasury baseline").on("click", function () { setPreset("baseline"); });
    var read = ctl.append("div").attr("class", "ft-readout").attr("aria-live", "polite");
    var fbox = ctl.append("details").attr("class", "ft-formula");
    fbox.append("summary").text("Exact formula and elasticity assumptions");
    var fbody = fbox.append("div").attr("class", "ft-formula-body");

    function setPreset(id) {
      var p = presets.filter(function (x) { return x.id === id; })[0] || presets[0];
      st = { g: p.g, mv: p.mv, el: p.el, sw: p.sw, ar: p.ar, preset: p.id };
      update();
    }
    function sync() {
      SL.forEach(function (s) {
        var v = st[s.k];
        inputs[s.k].inp.property("value", Math.max(s.min, Math.min(s.max, v * (s.scale || 1))));
        inputs[s.k].out.text(s.show(v));
      });
      pseg.selectAll("button").attr("aria-pressed", function () { return String(this.getAttribute("data-p") === st.preset); });
      var p = presets.filter(function (x) { return x.id === st.preset; })[0];
      why.html(p ? "<strong>" + esc(p.label) + ".</strong> " + esc(p.why) + (p.id === "growth" ? flag(SB.growth_preset.status) : p.id === "election" ? flag(SB.election_share.status) : p.id === "combined" ? flag("needs_author_verification") : "")
        : "<strong>Your scenario.</strong> Move any slider; Reset returns to the Budget as printed.");
    }
    function update() {
      ["g", "mv", "el", "sw", "ar"].forEach(function (k) { st[k] = num(st[k]); });
      sync();
      var r = formula(st), surplus = r.balance >= 0;
      var real = (T.reality || []).filter(function (x) { return +x.year === 2027 && /^BUDGET BALANCE/.test(x.line) && (x.myefo != null || x.fbo != null); })[0];
      read.html(
        '<div class="ft-big ' + (surplus ? "ft-surplus" : "ft-deficit") + '"><span class="ft-big-k">2027 fiscal balance</span><span class="ft-big-v">' +
          (surplus ? "+" : "−") + "K" + f1(Math.abs(r.balance)) + "m</span><span class=\"ft-big-s\">" + (surplus ? "surplus" : "deficit") + " · " +
          f2(100 * r.balance / r.gdp).replace("-", "−") + "% of GDP</span></div>" +
        '<div class="ft-kv"><span>Change from Treasury\'s +K' + f1(SB.balance) + "m</span><b class=\"" + (r.balance - SB.balance > 0.05 ? "var-up" : r.balance - SB.balance < -0.05 ? "var-down" : "") + "\">" + sk(r.balance - SB.balance) + "</b></div>" +
        '<div class="ft-kv"><span>Debt to GDP, end-2027</span><b>' + f1(r.base_pct) + "% → " + f1(r.debt_pct) + "% <small>(" + pp(r.debt_pct - r.base_pct) + ")</small></b></div>" +
        '<div class="ft-kv"><span>Debt, end-2027</span><b>' + kbn(r.debt) + "</b></div>" +
        '<div class="ft-kv"><span>Revenue and grants / spending</span><b>' + kbn(r.revenue) + " / " + kbn(r.spending) + "</b></div>" +
        (r.owed > 0.05 ? '<p class="ft-small">The unrealised part of the swap (' + km(r.owed) + ") leaves revenue and spending equally lower, so it does not move the balance; the government still owes those liabilities.</p>" : "") +
        (real ? '<p class="ft-small ft-real">Budget vs reality: ' + (real.myefo != null ? "MYEFO 2027 balance " + km(+real.myefo) + ". " : "") + (real.fbo != null ? "Final Budget Outcome 2027 " + km(+real.fbo) + "." : "") + "</p>" : ""));
      drawChart(r, real);
      formulaText(r);
      var f = byId("fig-stress");
      if (f) f.setAttribute("data-export-suffix", (st.preset ? (presets.filter(function (x) { return x.id === st.preset; })[0] || {}).label : "custom scenario") + ": balance " + (r.balance >= 0 ? "+" : "−") + "K" + f1(Math.abs(r.balance)) + "m");
      table("stress-table", [
        { label: "Preset", get: function (p) { return esc(p.label); } },
        { label: "Growth shock (pp)", num: true, get: function (p) { return f1(p.g).replace("-", "−"); } },
        { label: "Mining & petroleum", num: true, get: function (p) { return (p.mv * 100).toFixed(1).replace("-", "−") + "%"; } },
        { label: "Election overrun", num: true, get: function (p) { return f1(p.el); } },
        { label: "Swap realised", num: true, get: function (p) { return f0(p.sw * 100) + "%"; } },
        { label: "Arrears / wages overrun", num: true, get: function (p) { return f1(p.ar); } },
        { label: "Balance (K m)", num: true, get: function (p) { return f1(p.result.balance).replace("-", "−"); } },
        { label: "Debt to GDP", num: true, get: function (p) { return f1(p.result.debt_pct) + "%"; } }
      ], presets, "The four presets, computed by scripts/build_paper_data.py with the same formula as this page (D38 for Combined stress).");
    }
    var lastR = null, lastReal = null;
    function drawChart(r, real) {
      lastR = r; lastReal = real;
      fig.innerHTML = "";
      var rows = [
        { label: "Treasury baseline: 2027 Budget", value: SB.balance, kind: "total", fill: C.up },
        { label: "Non-resource growth (" + (st.g >= 0 ? "+" : "−") + f1(Math.abs(st.g)) + " pp × buoyancy " + f2(SB.buoyancy) + ")", value: r.dTax, kind: "step" },
        { label: "Mining and petroleum tax (" + (st.mv >= 0 ? "+" : "−") + f0(Math.abs(st.mv * 100)) + "%)", value: r.dMpt, kind: "step" },
        { label: "Election overrun", value: -st.el, kind: "step" },
        { label: "Arrears or personnel overrun", value: -st.ar, kind: "step" },
        { label: "Tax-debt swap (" + f0(st.sw * 100) + "% realised; same on both sides)", value: 0, kind: "step", text: "K0 net" },
        { label: "Your scenario", value: r.balance, kind: "total", fill: r.balance >= 0 ? C.up : C.down }
      ];
      rows.forEach(function (x) { if (x.kind === "step") { x.fill = x.value >= 0 ? "#9fcfd6" : "#d7a3c1"; x.stroke = x.value >= 0 ? C.up : C.down; } });
      if (real && (real.myefo != null || real.fbo != null)) {
        if (real.myefo != null) rows.push({ label: "MYEFO 2027 (Budget vs reality)", value: +real.myefo, kind: "total", fill: C.ink2 });
        if (real.fbo != null) rows.push({ label: "Final Budget Outcome 2027", value: +real.fbo, kind: "total", fill: C.ink });
      }
      var wf = waterfall(fig, rows, {
        aria: "Budget balance under the chosen scenario, from Treasury's K250 million surplus through each driver",
        fmt: function (v) { return (v < 0 ? "−" : "") + "K" + f0(Math.abs(v)) + "m"; }, tick: function (v) { return (v < 0 ? "−" : "") + "K" + f0(Math.abs(v)) + "m"; },
        domain: [-300, 400], hatchId: "ft-hatch-s", padL: 22
      });
      rows.forEach(function (x, i) {
        if (x.kind === "step") wf.svg.select(".ft-wf-row:nth-child(" + (i + 1) + ") .val").text(x.text || sk(x.value, 0));
      });
      if (K.annotate && Math.abs(r.balance - SB.balance) > 0.05) {
        var li = 6, last = wf.segs[li];
        K.annotate(wf.svg, [{ x: wf.x(last.b), y: wf.rowY(li) + wf.lab + wf.bh / 2, dx: r.balance < 0 ? -10 : 20, dy: -26, wrap: 28,
          text: r.balance >= 0 ? "Still a surplus" : "The surplus becomes a deficit of K" + f0(-r.balance) + "m" }]);
      }
    }
    onRedraw(function () { if (lastR) drawChart(lastR, lastReal); });
    function formulaText(r) {
      var dTaxTxt = f0(SB.tax_ex_mpt) + " × " + f2(SB.buoyancy) + " × " + f1(st.g).replace("-", "−") + "/100 = " + sk(r.dTax);
      fbody.html(
        "<p><strong>Balance</strong> = Treasury balance + Δrevenue − Δspending</p>" +
        '<p class="ft-eq">' + sk(SB.balance) + " + (" + sk(r.dTax) + " " + sk(r.dMpt) + " " + sk(r.dSwap) + ") − (" + sk(st.el) + " " + sk(st.ar) + " " + sk(r.dSwap) + ") = <b>" + sk(r.balance) + "</b></p>" +
        "<ul>" +
        "<li><strong>Δ tax other than mining and petroleum</strong> = tax other than MPT × buoyancy × growth shock: " + dTaxTxt +
          '. Buoyancy ' + f2(SB.buoyancy) + ' is what Treasury\'s own plan implies for 2025–2027 (tax other than MPT and non-resource GDP each grow about 24%; <a href="#audit/d-D37">D37</a>). A buoyancy of 1 means tax rises one-for-one with the economy; each percentage point of slower non-resource growth costs about ' + km(SB.tax_ex_mpt * SB.buoyancy / 100, 0) + " in the first round.</li>" +
        "<li><strong>Δ mining and petroleum tax</strong> = K" + f1(SB.mpt) + "m × variance = " + sk(r.dMpt) + ". In 2025 it came in " + f1(-SB.mpt_miss_2025 * 100) + "% below the estimate printed a year earlier (Section 6).</li>" +
        "<li><strong>Tax-debt swap</strong>: K" + f1(SB.swap) + "m is counted in both revenue and spending, so an unrealised share lowers both by the same amount (" + km(-r.dSwap) + ") and leaves the balance unchanged.</li>" +
        "<li><strong>Election and arrears overruns</strong> add to spending one-for-one. The election allocation, K" + f1(SB.election.value) + "m" + flag(SB.election.status) + ", is from Volume 2A vote 207 but is not yet in the dataset's source tables.</li>" +
        "<li><strong>Debt</strong> = K" + f0(SB.debt) + "m − (balance − " + f1(SB.balance) + ") = " + kbn(r.debt) + " (Table 1 projects debt to change by minus the balance). <strong>GDP</strong> = K" + f1(SB.gdp) + "m + non-resource GDP K" + f0(SB.nrgdp) + "m × shock/100 = " + kbn(r.gdp) +
          ". Debt to GDP = " + f1(r.debt_pct) + "% (Treasury prints " + f1(SB.debt_pct_printed) + "%).</li>" +
        "</ul>" +
        '<p class="ft-small"><strong>What this leaves out.</strong> First-round effects only: no second-round effect of spending on growth, no change in interest costs or the exchange rate, no response by the government. Tax other than MPT (K' + f0(SB.tax_ex_mpt) + "m) includes the K785m swap. Growth is applied to non-resource tax only; mining and petroleum tax has its own slider.</p>" +
        '<p class="ft-small"><strong>Sources.</strong> Baseline: 2027 Vol 1 Tables 1, 6, 7 and 11 (<a href="data/source/fiscal_plan_full.csv">fiscal_plan_full.csv</a>, <a href="data/source/revenue_2027.csv">revenue_2027.csv</a>, <a href="data/source/expenditure_2027.csv">expenditure_2027.csv</a>). 2025 misses: <a href="data/figures/paper_outturn_2025.csv">paper_outturn_2025.csv</a>. Presets: <a href="data/figures/paper_stress_presets.csv">paper_stress_presets.csv</a> (<a href="#audit/d-D38">D38</a>). Not from the Budget tables, awaiting the author\'s check: the election allocation and the two illustrative preset assumptions in <a href="data/source/external_context.csv">external_context.csv</a>.</p>');
    }
    K.tools.stress = {
      set: function (p) { if (typeof p === "string") setPreset(p); else { st = Object.assign({ g: 0, mv: 0, el: 0, sw: 1, ar: 0 }, p, { preset: null }); update(); } },
      state: function () { return Object.assign({}, st, { result: formula(st) }); }
    };
    setPreset("baseline");
    if (K.figUnit) K.figUnit("fig-stress", null, "it recalculates the balance in kina millions and debt as a share of GDP.");
  }

  /* ================================================================== 3. arrears */
  function arrears() {
    var fig = byId("arrears-chart"), ctl = byId("fig-arrears-ctl");
    if (!fig || !ctl) return;
    var A = T.arrears, view = "provision";
    ctl.innerHTML = "";
    seg(ctl, "View", [{ value: "provision", label: "2027: set aside vs owed" }, { value: "history", label: "Appropriated vs paid, 2020–2026" }], view, function (v) { view = v; draw(); });
    var hist = A.history.slice().sort(function (a, b) { return a.year - b.year; });
    function draw() {
      fig.innerHTML = "";
      var f = byId("fig-arrears");
      if (f) f.setAttribute("data-export-suffix", view === "provision" ? "2027 provision" : "Table 23, 2020 to 2026");
      if (view === "provision") drawProvision(); else drawHistory();
    }
    function drawProvision() {
      var ctx = { year: 2027 };
      var COL = { cash: C.blue, swap: C.grey, pip: C.aqua };
      var rows = [{ head: "Set aside in 2027 for past liabilities" }];
      A.provision.forEach(function (p) {
        rows.push({ label: p.item, value: p.value, color: COL[p.kind] || C.grey, note: p.note, src: p.doc + ", " + p.table + (p.page ? ", p. " + p.page : "") });
      });
      rows.push({ label: "Total set aside (D39)", value: A.provision_total, color: C.ink, total: true, src: "derived (D39)" });
      rows.push({ head: "Acknowledged unpaid liabilities (stock owed)" });
      if (A.stock.length) {
        A.stock.forEach(function (s) { rows.push({ label: s.label + (s.status === "needs_author_verification" ? " ⚑" : ""), value: s.value, color: C.orange, stock: true, note: s.notes, src: s.source + " (external_context.csv, " + s.status + ")" }); });
      } else {
        rows.push({ label: "No stock figure in the dataset yet", value: null, empty: true,
          note: "The Budget tables in this dataset print payments of arrears, not the stock owed. Add rows named arrears_stock_<category> to data/source/external_context.csv to draw them here." });
      }
      rows.push({ head: "For comparison: arrears actually paid (Table 23)" });
      var h = {}; hist.forEach(function (r) { h[r.year] = r; });
      rows.push({ label: "2025, paid", value: h[2025].expenditure, color: "#9fc6f2", src: "2027 Vol 1, Table 23, p. 75" });
      rows.push({ label: "2026, paid to date (of " + km(h[2026].revised_appropriation) + " revised)", value: h[2026].expenditure, color: "#9fc6f2", src: "2027 Vol 1, Table 23, p. 75" });
      var W = fig.clientWidth || 680, narrow = W < 560, lw = narrow ? 0 : 300;
      var rh = narrow ? 36 : 24, hh = 28, y = 4;
      rows.forEach(function (r) { r.y = y; y += r.head ? hh : rh; });
      var H = y + 26;
      var vals = rows.filter(function (r) { return r.value != null; }).map(function (r) { return cv(r.value, ctx); });
      var x = d3.scaleLinear().domain([0, d3.max(vals) || 1]).nice().range([lw + 6, W - (narrow ? 60 : 76)]);
      var svg = d3.select(fig).append("svg").attr("viewBox", [0, 0, W, H]).attr("role", "img").attr("aria-label", "What the 2027 Budget sets aside for past liabilities, and arrears paid in 2025 and 2026");
      hatch(svg, "ft-hatch-a");
      svg.append("g").attr("class", "grid").selectAll("line").data(x.ticks(narrow ? 4 : 6)).join("line").attr("x1", x).attr("x2", x).attr("y1", 4).attr("y2", H - 22);
      svg.append("g").attr("class", "axis").selectAll("text").data(x.ticks(narrow ? 4 : 6)).join("text").attr("x", x).attr("y", H - 8).attr("text-anchor", "middle").text(tk(ctx, x.domain()[1]));
      var g = svg.append("g").selectAll("g").data(rows).join("g").attr("transform", function (r) { return "translate(0," + r.y + ")"; });
      g.filter(function (r) { return r.head; }).append("text").attr("class", "lab grp").attr("x", 0).attr("y", hh - 9).text(function (r) { return r.head; });
      var b = g.filter(function (r) { return !r.head; });
      var by = narrow ? 16 : 4, bh = narrow ? 14 : rh - 9;
      b.append("text").attr("class", function (r) { return "lab" + (r.total ? " tot" : ""); })
        .attr("x", narrow ? 4 : lw).attr("y", narrow ? 11 : rh / 2).attr("dy", narrow ? 0 : "0.32em").attr("text-anchor", narrow ? "start" : "end")
        .text(function (r) { return r.label; })
        .each(function () {
          var t = d3.select(this), s = t.text(), full = s, lim = narrow ? W - 10 : lw - 6;
          while (this.getComputedTextLength && this.getComputedTextLength() > lim && s.length > 8) { s = s.slice(0, -2); t.text(s + "…"); }
          if (s !== full) t.append("title").text(full);
        });
      b.filter(function (r) { return !r.empty; }).append("rect").attr("y", by).attr("height", bh).attr("rx", 1.5).attr("x", x(0))
        .attr("width", function (r) { return Math.max(1, x(cv(r.value, ctx)) - x(0)); }).attr("fill", function (r) { return r.color; });
      b.filter(function (r) { return r.empty; }).append("rect").attr("y", by).attr("height", bh).attr("x", x(0)).attr("width", Math.min(W - x(0) - 8, narrow ? W - 20 : 260))
        .attr("fill", "url(#ft-hatch-a)").attr("stroke", C.grey).attr("stroke-dasharray", "3 2");
      b.filter(function (r) { return r.empty; }).append("text").attr("class", "val").attr("x", x(0) + 6).attr("y", by + bh / 2).attr("dy", "0.33em").text("not in the Budget tables: see notes");
      b.filter(function (r) { return !r.empty; }).append("text").attr("class", "val").attr("x", function (r) { return x(cv(r.value, ctx)) + 5; }).attr("y", by + bh / 2).attr("dy", "0.33em")
        .text(function (r) { return fo(cv(r.value, ctx), ctx); });
      b.on("pointermove", function (evt, r) { tip(evt, "<b>" + esc(r.label) + "</b>" + (r.value != null ? km(r.value) : "") + (r.note ? "<br>" + esc(r.note) : "") + (r.src ? '<span class="tiprow">' + esc(r.src) + "</span>" : "")); })
        .on("pointerleave", untip);
      if (K.annotate) {
        var sw = rows.filter(function (r) { return /swap/i.test(r.label || ""); })[0];
        if (sw) K.annotate(svg, [{ x: x(cv(sw.value, ctx)), y: sw.y + by + bh / 2, dx: 70, dy: 16, wrap: 34, text: "No cash moves: debts owed to firms are offset against their tax debts" }]);
      }
      if (K.figUnit) K.figUnit("fig-arrears", ctx);
    }
    function drawHistory() {
      var W = fig.clientWidth || 680, narrow = W < 560, m = { t: 34, r: 8, b: 26, l: narrow ? 46 : 56 }, H = narrow ? 300 : 330;
      var keys = [{ k: "original_appropriation", label: "Original appropriation", color: C.light }, { k: "revised_appropriation", label: "Revised appropriation", color: C.sky },
        { k: "expenditure", label: "Paid", color: C.blue }];
      var x0 = d3.scaleBand().domain(hist.map(function (r) { return r.year; })).range([m.l, W - m.r]).padding(0.22);
      var x1 = d3.scaleBand().domain(keys.map(function (k) { return k.k; })).range([0, x0.bandwidth()]).padding(0.08);
      var ctx = function (yr) { return { year: yr }; };
      var max = d3.max(hist, function (r) { return d3.max(keys, function (k) { return cv(r[k.k], ctx(r.year)); }); });
      var y = d3.scaleLinear().domain([0, max * 1.22]).nice().range([H - m.b, m.t]);
      var svg = d3.select(fig).append("svg").attr("viewBox", [0, 0, W, H]).attr("role", "img").attr("aria-label", "Arrears: original and revised appropriations against payments, 2020 to 2026");
      var lx = 2;
      keys.forEach(function (k) {
        var gi = svg.append("g").attr("transform", "translate(" + lx + ",10)");
        gi.append("rect").attr("y", -6).attr("width", 12).attr("height", 12).attr("rx", 2).attr("fill", k.color).attr("stroke", k.color === C.light ? C.grey : null);
        gi.append("text").attr("class", "xv-leg").attr("x", 17).attr("dy", "0.34em").text(k.label);
        lx += 24 + k.label.length * (narrow ? 5.4 : 6.2);
      });
      svg.append("g").attr("class", "grid").selectAll("line").data(y.ticks(5)).join("line").attr("x1", m.l).attr("x2", W - m.r).attr("y1", y).attr("y2", y);
      svg.append("g").attr("class", "axis").selectAll("text").data(y.ticks(5)).join("text").attr("x", m.l - 6).attr("y", y).attr("dy", "0.32em").attr("text-anchor", "end").text(tk(ctx(2027), y.domain()[1]));
      svg.append("g").attr("class", "axis").selectAll("text").data(hist).join("text").attr("x", function (r) { return x0(r.year) + x0.bandwidth() / 2; })
        .attr("y", H - 8).attr("text-anchor", "middle").text(function (r) { return r.year === 2026 ? "2026*" : r.year; });
      var g = svg.append("g").selectAll("g").data(hist).join("g").attr("transform", function (r) { return "translate(" + x0(r.year) + ",0)"; });
      g.selectAll("rect").data(function (r) { return keys.map(function (k) { return { r: r, k: k, v: cv(r[k.k], ctx(r.year)) }; }); }).join("rect")
        .attr("x", function (d) { return x1(d.k.k); }).attr("width", x1.bandwidth()).attr("y", function (d) { return y(d.v); }).attr("height", function (d) { return y(0) - y(d.v); })
        .attr("fill", function (d) { return d.k.color; }).attr("stroke", function (d) { return d.k.color === C.light ? C.grey : null; }).attr("stroke-width", 0.6)
        .on("pointermove", function (evt, d) { tip(evt, "<b>" + d.r.year + ": " + esc(d.k.label) + "</b>" + km(d.r[d.k.k]) + '<span class="tiprow">Revised − paid: ' + km(d.r.unspent) + "</span>"); })
        .on("pointerleave", untip);
      var y26 = hist.filter(function (r) { return r.year === 2026; })[0], y21 = hist.filter(function (r) { return r.year === 2021; })[0];
      if (K.annotate && y26 && y21) {
        K.annotate(svg, [
          { x: x0(2026) + x1("expenditure") + x1.bandwidth() / 2, y: y(cv(y26.expenditure, ctx(2026))), dx: -70, dy: -105, wrap: 26,
            text: "2026: K" + f0(y26.expenditure) + "m paid of K" + f0(y26.revised_appropriation) + "m, year to date" },
          { x: x0(y21.year) + x1("original_appropriation") + x1.bandwidth() / 2, y: y(cv(y21.original_appropriation, ctx(y21.year))), dx: 50, dy: -22, wrap: 44,
            text: "Appropriations are revised during the year, often far from the original" }
        ]);
      }
      if (K.figUnit) K.figUnit("fig-arrears", ctx(2027));
    }
    table("arrears-table", [
      { label: "Item", get: function (r) { return esc(r.item); } },
      { label: "K million", num: true, get: function (r) { return f1(r.value); } },
      { label: "Source", get: function (r) { return esc(r.doc + ", " + r.table + (r.page ? ", p. " + r.page : "")); } }
    ], A.provision, "2027 provision for past liabilities (D39). Table 23 history: data/source/arrears.csv.");
    var host2 = byId("arrears-table");
    if (host2) {
      host2.insertAdjacentHTML("beforeend", '<table class="tbl"><caption>Table 23: arrears appropriated and paid, kina millions (2027 Vol 1, p. 75). 2026 is year to date.</caption><thead><tr><th>Year</th><th class="num">Original</th><th class="num">Revised</th><th class="num">Warrant</th><th class="num">Paid</th><th class="num">Revised − paid</th></tr></thead><tbody>' +
        hist.map(function (r) { return "<tr><td>" + r.year + '</td><td class="num">' + f1(r.original_appropriation) + '</td><td class="num">' + f1(r.revised_appropriation) + '</td><td class="num">' + f1(r.warrant) + '</td><td class="num">' + f1(r.expenditure) + '</td><td class="num">' + f1(r.unspent) + "</td></tr>"; }).join("") + "</tbody></table>");
      if (K.tableSort) host2.querySelectorAll("table").forEach(K.tableSort);
    }
    draw();
    onRedraw(draw);
  }

  /* ================================================================== 4. personal tax and household calculator */
  var X = T.tax;
  function pitCalc(y, sch) {
    var rows = [], tot = 0;
    sch.forEach(function (b, i) {
      var hi = i + 1 < sch.length ? sch[i + 1].from_kina : Infinity;
      var inB = Math.max(0, Math.min(y, hi) - b.from_kina), t = inB * b.rate_pct / 100;
      rows.push({ from: b.from_kina, to: hi, rate: b.rate_pct, inB: inB, tax: t });
      tot += t;
    });
    return { rows: rows, tax: tot };
  }
  // Split a kina total across shares in whole kina, so the parts add exactly to the rounded total (largest remainder).
  function split(total, shares) {
    var T0 = Math.round(total), raw = shares.map(function (s) { return T0 * s; }), fl = raw.map(Math.floor);
    var left = T0 - d3.sum(fl);
    raw.map(function (v, i) { return { i: i, r: v - fl[i] }; }).sort(function (a, b) { return b.r - a.r || a.i - b.i; })
      .slice(0, left).forEach(function (o) { fl[o.i] += 1; });
    return fl;
  }
  K.tools.split = split;
  function tax() {
    var root = byId("tax-ui"), fig = byId("tax-chart");
    if (!root || !fig) return;
    var st = { amount: 30000, period: "annual", house: true, spend: X.weekly_spend.value };
    var s26 = X.schedules["2026"], s27 = X.schedules["2027"];
    var threshold = (s26[1] || s26[0]).from_kina;
    root.innerHTML = "";
    var R = d3.select(root);
    var row1 = R.append("div").attr("class", "ft-tax-inputs");
    var amtWrap = row1.append("label").attr("class", "ft-field").attr("for", "ft-amount");
    amtWrap.append("span").text("Gross salary (K)");
    var amt = amtWrap.append("input").attr("type", "number").attr("id", "ft-amount").attr("min", 0).attr("step", 100).attr("inputmode", "decimal")
      .on("input", function () { st.amount = this.value === "" ? 0 : +this.value; pseg.set(null); update(); });
    var per = seg(row1.node(), "Per", [{ value: "fortnight", label: "Fortnight" }, { value: "annual", label: "Year" }], st.period, function (v) {
      var a = annual(); st.period = v; st.amount = v === "annual" ? a : Math.round(a / 26 * 100) / 100; amt.property("value", st.amount); update();
    });
    var pr = R.append("div").attr("class", "ft-presets");
    pr.append("span").attr("class", "xseg-k").text("Quick examples (annual salary)");
    var opts = X.presets.map(function (p) { return { value: p.id, label: p.label + (p.annual ? " · K" + f0(p.annual) : "") }; })
      .concat([{ value: "threshold", label: "Tax-free threshold · K" + f0(threshold) }]);
    var pseg = (function () {
      var g = pr.append("div").attr("class", "seg ft-seg-wrap").attr("role", "group").attr("aria-label", "Quick examples");
      opts.forEach(function (o) {
        g.append("button").attr("type", "button").attr("data-v", o.value).attr("aria-pressed", "false").text(o.label).on("click", function () {
          var p = X.presets.filter(function (x) { return x.id === o.value; })[0], a = p ? p.annual : threshold;
          st.period = "annual"; per.set("annual"); st.amount = a; amt.property("value", a);
          g.selectAll("button").attr("aria-pressed", "false"); d3.select(this).attr("aria-pressed", "true");
          update();
        });
      });
      return { set: function (v) { g.selectAll("button").attr("aria-pressed", function () { return String(this.getAttribute("data-v") === v); }); } };
    })();
    pr.append("p").attr("class", "ft-small").html("Graduate and senior manager are round illustrations, not pay scales" + flag("needs_author_verification") +
      '; teacher is the average budgeted teacher salary (<a href="#audit/d-D41">D41</a>).');
    var hh = R.append("div").attr("class", "ft-house");
    var cbl = hh.append("label").attr("class", "ft-check");
    var cb = cbl.append("input").attr("type", "checkbox").property("checked", st.house).on("change", function () { st.house = this.checked; update(); });
    cbl.append("span").text("Include my household's spending on goods covered by the GST exemption");
    var spl = hh.append("label").attr("class", "ft-field").attr("for", "ft-spend");
    spl.append("span").html("Weekly spend on fuel and basic goods (K, GST included)" + flag(X.weekly_spend.status));
    var sp = spl.append("input").attr("type", "number").attr("id", "ft-spend").attr("min", 0).attr("step", 5).attr("inputmode", "decimal").property("value", st.spend)
      .on("input", function () { st.spend = this.value === "" ? 0 : +this.value; update(); });
    var out = R.append("div").attr("class", "ft-tax-out").attr("aria-live", "polite");
    var how = R.append("details").attr("class", "ft-formula");
    how.append("summary").text("How each number is calculated");
    var howB = how.append("div").attr("class", "ft-formula-body");

    function annual() {
      var a = num(st.amount);
      a = Math.max(0, Math.min(1e9, a));
      return st.period === "fortnight" ? a * 26 : a;
    }
    var last = null;
    function update() {
      var Y = annual(), p26 = pitCalc(Y, s26), p27 = pitCalc(Y, s27);
      var r = X.gst_rate.value, months = X.gst_months.value, S0 = st.house ? Math.max(0, Math.min(1e7, num(st.spend))) : 0;
      var gstShare = r / (100 + r), saved = S0 * 52 * (months / 12) * gstShare, paid = S0 * 52 * (1 - months / 12) * gstShare;
      var total = p27.tax + paid;
      var parts = split(total, X.receipt.map(function (c) { return c.share; }));
      last = { Y: Y, p26: p26, p27: p27, saved: saved, paid: paid, total: total, parts: parts };
      sp.property("disabled", !st.house);
      var d = p27.tax - p26.tax;
      out.html(
        (X.schedule_placeholder ? '<p class="ft-warn"><strong>2027 schedule not yet entered.</strong> The 2027 Budget revises a personal income tax bracket, but its thresholds and rates are not in this dataset yet, so the 2027 column repeats the 2026 schedule and shows no change. The author will replace it from Volume 1\'s tax measures (external_context.csv rows pit_*_2027).</p>' : "") +
        '<div class="ft-tax-grid">' +
          '<div class="ft-kv"><span>Annual gross salary</span><b>' + kina(Y) + (st.period === "fortnight" ? " <small>(" + kina(st.amount) + " × 26 fortnights)</small>" : "") + "</b></div>" +
          '<div class="ft-kv"><span>Income tax, 2026 schedule</span><b>' + kina(p26.tax) + " <small>(" + (Y ? f1(100 * p26.tax / Y) : "0.0") + "% of salary)</small></b></div>" +
          '<div class="ft-kv"><span>Income tax, 2027 schedule' + (X.schedule_placeholder ? " (placeholder)" : "") + "</span><b>" + kina(p27.tax) + "</b></div>" +
          '<div class="ft-kv"><span>Change in 2027</span><b class="' + (d < -0.5 ? "var-down" : d > 0.5 ? "var-up" : "") + '">' + (Math.abs(d) < 0.5 ? "K0" : (d > 0 ? "+" : "−") + "K" + f0(Math.abs(d))) + (X.schedule_placeholder ? ' <small>(not yet known)</small>' : "") + "</b></div>" +
          (st.house ? '<div class="ft-kv"><span>GST you would not pay during the ' + f0(months) + "-month exemption <em>(illustrative)</em></span><b>" + kina(saved) + "</b></div>" +
            '<div class="ft-kv"><span>GST still paid on those goods in the other ' + f0(12 - months) + " months</span><b>" + kina(paid) + "</b></div>" : "") +
        "</div>" +
        (Y <= threshold && !st.house ? '<p class="ft-small">At this salary you pay no personal income tax under either schedule, so your receipt is empty. Tick the household box to include GST.</p>' : "") +
        (Y === 0 && st.house && S0 > 0 ? '<p class="ft-small">With no salary, your receipt shows only the GST on your household spending.</p>' : "") +
        '<p class="ft-receipt-k"><strong>Your 2027 tax receipt:</strong> ' + kina(total) + " (" + (st.house ? "income tax plus GST on the spending above" : "income tax") + "), split by Table 22's spending shares.</p>");
      draw();
      howText(Y, p26, p27, r, months, S0, saved, paid);
      var f = byId("fig-tax");
      if (f) f.setAttribute("data-export-suffix", kina(Y) + " a year" + (st.house ? ", K" + f0(S0) + " a week on covered goods" : ""));
    }
    function draw() {
      if (!last) return;
      fig.innerHTML = "";
      var W = fig.clientWidth || 640, narrow = W < 560, lw = narrow ? 104 : 150, rh = narrow ? 26 : 28;
      var cats = X.receipt.map(function (c, i) { return { c: c, k: last.parts[i] }; });
      var COL = { "Debt interest": C.red, "Education": C.blue, "Health": C.blue, "Law and order": C.blue, "Provinces": C.ochre, "Infrastructure": C.aqua, "Other functions": C.grey };
      var H = 22 + cats.length * rh + 42;
      var x = d3.scaleLinear().domain([0, Math.max(1, d3.max(cats, function (d) { return d.k; }))]).nice().range([lw + 6, W - (narrow ? 72 : 96)]);
      var svg = d3.select(fig).append("svg").attr("viewBox", [0, 0, W, H]).attr("role", "img")
        .attr("aria-label", "Your 2027 tax receipt: " + kina(last.total) + " split across seven spending areas by Table 22 shares");
      svg.append("text").attr("class", "lab grp").attr("x", 0).attr("y", 13).text("Your " + kina(last.total) + " of 2027 tax pays for…");
      var g = svg.append("g").attr("transform", "translate(0,22)").selectAll("g").data(cats).join("g").attr("transform", function (d, i) { return "translate(0," + i * rh + ")"; });
      g.append("text").attr("class", "lab").attr("x", lw).attr("y", rh / 2).attr("dy", "0.32em").attr("text-anchor", "end").text(function (d) { return d.c.category; });
      g.append("rect").attr("x", x(0)).attr("y", 4).attr("height", rh - 9).attr("rx", 1.5).attr("width", function (d) { return Math.max(d.k > 0 ? 1.5 : 0, x(d.k) - x(0)); })
        .attr("fill", function (d) { return COL[d.c.category] || C.grey; });
      g.append("text").attr("class", "val").attr("x", function (d) { return x(d.k) + 5; }).attr("y", rh / 2).attr("dy", "0.33em")
        .text(function (d) { return kina(d.k) + " · " + f1(100 * d.c.share) + "%"; });
      g.on("pointermove", function (evt, d) { tip(evt, "<b>" + esc(d.c.category) + "</b>" + kina(d.k) + " of your tax (" + f1(100 * d.c.share) + "%)<span class=\"tiprow\">Table 22: " + esc(d.c.sectors.join(", ")) + " = K" + f1(d.c.kina_m) + "m</span>"); })
        .on("pointerleave", untip);
      var sum = d3.sum(last.parts);
      var foot = "Total " + kina(sum) + " = 100% · shares of K" + f1(X.receipt_total) + "m of Table 22 spending (2027 Vol 1)";
      var ft = svg.append("text").attr("class", "axis").attr("x", 0).attr("y", H - 20);
      wrap(foot, narrow ? Math.floor(W / 6.3) : 200).forEach(function (l, i) { ft.append("tspan").attr("x", 0).attr("dy", i ? "1.2em" : 0).text(l); });
      if (K.figUnit) K.figUnit("fig-tax", null, "it is in the reader's own kina.");
      table("tax-table", [
        { label: "Spending area", get: function (d) { return esc(d.c.category); } },
        { label: "Table 22 sectors", get: function (d) { return esc(d.c.sectors.join(", ")); } },
        { label: "Table 22, K million", num: true, get: function (d) { return f1(d.c.kina_m); } },
        { label: "Share", num: true, get: function (d) { return f2(100 * d.c.share) + "%"; } },
        { label: "Your kina", num: true, get: function (d) { return f0(d.k); } }
      ], cats, "Shares of Table 22's K" + f1(X.receipt_total) + "m (2027 Vol 1, p. 62); your kina are rounded so they add exactly to your total.");
    }
    onRedraw(draw);
    function howText(Y, p26, p27, r, months, S0, saved, paid) {
      function sched(p, yr, sch) {
        return '<table class="tbl ft-pit"><caption>' + yr + " schedule" + (yr === "2027" && X.schedule_placeholder ? " (placeholder: copy of 2026)" : "") + "</caption><thead><tr><th>Annual income band</th><th class=\"num\">Rate</th><th class=\"num\">Your income in band</th><th class=\"num\">Tax</th></tr></thead><tbody>" +
          p.rows.map(function (b) { return "<tr><td>K" + f0(b.from) + (isFinite(b.to) ? "–K" + f0(b.to) : " and over") + '</td><td class="num">' + f0(b.rate) + '%</td><td class="num">' + f0(b.inB) + '</td><td class="num">' + f0(b.tax) + "</td></tr>"; }).join("") +
          '<tr class="tot"><td>Total</td><td></td><td class="num">' + f0(Y) + '</td><td class="num">' + f0(p.tax) + "</td></tr></tbody></table>";
      }
      howB.html(
        "<p><strong>Income tax</strong> = the sum over bands of rate × the part of your annual salary that falls in the band. Fortnightly pay is multiplied by 26. Salary and wages tax only: no allowances, dependant rebates, superannuation or other income.</p>" +
        sched(p26, "2026", s26) + sched(p27, "2027", s27) +
        '<p class="ft-small">Rates and thresholds: <a href="data/source/external_context.csv">external_context.csv</a> rows pit_threshold_* and pit_rate_*' + flag("needs_author_verification") + " (typed from the IRC's published rates, not from a Budget table).</p>" +
        "<p><strong>GST (illustrative)</strong>: prices include GST, so the GST in K1 of spending is " + f1(r) + "/(100 + " + f1(r) + ") = K" + d3.format(".4f")(r / (100 + r)) + ". Saved during the exemption = weekly spend × 52 × " + f0(months) + "/12 × " + d3.format(".4f")(r / (100 + r)) +
          " = K" + f0(S0) + " × 52 × " + f0(months) + "/12 × " + d3.format(".4f")(r / (100 + r)) + " = " + kina(saved) + ". Assumes the whole saving reaches shop prices." + flag(X.gst_months.status) + "</p>" +
        "<p><strong>Tax receipt</strong>: your total (" + kina(p27.tax) + " income tax" + (S0 ? " + " + kina(paid) + " GST" : "") + ") × each area's share of Volume 1 Table 22 (2027 Budget spending by sector). Table 22 leaves out GST passed to provinces and agencies' retained revenue; tax is pooled, so this is an illustration of where the average kina goes, not where yours is earmarked. Shares: " +
          X.receipt.map(function (c) { return esc(c.category) + " " + f1(100 * c.share) + "%"; }).join(", ") + ' (<a href="#audit/d-D40">D40</a>).</p>');
    }
    K.tools.tax = {
      set: function (a, period) { st.amount = +a; st.period = period || "annual"; per.set(st.period); amt.property("value", st.amount); pseg.set(null); update(); },
      house: function (on, spend) { st.house = !!on; cb.property("checked", st.house); if (spend != null) { st.spend = +spend; sp.property("value", spend); } update(); },
      state: function () { return Object.assign({}, st, last ? { annual: last.Y, pit2026: last.p26.tax, pit2027: last.p27.tax, gst_saved: last.saved, gst_paid: last.paid, total: last.total, parts: last.parts.slice() } : {}); }
    };
    amt.property("value", st.amount);
    pseg.set("graduate");
    update();
  }

  /* ================================================================== 5. fiscal-cycle hooks: status line in Appendix F */
  function realityStatus() {
    var h = byId("reality-status");
    if (!h) return;
    var R = T.reality || [];
    if (!R.length) {
      h.innerHTML = "<strong>Budget vs reality: waiting for data.</strong> No MYEFO or Final Budget Outcome rows yet. Add them to <a href=\"data/source/actuals_history.csv\">actuals_history.csv</a> and rebuild; the overlays switch on by themselves (README, \"Budget vs reality\").";
      return;
    }
    var yrs = d3.groups(R, function (r) { return r.year; }).map(function (g) { return g[0]; }).sort();
    h.innerHTML = "<strong>Budget vs reality: on.</strong> " + R.length + " MYEFO / Final Budget Outcome rows for " + yrs.join(", ") + " from <a href=\"data/source/actuals_history.csv\">actuals_history.csv</a> are drawn in the stress-tester and the explorer's plan small multiples.";
  }

  [bridge, stress, arrears, tax, realityStatus].forEach(function (f) { try { f(); } catch (e) { if (window.console) console.error(e); } });
})();
