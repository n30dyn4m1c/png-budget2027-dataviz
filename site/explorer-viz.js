/* Following the kina: the explorer's task-matched charts (edition 2027.3, phase 4).
   Plain D3 v7 (site/vendor/), no build step. Loaded after site/explore.js, whose chart kit (KINA.kit) it reuses.
   Data: window.EXPLORE (lazy bundle "explore", scripts/build_site_data.py) and window.PAPER (site/paper-data.js).

   Components (each draws into a figure card, class "fig xcard", built by site/figure-card.js):
     agencyChange   #xf-agency-change      winners and losers: dumbbell (amount) or lollipop (per cent), 2026 -> 2027
     agencyTable    #agency-table          all 178 agencies, searchable and sortable; a row opens the agency profile
     projectTreemap #xf-projects-treemap   zoomable treemap sector > agency > project with a faceted filter bar;
                                           registered in KINA.explorers, so #explorer/projects/<sector>/<agency> works
     provinceTiles  #xf-province-tiles     tile map of the 22 provinces (layout: EXPLORE.province_tiles), per person
     provinceScatter #xf-province-scatter  population against total funding, 20-province average line (D33)
     debtTimeline   #xf-debt-timeline      Table 34 borrowing (up) and repayments (down) by instrument, 2025-2032,
                                           with the sovereign-bond milestone (EXPLORE.debt_milestones)
     interestRevenue #xf-interest-revenue  interest / revenue (or / spending), both Budgets' plans (D18)
     planMultiples  #xf-plan-multiples     16 Table 1 lines (EXPLORE.plan_multiples), 2026 plan dashed, 2027 solid,
                                           revision shaded; a click opens the line in the inspector (KINA.planLine)
   Every amount goes through the unit switcher (KINA.units); ratios stay in their own units and say so.
   Every agency, project and province opens its profile (KINA.openEntityDrawer).

   Sub-view tabs: <div class="subtabs"><button data-pane="block-id">…</div> before .block.subpane sections in an
   explorer tab. Hidden sub-views keep their width (height 0), like hidden tabs. KINA.reveal(el) shows the sub-view
   holding el (the router calls it for #explorer/<tab>/<block-id> and drill-down links); KINA.onSubview(id) (router)
   records the choice in the hash. */
(function () {
  "use strict";
  var K = window.KINA = window.KINA || {};
  if (!window.d3) return;

  var PAL = K.PAL || {};
  var C = {
    blue: "#257de0", aqua: "#009e7f", violet: "#6a4ce2", ochre: "#b7791f", green: "#008a17", red: "#ec4647",
    orange: "#e0601f", grey: "#8a8a8a", ink: "#191919", ink2: "#5c5c5c", rule: "#e6e6e6", sky: "#7fb7ef",
    up: "#0f6b7a", down: "#8b1e5b", ochreText: "#8f5d00"
  };
  var E, P = window.PAPER || {};
  var f0 = d3.format(",.0f"), f1 = d3.format(",.1f");
  var SVGNS = "http://www.w3.org/2000/svg";

  /* ------------------------------------------------------------------ helpers */
  function kit() { return K.kit || {}; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function UN() { return K.units || null; }
  function unit() { return UN() ? UN().current() : "nominal"; }
  function cv(v, ctx) { return UN() ? UN().convert(v, ctx) : v; }
  function kshort(v) {
    if (v == null || isNaN(v)) return "–";
    var a = Math.abs(v), s = v < 0 ? "−" : "";
    return s + "K" + (a >= 1000 ? f1(a / 1000) + "bn" : a >= 10 ? f0(a) + "m" : (a === 0 ? "0" : f1(a)) + "m");
  }
  function fo(c, ctx) { return UN() ? UN().fmt.out(c, ctx) : kshort(c); }          // c already converted
  function ff(v, ctx) { return fo(cv(v, ctx), ctx); }                                // v in kina as printed
  function tk(ctx) { return UN() ? UN().tick(ctx) : kshort; }
  function signedOut(c, ctx) { return c == null ? "–" : (c > 0 ? "+" : "") + fo(c, ctx); }
  function pctS(r, dp) { return r == null || !isFinite(r) ? "–" : (r > 0 ? "+" : r < 0 ? "−" : "") + d3.format("." + (dp == null ? 1 : dp) + "f")(Math.abs(100 * r)) + "%"; }
  function trunc(t, n) { t = String(t || ""); return t.length > n ? t.slice(0, Math.max(1, n - 1)).trim() + "…" : t; }
  function tip(evt, html) { if (K.showTip) K.showTip(evt, html); }
  function untip() { if (K.hideTip) K.hideTip(); }
  function openEntity(type, key) { untip(); if (K.openEntityDrawer) K.openEntityDrawer(type, key); }
  function byId(id) { return document.getElementById(id); }
  function host(id) { var el = byId(id); if (!el) return null; el.innerHTML = ""; el.classList.add("live"); return el; }
  function cardUnit(id, ctx, reason) { if (K.figUnit) K.figUnit(id, reason ? null : ctx, reason || null); }
  function suffix(id, t) { var f = byId(id); if (f) f.setAttribute("data-export-suffix", t || ""); }
  function note(id, html) { var n = byId(id); if (n) n.innerHTML = html || ""; }
  function keyed(sel, fn) { // click + Enter/Space on an SVG group or row
    sel.on("click", function (evt, d) { fn(d, evt); })
      .on("keydown", function (evt, d) { if (evt.key === "Enter" || evt.key === " ") { evt.preventDefault(); fn(d, evt); } });
  }
  function svgEl(fig, W, H, label) {
    return d3.select(fig).append("svg").attr("viewBox", [0, 0, W, H]).attr("role", "group").attr("aria-label", label);
  }
  // A labelled segmented toggle (the kit's toggle) inside a card's control bar.
  function seg(host, label, opts, val, onChange) {
    var w = d3.select(host).append("div").attr("class", "xseg");
    w.append("span").attr("class", "xseg-k").text(label);
    kit().toggle(w.node(), opts, val, onChange);
    w.select(".seg").attr("aria-label", label);
    return w;
  }
  // The card's Table tab (and "Show the numbers" without the card): a plain sortable table.
  function numbers(id, cols, rows, caption) {
    var h = byId(id);
    if (!h) return;
    var html = '<table class="tbl">' + (caption ? "<caption>" + esc(caption) + "</caption>" : "") + "<thead><tr>" +
      cols.map(function (c) { return '<th scope="col"' + (c.num ? ' class="num"' : "") + ">" + esc(c.label) + "</th>"; }).join("") + "</tr></thead><tbody>" +
      rows.map(function (r) { return "<tr>" + cols.map(function (c) { var v = c.get(r); return "<td" + (c.num ? ' class="num"' : "") + ">" + (v == null ? "–" : v) + "</td>"; }).join("") + "</tr>"; }).join("") +
      "</tbody></table>";
    h.innerHTML = html;
    if (K.tableSort) K.tableSort(h.querySelector("table"));
  }
  // In-SVG legend row (exports keep it). items: [{label, color, kind: "dot"|"hollow"|"dash"|"line"|"box"|"hatch"}]
  function svgLegend(g, items, x, y, maxW) {
    var cx = x, cy = y;
    items.forEach(function (it) {
      var w = 18 + it.label.length * 6.1 + 14;
      if (cx + w > x + maxW && cx > x) { cx = x; cy += 17; }
      var gi = g.append("g").attr("transform", "translate(" + cx + "," + cy + ")");
      if (it.kind === "hollow") gi.append("circle").attr("cx", 6).attr("cy", 0).attr("r", 4.5).attr("fill", "#fff").attr("stroke", it.color).attr("stroke-width", 1.6);
      else if (it.kind === "dot") gi.append("circle").attr("cx", 6).attr("cy", 0).attr("r", 5).attr("fill", it.color);
      else if (it.kind === "dash") gi.append("line").attr("x1", 0).attr("x2", 14).attr("y1", 0).attr("y2", 0).attr("stroke", it.color).attr("stroke-width", 2).attr("stroke-dasharray", "4 3");
      else if (it.kind === "line") gi.append("line").attr("x1", 0).attr("x2", 14).attr("y1", 0).attr("y2", 0).attr("stroke", it.color).attr("stroke-width", 2.4);
      else if (it.kind === "hatch") gi.append("rect").attr("x", 0).attr("y", -6).attr("width", 13).attr("height", 12).attr("fill", "url(#xv-hatch)").attr("stroke", C.grey);
      else gi.append("rect").attr("x", 0).attr("y", -6).attr("width", 13).attr("height", 12).attr("rx", 2).attr("fill", it.color).attr("opacity", it.opacity || 1);
      gi.append("text").attr("class", "xv-leg").attr("x", 19).attr("dy", "0.34em").text(it.label);
      cx += w;
    });
    return cy;
  }
  function legendRows(items, maxW) {
    var cx = 0, rows = 1;
    items.forEach(function (it) { var w = 18 + it.label.length * 6.1 + 14; if (cx + w > maxW && cx > 0) { cx = 0; rows++; } cx += w; });
    return rows;
  }
  function hatchDef(svg) {
    var p = svg.append("defs").append("pattern").attr("id", "xv-hatch").attr("patternUnits", "userSpaceOnUse")
      .attr("width", 6).attr("height", 6).attr("patternTransform", "rotate(45)");
    p.append("rect").attr("width", 6).attr("height", 6).attr("fill", "#f1f1f1");
    p.append("line").attr("x1", 0).attr("y1", 0).attr("x2", 0).attr("y2", 6).attr("stroke", "#b5b5b5").attr("stroke-width", 2);
  }

  var redraws = [];
  function onRedraw(fn) { redraws.push(fn); if (kit().onResize) kit().onResize(fn); }
  if (UN()) UN().onChange(function () { redraws.forEach(function (f) { try { f(); } catch (e) { if (window.console) console.error(e); } }); });

  /* ------------------------------------------------------------------ sub-view tabs */
  function initSubtabs() {
    document.querySelectorAll(".subtabs").forEach(function (bar) {
      var panel = bar.parentNode, btns = Array.prototype.slice.call(bar.querySelectorAll("button[data-pane]"));
      panel.classList.add("subtabs-live");
      bar.hidden = false;
      btns.forEach(function (b) {
        var id = b.getAttribute("data-pane"), pane = byId(id);
        b.id = "st-" + id;
        b.setAttribute("aria-controls", id);
        if (pane) { pane.setAttribute("aria-labelledby", b.id); pane.removeAttribute("aria-label"); }
      });
      function show(id, silent) {
        btns.forEach(function (b) {
          var on = b.getAttribute("data-pane") === id, pane = byId(b.getAttribute("data-pane"));
          b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1;
          if (pane) pane.classList.toggle("on", on);
        });
        untip();
        if (!silent && K.onSubview) K.onSubview(id);
      }
      btns.forEach(function (b, i) {
        b.addEventListener("click", function () { show(b.getAttribute("data-pane")); });
        b.addEventListener("keydown", function (e) {
          var n = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : null;
          if (n == null) return;
          e.preventDefault();
          var nb = btns[(n + btns.length) % btns.length];
          show(nb.getAttribute("data-pane")); nb.focus();
        });
      });
      var first = bar.querySelector(".subpane.on") || btns[0];
      show(btns[0].getAttribute("data-pane"), true);
      bar._show = show;
    });
  }
  K.reveal = function (el) {
    if (!el || !el.closest) return;
    var p = el.closest(".subpane");
    if (!p || p.classList.contains("on")) return;
    var bar = p.parentNode.querySelector(".subtabs");
    if (bar && bar._show) bar._show(p.id, true);
  };
  initSubtabs();

  /* ================================================================== 1. spending: winners and losers */
  function agencyRows() {
    return E.agencies.map(function (a, i) {
      var n26 = a.v[1], n27 = a.v[2];
      var c26 = cv(n26, { year: 2026 }), c27 = cv(n27, { year: 2027 });
      var r26 = cv(n26, { year: 2026, unit: "real" }), r27 = cv(n27, { year: 2027, unit: "real" });
      return {
        a: a, i: i, n26: n26, n27: n27, c26: c26, c27: c27,
        chg: c26 == null || c27 == null ? null : c27 - c26,
        pct: c26 > 0 && c27 != null ? c27 / c26 - 1 : null,
        realPct: r26 > 0 && r27 != null ? r27 / r26 - 1 : null,
        hidden: n26 != null && n27 != null && n27 > n26 && r27 < r26
      };
    });
  }

  function agencyChange() {
    var fig = byId("agency-change-chart"), ctl = byId("xf-agency-change-ctl");
    if (!fig || !ctl) return;
    var st = { metric: "abs", scope: "gain" };
    var sectors = Array.from(new Set(E.agencies.map(function (a) { return a.sector; }))).sort();
    ctl.innerHTML = "";
    seg(ctl, "Change in", [{ value: "abs", label: "Kina" }, { value: "pct", label: "Per cent" }], st.metric, function (v) { st.metric = v; draw(); });
    var sw = d3.select(ctl).append("div").attr("class", "xsel");
    kit().select(sw.node(), "Show", [{ value: "gain", label: "25 largest increases" }, { value: "loss", label: "25 largest cuts" },
      { group: "Every agency in one sector", items: sectors.map(function (s) { return { value: "s:" + s, label: s }; }) }], st.scope, function (v) { st.scope = v; draw(); });

    function draw() {
      fig.innerHTML = "";
      var u = unit(), key = st.metric === "abs" ? "chg" : "pct", ctx = { year: 2027 };
      var R = agencyRows().filter(function (r) { return r.c26 != null && r.c27 != null; });
      var pool = st.metric === "pct" ? R.filter(function (r) { return r.n26 >= 1; }) : R;
      var list, scopeLabel;
      if (st.scope === "gain") { list = pool.filter(function (r) { return r[key] > 0; }).sort(function (a, b) { return b[key] - a[key]; }).slice(0, 25); scopeLabel = "25 largest increases"; }
      else if (st.scope === "loss") { list = pool.filter(function (r) { return r[key] < 0; }).sort(function (a, b) { return a[key] - b[key]; }).slice(0, 25); scopeLabel = "25 largest cuts"; }
      else { var sec = st.scope.slice(2); list = pool.filter(function (r) { return r.a.sector === sec; }).sort(function (a, b) { return b[key] - a[key]; }); scopeLabel = sec; }
      var W = fig.clientWidth || 720, narrow = W < 560;
      var rowH = narrow ? 26 : 23, mL = narrow ? Math.min(140, W * 0.4) : Math.min(290, W * 0.36), mR = narrow ? 64 : 84;
      var top = u === "real" ? (narrow ? 70 : 58) : (narrow ? 52 : 44), H = top + Math.max(1, list.length) * rowH + 8;
      var svg = svgEl(fig, W, H, "Agency allocations, 2026 and 2027: " + scopeLabel + ", change in " + (st.metric === "abs" ? "kina" : "per cent"));
      var leg = svg.append("g");
      var legItems = st.metric === "abs"
        ? [{ label: "2026 appropriation", color: C.grey, kind: "hollow" }, { label: "2027 Budget: up", color: C.up, kind: "dot" }, { label: "2027 Budget: down", color: C.down, kind: "dot" }]
        : [{ label: "Increase", color: C.up, kind: "dot" }, { label: "Cut", color: C.down, kind: "dot" }];
      if (u === "real") legItems.push({ label: "Up in kina, down in 2027 prices", color: "#fff1d1", kind: "box" });
      svgLegend(leg, legItems, 4, 10, W - 8);
      if (!list.length) {
        svg.append("text").attr("class", "xv-empty").attr("x", W / 2).attr("y", top + 10).attr("text-anchor", "middle").text("No agency in this selection.");
        return finish(list, scopeLabel, R);
      }
      var x;
      if (st.metric === "abs") {
        // Log axis: allocations run from under K1m to over K20bn, so a linear axis would hide most agencies' change.
        var pos = [];
        list.forEach(function (r) { if (r.c26 > 0) pos.push(r.c26); if (r.c27 > 0) pos.push(r.c27); });
        x = d3.scaleLog().domain([d3.min(pos) / 1.4, d3.max(pos) * 1.15]).range([mL + 6, W - mR]);
      } else {
        var lo = d3.min(list, function (r) { return r.pct; }), hi = d3.max(list, function (r) { return r.pct; });
        x = d3.scaleLinear().domain([Math.min(0, lo), Math.max(0, hi)]).nice().range([mL, W - mR]);
      }
      var ticks = st.metric === "abs" ? x.ticks().filter(function (v) { return Math.abs(Math.log10(v) - Math.round(Math.log10(v))) < 1e-9; }) : x.ticks(narrow ? 3 : 6);
      if (st.metric === "abs" && narrow && ticks.length > 3) ticks = ticks.filter(function (v, i) { return i % 2 === ticks.length % 2; });
      var tf = st.metric === "pct" ? function (v) { return pctS(v, 0); } : u === "gdp" ? function (v) { return d3.format("~g")(v) + "%"; } : tk(ctx);
      svg.append("g").attr("class", "grid").selectAll("line").data(ticks).join("line")
        .attr("x1", x).attr("x2", x).attr("y1", top - 6).attr("y2", H - 4);
      svg.append("g").attr("class", "axis").selectAll("text").data(ticks).join("text")
        .attr("x", x).attr("y", top - 10).attr("text-anchor", "middle").text(tf);
      if (st.metric === "pct") svg.append("line").attr("class", "zero").attr("x1", x(0)).attr("x2", x(0)).attr("y1", top - 6).attr("y2", H - 4);
      var chars = Math.floor((mL - 14) / (narrow ? 7 : 6.6));
      var row = svg.append("g").selectAll("g").data(list).join("g").attr("class", "xv-row")
        .attr("transform", function (r, i) { return "translate(0," + (top + i * rowH + rowH / 2) + ")"; })
        .attr("tabindex", 0).attr("role", "button")
        .attr("aria-label", function (r) {
          return r.a.agency + ": " + fo(r.c26, { year: 2026 }) + " in 2026, " + fo(r.c27, ctx) + " in 2027, " + (st.metric === "abs" ? signedOut(r.chg, ctx) : pctS(r.pct)) + ". Open profile";
        });
      row.filter(function (r) { return u === "real" && r.hidden; }).append("rect").attr("class", "xv-hl")
        .attr("x", 0).attr("y", -rowH / 2 + 1).attr("width", W).attr("height", rowH - 2);
      row.append("rect").attr("class", "xv-hit").attr("x", 0).attr("y", -rowH / 2).attr("width", W).attr("height", rowH);
      row.append("text").attr("class", "xv-lab").attr("x", mL - 10).attr("dy", "0.34em").attr("text-anchor", "end")
        .text(function (r) { return trunc(r.a.agency, chars) + (r.a.placed ? " ≈" : ""); });
      var col = function (r) { return (st.metric === "abs" ? r.chg : r.pct) >= 0 ? C.up : C.down; };
      if (st.metric === "abs") {
        var px = function (v) { return v > 0 ? x(v) : mL + 6; }; // nothing in one year: drawn at the axis start, marked "new" or "none"
        row.append("line").attr("x1", function (r) { return px(r.c26); }).attr("x2", function (r) { return px(r.c27); })
          .attr("stroke", col).attr("stroke-width", 2.6).attr("stroke-linecap", "round").attr("stroke-dasharray", function (r) { return r.c26 > 0 && r.c27 > 0 ? null : "3 3"; });
        row.filter(function (r) { return r.c26 > 0; }).append("circle").attr("cx", function (r) { return x(r.c26); }).attr("r", 4.5).attr("fill", "#fff").attr("stroke", C.grey).attr("stroke-width", 1.6);
        row.filter(function (r) { return r.c27 > 0; }).append("circle").attr("cx", function (r) { return x(r.c27); }).attr("r", 5).attr("fill", col);
        row.filter(function (r) { return !(r.c26 > 0) || !(r.c27 > 0); }).append("text").attr("class", "xv-new").attr("x", mL + 2).attr("dy", "-0.55em")
          .text(function (r) { return r.c26 > 0 ? "none in 2027" : "new in 2027"; });
      } else {
        row.append("line").attr("x1", x(0)).attr("x2", function (r) { return x(r.pct); }).attr("stroke", col).attr("stroke-width", 2.6);
        row.append("circle").attr("cx", function (r) { return x(r.pct); }).attr("r", 5).attr("fill", col);
      }
      row.append("text").attr("class", "xv-val").attr("x", W - mR + 8).attr("dy", "0.34em").attr("fill", function (r) { return col(r) === C.up ? C.up : C.down; })
        .text(function (r) { return st.metric === "abs" ? signedOut(r.chg, ctx) : pctS(r.pct); });
      row.on("pointermove", function (evt, r) {
        var h = "<b>" + esc(r.a.agency) + "</b>" + esc(r.a.sector) + " · vote " + esc(r.a.vote) +
          '<span class="tiprow">2026 appropriation: ' + fo(r.c26, { year: 2026 }) + "</span>" +
          '<span class="tiprow">2027 Budget: ' + fo(r.c27, ctx) + "</span>" +
          '<span class="tiprow">Change: ' + signedOut(r.chg, ctx) + " (" + pctS(r.pct) + ")</span>";
        if (u !== "nominal") h += '<span class="tiprow">As printed: ' + (r.n27 - r.n26 >= 0 ? "+" : "−") + "K" + f1(Math.abs(r.n27 - r.n26)) + "m (" + pctS(r.n26 ? r.n27 / r.n26 - 1 : null) + ")</span>";
        if (r.hidden) h += '<span class="tiprow">Up in kina, down in 2027 prices (' + pctS(r.realPct) + " real)</span>";
        tip(evt, h + "Click for the profile");
      }).on("pointerleave", untip);
      keyed(row, function (r) { openEntity("agency", r.a.vote); });
      // Callout: the first "hidden" real cut in view (Real 2027 kina), else the top row.
      if (K.annotate) {
        var hi1 = u === "real" ? list.findIndex(function (r) { return r.hidden; }) : -1;
        var ai = hi1 >= 0 ? hi1 : 0, ar = list[ai], ay = top + ai * rowH + rowH / 2;
        var ax = st.metric === "abs" ? (ar.c26 > 0 && ar.c27 > 0 ? x(Math.min(ar.c26, ar.c27)) - 7 : mL + 6) : x(ar.pct) + (ar.pct >= 0 ? 7 : -7);
        var text = hi1 >= 0 ? "Up in kina, but down once 2027 prices are counted"
          : st.scope === "gain" ? "Largest " + (st.metric === "abs" ? "increase" : "rise in per cent") + " in this view"
          : st.scope === "loss" ? "Largest " + (st.metric === "abs" ? "cut" : "fall in per cent") + " in this view" : "";
        // Put the text in the emptier left half of the plot (log axis) or beside the bar (per cent).
        var tx = st.metric === "abs" ? mL + (W - mL - mR) * 0.42 : ax + (ar.pct >= 0 ? -90 : 90);
        if (text && list.length > 3) K.annotate(svg, [{ x: ax, y: ay, dx: tx - ax, dy: 30, text: text, wrap: 22 }]);
      }
      finish(list, scopeLabel, R);
    }
    function finish(list, scopeLabel, R) {
      var u = unit(), nh = R.filter(function (r) { return r.hidden; }).length;
      var txt = "Showing " + list.length + " of " + E.agencies.length + " agencies (" + esc(scopeLabel.toLowerCase()) + ", by change in " + (st.metric === "abs" ? "kina" : "per cent") + ").";
      if (st.metric === "abs") txt += " Log scale: equal distances are equal percentage changes.";
      txt += u === "real" ? " Highlighted rows rise in kina but fall in 2027 prices: " + nh + " agencies in all (<a href=\"#audit/d-D34\">D34</a>)."
        : " " + nh + " agencies get more kina in 2027 but less in 2027 prices; choose <em>Real 2027 kina</em> in the units menu to see them (<a href=\"#audit/d-D34\">D34</a>).";
      if (st.metric === "pct") txt += " Agencies under K1 million in 2026 are left out of per-cent rankings.";
      note("agency-change-note", txt);
      suffix("xf-agency-change", (st.metric === "abs" ? "change in kina" : "change in per cent") + ", " + scopeLabel.toLowerCase());
      cardUnit("xf-agency-change", { year: 2027 });
      var ctx = { year: 2027 };
      numbers("agency-change-table", [
        { label: "Agency", get: function (r) { return esc(r.a.agency) + (r.a.placed ? " ≈" : ""); } },
        { label: "Sector", get: function (r) { return esc(r.a.sector); } },
        { label: "2026", num: true, get: function (r) { return fo(r.c26, { year: 2026 }); } },
        { label: "2027", num: true, get: function (r) { return fo(r.c27, ctx); } },
        { label: "Change", num: true, get: function (r) { return signedOut(r.chg, ctx); } },
        { label: "Change, %", num: true, get: function (r) { return pctS(r.pct); } },
        { label: "Real change, %", num: true, get: function (r) { return pctS(r.realPct); } }
      ], list, UN() ? UN().label(ctx) + ". Source: 2027 Vol 2A Table 1." : "Kina millions. Source: 2027 Vol 2A Table 1.");
    }
    draw();
    onRedraw(draw);
  }

  /* ================================================================== 2. spending: every agency, searchable */
  function agencyTable() {
    var el = host("agency-table");
    if (!el) return;
    var st = { q: "", sector: "", sort: "c27", dir: -1 };
    var sectors = Array.from(new Set(E.agencies.map(function (a) { return a.sector; }))).sort();
    var ctl = d3.select(el).append("div").attr("class", "dt-controls");
    var sl = ctl.append("label").attr("class", "ctl search");
    sl.append("span").text("Search agencies");
    var inp = sl.append("input").attr("type", "search").attr("placeholder", "Name, vote or sector").attr("autocomplete", "off");
    kit().select(ctl.node(), "Sector", [{ value: "", label: "All sectors" }].concat(sectors.map(function (s) { return { value: s, label: s }; })), "", function (v) { st.sector = v; render(); });
    var count = d3.select(el).append("p").attr("class", "dt-count").attr("aria-live", "polite");
    var wrap = d3.select(el).append("div").attr("class", "dt");
    var scroller = wrap.append("div").attr("class", "dt-wrap tbl-scroll");
    var table = scroller.append("table").attr("aria-describedby", "agency-table-h");
    var COLS = [
      { k: "name", label: "Agency" }, { k: "sector", label: "Sector", cls: "hide-sm" },
      { k: "c26", label: "2026", num: true }, { k: "c27", label: "2027", num: true },
      { k: "chg", label: "Change", num: true }, { k: "pct", label: "Change, %", num: true },
      { k: "realPct", label: "In 2027 prices, %", num: true, cls: "hide-sm" }
    ];
    var thr = table.append("thead").append("tr");
    COLS.forEach(function (c) {
      var th = thr.append("th").attr("scope", "col").attr("class", (c.num ? "num " : "") + (c.cls || "")).attr("data-k", c.k);
      th.append("button").attr("type", "button").text(c.label).on("click", function () {
        st.dir = st.sort === c.k ? -st.dir : (c.num ? -1 : 1);
        st.sort = c.k;
        render();
      });
    });
    var tb = table.append("tbody");
    inp.on("input", function () { st.q = this.value.trim().toLowerCase(); render(); });
    tb.on("click", function (evt) { var tr = evt.target.closest("tr[data-x]"); if (tr) openEntity("agency", E.agencies[+tr.getAttribute("data-x")].vote); });
    tb.on("keydown", function (evt) {
      var tr = evt.target.closest("tr[data-x]");
      if (tr && (evt.key === "Enter" || evt.key === " ")) { evt.preventDefault(); openEntity("agency", E.agencies[+tr.getAttribute("data-x")].vote); }
    });
    function render() {
      var ctx = { year: 2027 };
      var rows = agencyRows().filter(function (r) {
        if (st.sector && r.a.sector !== st.sector) return false;
        if (!st.q) return true;
        return (r.a.agency + " " + r.a.vote + " " + r.a.sector).toLowerCase().indexOf(st.q) >= 0;
      });
      var get = function (r) { return st.sort === "name" ? r.a.agency : st.sort === "sector" ? r.a.sector : r[st.sort]; };
      rows.sort(function (a, b) {
        var x = get(a), y = get(b);
        if (x == null && y == null) return 0;
        if (x == null) return 1;
        if (y == null) return -1;
        return (typeof x === "string" ? x.localeCompare(y) : x - y) * st.dir;
      });
      thr.selectAll("th").attr("aria-sort", function () { var k = this.getAttribute("data-k"); return k === st.sort ? (st.dir > 0 ? "ascending" : "descending") : null; });
      var vc = function (v, s) { return v == null ? "–" : '<span class="' + (v > 0 ? "var-up" : v < 0 ? "var-down" : "") + '">' + s + "</span>"; };
      tb.html(rows.map(function (r) {
        return '<tr class="clickable" tabindex="0" data-x="' + r.i + '" aria-label="' + esc(r.a.agency) + ', open profile">' +
          '<th scope="row">' + esc(r.a.agency) + (r.a.placed ? ' <span class="badge b-approx" title="Placed: split inferred to match the printed totals">≈</span>' : "") + ' <span class="muted">' + esc(r.a.vote) + "</span></th>" +
          '<td class="hide-sm">' + esc(r.a.sector) + "</td>" +
          '<td class="num">' + fo(r.c26, { year: 2026 }) + '</td><td class="num">' + fo(r.c27, ctx) + "</td>" +
          '<td class="num">' + vc(r.chg, signedOut(r.chg, ctx).replace(/^[+−]/, "")) + '</td><td class="num">' + vc(r.pct, pctS(r.pct).replace(/^[+−]/, "")) + "</td>" +
          '<td class="num hide-sm">' + vc(r.realPct, pctS(r.realPct).replace(/^[+−]/, "")) + "</td></tr>";
      }).join(""));
      count.text(rows.length + " of " + E.agencies.length + " agencies · amounts: " + (UN() ? UN().label(ctx) : "kina millions") + " · click a row for the profile");
    }
    render();
    if (UN()) UN().onChange(render);
  }

  /* ================================================================== 3. projects: zoomable treemap */
  var FUND = [
    { k: "loan", label: "Names a loan", color: C.ochre },
    { k: "grant", label: "Names a donor grant (no loan)", color: C.green },
    { k: "gov", label: "Government only", color: C.blue },
    { k: "none", label: "Source not printed", color: C.grey }
  ];
  var FUNDC = {};
  FUND.forEach(function (f) { FUNDC[f.k] = f.color; });
  function fundClass(f) { f = f || ""; return /Loan/.test(f) ? "loan" : /Grant/.test(f) ? "grant" : /Government/.test(f) ? "gov" : "none"; }
  // Province or main town named in a project's text (a text match, said so on the page).
  var PROV_RE = {
    "Western": /Western Province|\bFly River|\b(North|South|Middle) Fly\b|\bDaru\b|\bKiunga\b|\bTabubil\b/i,
    "Gulf": /\bGulf\b|\bKerema\b|\bKikori\b/i, "Central": /Central Province|\bKairuku\b|\bRigo\b|\bAbau\b|\bGoilala\b/i,
    "NCD": /\bNCD\b|National Capital|Port Moresby/i, "Milne Bay": /Milne Bay|\bAlotau\b/i, "Oro": /\bOro\b|Northern Province|\bPopondetta\b/i,
    "Southern Highlands": /Southern Highlands|\bSHP\b|\bMendi\b/i, "Hela": /\bHela\b|\bTari\b/i, "Enga": /\bEnga\b|\bWabag\b/i,
    "Western Highlands": /Western Highlands|\bWHP\b|Mount Hagen|Mt\.? Hagen/i, "Jiwaka": /\bJiwaka\b|\bBanz\b/i,
    "Simbu": /\bSimbu\b|\bChimbu\b|\bKundiawa\b/i, "Eastern Highlands": /Eastern Highlands|\bEHP\b|\bGoroka\b/i,
    "Morobe": /\bMorobe\b|\bLae\b/i, "Madang": /\bMadang\b/i, "East Sepik": /East Sepik|\bWewak\b|\bMaprik\b/i,
    "Sandaun": /\bSandaun\b|West Sepik|\bVanimo\b/i, "Manus": /\bManus\b|\bLorengau\b/i, "New Ireland": /New Ireland|\bKavieng\b/i,
    "East New Britain": /East New Britain|\bENB\b|\bKokopo\b|\bRabaul\b/i, "West New Britain": /West New Britain|\bWNB\b|\bKimbe\b/i,
    "Bougainville": /Bougainville|\bAROB\b|\bBuka\b|\bArawa\b/i
  };

  function projectTreemap() {
    var fig = byId("projects-treemap"), ctl = byId("xf-projects-treemap-ctl");
    if (!fig || !ctl) return;
    var ROOT = "Projects 2027";
    var st = { size: "y2027", sector: "", prov: "", q: "", fund: { gov: true, grant: true, loan: true, none: true }, focus: [] };
    var sectors = Array.from(new Set(E.pip.map(function (p) { return p.sector; }))).sort();
    var text = E.pip.map(function (p) { return (p.project + " " + p.agency + " " + (p.location || "")); });
    var search = E.pip.map(function (p) { return (p.project + " " + p.agency + " " + p.sector + " " + (p.objective || "") + " " + (p.location || "") + " " + (p.pip || "")).toLowerCase(); });

    // Filter bar.
    ctl.innerHTML = "";
    var bar = d3.select(ctl).append("div").attr("class", "tm-filters");
    seg(bar.node(), "Box size", [{ value: "y2027", label: "2027" }, { value: "total", label: "2027–2031" }], st.size, function (v) { st.size = v; draw(); });
    kit().select(bar.node(), "Sector", [{ value: "", label: "All sectors" }].concat(sectors.map(function (s) { return { value: s, label: s }; })), "", function (v) {
      st.sector = v; st.focus = v ? [v] : []; draw(); changed();
    });
    kit().select(bar.node(), "Province or town named", [{ value: "", label: "Anywhere" }].concat(E.provinces.map(function (p) { return { value: p.province, label: p.province }; })), "", function (v) { st.prov = v; draw(); });
    var sl = bar.append("label").attr("class", "ctl search");
    sl.append("span").text("Search projects");
    sl.append("input").attr("type", "search").attr("placeholder", "Name, objective, location, PIP no.").attr("autocomplete", "off")
      .on("input", function () { var v = this.value; clearTimeout(st.t); st.t = setTimeout(function () { st.q = v.trim().toLowerCase(); draw(); }, 120); });
    var fb = bar.append("div").attr("class", "xseg tm-fund");
    fb.append("span").attr("class", "xseg-k").attr("id", "tm-fund-k").text("Funding named");
    var chips = fb.append("div").attr("class", "chips").attr("role", "group").attr("aria-labelledby", "tm-fund-k");
    [["gov", "Government"], ["grant", "Donor grant"], ["loan", "Loan"], ["none", "Not printed"]].forEach(function (f) {
      chips.append("button").attr("type", "button").attr("aria-pressed", "true").attr("data-f", f[0]).text(f[1])
        .on("click", function () { st.fund[f[0]] = !st.fund[f[0]]; d3.select(this).attr("aria-pressed", String(st.fund[f[0]])); draw(); });
    });

    function keep(p, i) {
      if (st.sector && p.sector !== st.sector) return false;
      var f = p.funding || "", ok = false;
      if (st.fund.gov && /Government/.test(f)) ok = true;
      if (st.fund.grant && /Grant/.test(f)) ok = true;
      if (st.fund.loan && /Loan/.test(f)) ok = true;
      if (st.fund.none && !f) ok = true;
      if (!ok) return false;
      if (st.prov && !PROV_RE[st.prov].test(text[i])) return false;
      if (st.q && search[i].indexOf(st.q) < 0) return false;
      return true;
    }
    function val(p) {
      if (st.size === "y2027") return cv(p.v[0] || 0, { year: 2027 });
      if (unit() === "nominal") return p.total || 0;
      return d3.sum(p.v, function (v, j) { return cv(v || 0, { year: 2027 + j }) || 0; });
    }
    function tree() {
      var bySec = {};
      E.pip.forEach(function (p, i) {
        if (!keep(p, i)) return;
        var v = val(p);
        if (!(v > 0)) return;
        var s = bySec[p.sector] = bySec[p.sector] || {};
        var a = s[p.agency] = s[p.agency] || { name: p.agency, vote: p.vote, children: [] };
        a.children.push({ name: p.project, p: p, i: i, value: v, cls: fundClass(p.funding) });
      });
      return { name: ROOT, children: Object.keys(bySec).map(function (s) {
        return { name: s, children: Object.keys(bySec[s]).map(function (a) { return bySec[s][a]; }) };
      }) };
    }
    function dominant(node) { // the funding class holding most of a group's value
      var m = {};
      node.leaves().forEach(function (l) { m[l.data.cls] = (m[l.data.cls] || 0) + l.value; });
      return Object.keys(m).sort(function (a, b) { return m[b] - m[a]; })[0] || "none";
    }
    var tm = { el: fig, root: ROOT, focus: st.focus,
      path: function (f) { return [ROOT].concat(f || st.focus); },
      lab: function (n) { return n; },
      draw: function () { draw(); },
      focusPath: function (slugs, slugify) {
        var f = [], secs = Array.from(new Set(E.pip.map(function (p) { return p.sector; })));
        var s = secs.filter(function (x) { return slugify(x) === slugs[0]; })[0];
        if (s) {
          f.push(s);
          var ags = Array.from(new Set(E.pip.filter(function (p) { return p.sector === s; }).map(function (p) { return p.agency; })));
          var a = slugs[1] && ags.filter(function (x) { return slugify(x) === slugs[1]; })[0];
          if (a) f.push(a);
        }
        st.focus = f; tm.focus = f;
        draw();
        return f.length > 0 || !slugs.length;
      }
    };
    (K.explorers = K.explorers || []).push(tm);
    function changed() { tm.focus = st.focus; if (K.onDrill) K.onDrill(tm); }
    function zoom(f) { st.focus = f; untip(); draw(); changed(); var b = fig.querySelector(".crumbs button[aria-current='true']"); if (b) b.focus({ preventScroll: true }); }

    function draw() {
      fig.innerHTML = "";
      var ctx = { year: 2027 }, data = tree();
      var full = d3.hierarchy(data).sum(function (d) { return d.children ? 0 : d.value; });
      var node = full;
      for (var i = 0; i < st.focus.length; i++) {
        var nx = (node.children || []).filter(function (c) { return c.data.name === st.focus[i]; })[0];
        if (!nx) { st.focus = st.focus.slice(0, i); break; }
        node = nx;
      }
      tm.focus = st.focus;
      var fd = st.focus.length; // 0 root, 1 sector, 2 agency
      // Breadcrumbs.
      var crumbs = d3.select(fig).append("nav").attr("class", "crumbs").attr("aria-label", "Treemap zoom");
      [ROOT].concat(st.focus).forEach(function (n, j) {
        if (j) crumbs.append("span").attr("class", "sep").attr("aria-hidden", "true").text("›");
        crumbs.append("button").attr("type", "button").attr("aria-current", j === fd ? "true" : null).text(j ? n : "All projects")
          .on("click", function () { if (j !== fd) zoom(st.focus.slice(0, j)); });
      });
      if (fd === 2 && node.data.vote) crumbs.append("button").attr("type", "button").attr("class", "crumb-profile").text("Profile ›")
        .attr("aria-label", "Open the profile of " + node.data.name).on("click", function () { openEntity("agency", node.data.vote); });
      var total = full.value || 0, nLines = full.leaves().filter(function (l) { return !l.children && l.data.p; }).length;
      var W = fig.clientWidth || 760, narrow = W < 560;
      var legH = narrow ? 44 : 26, H = narrow ? 470 : Math.round(Math.max(400, Math.min(580, W * 0.6)));
      var svg = svgEl(fig, W, H + legH, "Treemap of capital projects: " + (fd ? st.focus.join(", ") : "all sectors") + ", " + fo(node.value || 0, ctx));
      svgLegend(svg.append("g"), FUND.map(function (f) { return { label: f.label, color: tint(f.color), kind: "box" }; }), 2, 9, W - 4);
      if (!nLines || !node.value) {
        svg.append("text").attr("class", "xv-empty").attr("x", W / 2).attr("y", legH + 60).attr("text-anchor", "middle").text("No project matches these filters.");
        return finish(0, 0, nLines);
      }
      var sub = d3.hierarchy(node.data).sum(function (d) { return d.children ? 0 : d.value; }).sort(function (a, b) { return b.value - a.value; });
      var head = narrow ? 17 : 19;
      d3.treemap().size([W, H]).round(true).paddingInner(2)
        .paddingTop(function (d) { return d.depth === 1 && fd < 2 && d.children ? head : 0; })(sub);
      var g = svg.append("g").attr("transform", "translate(0," + legH + ")");
      var groups = fd < 2 ? sub.children || [] : [];
      var tiles = fd < 2 ? sub.descendants().filter(function (d) { return d.depth === 2; }) : sub.children || [];
      // Group frames and headings (click to zoom in).
      var gg = g.append("g").selectAll("g").data(groups).join("g").attr("class", "tm-group");
      gg.append("rect").attr("x", function (d) { return d.x0; }).attr("y", function (d) { return d.y0; })
        .attr("width", function (d) { return Math.max(0, d.x1 - d.x0); }).attr("height", function (d) { return Math.max(0, d.y1 - d.y0); })
        .attr("fill", "#f1f1f1");
      var hd = gg.append("g").attr("class", "tm-head").attr("tabindex", 0).attr("role", "button")
        .attr("aria-label", function (d) { return d.data.name + ", " + fo(d.value, ctx) + ". Zoom in"; });
      hd.append("rect").attr("x", function (d) { return d.x0; }).attr("y", function (d) { return d.y0; })
        .attr("width", function (d) { return Math.max(0, d.x1 - d.x0); }).attr("height", head).attr("fill", "#e4e4e4");
      hd.append("text").attr("class", "tm-hlab").attr("x", function (d) { return d.x0 + 4; }).attr("y", function (d) { return d.y0 + head / 2; }).attr("dy", "0.34em")
        .text(function (d) { var w = d.x1 - d.x0; return w < 34 ? "" : trunc(d.data.name, Math.floor((w - 8) / 6.3) - (w > 150 ? 7 : 0)) + (w > 150 ? "  " + fo(d.value, ctx) : ""); });
      keyed(hd, function (d) { zoom(st.focus.concat(d.data.name)); });
      hd.on("pointermove", function (evt, d) {
        tip(evt, "<b>" + esc(d.data.name) + "</b>" + fo(d.value, ctx) + " · " + d.leaves().length + " project lines · " + pctS(d.value / total, 0).replace("+", "") + " of the view<br>Click to zoom in");
      }).on("pointerleave", untip);
      // Tiles: projects (open the profile) or, at the top level, agencies (zoom in).
      var tg = g.append("g").selectAll("g").data(tiles).join("g").attr("class", "tm-tile").attr("tabindex", 0).attr("role", "button")
        .attr("aria-label", function (d) { return d.data.name + ", " + fo(d.value, ctx) + (d.data.p ? ". Open profile" : ". Zoom in"); });
      tg.append("rect").attr("x", function (d) { return d.x0; }).attr("y", function (d) { return d.y0; })
        .attr("width", function (d) { return Math.max(0, d.x1 - d.x0); }).attr("height", function (d) { return Math.max(0, d.y1 - d.y0); })
        .attr("fill", function (d) { return tint(FUNDC[d.data.p ? d.data.cls : dominant(d)]); });
      tg.append("rect").attr("class", "tm-key").attr("x", function (d) { return d.x0; }).attr("y", function (d) { return d.y0; })
        .attr("width", function (d) { return Math.min(3, Math.max(0, d.x1 - d.x0)); }).attr("height", function (d) { return Math.max(0, d.y1 - d.y0); })
        .attr("fill", function (d) { return FUNDC[d.data.p ? d.data.cls : dominant(d)]; });
      tg.each(function (d) {
        var w = d.x1 - d.x0, h = d.y1 - d.y0, t = d3.select(this);
        if (w < 38 || h < 16) return;
        var n = Math.floor((w - 10) / 6.1);
        var name = (d.data.p ? d.data.name + (d.data.p.exact ? "" : " ≈") : d.data.name);
        var lines = K.wrap ? K.wrap(name, n) : [name];
        var maxL = Math.max(1, Math.min(3, Math.floor((h - (h > 30 ? 16 : 2)) / 13)));
        var tx = t.append("text").attr("class", "tm-lab").attr("x", d.x0 + 6).attr("y", d.y0 + 13);
        lines.slice(0, maxL).forEach(function (l, j) {
          var more = j === maxL - 1 && lines.length > maxL;
          tx.append("tspan").attr("x", d.x0 + 6).attr("dy", j ? 13 : 0).text(more ? (l.length > n - 1 ? l.slice(0, Math.max(1, n - 2)).trim() : l) + "…" : trunc(l, n));
        });
        if (h > 30 && h > Math.min(lines.length, maxL) * 13 + 16) tx.append("tspan").attr("class", "tm-val").attr("x", d.x0 + 6).attr("dy", 14).text(fo(d.value, ctx));
      });
      tg.on("pointermove", function (evt, d) {
        if (!d.data.p) {
          tip(evt, "<b>" + esc(d.data.name) + "</b>" + esc(d.parent.data.name) + '<span class="tiprow">' + fo(d.value, ctx) + " · " + d.leaves().length + " project lines</span>Click to see its projects");
          return;
        }
        var p = d.data.p, tot = unit() === "nominal" ? p.total : d3.sum(p.v, function (v, j) { return cv(v || 0, { year: 2027 + j }) || 0; });
        tip(evt, "<b>" + esc(p.project) + "</b>" + esc(p.agency) + " · " + esc(p.sector) +
          '<span class="tiprow">' + (p.pip ? "PIP " + esc(p.pip) + " · " : "") + esc(p.type || "Type not printed") + "</span>" +
          '<span class="tiprow">2027: ' + ff(p.v[0] || 0, ctx) + " · 2027–2031: " + fo(tot, ctx) + (p.exact ? "" : " (≈ year split inferred)") + "</span>" +
          '<span class="tiprow">Funding named: ' + esc(p.funding || "not printed") + "</span>" +
          (p.location ? '<span class="tiprow">Where: ' + esc(trunc(p.location, 150)) + "</span>" : "") +
          (p.objective ? '<span class="tiprow">Objective: ' + esc(trunc(p.objective, 220)) + "</span>" : "") + "Click for the profile");
      }).on("pointerleave", untip);
      keyed(tg, function (d) {
        if (d.data.p) openEntity("project", { x: d.data.i });
        else zoom([d.parent.data.name, d.data.name]);
      });
      finish(node.value, total, nLines, node);
    }
    function tint(c) { return d3.interpolateRgb(c, "#ffffff")(0.62); }
    function finish(v, total, nLines, node) {
      var ctx = { year: 2027 }, filt = st.sector || st.prov || st.q || Object.keys(st.fund).some(function (k) { return !st.fund[k]; });
      note("projects-treemap-note", nLines + " of " + E.pip.length + " project lines" + (filt ? " match the filters" : "") +
        (st.size === "y2027" ? " have money in 2027" : "") + ", " + fo(total, ctx) + (st.size === "y2027" ? " in 2027" : " over 2027–2031") +
        (st.focus.length ? "; this view: " + fo(v, ctx) : "") + ". Click a heading to zoom in, a project for its profile.");
      var parts = [st.size === "y2027" ? "2027" : "2027–2031"];
      if (st.focus.length) parts.push(st.focus.join(" › "));
      if (st.prov) parts.push(st.prov);
      if (st.q) parts.push("search: " + st.q);
      suffix("xf-projects-treemap", parts.join(", "));
      cardUnit("xf-projects-treemap", ctx);
      var leaves = node ? node.leaves().filter(function (l) { return l.data.p; }).sort(function (a, b) { return b.value - a.value; }).slice(0, 40) : [];
      numbers("projects-treemap-table", [
        { label: "Project", get: function (l) { return esc(l.data.p.project) + (l.data.p.exact ? "" : " ≈"); } },
        { label: "Agency", get: function (l) { return esc(l.data.p.agency); } },
        { label: st.size === "y2027" ? "2027" : "2027–2031", num: true, get: function (l) { return fo(l.value, ctx); } },
        { label: "Funding named", get: function (l) { return esc(l.data.p.funding || "–"); } }
      ], leaves, "The " + leaves.length + " largest project lines in this view. " + (UN() ? UN().label(ctx) : "") + ". Source: 2027 Vol 3A and 3B.");
    }
    draw();
    onRedraw(draw);
  }

  /* ================================================================== 4. provinces: tile map */
  var MEASURES = [
    { k: "vote_pp", label: "Provincial budget (vote)", short: "Provincial budget", avg: "vote", reg: "D33" },
    { k: "service_grants_pp", label: "Service-delivery grants", short: "Service grants", avg: "service", reg: "D30" },
    { k: "total_resources_pp", label: "All Appendix 1 resources", short: "Appendix 1 resources", avg: "resources", reg: "D33" }
  ];
  function provinceData() {
    var pp = {}, idx = {};
    (P.provinces || []).forEach(function (r) { pp[r.province] = r; });
    E.provinces.forEach(function (p, i) { idx[p.province] = i; });
    var q = (P.provinces || []).filter(function (r) { return r.comparable; });
    var popq = d3.sum(q, function (r) { return r.population_2024; });
    var avg = {
      vote: d3.sum(q, function (r) { return r.y2027_budget; }) * 1e6 / popq,
      service: d3.sum(q, function (r) { return r.subtotal_goods_services; }) * 1e6 / popq,
      resources: d3.sum(q, function (r) { return r.total_resources; }) * 1e6 / popq
    };
    return { pp: pp, idx: idx, avg: avg };
  }
  function provinceTiles() {
    var fig = byId("province-tiles-chart"), ctl = byId("xf-province-tiles-ctl");
    if (!fig || !ctl || !P.provinces) return;
    var st = { m: 0 };
    var D = provinceData();
    ctl.innerHTML = "";
    kit().select(ctl, "Per person", MEASURES.map(function (m, i) { return { value: String(i), label: m.label }; }), "0", function (v) { st.m = +v; draw(); });
    function draw() {
      fig.innerHTML = "";
      var M = MEASURES[st.m], ctx = { year: 2027, perPerson: true };
      var tiles = E.province_tiles.map(function (t) {
        var r = D.pp[t.province];
        var na = !r.comparable && M.k !== "vote_pp";
        return { t: t, r: r, na: na, odd: !r.comparable, v: na ? null : cv(r[M.k], ctx), x: D.idx[t.province] };
      });
      var vals = tiles.filter(function (d) { return d.v != null; });
      var ext = d3.extent(vals, function (d) { return d.v; });
      var color = d3.scaleSequential(d3.interpolateLab("#fbf0dc", "#6b4300")).domain(ext);
      var W = fig.clientWidth || 520, narrow = W < 420;
      var ncol = 8, nrow = 5, gap = narrow ? 3 : 4;
      var cell = Math.floor(Math.min((W - 4) / ncol, 84));
      var gx = (W - cell * ncol) / 2, gy = 8;
      var legY = gy + nrow * cell + 34;
      var keyLines = [], keyN = narrow ? 3 : 4;
      var sorted = E.province_tiles.slice().sort(function (a, b) { return a.abbr.localeCompare(b.abbr); });
      for (var i = 0; i < sorted.length; i += keyN) keyLines.push(sorted.slice(i, i + keyN).map(function (t) { return t.abbr + " " + t.province; }).join(" · "));
      var H = legY + 44 + keyLines.length * 13 + 4;
      var svg = svgEl(fig, W, H, "Tile map of the 22 provinces, shaded by " + M.label.toLowerCase() + " per person");
      hatchDef(svg);
      var cxy = function (t) { return [gx + t.col * cell, gy + t.row * cell]; };
      // Highlands backing, so the region reads as one block.
      svg.append("g").selectAll("rect").data(tiles.filter(function (d) { return d.t.region === "Highlands"; })).join("rect")
        .attr("x", function (d) { return cxy(d.t)[0] - 1; }).attr("y", function (d) { return cxy(d.t)[1] - 1; })
        .attr("width", cell + 2).attr("height", cell + 2).attr("fill", "#e3e3e3");
      var reg = svg.append("g").attr("class", "xv-region");
      [["MOMASE", 0, 0.82], ["NEW GUINEA ISLANDS", 3, 0.82], ["HIGHLANDS", 3, 1.86], ["SOUTHERN", 1, nrow + 0.22]].forEach(function (r) {
        reg.append("text").attr("x", gx + r[1] * cell + 2).attr("y", gy + r[2] * cell).text(narrow && r[0].length > 10 ? "ISLANDS" : r[0]).attr("dx", narrow && r[0].length > 10 ? cell * 0.45 : 0);
      });
      var tg = svg.append("g").selectAll("g").data(tiles).join("g").attr("class", "pt-tile").attr("tabindex", 0).attr("role", "button")
        .attr("transform", function (d) { var p = cxy(d.t); return "translate(" + (p[0] + gap / 2) + "," + (p[1] + gap / 2) + ")"; })
        .attr("aria-label", function (d) { return d.t.province + ": " + (d.v == null ? "not comparable" : fo(d.v, ctx) + " a person") + ". Open profile"; });
      var s = cell - gap;
      tg.append("rect").attr("width", s).attr("height", s).attr("rx", 3)
        .attr("fill", function (d) { return d.v == null ? "url(#xv-hatch)" : color(d.v); })
        .attr("stroke", function (d) { return d.odd ? C.ink2 : "none"; }).attr("stroke-dasharray", function (d) { return d.odd ? "3 2" : null; });
      var ink = function (d) { return d.v == null ? C.ink : d3.lab(color(d.v)).l < 58 ? "#fff" : C.ink; };
      tg.append("text").attr("class", "pt-abbr").attr("x", 5).attr("y", s < 44 ? 13 : 16).attr("fill", ink).text(function (d) { return d.t.abbr; });
      tg.append("text").attr("class", "pt-val").attr("x", 5).attr("y", s < 44 ? s - 5 : s - 8).attr("fill", ink)
        .text(function (d) { return d.v == null ? "n/c" : s < 40 ? fo(d.v, ctx).replace(/^K/, "") : fo(d.v, ctx); });
      tg.on("pointermove", function (evt, d) {
        var r = d.r;
        tip(evt, "<b>" + esc(d.t.province) + "</b>" + esc(d.t.region) + " region · " + f0(r.population_2024) + " people" +
          '<span class="tiprow">Provincial budget (vote): ' + fo(cv(r.vote_pp, ctx), ctx) + " a person</span>" +
          (r.comparable ? '<span class="tiprow">Service-delivery grants: ' + fo(cv(r.service_grants_pp, ctx), ctx) + " a person</span>" +
            '<span class="tiprow">All Appendix 1 resources: ' + fo(cv(r.total_resources_pp, ctx), ctx) + " a person</span>"
            : '<span class="tiprow">Funded outside the function-grant system: grants not comparable</span>') + "Click for the profile");
      }).on("pointerleave", untip);
      keyed(tg, function (d) { openEntity("province", { x: d.x }); });
      // Legend: gradient, its ends, and the 20-province average.
      var lw = Math.min(260, W - 150), lx = 4;
      var grad = svg.append("defs").append("linearGradient").attr("id", "pt-grad");
      d3.range(0, 1.01, 0.1).forEach(function (t) { grad.append("stop").attr("offset", t).attr("stop-color", color(ext[0] + t * (ext[1] - ext[0]))); });
      var lg = svg.append("g").attr("transform", "translate(" + lx + "," + legY + ")");
      lg.append("rect").attr("width", lw).attr("height", 10).attr("fill", "url(#pt-grad)");
      var ls = d3.scaleLinear().domain(ext).range([0, lw]);
      lg.append("text").attr("class", "axis").attr("y", 24).text(fo(ext[0], ctx));
      lg.append("text").attr("class", "axis").attr("x", lw).attr("y", 24).attr("text-anchor", "end").text(fo(ext[1], ctx));
      var av = cv(D.avg[M.avg], ctx);
      if (av != null && av >= ext[0] && av <= ext[1]) {
        lg.append("line").attr("x1", ls(av)).attr("x2", ls(av)).attr("y1", -3).attr("y2", 13).attr("stroke", C.ink).attr("stroke-width", 1.5);
        lg.append("text").attr("class", "axis").attr("x", Math.max(0, Math.min(lw, ls(av)))).attr("y", -6).attr("text-anchor", ls(av) < 60 ? "start" : ls(av) > lw - 60 ? "end" : "middle").text("20-province average");
      }
      lg.append("rect").attr("x", lw + 14).attr("y", -1).attr("width", 12).attr("height", 12).attr("fill", "url(#xv-hatch)").attr("stroke", C.ink2).attr("stroke-dasharray", "3 2");
      lg.append("text").attr("class", "axis").attr("x", lw + 30).attr("y", 9).text(M.k === "vote_pp" ? "funded differently" : "not comparable");
      var kg = svg.append("g").attr("class", "pt-key");
      keyLines.forEach(function (l, j) { kg.append("text").attr("x", 4).attr("y", legY + 44 + j * 13).text(l); });
      // Callouts: highest and lowest of the comparable provinces.
      var comp = tiles.filter(function (d) { return !d.odd && d.v != null; });
      var top1 = d3.greatest(comp, function (d) { return d.v; }), low1 = d3.least(comp, function (d) { return d.v; });
      if (K.annotate && top1 && low1) {
        var c1 = cxy(top1.t), c2 = cxy(low1.t);
        K.annotate(svg, [
          { x: c1[0] + cell + 3, y: c1[1] + cell / 2, dx: 40, dy: 14, wrap: 20, text: "Highest of the 20 provinces: " + top1.t.province },
          { x: c2[0] + cell + 3, y: c2[1] + cell / 2, dx: 46, dy: 8, wrap: 20, text: "Lowest: " + low1.t.province }
        ]);
      }
      note("province-tiles-note", "20-province average: " + fo(av, ctx) + " a person (" + (M.reg === "D30" ? '<a href="#audit/d-D30">D30</a>' : '<a href="#audit/d-D33">D33</a>') +
        "). Dashed outline: NCD and Bougainville, which are funded outside the function-grant system.");
      suffix("xf-province-tiles", M.label.toLowerCase() + " per person");
      cardUnit("xf-province-tiles", ctx);
      numbers("province-tiles-table", [
        { label: "Province", get: function (d) { return esc(d.t.province); } },
        { label: "Region", get: function (d) { return esc(d.t.region); } },
        { label: "People (2024)", num: true, get: function (d) { return f0(d.r.population_2024); } },
        { label: "Budget a person", num: true, get: function (d) { return fo(cv(d.r.vote_pp, ctx), ctx); } },
        { label: "Service grants a person", num: true, get: function (d) { return d.r.comparable ? fo(cv(d.r.service_grants_pp, ctx), ctx) : "n/c"; } },
        { label: "Resources a person", num: true, get: function (d) { return d.r.comparable ? fo(cv(d.r.total_resources_pp, ctx), ctx) : "n/c"; } }
      ], tiles.slice().sort(function (a, b) { return a.t.province.localeCompare(b.t.province); }), (UN() ? UN().label(ctx) : "") + ". n/c: not comparable. Source: 2027 Vol 1 Appendix 1; Vol 2A Table 1; 2024 Census.");
    }
    draw();
    onRedraw(draw);
  }

  /* ================================================================== 5. provinces: population and funding */
  function provinceScatter() {
    var fig = byId("province-scatter-chart"), ctl = byId("xf-province-scatter-ctl");
    if (!fig || !ctl || !P.provinces) return;
    var st = { m: "vote" };
    var D = provinceData();
    var OPTS = { vote: { k: "y2027_budget", label: "Provincial budget (vote)", avg: "vote" }, resources: { k: "total_resources", label: "All Appendix 1 resources", avg: "resources" } };
    ctl.innerHTML = "";
    seg(ctl, "Funding", [{ value: "vote", label: "Provincial budget" }, { value: "resources", label: "Appendix 1 resources" }], st.m, function (v) { st.m = v; draw(); });
    function draw() {
      fig.innerHTML = "";
      var O = OPTS[st.m], u = unit(), nat = u === "per_capita";
      var ctx = { year: 2027 }, cvy = function (v) { return nat ? v : cv(v, ctx); }, fy = function (c) { return nat ? kshort(c) : fo(c, ctx); };
      var pts = (P.provinces || []).map(function (r) { return { r: r, x: r.population_2024, y: cvy(r[O.k]), i: D.idx[r.province] }; });
      var W = fig.clientWidth || 520, narrow = W < 460;
      var legI = [{ label: "Province", color: C.ochre, kind: "dot" }, { label: "NCD, Bougainville (funded differently)", color: C.grey, kind: "dot" },
        { label: "20-province average per person", color: C.ink, kind: "dash" }];
      var m = { t: 18 + legendRows(legI, W - 4) * 17 + 10, r: narrow ? 14 : 22, b: 40, l: narrow ? 50 : 60 };
      var H = (narrow ? 340 : Math.round(Math.max(340, Math.min(440, W * 0.78)))) + m.t - 30;
      var x = d3.scaleLinear().domain([0, d3.max(pts, function (p) { return p.x; }) * 1.06]).nice().range([m.l, W - m.r]);
      var y = d3.scaleLinear().domain([0, d3.max(pts, function (p) { return p.y; }) * 1.08]).nice().range([H - m.b, m.t]);
      var svg = svgEl(fig, W, H, "Population against " + O.label.toLowerCase() + " for the 22 provinces, with the 20-province average per person");
      svgLegend(svg.append("g"), legI, 2, 9, W - 4);
      var yt = nat ? kshort : tk(ctx);
      svg.append("g").attr("class", "grid").selectAll("line").data(y.ticks(5)).join("line").attr("x1", m.l).attr("x2", W - m.r).attr("y1", y).attr("y2", y);
      svg.append("g").attr("class", "axis").selectAll("text").data(y.ticks(5)).join("text").attr("x", m.l - 6).attr("y", y).attr("dy", "0.32em").attr("text-anchor", "end").text(yt);
      svg.append("g").attr("class", "axis").selectAll("text").data(x.ticks(narrow ? 4 : 5)).join("text").attr("x", x).attr("y", H - m.b + 16).attr("text-anchor", "middle")
        .text(function (v) { return v === 0 ? "0" : d3.format(",.0f")(v / 1000) + "k"; });
      svg.append("text").attr("class", "axis note").attr("x", W - m.r).attr("y", H - 6).attr("text-anchor", "end").text("People (2024 Census)");
      svg.append("line").attr("class", "zero").attr("x1", m.l).attr("x2", W - m.r).attr("y1", y(0)).attr("y2", y(0));
      // Reference line: y = average per person x population (converted like the dots).
      var avg = D.avg[O.avg], xm = x.domain()[1];
      var y1 = cvy(avg * xm / 1e6), xEnd = xm;
      if (y1 > y.domain()[1]) { xEnd = xm * y.domain()[1] / y1; y1 = y.domain()[1]; }
      svg.append("line").attr("class", "xv-ref").attr("x1", x(0)).attr("y1", y(0)).attr("x2", x(xEnd)).attr("y2", y(y1));
      svg.append("text").attr("class", "axis note").attr("x", x(xEnd) - 4).attr("y", y(y1) - 6).attr("text-anchor", "end")
        .text("Average: " + (nat ? "K" + f0(avg) : fo(cv(avg, { year: 2027, perPerson: true }), { year: 2027, perPerson: true })) + " a person");
      var dots = svg.append("g").selectAll("g").data(pts).join("g").attr("class", "sc-dot").attr("tabindex", 0).attr("role", "button")
        .attr("transform", function (p) { return "translate(" + x(p.x) + "," + y(p.y) + ")"; })
        .attr("aria-label", function (p) { return p.r.province + ": " + f0(p.x) + " people, " + fy(p.y) + ". Open profile"; });
      dots.append("circle").attr("r", narrow ? 5 : 6).attr("fill", function (p) { return p.r.comparable ? C.ochre : C.grey; }).attr("stroke", "#fff").attr("stroke-width", 1.5);
      var labelled = narrow ? ["NCD", "Bougainville", "Manus", "Morobe"] : ["NCD", "Bougainville", "Manus", "Morobe", "Eastern Highlands", "Madang", "Western", "Gulf", "Southern Highlands"];
      dots.filter(function (p) { return labelled.indexOf(p.r.province) >= 0; }).append("text").attr("class", "ptlab")
        .attr("x", function (p) { return x(p.x) > W - 110 ? -9 : 9; }).attr("text-anchor", function (p) { return x(p.x) > W - 110 ? "end" : "start"; })
        .attr("dy", "0.34em").text(function (p) { return p.r.province; });
      dots.on("pointermove", function (evt, p) {
        var r = p.r;
        tip(evt, "<b>" + esc(r.province) + "</b>" + f0(r.population_2024) + " people" +
          '<span class="tiprow">' + O.label + ": " + fy(p.y) + "</span>" +
          '<span class="tiprow">Per person: K' + f0(r[O.k] * 1e6 / r.population_2024) + " (20-province average K" + f0(avg) + ")</span>" + "Click for the profile");
      }).on("pointerleave", untip);
      keyed(dots, function (p) { openEntity("province", { x: p.i }); });
      // Callouts: Treasury's Appendix 1 omissions (check.py records them as noted).
      if (K.annotate) {
        var at = function (name) { return pts.filter(function (p) { return p.r.province === name; })[0]; };
        var ncd = at("NCD"), bou = at("Bougainville");
        K.annotate(svg, [
          ncd && { x: x(ncd.x), y: y(ncd.y), dx: -40, dy: st.m === "vote" ? -46 : 30, wrap: 26, text: "NCD: Appendix 1 totals leave out its K3.8m town services grant" },
          bou && { x: x(bou.x), y: y(bou.y), dx: 46, dy: st.m === "vote" ? 14 : -40, wrap: 26, text: "Bougainville: Appendix 1 totals leave out its K156.0m personnel grants" }
        ].filter(Boolean));
      }
      note("province-scatter-note", "Above the line: more per person than the 20-province average; below: less. " +
        (st.m === "resources" ? "Bougainville shows no Appendix 1 resources because its grants are paid as one block through its own vote. " : "") +
        (nat ? "Per-capita units do not apply here: the axes are already people and kina (kina as printed)." : ""));
      suffix("xf-province-scatter", O.label.toLowerCase());
      if (nat) cardUnit("xf-province-scatter", null, "its axes are already people and kina; the tile map shows kina per person.");
      else cardUnit("xf-province-scatter", ctx);
      numbers("province-scatter-table", [
        { label: "Province", get: function (p) { return esc(p.r.province); } },
        { label: "People (2024)", num: true, get: function (p) { return f0(p.x); } },
        { label: O.label, num: true, get: function (p) { return fy(p.y); } },
        { label: "Kina a person", num: true, get: function (p) { return f0(p.r[O.k] * 1e6 / p.r.population_2024); } }
      ], pts.slice().sort(function (a, b) { return b.x - a.x; }), (nat ? "Kina as printed" : UN() ? UN().label(ctx) : "") + ". Source: 2027 Vol 2A Table 1; Vol 1 Appendix 1; 2024 Census.");
    }
    draw();
    onRedraw(draw);
  }

  /* ================================================================== 6. debt: financing and maturity timeline */
  var DEBT_INST = [
    { k: "Treasury bills", label: "Treasury bills", color: C.blue, dom: true },
    { k: "Treasury bonds", label: "Treasury bonds (inscribed stock)", color: C.aqua, dom: true },
    { k: "Domestic loans", label: "Domestic loans", color: C.sky, dom: true },
    { k: "Concessional loans", label: "Concessional loans", color: C.green },
    { k: "Extraordinary loans", label: "Extraordinary (budget support) loans", color: C.violet },
    { k: "Sovereign bond", label: "Sovereign bond (Eurobond)", color: C.orange },
    { k: "Commercial loans", label: "Commercial loans", color: C.red }
  ];
  var DEBT_YEARS = [["y2025_actual", 2025, "2025|actual"], ["y2026_supplementary", 2026, "2026|supp."], ["y2027", 2027, "2027|Budget"],
    ["y2028", 2028, "2028"], ["y2029", 2029, "2029"], ["y2030", 2030, "2030"], ["y2031", 2031, "2031"], ["y2032", 2032, "2032"]];
  function debtTimeline() {
    var fig = byId("debt-timeline-chart"), ctl = byId("xf-debt-timeline-ctl");
    if (!fig || !ctl) return;
    var st = { view: "both" };
    var MS = (E.debt_milestones || [])[0];
    ctl.innerHTML = "";
    seg(ctl, "View", [{ value: "both", label: "Borrowing and repayments" }, { value: "rep", label: "Repayments falling due" }], st.view, function (v) { st.view = v; draw(); });
    function cell(inst, flow, col) {
      var r = E.debt_financing.filter(function (x) { return x.instrument === inst && x.flow === flow; })[0];
      return r ? r[col] : null;
    }
    function draw() {
      fig.innerHTML = "";
      var both = st.view === "both";
      var cats = DEBT_YEARS.map(function (y) {
        var c = { col: y[0], year: y[1], label: y[2], segs: [], net: null };
        var pos = 0, neg = 0;
        DEBT_INST.forEach(function (d) {
          var b = cell(d.k, "borrowing", y[0]), r = cell(d.k, "repayment", y[0]);
          if (both && b > 0) { var cb = cv(b, { year: y[1] }); c.segs.push({ d: d, flow: "borrowing", raw: b, v: cb, y0: pos, y1: pos + cb }); pos += cb; }
          if (r < 0) {
            var cr = cv(-r, { year: y[1] });
            if (both) { c.segs.push({ d: d, flow: "repayment", raw: -r, v: cr, y0: neg, y1: neg - cr }); neg -= cr; }
            else { c.segs.push({ d: d, flow: "repayment", raw: -r, v: cr, y0: pos, y1: pos + cr }); pos += cr; }
          }
        });
        var tot = E.debt_financing.filter(function (x) { return x.group === "Total"; })[0];
        c.net = cv(tot[y[0]], { year: y[1] });
        c.top = pos; c.bottom = neg;
        return c;
      });
      var W = fig.clientWidth || 720, narrow = W < 560;
      var leg0 = DEBT_INST.map(function (d) { return { label: (d.dom ? "Domestic: " : "External: ") + d.label }; }).concat(both ? [{ label: "Net new borrowing" }] : []);
      var legRows = legendRows(leg0, W - 4), m = { t: 14 + legRows * 17 + 10, r: 10, b: 38, l: narrow ? 50 : 62 };
      var H = narrow ? 420 : 440;
      var lo = d3.min(cats, function (c) { return Math.min(c.bottom, c.net); }), hi = d3.max(cats, function (c) { return Math.max(c.top, c.net); });
      if (both) lo -= (hi - Math.min(0, lo)) * 0.16; // room for the milestone callout under the bars
      var y = d3.scaleLinear().domain([Math.min(0, lo), hi]).nice().range([H - m.b, m.t]);
      var x = d3.scaleBand().domain(cats.map(function (c) { return c.label; })).range([m.l, W - m.r]).padding(0.26);
      var ctx = { year: 2027 };
      var svg = svgEl(fig, W, H, both ? "Borrowing and loan repayments by instrument, 2025 to 2032" : "Loan repayments falling due by instrument, 2025 to 2032");
      var leg = DEBT_INST.map(function (d) { return { label: (d.dom ? "Domestic: " : "External: ") + d.label, color: d.color, kind: "box" }; });
      if (both) leg.push({ label: "Net new borrowing", color: C.ink, kind: "line" });
      svgLegend(svg.append("g"), leg, 2, 9, W - 4);
      svg.append("g").attr("class", "grid").selectAll("line").data(y.ticks(6)).join("line").attr("x1", m.l).attr("x2", W - m.r).attr("y1", y).attr("y2", y);
      svg.append("g").attr("class", "axis").selectAll("text").data(y.ticks(6)).join("text").attr("x", m.l - 6).attr("y", y).attr("dy", "0.32em").attr("text-anchor", "end").text(tk(ctx));
      var xl = svg.append("g").attr("class", "axis").selectAll("text").data(cats).join("text").attr("y", H - m.b + 16).attr("text-anchor", "middle");
      xl.each(function (c) {
        var t = d3.select(this), cx = x(c.label) + x.bandwidth() / 2;
        c.label.split("|").forEach(function (p, i) { t.append("tspan").attr("x", cx).attr("dy", i ? "1.1em" : 0).style("font-size", i && narrow ? "9px" : null).text(p); });
      });
      if (both) {
        svg.append("text").attr("class", "axis note").attr("x", m.l + 4).attr("y", y(hi) + 12).text("▲ New borrowing");
        svg.append("text").attr("class", "axis note").attr("x", m.l + 4).attr("y", y(y.domain()[0]) - 6).text("▼ Repayments");
      }
      // Projections shading.
      svg.append("rect").attr("class", "future").attr("x", x("2028") - x.step() * x.padding() / 2).attr("y", m.t)
        .attr("width", W - m.r - x("2028") + x.step() * x.padding() / 2).attr("height", H - m.b - m.t);
      svg.append("text").attr("class", "axis note").attr("x", x("2028") - x.step() * x.padding() / 2 + 4).attr("y", m.t - 4).text("Projections ›");
      var segs = [];
      cats.forEach(function (c) { c.segs.forEach(function (s) { s.c = c; segs.push(s); }); });
      svg.append("g").selectAll("rect").data(segs).join("rect")
        .attr("x", function (s) { return x(s.c.label); }).attr("width", x.bandwidth())
        .attr("y", function (s) { return y(Math.max(s.y0, s.y1)); })
        .attr("height", function (s) { return Math.max(0.5, Math.abs(y(s.y0) - y(s.y1)) - 0.8); })
        .attr("fill", function (s) { return s.d.color; }).attr("opacity", function (s) { return s.flow === "repayment" && both ? 0.78 : 1; })
        .on("pointermove", function (evt, s) {
          var c = s.c, h = "<b>" + c.year + "</b>";
          ["borrowing", "repayment"].forEach(function (fl) {
            var list = c.segs.filter(function (z) { return z.flow === fl; });
            if (!list.length) return;
            h += '<span class="tiprow"><strong>' + (fl === "borrowing" ? "New borrowing" : "Repayments") + ": " + fo(d3.sum(list, function (z) { return z.v; }), { year: c.year }) + "</strong></span>";
            list.forEach(function (z) { h += '<span class="tiprow' + (z === s ? " on" : "") + '"><i style="background:' + z.d.color + '"></i>' + esc(z.d.label) + ": " + fo(z.v, { year: c.year }) + "</span>"; });
          });
          if (both) h += '<span class="tiprow">Net new borrowing: ' + fo(c.net, { year: c.year }) + "</span>";
          tip(evt, h);
        }).on("pointerleave", untip);
      svg.append("line").attr("class", "zero").attr("x1", m.l).attr("x2", W - m.r).attr("y1", y(0)).attr("y2", y(0));
      if (both) {
        var ln = d3.line().x(function (c) { return x(c.label) + x.bandwidth() / 2; }).y(function (c) { return y(c.net); });
        svg.append("path").attr("d", ln(cats)).attr("fill", "none").attr("stroke", C.ink).attr("stroke-width", 2);
        svg.append("g").selectAll("circle").data(cats).join("circle").attr("cx", function (c) { return x(c.label) + x.bandwidth() / 2; })
          .attr("cy", function (c) { return y(c.net); }).attr("r", 3.2).attr("fill", C.ink).attr("stroke", "#fff");
      }
      // Milestone: the sovereign bond repayment (Tables 33-34; US$ face value from external_context.csv, flagged).
      var msTxt = "";
      if (MS) {
        var mc = cats.filter(function (c) { return c.year === MS.year; })[0];
        var ms = mc && mc.segs.filter(function (s) { return s.d.k === "Sovereign bond"; })[0];
        var flag = MS.usd_status === "needs_author_verification";
        msTxt = "The US$" + f0(MS.usd_m) + "m sovereign bond (Eurobond)" + (flag ? " ⚑" : "") + " falls due in " + MS.year + ": " + ff(MS.kina_m, { year: MS.year }) + " (Tables 33–34)";
        if (ms && K.annotate) {
          K.annotate(svg, both
            ? [{ x: x(mc.label), y: y((ms.y0 + ms.y1) / 2), dx: -x.step() * 0.55, dy: Math.max(24, y(Math.min(0, lo)) - 22 - y((ms.y0 + ms.y1) / 2)), wrap: 34, text: msTxt }]
            : [{ x: x(mc.label) + x.bandwidth(), y: y((ms.y0 + ms.y1) / 2), dx: narrow ? 30 : 46, dy: -34, wrap: 24, text: msTxt }]);
        }
        msTxt += flag ? ". ⚑ The US$ face value is not printed in the Budget tables and awaits the author's check." : ".";
      }
      note("debt-timeline-note", (both ? "Most of each year's borrowing is Treasury bills replacing Treasury bills that mature. " : "Repayments are the debt falling due each year (principal only; interest is spending). ") + msTxt);
      suffix("xf-debt-timeline", both ? "borrowing and repayments" : "repayments falling due");
      cardUnit("xf-debt-timeline", ctx);
      var rows = [];
      DEBT_INST.forEach(function (d) {
        ["borrowing", "repayment"].forEach(function (fl) {
          var r = E.debt_financing.filter(function (z) { return z.instrument === d.k && z.flow === fl; })[0];
          if (r && DEBT_YEARS.some(function (y) { return r[y[0]]; })) rows.push({ d: d, fl: fl, r: r });
        });
      });
      numbers("debt-timeline-table", [{ label: "Instrument", get: function (z) { return esc(z.d.label); } }, { label: "Flow", get: function (z) { return z.fl; } }]
        .concat(DEBT_YEARS.map(function (y) { return { label: String(y[1]), num: true, get: function (z) { return fo(cv(z.r[y[0]], { year: y[1] }), { year: y[1] }); } }; })),
        rows, (UN() ? UN().label(ctx) : "") + ". Repayments are negative, as printed. Source: 2027 Vol 1 Table 34.");
    }
    draw();
    onRedraw(draw);
  }

  /* ================================================================== 7. debt: interest against revenue */
  function interestRevenue() {
    var fig = byId("interest-revenue-chart"), ctl = byId("xf-interest-revenue-ctl");
    if (!fig || !ctl || !P.interest || !kit().lineChart) return;
    var st = { k: "interest_pct_revenue" };
    ctl.innerHTML = "";
    seg(ctl, "Interest as a share of", [{ value: "interest_pct_revenue", label: "Revenue" }, { value: "interest_pct_expenditure", label: "Spending" }], st.k, function (v) { st.k = v; draw(); });
    function draw() {
      fig.innerHTML = "";
      var box = d3.select(fig).append("div").attr("class", "chartbox").node();
      var series = [[2026, "2026 Budget's plan", C.grey, true], [2027, "2027 Budget's plan", C.red, false]].map(function (s) {
        return { name: s[1], short: s[1].replace("'s plan", ""), color: s[2], dash: s[3],
          values: P.interest.filter(function (r) { return r.budget === s[0]; }).map(function (r) { return { x: r.year, y: r[st.k] }; }).sort(function (a, b) { return a.x - b.x; }) };
      });
      var s27 = series[1].values, peak = d3.greatest(s27.filter(function (d) { return d.x <= 2026; }), function (d) { return d.y; });
      var v27 = s27.filter(function (d) { return d.x === 2027; })[0];
      var pf = function (v) { return d3.format(".1f")(v) + "%"; };
      var what = st.k === "interest_pct_revenue" ? "revenue" : "spending";
      kit().lineChart(box, series, { yFormat: pf, xDomain: [2018, 2034], markX: 2026.5, markLabel: "2027 onwards: plan", height: (fig.clientWidth || 600) < 560 ? 270 : 320,
        aria: "Interest as a share of " + what + ", 2018 to 2034, in the 2026 and 2027 Budgets",
        ann: [peak && { x: peak.x, y: peak.y, dx: 34, dy: -14, wrap: 22, text: "Highest since 2018: " + pf(peak.y) + " of " + what + " in " + peak.x },
          v27 && { x: 2027, y: v27.y, dx: 30, dy: 30, wrap: 22, text: "2027 Budget: " + pf(v27.y) }].filter(Boolean) });
      note("interest-revenue-note", "Out of every K100 of " + what + ", the 2027 Budget plans K" + (v27 ? d3.format(".1f")(v27.y) : "–") + " for interest. The dashed line is last year's plan for the same years (<a href=\"#audit/d-D18\">D18</a>).");
      suffix("xf-interest-revenue", "share of " + what);
      numbers("interest-revenue-table", [{ label: "Year", get: function (r) { return r.year; } }, { label: "Budget", get: function (r) { return r.budget; } },
        { label: "Interest (K m)", num: true, get: function (r) { return f1(r.interest); } },
        { label: "% of revenue", num: true, get: function (r) { return f1(r.interest_pct_revenue); } },
        { label: "% of spending", num: true, get: function (r) { return f1(r.interest_pct_expenditure); } }],
        P.interest.slice().sort(function (a, b) { return a.year - b.year || a.budget - b.budget; }), "Source: 2026 and 2027 Vol 1 Table 1 (data/figures/paper_interest_burden.csv).");
    }
    draw();
    onRedraw(draw);
  }

  /* ================================================================== 8. the 13-year plan: small multiples */
  function planMultiples() {
    var fig = byId("plan-multiples-chart");
    if (!fig || !E.plan_multiples) return;
    var byName = {};
    E.plan.lines.forEach(function (l) { byName[l.name] = l; });
    var items = E.plan_multiples.filter(function (m) { return byName[m.line]; });
    function series(l, b) {
      var d = l.data[String(b)];
      if (!d) return [];
      return Object.keys(d).map(function (y) {
        var v = d[y], c = l.unit === "kina_m" ? cv(v, { year: +y, vintage: b }) : v;
        return { x: +y, y: c, raw: v };
      }).filter(function (p) { return p.y != null; }).sort(function (a, b2) { return a.x - b2.x; });
    }
    // Budget vs reality (edition 2027.3, phase 5): MYEFO / Final Budget Outcome rows from data/source/actuals_history.csv
    // (PAPER.tools.reality), matched to a Table 1 line by name. None until the author adds rows; then they draw here.
    var REAL = ((P.tools || {}).reality || []).filter(function (r) { return byName[r.line] && (r.myefo != null || r.fbo != null); });
    function draw() {
      fig.innerHTML = "";
      var W = fig.clientWidth || 860, cols = W >= 840 ? 4 : W >= 540 ? 3 : 2;
      var legItems = [{ label: "2026 Budget's plan", color: C.grey, kind: "dash" }, { label: "2027 Budget's plan", color: C.blue, kind: "line" },
        { label: "Revision", color: C.blue, kind: "box", opacity: 0.18 }];
      if (REAL.some(function (r) { return r.myefo != null; })) legItems.push({ label: "MYEFO", color: C.ink, kind: "hollow" });
      if (REAL.some(function (r) { return r.fbo != null; })) legItems.push({ label: "Final Budget Outcome", color: C.ink, kind: "dot" });
      var pw = W / cols, ph = W < 540 ? 132 : 140, legH = 9 + legendRows(legItems, W - 4) * 17;
      var rows = Math.ceil(items.length / cols), H = legH + rows * ph;
      var svg = svgEl(fig, W, H, "Sixteen lines of the 13-year plan, 2026 and 2027 Budgets, 2018 to 2034");
      svgLegend(svg.append("g"), legItems, 2, 9, W - 4);
      var x0 = 2018, x1 = 2034;
      var cells = svg.append("g").attr("transform", "translate(0," + legH + ")").selectAll("g").data(items).join("g").attr("class", "pm-cell")
        .attr("transform", function (d, i) { return "translate(" + (i % cols) * pw + "," + Math.floor(i / cols) * ph + ")"; })
        .attr("tabindex", 0).attr("role", "button");
      cells.each(function (m) {
        var g = d3.select(this), l = byName[m.line];
        var s26 = series(l, 2026), s27 = series(l, 2027);
        var isK = l.unit === "kina_m", ctxY = function (y, b) { return { year: y, vintage: b }; };
        var fmtV = function (p, b) { return isK ? fo(p.y, ctxY(p.x, b)) : l.unit === "percent" ? d3.format(".1f")(p.y) + "%" : f0(p.y); };
        var tl = (K.wrap ? K.wrap(m.short, Math.floor((pw - 16) / 6.6)) : [m.short]).slice(0, 2);
        var padL = 40, padR = 10, top = 34 + (tl.length - 1) * 12, bot = 30;
        var x = d3.scaleLinear().domain([x0, x1]).range([padL, pw - padR]);
        var real = REAL.filter(function (r) { return r.line === m.line && +r.year >= x0 && +r.year <= x1; }).map(function (r) {
          var cvt = function (v) { return v == null ? null : isK ? cv(+v, { year: +r.year, vintage: 2027 }) : +v; };
          return { x: +r.year, myefo: cvt(r.myefo), fbo: cvt(r.fbo) };
        });
        var all = s26.concat(s27).map(function (p) { return p.y; });
        real.forEach(function (r) { if (r.myefo != null) all.push(r.myefo); if (r.fbo != null) all.push(r.fbo); });
        var y = d3.scaleLinear().domain([Math.min(0, d3.min(all)), d3.max(all)]).nice(3).range([ph - bot, top]);
        g.append("rect").attr("class", "pm-bg").attr("x", 3).attr("y", 3).attr("width", pw - 6).attr("height", ph - 6).attr("rx", 3);
        var tt = g.append("text").attr("class", "pm-title").attr("x", 9).attr("y", 16);
        tl.forEach(function (t, i) { tt.append("tspan").attr("x", 9).attr("dy", i ? 12 : 0).text(t); });
        var ticks = y.ticks(3);
        g.append("g").attr("class", "grid").selectAll("line").data(ticks).join("line").attr("x1", padL).attr("x2", pw - padR).attr("y1", y).attr("y2", y);
        var tf = isK ? tk({ year: 2027 }) : l.unit === "percent" ? function (v) { return d3.format(".0f")(v) + "%"; } : d3.format("~s");
        g.append("g").attr("class", "axis pm-ax").selectAll("text").data([ticks[0], ticks[ticks.length - 1]]).join("text")
          .attr("x", padL - 4).attr("y", y).attr("dy", "0.32em").attr("text-anchor", "end").text(tf);
        if (y.domain()[0] < 0) g.append("line").attr("class", "zero").attr("x1", padL).attr("x2", pw - padR).attr("y1", y(0)).attr("y2", y(0));
        g.append("line").attr("class", "pm-plan").attr("x1", x(2026.5)).attr("x2", x(2026.5)).attr("y1", top - 2).attr("y2", ph - bot);
        // Revision band: years both plans print.
        var m26 = {};
        s26.forEach(function (p) { m26[p.x] = p.y; });
        var both = s27.filter(function (p) { return m26[p.x] != null; }).map(function (p) { return { x: p.x, a: m26[p.x], b: p.y }; });
        g.append("path").attr("class", "pm-rev").attr("d", d3.area().x(function (p) { return x(p.x); }).y0(function (p) { return y(p.a); }).y1(function (p) { return y(p.b); })(both));
        var ln = d3.line().x(function (p) { return x(p.x); }).y(function (p) { return y(p.y); });
        g.append("path").attr("d", ln(s26)).attr("fill", "none").attr("stroke", C.grey).attr("stroke-width", 1.6).attr("stroke-dasharray", "4 3");
        g.append("path").attr("d", ln(s27)).attr("fill", "none").attr("stroke", C.blue).attr("stroke-width", 2.1);
        real.forEach(function (r) {
          if (r.myefo != null) g.append("circle").attr("class", "pm-real").attr("cx", x(r.x)).attr("cy", y(r.myefo)).attr("r", 3.2).attr("fill", "#fff").attr("stroke", C.ink).attr("stroke-width", 1.4);
          if (r.fbo != null) g.append("circle").attr("class", "pm-real").attr("cx", x(r.x)).attr("cy", y(r.fbo)).attr("r", 3.2).attr("fill", C.ink);
        });
        g.append("text").attr("class", "axis pm-ax").attr("x", padL).attr("y", ph - bot + 12).text(x0);
        g.append("text").attr("class", "axis pm-ax").attr("x", pw - padR).attr("y", ph - bot + 12).attr("text-anchor", "end").text(x1);
        // 2034 revision (nominal, D35).
        var a = (l.data["2026"] || {})["2034"], b = (l.data["2027"] || {})["2034"], rev = "", sign = 0;
        if (a != null && b != null) {
          sign = b > a ? 1 : b < a ? -1 : 0;
          rev = l.unit === "percent" ? (b - a >= 0 ? "+" : "−") + d3.format(".1f")(Math.abs(b - a)) + "pp" :
            a > 0 && b > 0 ? pctS(b / a - 1) : (b - a >= 0 ? "+" : "−") + "K" + f0(Math.abs(b - a)) + "m";
        }
        g.append("text").attr("class", "pm-rev-t").attr("x", (padL + pw - padR) / 2).attr("y", ph - 9).attr("text-anchor", "middle")
          .attr("fill", sign > 0 ? C.up : sign < 0 ? C.down : C.ink2).text(rev ? "2034: " + rev + " vs last plan" : "");
        g.attr("aria-label", m.short + ". 2034: " + (rev || "n/a") + " against last year's plan. Open in the inspector");
        g.on("pointermove", function (evt) {
          var p26 = s26.filter(function (p) { return p.x === 2034; })[0], p27 = s27.filter(function (p) { return p.x === 2034; })[0];
          tip(evt, "<b>" + esc(m.short) + "</b>Table 1: " + esc(l.name) +
            (p26 ? '<span class="tiprow">2034, 2026 plan: ' + fmtV(p26, 2026) + "</span>" : "") +
            (p27 ? '<span class="tiprow">2034, 2027 plan: ' + fmtV(p27, 2027) + "</span>" : "") + "Click to open in the inspector");
        }).on("pointerleave", untip);
      });
      keyed(cells, function (m) {
        var slug = K.slugify ? K.slugify(m.line) : m.line;
        if (K.router && K.router.go) K.router.go("#explorer/plan/" + slug);
        else if (K.planLine) { K.planLine(m.line); var t = byId("plan-lines"); if (t) t.scrollIntoView({ block: "start" }); }
      });
      cardUnit("xf-plan-multiples", { year: 2027 });
      numbers("plan-multiples-table", [
        { label: "Line", get: function (m) { return esc(m.short); } },
        { label: "Table 1 line", get: function (m) { return esc(m.line); } },
        { label: "2027: 2026 plan", num: true, get: function (m) { var v = (byName[m.line].data["2026"] || {})["2027"]; return v == null ? null : f1(v); } },
        { label: "2027: 2027 plan", num: true, get: function (m) { var v = (byName[m.line].data["2027"] || {})["2027"]; return v == null ? null : f1(v); } },
        { label: "2034: 2026 plan", num: true, get: function (m) { var v = (byName[m.line].data["2026"] || {})["2034"]; return v == null ? null : f1(v); } },
        { label: "2034: 2027 plan", num: true, get: function (m) { var v = (byName[m.line].data["2027"] || {})["2034"]; return v == null ? null : f1(v); } }
      ], items, "As printed: kina millions, per cent or counts. Source: 2026 and 2027 Vol 1 Table 1.");
      note("plan-multiples-note", "Click any chart to open that line, or any of the 68 lines of Table 1, in the inspector below. Revisions under each chart compare 2034 in the two plans (<a href=\"#audit/d-D35\">D35</a>).");
    }
    draw();
    onRedraw(draw);
  }

  /* ------------------------------------------------------------------ boot */
  function chapters() {
    E = window.EXPLORE;
    P = window.PAPER || P;
    [agencyChange, agencyTable, projectTreemap, provinceTiles, provinceScatter, debtTimeline, interestRevenue, planMultiples].forEach(function (f) {
      try { f(); } catch (e) { if (window.console) console.error(e); }
    });
  }
  if (K.whenData) K.whenData("explore", chapters);
  else if (window.EXPLORE) chapters();
})();
