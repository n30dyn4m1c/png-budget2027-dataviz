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
    window.addEventListener("beforeprint", function () {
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
    function draw() {
      clear(box);
      var svg = kit.columns(box, rows.map(function (r) {
        var v = {}; keys.forEach(function (k) { v[k.key] = r[k.key]; });
        return { label: r.vintage.replace(" ", "|"), values: v };
      }), keys, { totals: true, totalLabel: "Total revenue and grants", height: 300, aria: "Revenue and grants by source in four Budget vintages, 2025 outcome to 2027 Budget" });
      // resource share under each column
      var cols = svg.selectAll(".coltot text").nodes();
      cols.forEach(function (n, i) {
        d3.select(n).text(d3.select(n).text() + " · " + pct(rows[i].resource_share_pct, 0) + " resource");
      });
    }
    draw();
    kit.onResize(draw);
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
      var out = [{ head: true, label: "Revenue" }];
      rows.filter(function (r) { return r.group === "revenue"; }).forEach(function (r) { out.push({ label: r.component, value: r[k], color: COL[r.component] }); });
      out.push({ head: true, label: "Spending" });
      rows.filter(function (r) { return r.group === "expenditure" && (view !== "y2034" || r[k] !== 0); }).forEach(function (r) {
        out.push({ label: r.component, value: r[k], color: COL[r.component] });
      });
      var tot = d3.sum(rows, function (r) { return r[k]; });
      out.push({ head: true, label: "" });
      out.push({ label: "Change in the planned balance", value: tot, color: C.ink, total: true });
      bars(el, out, { fmt: kbn, ref: 0, refLabel: "← worse  ·  better →", labelW: 250,
        aria: "Effect of each component on the change in the planned budget balance between the 2026 and 2027 Budgets' 13-year plans" });
    }
    draw();
    kit.onResize(draw);
    register("revision", function (v) { view = v; draw(); });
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
      kit.lineChart(box, series, { yFormat: function (v) { return d3.format(".1f")(v) + "%"; }, markX: 2026.5, markLabel: "plan →",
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
        out.push({ label: r.line, value: r.outcome_pct_of_estimate, color: COL[r.line], total: /^Total/.test(r.line),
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
          note: "K" + f1(r.spending_kina_m) + "m ÷ " + f0(r.population) + " people" };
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
          out.push({ label: r.budget + " Budget", value: r[d[0]], color: d[2], text: pct(r[d[0]]) });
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
      kit.lineChart(box, s.map(function (x) { return { name: x.name, color: x.color, values: x.vals }; }),
        { yFormat: function (v) { return d3.format(".0f")(v) + "%"; }, markX: 2027.5, markLabel: "projection →", height: 290,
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
    function draw() {
      clear(el);
      var W = el.clientWidth || 640, narrow = W < 560, H = narrow ? 300 : 380;
      var m = { t: 14, r: 20, b: 44, l: 56 };
      var x = d3.scaleLog().domain([5, 600]).range([m.l, W - m.r]);
      var y = d3.scaleLinear().domain([0, 450]).range([H - m.b, m.t]);
      var svg = d3.select(el).append("svg").attr("viewBox", [0, 0, W, H]).attr("role", "img")
        .attr("aria-label", "Provinces: service-delivery grants per person against own and shared revenue per person, 2027");
      svg.append("g").attr("class", "grid").selectAll("line").data(y.ticks(5)).join("line").attr("x1", m.l).attr("x2", W - m.r).attr("y1", y).attr("y2", y);
      svg.append("g").attr("class", "axis").selectAll("text").data(y.ticks(5)).join("text").attr("x", m.l - 6).attr("y", y).attr("dy", "0.32em").attr("text-anchor", "end").text(function (v) { return "K" + v; });
      svg.append("g").attr("class", "axis").selectAll("text").data([10, 30, 100, 300]).join("text").attr("x", x).attr("y", H - m.b + 16).attr("text-anchor", "middle").text(function (v) { return "K" + v; });
      svg.append("text").attr("class", "axis").attr("x", (m.l + W - m.r) / 2).attr("y", H - 6).attr("text-anchor", "middle")
        .text("Own and shared revenue per person: GST, betting tax, royalties, own-source (log scale)");
      svg.append("text").attr("class", "axis").attr("x", m.l).attr("y", m.t - 2).text("Service-delivery grants per person");
      var med = d3.median(rows, function (r) { return r.service_grants_pp; });
      svg.append("line").attr("class", "guide").attr("x1", m.l).attr("x2", W - m.r).attr("y1", y(med)).attr("y2", y(med));
      svg.append("text").attr("class", "axis").attr("x", W - m.r).attr("y", y(med) - 4).attr("text-anchor", "end").text("median K" + f0(med));
      var g = svg.append("g").selectAll("g").data(rows).join("g").attr("transform", function (r) { return "translate(" + x(Math.max(5, r.own_revenue_pp)) + "," + y(r.service_grants_pp) + ")"; })
        .on("pointermove", function (evt, r) {
          tip(evt, "<b>" + esc(r.province) + "</b>Service-delivery grants K" + f0(r.service_grants_pp) + " a person (K" + f1(r.subtotal_goods_services) + "m)<br>Own and shared revenue K" + f0(r.own_revenue_pp) +
            " a person (K" + f1(r.own_revenue) + "m)<br>Provincial budget (vote) K" + f0(r.vote_pp) + " a person<br>" + f0(r.population_2024) + " people (2024 census)");
        }).on("pointerleave", untip);
      g.append("circle").attr("r", function (r) { return Math.max(3.5, Math.sqrt(r.population_2024 / 1e6) * 9); })
        .attr("fill", C.yellow).attr("fill-opacity", 0.75).attr("stroke", "#fff");
      g.filter(function (r) { return LABEL[r.province] && !(narrow && !/Western$|Morobe|Manus|Gulf/.test(r.province)); }).append("text")
        .attr("class", "ptlab").attr("x", 8).attr("dy", "0.32em").text(function (r) { return r.province; });
    }
    draw();
    kit.onResize(draw);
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
      var COL = [C.ink, C.blue, C.grey];
      bars(el, P.tax_benchmarks.map(function (r, i) {
        return { label: r.measure, value: r.kina_m, color: COL[i], text: "K" + f1(r.kina_m / 1000) + "bn · " + pct(r.pct_of_2025_tax, 0) + " of tax" };
      }), { domain: [0, 7000], fmt: km, labelW: 280, aria: "2025 tax expenditures under two benchmarks" });
    }
    draw();
    kit.onResize(draw);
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
      return r.unit === "percent" ? pct(r.value) : r.unit === "kina" ? "K" + f0(r.value) : km(r.value);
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
