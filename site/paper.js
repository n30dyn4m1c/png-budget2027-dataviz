/* Following the kina, discussion-paper edition: the paper's own figures and apparatus.
   - ten analytical figures (2, 4, 5, 6, 8, 10, 11, 12, 13, 14) drawn from window.PAPER, which
     scripts/build_paper_data.py derives from the reconciled source tables
   - "Show the numbers" tables under each figure, built from the same rows the chart draws
   - Appendix A (every reconciliation check, from window.CHECKS) and Appendix C (the register of
     derived figures, from window.PAPER.derived)
   - live check counts (from site/checks-summary.js) and print support (all <details> open)
   - Appendix A's full check list needs site/checks-data.js, which is loaded only when a reader opens
     "Audit & Data" (KINA.whenData("checks", ...)); the contents rail and scrollspy are in site/router.js
   Charts register a view setter in KINA.charts so the shared view buttons (site/story.js) drive them.
   Plain D3, no build step. Without JavaScript the text, sources and CSV links remain. */
(function () {
  "use strict";
  var P = window.PAPER;
  var K = window.KINA;

  /* ------------------------------------------------------------------ apparatus that needs no chart data */
  function counts() {
    var c = window.CHECKS || window.CHECKS_SUMMARY;
    if (!c) return;
    document.querySelectorAll("[data-count]").forEach(function (el) {
      var k = el.getAttribute("data-count");
      if (c[k] != null) el.textContent = window.d3 ? d3.format(",")(c[k]) : c[k];
    });
  }
  function printing() {
    // Print stamp (site/print.css): today's date on the first page and in every page's header.
    function stamp() {
      var d = new Date(), txt;
      try { txt = d.toLocaleDateString("en-AU", { day: "numeric", month: "long", year: "numeric" }); } catch (e) { txt = d.toISOString().slice(0, 10); }
      var el = document.getElementById("print-date");
      if (el) el.textContent = txt;
      var st = document.getElementById("print-page-date");
      if (!st) { st = document.createElement("style"); st.id = "print-page-date"; st.media = "print"; document.head.appendChild(st); }
      st.textContent = '@page { @top-right { content: "Printed ' + txt.replace(/"/g, "") + '"; } } @page :first { @top-right { content: none; } }';
    }
    stamp();
    window.addEventListener("beforeprint", function () {
      stamp();
      document.querySelectorAll("details").forEach(function (d) { d.setAttribute("data-was", d.open ? "1" : "0"); d.open = true; });
    });
    window.addEventListener("afterprint", function () {
      document.querySelectorAll("details[data-was]").forEach(function (d) { d.open = d.getAttribute("data-was") === "1"; });
    });
  }
  counts();
  printing();
  // Print the whole paper, with the full check list: load it first, then open the print dialog.
  if (K) K.print = function () {
    var go = function () { setTimeout(function () { window.print(); }, 60); };
    if (K.need) K.need("checks").then(go, go); else go();
  };

  if (!window.d3 || !P || !K || !K.kit) return;
  var kit = K.kit;
  var C = {
    resource: "#e0601f", resource2: "#f9a875", blue: "#257de0", red: "#ec4647", aqua: "#009e7f", violet: "#6a4ce2",
    yellow: "#b7791f", green: "#008a17", grey: "#8a8a8a", light: "#d9d9d9", ink: "#191919", ink2: "#5c5c5c"
  };
  var f0 = d3.format(",.0f"), f1 = d3.format(",.1f");
  function pct(v, d) { return v == null ? "–" : d3.format("." + (d == null ? 1 : d) + "f")(v) + "%"; }
  function kbn(v) { return (v < 0 ? "−" : v > 0 ? "+" : "") + "K" + f1(Math.abs(v) / 1000) + "bn"; }
  function km(v) { return v == null ? "–" : (v < 0 ? "−" : "") + "K" + f1(Math.abs(v)) + "m"; }
  function sf0(v) { return v == null ? "–" : (v > 0 ? "+" : v < 0 ? "−" : "") + f0(Math.abs(v)); }
  function esc(s) { return kit.esc(s); }
  function tip(evt, html) { K.showTip(evt, html); }
  function untip() { K.hideTip(); }
  function host(id) {
    var el = document.getElementById(id);
    if (!el) return null;
    el.classList.add("live");
    return el;
  }
  function clear(el) { el.innerHTML = ""; return el; }
  function register(name, setter) { K.charts = K.charts || {}; K.charts[name] = { set: setter }; }
  // Units (site/units.js). cvt(v, ctx) converts kina; uout(c, ctx) labels a converted value; nominal when absent.
  var KU = K.units;
  function unitNow() { return KU ? KU.current() : "nominal"; }
  function cvt(v, ctx) { return KU ? KU.convert(v, ctx) : v; }
  function uout(c, ctx) { return KU ? KU.fmt.out(c, ctx) : km(c); }
  function signed(s, v) { return (v > 0 ? "+" : "") + s; }
  var redraws = [];
  function onUnit(f) { redraws.push(f); }
  if (KU) KU.onChange(function () { redraws.forEach(function (f) { try { f(); } catch (e) { if (window.console) console.error(e); } }); });

  /* "Show the numbers": cols = [{key, label, fmt, num}] */
  function tableView(id, cols, rows, caption) {
    var el = document.getElementById(id);
    if (!el) return;
    var t = d3.select(el).append("table").attr("class", "tbl");
    if (caption) t.append("caption").text(caption);
    t.append("thead").append("tr").selectAll("th").data(cols).join("th").attr("scope", "col")
      .attr("class", function (c) { return c.num ? "num" : null; }).text(function (c) { return c.label; });
    t.append("tbody").selectAll("tr").data(rows).join("tr").attr("class", function (r) { return r._cls || null; })
      .selectAll("td").data(function (r) { return cols.map(function (c) { return { c: c, r: r }; }); }).join("td")
      .attr("class", function (d) { return d.c.num ? "num" : null; })
      .html(function (d) {
        var v = d.r[d.c.key], txt = d.c.fmt ? d.c.fmt(v, d.r) : esc(v == null ? "–" : v);
        // Year-on-year variance: teal ▲ / plum ▼, never interest red (see --var-up / --var-down).
        if (d.c.variance && typeof v === "number" && Math.abs(v) >= 0.05) {
          return '<span class="' + (v > 0 ? "var-up" : "var-down") + '">' + txt + '<span class="visually-hidden">' + (v > 0 ? " (up)" : " (down)") + "</span></span>";
        }
        return txt;
      });
  }

  /* Horizontal bars in SVG (so Save image works). rows: {label, value, color, text, head, total, note}
     opt: {domain, base, ref, refLabel, fmt, aria, labelW} */
  function bars(el, rows, opt) {
    opt = opt || {};
    var W = el.clientWidth || 640, narrow = W < 560;
    var lw = opt.labelW ? (narrow ? opt.labelW * 0.72 : opt.labelW) : (narrow ? 130 : 230);
    var rh = narrow ? 22 : 25, hh = narrow ? 24 : 28, top = opt.ref != null ? 22 : 6;
    var y = top, layout = rows.map(function (r) { var o = { r: r, y: y }; y += r.head ? hh : rh; return o; });
    var H = y + 8;
    var base = opt.base || 0;
    var dom = opt.domain || [Math.min(base, d3.min(rows, function (r) { return r.value; })), Math.max(base, d3.max(rows, function (r) { return r.value; }))];
    var x = d3.scaleLinear().domain(dom).range([lw + 8, W - (narrow ? 58 : 78)]);
    var fmt = opt.fmt || km;
    var svg = d3.select(el).append("svg").attr("viewBox", [0, 0, W, H]).attr("role", "img").attr("aria-label", opt.aria || "Bar chart");
    if (opt.grid !== false) {
      svg.append("g").attr("class", "grid").selectAll("line").data(x.ticks(narrow ? 4 : 6)).join("line")
        .attr("x1", x).attr("x2", x).attr("y1", top - 4).attr("y2", H - 6);
    }
    if (opt.ref != null) {
      svg.append("line").attr("class", "zero").attr("x1", x(opt.ref)).attr("x2", x(opt.ref)).attr("y1", top - 6).attr("y2", H - 4);
      svg.append("text").attr("class", "axis").attr("x", x(opt.ref)).attr("y", 11).attr("text-anchor", "middle").text(opt.refLabel || "");
    }
    var g = svg.append("g").selectAll("g").data(layout).join("g").attr("transform", function (o) { return "translate(0," + o.y + ")"; });
    g.filter(function (o) { return o.r.head; }).append("text").attr("class", "lab grp").attr("x", 0).attr("y", hh - 9).text(function (o) { return o.r.label; });
    var b = g.filter(function (o) { return !o.r.head; })
      .on("pointermove", function (evt, o) { tip(evt, "<b>" + esc(o.r.label) + "</b>" + (o.r.tipText || o.r.text || fmt(o.r.value)) + (o.r.note ? "<br>" + esc(o.r.note) : "")); })
      .on("pointerleave", untip);
    b.append("text").attr("class", function (o) { return "lab" + (o.r.total ? " tot" : ""); }).attr("x", lw).attr("y", rh / 2).attr("dy", "0.32em")
      .attr("text-anchor", "end").text(function (o) { return o.r.label; })
      .each(function (o) { // shorten labels that do not fit
        var t = d3.select(this), s = o.r.label;
        while (this.getComputedTextLength && this.getComputedTextLength() > lw - 4 && s.length > 6) { s = s.slice(0, -2); t.text(s + "…"); }
      });
    b.append("rect").attr("y", 4).attr("height", rh - 9).attr("rx", 1.5)
      .attr("x", function (o) { return x(Math.min(base, o.r.value)); })
      .attr("width", function (o) { return Math.max(1, Math.abs(x(o.r.value) - x(base))); })
      .attr("fill", function (o) { return o.r.color || C.ink2; });
    b.append("text").attr("class", function (o) { return "val" + (o.r.total ? " tot" : ""); }).attr("y", rh / 2).attr("dy", "0.32em")
      .attr("x", function (o) { return o.r.value >= base ? x(o.r.value) + 5 : x(o.r.value) - 5; })
      .attr("text-anchor", function (o) { return o.r.value >= base ? "start" : "end"; })
      .text(function (o) { return o.r.text || fmt(o.r.value); })
      .each(function (o) { // keep negative-side labels clear of the category labels
        if (o.r.value < base && x(o.r.value) - 5 - (this.getComputedTextLength ? this.getComputedTextLength() : 0) < lw + 4) {
          d3.select(this).attr("x", x(base) + 5).attr("text-anchor", "start");
        }
      });
    // Callouts: rows with {ann: "text", annDx, annDy (in rows)}; the dot sits just past the value label.
    var items = [];
    b.filter(function (o) { return o.r.ann; }).each(function (o) {
      var t = d3.select(this).select("text.val").node(), end;
      try { var bb = t.getBBox(); end = bb.x + bb.width + 6; } catch (e) { end = x(Math.max(base, o.r.value)) + 40; }
      items.push({ x: end, y: o.y + rh / 2, dx: o.r.annDx == null ? 22 : o.r.annDx, dy: (o.r.annDy || 0) * rh, text: o.r.ann, wrap: o.r.annWrap });
    });
    if (K.annotate) K.annotate(svg, items);
    return svg;
  }

  function lines(el, series, opt) { // wrapper: clears, then uses the explorer's line chart
    clear(el);
    return kit.lineChart(el, series, opt);
  }

  /* ================================================================== Figure 2: revenue by vintage */
  (function () {
    var el = host("fig2-chart");
    if (!el) return;
    var keys = [
      { key: "other_tax", label: "Other tax", color: C.blue },
      { key: "mining_petroleum_tax", label: "Mining and petroleum tax", color: C.resource },
      { key: "resource_dividends", label: "Mining, petroleum and gas dividends", color: C.resource2 },
      { key: "other_non_tax", label: "Other non-tax revenue", color: C.grey },
      { key: "grants", label: "Donor grants (mostly in kind)", color: C.green }
    ];
    var rows = P.revenue_vintages;
    kit.legend(el, keys);
    var box = d3.select(el).append("div").attr("class", "chartbox").node();
    // Each vintage is converted at its own year, with GDP from its own Budget.
    var CTX = { "2025 outcome": { year: 2025, vintage: 2027 }, "2026 Budget": { year: 2026, vintage: 2026 },
      "2026 Supplementary": { year: 2026, vintage: 2027 }, "2027 Budget": { year: 2027, vintage: 2027 } };
    function draw() {
      clear(box);
      var nominal = unitNow() === "nominal";
      if (K.figUnit) K.figUnit("fig-2", {});
      var r26 = rows[1], r27 = rows[3];
      var svg = kit.columns(box, rows.map(function (r) {
        var v = {}; keys.forEach(function (k) { v[k.key] = cvt(r[k.key], CTX[r.vintage]); });
        return { label: r.vintage.replace(" ", "|"), values: v };
      }), keys, { totals: true, totalLabel: "Total revenue and grants", height: 300,
        yFormat: nominal ? null : KU.tick({}), fmt: nominal ? null : function (c) { return uout(c, {}); }, totFmt: nominal ? null : function (c) { return uout(c, {}); },
        ann: [{ cat: 2, key: "mining_petroleum_tax", dx: 26, dy: -34, text: "Mining and petroleum tax jumped during 2026, not in 2027" },
          { cat: 3, key: "resource_dividends", dx: -150, dy: 64, wrap: 34, text: "Resource dividends: " + (KU ? KU.fmt(r26.resource_dividends, CTX["2026 Budget"]) : km(r26.resource_dividends)) +
            " budgeted for 2026, " + (KU ? KU.fmt(r27.resource_dividends, CTX["2027 Budget"]) : km(r27.resource_dividends)) + " for 2027" }],
        aria: "Revenue and grants by source in four Budget vintages, 2025 outcome to 2027 Budget" });
      // resource share under each column
      var cols = svg.selectAll(".coltot text").nodes();
      var narrowCols = el.getBoundingClientRect().width < 560;
      cols.forEach(function (n, i) {
        var t = d3.select(n), tot = t.text(), share = pct(rows[i].resource_share_pct, 0) + " resource";
        if (!narrowCols) { t.text(tot + " · " + share); return; }
        // Narrow screens: two short lines so neighbouring labels do not collide.
        var x = t.attr("x");
        t.text(null);
        t.append("tspan").attr("x", x).attr("dy", "-1.15em").text(tot);
        t.append("tspan").attr("x", x).attr("dy", "1.15em").text(share);
      });
    }
    draw();
    kit.onResize(draw);
    onUnit(draw);
    tableView("fig2-table", [
      { key: "vintage", label: "Vintage" },
      { key: "mining_petroleum_tax", label: "Mining & petroleum tax", num: true, fmt: f1 },
      { key: "resource_dividends", label: "Resource dividends", num: true, fmt: f1 },
      { key: "other_tax", label: "Other tax", num: true, fmt: f1 },
      { key: "other_non_tax", label: "Other non-tax", num: true, fmt: f1 },
      { key: "grants", label: "Grants", num: true, fmt: f1 },
      { key: "total", label: "Total", num: true, fmt: f1 },
      { key: "resource_share_pct", label: "Resource share", num: true, fmt: function (v) { return pct(v); } }
    ], rows, "Kina millions. Source: 2027 Vol 1 Tables 10, 11, 15, 16.");
  })();

  /* ================================================================== Figure 4: why the 2034 surplus shrank */
  (function () {
    var el = host("fig4-chart");
    if (!el) return;
    var COL = {
      "Tax other than mining and petroleum": C.blue, "Mining and petroleum tax": C.resource, "Mining, petroleum and gas dividends": C.resource2,
      "Agency revenue and other non-tax": C.grey, "Donor grants": C.green, "Wages, goods and services": C.violet,
      "Transfers to provinces": C.yellow, "Interest": C.red, "Capital investment (PIP)": C.aqua,
      "Agencies spending revenue they keep": C.grey, "Tax-debt swap and rounding (in total only)": C.light
    };
    var rows = P.plan_revision, view = "y2034";
    function draw() {
      clear(el);
      var k = view === "y2034" ? "effect_on_balance_y2034" : "effect_on_balance_cum";
      // 2034 values convert at 2034 prices / GDP; the eight-year sums stay in nominal kina (they add up different years).
      var conv = view === "y2034" && unitNow() !== "nominal", ctx = { year: 2034, vintage: 2027 };
      if (K.figUnit) { if (view === "y2034") K.figUnit("fig-4", {}); else K.figUnit("fig-4", null, "the eight-year sums add up different years, so they stay in nominal kina."); }
      var cv = function (v) { return conv ? cvt(v, ctx) : v; };
      var fmt = conv ? function (c) { return signed(uout(c, ctx), c); } : kbn;
      var A = view === "y2034" ? { "Tax other than mining and petroleum": "The largest single change", "Change in the planned balance": "Two-thirds from lower revenue, one-third from higher spending" }
        : { "Mining, petroleum and gas dividends": "Outweighs the higher mining and petroleum tax", "Change in the planned balance": "Smaller surpluses over all eight plan years" };
      var out = [{ head: true, label: "Revenue" }];
      rows.filter(function (r) { return r.group === "revenue"; }).forEach(function (r) { out.push({ label: r.component, value: cv(r[k]), color: COL[r.component], ann: A[r.component], annDx: 30 }); });
      out.push({ head: true, label: "Spending" });
      rows.filter(function (r) { return r.group === "expenditure" && (view !== "y2034" || r[k] !== 0); }).forEach(function (r) {
        out.push({ label: r.component, value: cv(r[k]), color: COL[r.component] });
      });
      var tot = d3.sum(rows, function (r) { return r[k]; });
      out.push({ head: true, label: "" });
      out.push({ label: "Change in the planned balance", value: cv(tot), color: C.ink, total: true, ann: A["Change in the planned balance"], annDx: 16, annDy: -1.05 });
      bars(el, out, { fmt: fmt, ref: 0, refLabel: "← worse  ·  better →", labelW: 250,
        aria: "Effect of each component on the change in the planned budget balance between the 2026 and 2027 Budgets' 13-year plans" });
    }
    draw();
    kit.onResize(draw);
    register("revision", function (v) { view = v; draw(); });
    onUnit(draw);
    tableView("fig4-table", [
      { key: "group", label: "Side" }, { key: "component", label: "Component" },
      { key: "plan_2026_y2034", label: "2034, 2026 plan", num: true, fmt: f0 },
      { key: "plan_2027_y2034", label: "2034, 2027 plan", num: true, fmt: f0 },
      { key: "change_y2034", label: "Change 2034", num: true, fmt: sf0, variance: true },
      { key: "change_cum_2027_2034", label: "Change, sum 2027–34", num: true, fmt: sf0, variance: true }
    ], rows, "Kina millions. Source: 2026 and 2027 Vol 1 Table 1. The swap row is the residual between Table 1's spending total and its parts.");
  })();

  /* ================================================================== Figure 5: three balances */
  (function () {
    var el = host("fig5-chart");
    if (!el) return;
    var view = "nrpb";
    var DEF = {
      overall: { key: "balance_pct_gdp", label: "Overall balance", unit: "% of GDP" },
      primary: { key: "primary_pct_gdp", label: "Primary balance (before interest)", unit: "% of GDP" },
      nrpb: { key: "nrpb_pct_nrgdp", label: "Non-resource primary balance", unit: "% of non-resource GDP" }
    };
    var box;
    function draw() {
      clear(el);
      var d = DEF[view];
      kit.legend(el, [{ label: "2027 Budget plan", color: C.blue }, { label: "2026 Budget plan", color: C.grey, dash: true }]);
      box = d3.select(el).append("div").attr("class", "chartbox").node();
      var series = [2027, 2026].map(function (b) {
        return { name: d.label + ", " + b + " plan", short: b + " plan", color: b === 2027 ? C.blue : C.grey, dash: b === 2026,
          values: P.balances.filter(function (r) { return r.budget === b && r[d.key] != null && !(view === "nrpb" && r.rdiv_missing); })
            .map(function (r) { return { x: r.year, y: r[d.key] }; }) };
      });
      var val = function (b, y) { var r = P.balances.filter(function (q) { return q.budget === b && q.year === y; })[0]; return r ? r[d.key] : null; };
      var A = {
        nrpb: [{ x: 2027, y: val(2027, 2027), dx: 30, dy: 44, text: "2027: a non-resource primary deficit of 4.6% of non-resource GDP" },
          { x: 2031, y: val(2026, 2031), dx: -30, dy: -36, text: "Last year's plan turned to surplus by 2031" }],
        overall: [{ x: 2030, y: val(2027, 2030), dx: 10, dy: -40, text: "Held at about 0.8% of GDP every year to 2034" },
          { x: 2020, y: val(2027, 2020), dx: 30, dy: 10, text: "2020, the COVID-19 year" }],
        primary: [{ x: 2027, y: val(2027, 2027), dx: -30, dy: -40, text: "2027 primary surplus: 2.4% of GDP" }]
      };
      kit.lineChart(box, series, { yFormat: function (v) { return d3.format(".1f")(v) + "%"; }, markX: 2026.5, markLabel: "plan →", ann: A[view],
        height: 300, aria: d.label + " as " + d.unit + ", 2018 to 2034, in the 2026 and 2027 Budgets' plans" });
      d3.select(el).append("p").attr("class", "axis-note").text("Per cent of " + d.unit.replace("% of ", ""));
    }
    draw();
    kit.onResize(draw);
    register("balances", function (v) { view = v; draw(); });
    tableView("fig5-table", [
      { key: "budget", label: "Plan" }, { key: "year", label: "Year" },
      { key: "balance", label: "Balance", num: true, fmt: f0 }, { key: "interest", label: "Interest", num: true, fmt: f0 },
      { key: "primary_balance", label: "Primary", num: true, fmt: f0 }, { key: "resource_revenue", label: "Resource revenue", num: true, fmt: f0 },
      { key: "non_resource_primary_balance", label: "Non-resource primary", num: true, fmt: f0 },
      { key: "balance_pct_gdp", label: "% GDP", num: true, fmt: function (v) { return pct(v); } },
      { key: "primary_pct_gdp", label: "Primary % GDP", num: true, fmt: function (v) { return pct(v); } },
      { key: "nrpb_pct_nrgdp", label: "NRPB % NR GDP", num: true, fmt: function (v, r) { return r.rdiv_missing ? "n/a" : pct(v); } }
    ], P.balances.filter(function (r) { return r.year >= 2022; }), "Kina millions unless stated; 2022–2034. Source: 2026 and 2027 Vol 1 Table 1. Resource revenue = MPT + resource dividends (dividends not printed before 2023, so NRPB is not shown for those years).");
  })();

  /* ================================================================== Figure 6: 2025, estimate against outcome */
  (function () {
    var el = host("fig6-chart");
    if (!el) return;
    var COL = {
      "Total revenue and grants": C.ink, "Tax other than mining and petroleum": C.blue, "Mining and petroleum tax": C.resource,
      "Resource dividends": C.resource2, "Agency revenue and other non-tax": C.grey, "Donor grants": C.green, "Total expenditure": C.ink,
      "Wages and salaries": C.violet, "Goods and services": C.violet, "Interest": C.red, "GST and betting tax to provinces": C.yellow,
      "Provincial function grants": C.yellow, "Capital investment (PIP)": C.aqua, "of which government-funded projects": C.aqua,
      "of which loan-funded projects": C.aqua, "Arrears payments": C.grey
    };
    function draw() {
      clear(el);
      var out = [{ head: true, label: "Revenue" }];
      P.outturn_2025.forEach(function (r, i) {
        if (i > 0 && r.group === "spending" && P.outturn_2025[i - 1].group === "revenue") out.push({ head: true, label: "Spending" });
        var A6 = { "Capital investment (PIP)": "79% of the whole spending shortfall", "Provincial function grants": "Half paid", "Arrears payments": "Almost twice the estimate" };
        out.push({ label: r.line, value: r.outcome_pct_of_estimate, color: COL[r.line], total: /^Total/.test(r.line), ann: A6[r.line], annDx: 24,
          text: pct(r.outcome_pct_of_estimate, 0), tipText: pct(r.outcome_pct_of_estimate) + " of estimate: K" + f0(r.outcome_2027_budget) + "m against K" + f0(r.estimate_2026_budget) + "m" });
      });
      bars(el, out, { base: 100, domain: [40, 200], ref: 100, refLabel: "as estimated", fmt: function (v) { return pct(v, 0); }, labelW: 250,
        aria: "2025 outcomes as a percentage of the 2025 estimates printed in the 2026 Budget, by line" });
    }
    draw();
    kit.onResize(draw);
    tableView("fig6-table", [
      { key: "line", label: "Line" }, { key: "estimate_2026_budget", label: "2025 estimate (2026 Budget)", num: true, fmt: f0 },
      { key: "outcome_2027_budget", label: "2025 outcome (2027 Budget)", num: true, fmt: f0 },
      { key: "gap", label: "Gap", num: true, fmt: sf0, variance: true }, { key: "outcome_pct_of_estimate", label: "Outcome as % of estimate", num: true, fmt: function (v) { return pct(v); } }
    ], P.outturn_2025, "Kina millions. Source: 2026 and 2027 Vol 1 Table 1, 2025 columns.");
  })();

  /* ================================================================== Figure 8: per person, other definitions */
  (function () {
    var el = host("fig8-chart");
    if (!el) return;
    var COL = { headline: C.ink, definition: C.violet, population: C.grey };
    function draw() {
      clear(el);
      var out = P.per_person.map(function (r) {
        return { label: r.measure.replace("Core cash budget: excluding in-kind donor grants, the tax-debt swap and agencies' retained revenue", "Core cash budget (see note)"),
          value: r.kina_per_person, color: COL[r.kind], total: r.kind === "headline", text: "K" + f0(r.kina_per_person),
          note: "K" + f1(r.spending_kina_m) + "m ÷ " + f0(r.population) + " people",
          ann: r.kind === "headline" ? "Every kina of 2027 spending ÷ the 2024 Census count" : r.measure.indexOf("3%") >= 0 ? "If the population grew 3% a year after census night" : null, annDx: 20 };
      });
      bars(el, out, { fmt: function (v) { return "K" + f0(v); }, domain: [0, 3500], labelW: 300, aria: "2027 spending per person under five definitions" });
    }
    draw();
    kit.onResize(draw);
    tableView("fig8-table", [
      { key: "measure", label: "Measure" }, { key: "spending_kina_m", label: "Spending (K m)", num: true, fmt: f1 },
      { key: "population", label: "Population", num: true, fmt: f0 }, { key: "kina_per_person", label: "Kina per person", num: true, fmt: f0 },
      { key: "source", label: "Source" }
    ], P.per_person, "Source: 2027 Vol 1 Table 7; 2024 census. Growth rates are illustrative assumptions, not projections.");
  })();

  /* ================================================================== Figure 10: two definitions of capital */
  (function () {
    var el = host("fig10-chart");
    if (!el) return;
    function draw() {
      clear(el);
      var out = [];
      [["narrow_share_pct", "Narrow: capital formation only", C.aqua], ["broad_share_pct", "Broad: plus capital transfers and existing assets", "#7fdcc6"],
        ["recurrent_type_share_pct", "Recurrent-type: goods, services, current transfers, wages", C.violet]].forEach(function (d) {
        out.push({ head: true, label: d[1] });
        P.capital_definitions.forEach(function (r) {
          var a10 = r.budget === 2027 ? { narrow_share_pct: "Down from 48.8%", broad_share_pct: "Essentially unchanged (53.2% in 2026)", recurrent_type_share_pct: "About 47% in both years" }[d[0]] : null;
          out.push({ label: r.budget + " Budget", value: r[d[0]], color: d[2], text: pct(r[d[0]]), ann: a10, annDx: 24 });
        });
      });
      bars(el, out, { domain: [0, 100], fmt: function (v) { return pct(v); }, labelW: 120, aria: "Share of the Public Investment Program on three definitions, 2026 and 2027" });
    }
    draw();
    kit.onResize(draw);
    tableView("fig10-table", [
      { key: "budget", label: "Budget" }, { key: "total", label: "PIP total", num: true, fmt: f1 },
      { key: "capital_formation", label: "Capital formation", num: true, fmt: f1 }, { key: "capital_transfers", label: "Capital transfers", num: true, fmt: f1 },
      { key: "acquisition_existing_assets", label: "Existing assets", num: true, fmt: f1 }, { key: "goods_services", label: "Goods & services", num: true, fmt: f1 },
      { key: "current_transfers", label: "Current transfers", num: true, fmt: f1 }, { key: "personnel", label: "Wages", num: true, fmt: f1 },
      { key: "narrow_share_pct", label: "Narrow %", num: true, fmt: function (v) { return pct(v); } },
      { key: "broad_share_pct", label: "Broad %", num: true, fmt: function (v) { return pct(v); } }
    ], P.capital_definitions, "Kina millions. Source: 2026 and 2027 Vol 3A Table 4.");
  })();

  /* ================================================================== Figure 11: the interest burden */
  (function () {
    var el = host("fig11-chart");
    if (!el) return;
    function draw() {
      clear(el);
      var s = [
        { name: "Interest ÷ revenue, 2027 plan", short: "÷ revenue, 2027 plan", color: C.red, budget: 2027, key: "interest_pct_revenue" },
        { name: "Interest ÷ revenue, 2026 plan", short: "÷ revenue, 2026 plan", color: C.red, dash: true, budget: 2026, key: "interest_pct_revenue" },
        { name: "Interest ÷ spending, 2027 plan", short: "÷ spending, 2027 plan", color: C.grey, budget: 2027, key: "interest_pct_expenditure" }
      ];
      kit.legend(el, s.map(function (x) { return { label: x.name, color: x.color, dash: x.dash }; }));
      var box = d3.select(el).append("div").attr("class", "chartbox").node();
      kit.lineChart(box, s.map(function (x) {
        return { name: x.name, short: x.short, color: x.color, dash: x.dash,
          values: P.interest.filter(function (r) { return r.budget === x.budget; }).map(function (r) { return { x: r.year, y: r[x.key] }; }) };
      }), { yFormat: function (v) { return d3.format(".0f")(v) + "%"; }, markX: 2026.5, markLabel: "plan →", height: 300,
        ann: (function () {
          var v = function (y) { var r = P.interest.filter(function (q) { return q.budget === 2027 && q.year === y; })[0]; return r ? r.interest_pct_revenue : null; };
          return [{ x: 2020, y: v(2020), dx: 30, dy: -10, text: "2020 peak: 17.9% of revenue" },
            { x: 2027, y: v(2027), dx: 26, dy: -40, text: "12.0% in 2027, below 2018's 13.7%" },
            { x: 2032, y: v(2032), dx: -20, dy: -46, text: "The fall assumes lower interest costs (Section 9.4)" }];
        })(),
        aria: "Interest as a share of revenue and of spending, 2018 to 2034" });
    }
    draw();
    kit.onResize(draw);
    tableView("fig11-table", [
      { key: "budget", label: "Plan" }, { key: "year", label: "Year" }, { key: "interest", label: "Interest", num: true, fmt: f0 },
      { key: "revenue", label: "Revenue", num: true, fmt: f0 }, { key: "expenditure", label: "Spending", num: true, fmt: f0 },
      { key: "interest_pct_revenue", label: "% of revenue", num: true, fmt: function (v) { return pct(v); } },
      { key: "interest_pct_expenditure", label: "% of spending", num: true, fmt: function (v) { return pct(v); } },
      { key: "average_interest_cost_pct", label: "Average interest cost (printed)", num: true, fmt: function (v) { return pct(v); } }
    ], P.interest, "Kina millions. Source: 2026 and 2027 Vol 1 Table 1.");
    tableView("fig11-sens", [
      { key: "year", label: "Year" }, { key: "debt_previous_year", label: "Debt, previous year", num: true, fmt: f0 },
      { key: "interest_plan", label: "Interest in plan", num: true, fmt: f0 }, { key: "implied_rate_pct", label: "Implied rate", num: true, fmt: function (v) { return pct(v, 2); } },
      { key: "interest_at_2027_rate", label: "At 2027 rate", num: true, fmt: f0 }, { key: "difference", label: "Difference", num: true, fmt: f0 }
    ], P.interest_sensitivity, "Sensitivity (author's calculation, D22): first-round effect only; higher interest would also raise later debt.");
  })();

  /* ================================================================== Figure 12: debt on several measures */
  (function () {
    var el = host("fig12-chart");
    if (!el) return;
    var view = "measures";
    function draw() {
      clear(el);
      var s;
      if (view === "measures") {
        s = [{ name: "Debt ÷ GDP", color: C.red, vals: P.debt_ratios.map(function (r) { return { x: r.year, y: r.debt_pct_gdp }; }) },
          { name: "Debt ÷ non-resource GDP", color: C.ink, vals: P.debt_ratios.map(function (r) { return { x: r.year, y: r.debt_pct_nonresource_gdp == null ? null : r.debt_pct_nonresource_gdp }; }) }];
      } else {
        s = [{ name: "Treasury bills ÷ debt", color: C.red, vals: P.debt_ratios.map(function (r) { return { x: r.year, y: r.tbill_share_pct }; }) },
          { name: "Treasury bills ÷ gross borrowing", color: C.grey, vals: P.gross_financing.map(function (r) { return { x: r.year, y: r.tbill_share_of_borrowing_pct }; }) }];
      }
      kit.legend(el, s.map(function (x) { return { label: x.name, color: x.color }; }));
      var box = d3.select(el).append("div").attr("class", "chartbox").node();
      var dr = function (y, k) { var r = P.debt_ratios.filter(function (q) { return q.year === y; })[0]; return r ? r[k] : null; };
      var A12 = view === "measures"
        ? [{ x: 2027, y: dr(2027, "debt_pct_nonresource_gdp"), dx: 30, dy: -30, text: "59.8% of non-resource GDP at end-2027" },
          { x: 2027, y: dr(2027, "debt_pct_gdp"), dx: 30, dy: 30, text: "40.0% of total GDP" }]
        : [{ x: 2032, y: dr(2032, "tbill_share_pct"), dx: -40, dy: -10, text: "Treasury bills: 42.5% of debt by 2032" },
          { x: 2027, y: dr(2027, "tbill_share_pct"), dx: 10, dy: 34, text: "19.0% in 2027" }];
      kit.lineChart(box, s.map(function (x) { return { name: x.name, color: x.color, values: x.vals }; }),
        { yFormat: function (v) { return d3.format(".0f")(v) + "%"; }, markX: 2027.5, markLabel: "projection →", height: 290, ann: A12,
          aria: view === "measures" ? "Government debt relative to GDP and to non-resource GDP, 2025 to 2032" : "Treasury bills as a share of debt and of gross borrowing, 2025 to 2032" });
    }
    draw();
    kit.onResize(draw);
    register("debtratios", function (v) { view = v; draw(); });
    tableView("fig12-table", [
      { key: "year", label: "Year" }, { key: "gross_debt_t33", label: "Gross debt", num: true, fmt: f0 }, { key: "gdp_t33", label: "GDP", num: true, fmt: f0 },
      { key: "debt_pct_gdp", label: "Debt % GDP", num: true, fmt: function (v) { return pct(v); } },
      { key: "debt_pct_nonresource_gdp", label: "Debt % non-resource GDP", num: true, fmt: function (v) { return pct(v); } },
      { key: "debt_to_revenue_pct", label: "Debt % revenue", num: true, fmt: function (v) { return pct(v, 0); } },
      { key: "tbill_share_pct", label: "T-bills % debt", num: true, fmt: function (v) { return pct(v); } },
      { key: "external_share_pct", label: "External % debt", num: true, fmt: function (v) { return pct(v); } }
    ], P.debt_ratios, "Kina millions. Source: 2027 Vol 1 Tables 1, 33. 2026 non-resource ratios omitted: Table 1's 2026 column reprints the 2026 Budget.");
  })();

  /* ================================================================== Figure 13: provinces */
  (function () {
    var el = host("fig13-chart");
    if (!el) return;
    var rows = P.provinces.filter(function (r) { return r.comparable; });
    var LABEL = { "Western": 1, "Morobe": 1, "Manus": 1, "Gulf": 1, "Eastern Highlands": 1, "New Ireland": 1, "Sandaun": 1, "Western Highlands": 1, "Jiwaka": 1, "West New Britain": 1 };
    var PP = { perPerson: true, year: 2027 };
    function draw() {
      clear(el);
      // One year (2027) of per-person values: any unit is one scale factor on both axes.
      var f = cvt(1, PP) || 1, U = function (v) { return unitNow() === "nominal" ? "K" + f0(v) : uout(v * f, PP); };
      if (K.figUnit) K.figUnit("fig-13", PP);
      var W = el.clientWidth || 640, narrow = W < 560, H = narrow ? 300 : 380;
      var m = { t: 14, r: 20, b: 44, l: 56 };
      var x = d3.scaleLog().domain([5, 600]).range([m.l, W - m.r]);
      var y = d3.scaleLinear().domain([0, 450]).range([H - m.b, m.t]);
      var svg = d3.select(el).append("svg").attr("viewBox", [0, 0, W, H]).attr("role", "img")
        .attr("aria-label", "Provinces: service-delivery grants per person against own and shared revenue per person, 2027");
      svg.append("g").attr("class", "grid").selectAll("line").data(y.ticks(5)).join("line").attr("x1", m.l).attr("x2", W - m.r).attr("y1", y).attr("y2", y);
      svg.append("g").attr("class", "axis").selectAll("text").data(y.ticks(5)).join("text").attr("x", m.l - 6).attr("y", y).attr("dy", "0.32em").attr("text-anchor", "end").text(U);
      svg.append("g").attr("class", "axis").selectAll("text").data([10, 30, 100, 300]).join("text").attr("x", x).attr("y", H - m.b + 16).attr("text-anchor", "middle").text(U);
      svg.append("text").attr("class", "axis").attr("x", (m.l + W - m.r) / 2).attr("y", H - 6).attr("text-anchor", "middle")
        .text("Own and shared revenue per person: GST, betting tax, royalties, own-source (log scale)");
      svg.append("text").attr("class", "axis").attr("x", m.l).attr("y", m.t - 2).text("Service-delivery grants per person");
      var med = d3.median(rows, function (r) { return r.service_grants_pp; });
      svg.append("line").attr("class", "guide").attr("x1", m.l).attr("x2", W - m.r).attr("y1", y(med)).attr("y2", y(med));
      svg.append("text").attr("class", "axis").attr("x", W - m.r).attr("y", y(med) - 4).attr("text-anchor", "end").text("median " + U(med));
      var g = svg.append("g").selectAll("g").data(rows).join("g").attr("transform", function (r) { return "translate(" + x(Math.max(5, r.own_revenue_pp)) + "," + y(r.service_grants_pp) + ")"; })
        .on("pointermove", function (evt, r) {
          tip(evt, "<b>" + esc(r.province) + "</b>Service-delivery grants " + U(r.service_grants_pp) + " a person (K" + f1(r.subtotal_goods_services) + "m)<br>Own and shared revenue " + U(r.own_revenue_pp) +
            " a person (K" + f1(r.own_revenue) + "m)<br>Provincial budget (vote) " + U(r.vote_pp) + " a person<br>" + f0(r.population_2024) + " people (2024 census)");
        }).on("pointerleave", untip);
      g.append("circle").attr("r", function (r) { return Math.max(3.5, Math.sqrt(r.population_2024 / 1e6) * 9); })
        .attr("fill", C.yellow).attr("fill-opacity", 0.75).attr("stroke", "#fff");
      g.filter(function (r) { return LABEL[r.province] && !(narrow && !/Western$|Morobe|Manus|Gulf/.test(r.province)); }).append("text")
        .attr("class", "ptlab").attr("x", 8).attr("dy", "0.32em").text(function (r) { return r.province; });
      var pt = function (name) { return rows.filter(function (r) { return r.province === name; })[0]; };
      var lo = pt("Morobe"), hi = pt("Manus");
      if (K.annotate) K.annotate(svg, [
        lo && { x: x(Math.max(5, lo.own_revenue_pp)), y: y(lo.service_grants_pp), dx: 24, dy: 26, text: "Lowest grants per person: Morobe, " + U(lo.service_grants_pp) },
        hi && { x: x(Math.max(5, hi.own_revenue_pp)), y: y(hi.service_grants_pp), dx: 40, dy: 8, text: "Highest: Manus, " + U(hi.service_grants_pp) },
        pt("Western") && { x: x(Math.max(5, pt("Western").own_revenue_pp)), y: y(pt("Western").service_grants_pp), dx: -30, dy: -60, text: "Grants tend to be lower where own revenue is higher (rank correlation −0.49)" }
      ].filter(Boolean));
    }
    draw();
    kit.onResize(draw);
    onUnit(draw);
    tableView("fig13-table", [
      { key: "province", label: "Province" }, { key: "population_2024", label: "Population", num: true, fmt: f0 },
      { key: "subtotal_goods_services", label: "Service grants (K m)", num: true, fmt: f1 }, { key: "service_grants_pp", label: "per person", num: true, fmt: f0 },
      { key: "own_revenue", label: "Own and shared revenue (K m)", num: true, fmt: f1 }, { key: "own_revenue_pp", label: "per person", num: true, fmt: f0 },
      { key: "y2027_budget", label: "Provincial vote (K m)", num: true, fmt: f1 }, { key: "vote_pp", label: "per person", num: true, fmt: f0 }
    ], P.provinces, "Source: 2027 Vol 1 Appendix 1 (NEFC); Vol 2A Table 1; 2024 census. NCD and Bougainville are funded under different arrangements and are left out of the chart.");
  })();

  /* ================================================================== Figure 14: tax expenditures, two benchmarks */
  (function () {
    var el = host("fig14-chart");
    if (!el) return;
    function draw() {
      clear(el);
      var COL = [C.ink, C.blue, C.grey], ctx = { year: 2025, vintage: 2027 }, nominal = unitNow() === "nominal";
      var f = nominal ? 1 : (cvt(1, ctx) || 1);
      if (K.figUnit) K.figUnit("fig-14", ctx);
      var A14 = ["32% of 2025 tax revenue, as reported", "16%: zero-rating of exports is part of a normal GST in many countries", "Mostly exports"];
      bars(el, P.tax_benchmarks.map(function (r, i) {
        return { label: r.measure, value: r.kina_m * f, color: COL[i], ann: A14[i], annDx: 18, annDy: i === 0 ? 0.9 : 0, annWrap: 40,
          text: (nominal ? "K" + f1(r.kina_m / 1000) + "bn" : uout(r.kina_m * f, ctx)) + " · " + pct(r.pct_of_2025_tax, 0) + " of tax" };
      }), { domain: [0, 7000 * f], fmt: nominal ? km : function (c) { return uout(c, ctx); }, labelW: 280, aria: "2025 tax expenditures under two benchmarks" });
    }
    draw();
    kit.onResize(draw);
    onUnit(draw);
    tableView("fig14-table", [
      { key: "measure", label: "Measure" }, { key: "kina_m", label: "2025, K m", num: true, fmt: f1 },
      { key: "pct_of_2025_tax", label: "% of 2025 tax revenue", num: true, fmt: function (v) { return pct(v); } }
    ], P.tax_benchmarks, "Source: 2027 Vol 1 Tables 10, 26, 29.");
  })();

  /* ================================================================== Appendix C: register of derived figures */
  (function () {
    var el = document.getElementById("derived-table");
    if (!el) return;
    el.innerHTML = "";
    var t = d3.select(el).append("table").attr("class", "tbl reg");
    t.append("thead").append("tr").selectAll("th").data(["ID", "§", "Figure", "Value", "Formula and inputs", "Source tables", "Status"]).join("th").attr("scope", "col").text(String);
    var tr = t.append("tbody").selectAll("tr").data(P.derived).join("tr").attr("id", function (r) { return "d-" + r.id; });
    tr.append("td").append("strong").text(function (r) { return r.id; });
    tr.append("td").text(function (r) { return r.section; });
    tr.append("td").text(function (r) { return r.statement; });
    tr.append("td").attr("class", "num").text(function (r) {
      return r.unit === "percent" ? pct(r.value) : r.unit === "kina" ? "K" + f0(r.value) : r.unit === "people" ? f0(r.value) + " people"
        : r.unit === "index" ? d3.format(".1f")(r.value) + " (2027 = 100)" : km(r.value);
    });
    tr.append("td").html(function (r) { return esc(r.formula) + (r.inputs ? '<br><span class="muted">' + esc(r.inputs) + "</span>" : ""); });
    tr.append("td").text(function (r) { return r.sources; });
    tr.append("td").attr("class", function (r) { return /^new/.test(r.status) ? "st-new" : "st-ok"; }).text(function (r) { return r.status; });
  })();

  /* ================================================================== Appendix A: every reconciliation check */
  K.whenData("checks", function () {
    var el = document.getElementById("checks-table");
    var CH = window.CHECKS;
    if (!el || !CH) return;
    el.innerHTML = "";
    var noted = CH.rows.filter(function (r) { return r.status !== "ok"; });
    var nb = document.getElementById("checks-noted");
    if (nb) nb.innerHTML = "";
    tableView("checks-noted", [
      { key: "check", label: "Check" }, { key: "computed", label: "Computed", num: true, fmt: f1 }, { key: "published", label: "Printed", num: true, fmt: f1 },
      { key: "gap", label: "Gap", num: true, fmt: f1 }, { key: "published_in", label: "Table" }, { key: "note", label: "Explanation" }
    ], noted);
    var ctl = d3.select(el).append("div").attr("class", "dt-controls");
    var lab = ctl.append("label").attr("class", "ctl search");
    lab.append("span").text("Filter checks");
    var inp = lab.append("input").attr("type", "search").attr("placeholder", "e.g. Table 1, Provinces, 2034");
    var count = d3.select(el).append("p").attr("class", "dt-count");
    var wrap = d3.select(el).append("div").attr("class", "tbl-scroll");
    function render(q) {
      wrap.html("");
      q = (q || "").toLowerCase();
      var rows = CH.rows.filter(function (r) { return !q || (r.check + " " + r.published_in + " " + r.status).toLowerCase().indexOf(q) >= 0; });
      count.text(rows.length + " of " + CH.rows.length + " checks");
      var t = wrap.append("table").attr("class", "tbl");
      t.append("thead").append("tr").selectAll("th").data(["Check", "Computed", "Printed", "Gap", "Tolerance", "Status", "Table"]).join("th").text(String);
      var tr = t.append("tbody").selectAll("tr").data(rows).join("tr");
      tr.append("td").text(function (r) { return r.check; });
      ["computed", "published", "gap", "tolerance"].forEach(function (k) { tr.append("td").attr("class", "num").text(function (r) { return r[k] == null ? "–" : f1(r[k]); }); });
      tr.append("td").attr("class", function (r) { return "st-" + r.status; }).text(function (r) { return r.status; });
      tr.append("td").text(function (r) { return r.published_in; });
    }
    inp.on("input", function () { render(this.value); });
    render("");
  });
})();
