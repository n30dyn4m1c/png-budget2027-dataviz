/* Following the kina: fiscal tools (edition 2027.3, phase 5).
   Plain D3 v7 (site/vendor/), no build step. Loaded after site/paper.js and before site/router.js.
   Data: window.PAPER.tools (scripts/build_paper_data.py, section 11), built from data/source/ and, for the few
   inputs the Budget tables do not print, data/source/external_context.csv (each with its verification_status).

   Components (each a figure card, class "fig xcard", built by site/figure-card.js: Save image PNG 2x / SVG,
   audit tray with Table / Sources & checks / Notes / Export):
     bridge     #fig-bridge    gross appropriation (Vol 2A T1) -> net total expenditure (Vol 1 T7), horizontal
                               waterfall; every step from a printed table; D36 is the only balancing item
     arrears    #fig-arrears   2027 provision for past liabilities against arrears paid, and Table 23's
                               appropriated-vs-paid history; acknowledged stocks appear only from external_context
                               rows named arrears_stock_* (none yet), flagged ⚑ while unverified (D39)
   Fiscal-cycle hooks: rows in data/source/actuals_history.csv (PAPER.tools.reality) switch on "Budget vs reality"
   markers in the explorer's plan small multiples (site/explorer-viz.js); no code change.
 */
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
  function km(v, dp) { // kina millions, signed with a true minus
    if (v == null || !isFinite(v)) return "–";
    return (v < 0 ? "−" : "") + "K" + (dp === 0 ? f0 : f1)(Math.abs(v)) + "m";
  }
  function tip(evt, html) { if (K.showTip) K.showTip(evt, html); }
  function untip() { if (K.hideTip) K.hideTip(); }
  function UN() { return K.units || null; }
  function cv(v, ctx) { return UN() ? UN().convert(v, ctx) : v; }
  function fo(c, ctx) { return UN() ? UN().fmt.out(c, ctx) : km(c); }
  function tk(ctx, max) { // the units tick, but in millions when the axis stops below K5bn (avoids "K1bn, K1bn")
    var u = UN() ? UN().current() : "nominal";
    if (max != null && Math.abs(max) < 5000 && (u === "nominal" || u === "real")) {
      var pre = "K";
      return function (v) { return (v < 0 ? "−" : "") + pre + f0(Math.abs(v)) + "m"; };
    }
    return UN() ? UN().tick(ctx) : function (v) { return km(v, 0); };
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

  /* ------------------------------------------------------------------ horizontal waterfall (bridge)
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

  /* ================================================================== 2. arrears */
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

  /* ================================================================== 3. fiscal-cycle hooks: status line in Appendix F */
  function realityStatus() {
    var h = byId("reality-status");
    if (!h) return;
    var R = T.reality || [];
    if (!R.length) {
      h.innerHTML = "<strong>Budget vs reality: waiting for data.</strong> No MYEFO or Final Budget Outcome rows yet. Add them to <a href=\"data/source/actuals_history.csv\">actuals_history.csv</a> and rebuild; the overlays switch on by themselves (README, \"Budget vs reality\").";
      return;
    }
    var yrs = d3.groups(R, function (r) { return r.year; }).map(function (g) { return g[0]; }).sort();
    h.innerHTML = "<strong>Budget vs reality: on.</strong> " + R.length + " MYEFO / Final Budget Outcome rows for " + yrs.join(", ") + " from <a href=\"data/source/actuals_history.csv\">actuals_history.csv</a> are drawn in the explorer's plan small multiples.";
  }

  [bridge, arrears, realityStatus].forEach(function (f) { try { f(); } catch (e) { if (window.console) console.error(e); } });
})();
