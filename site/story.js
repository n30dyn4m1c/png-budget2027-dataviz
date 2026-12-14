/* Following the kina: the figure layer of the discussion paper.
   - three annotated charts (the 13-year plan, spending per person, the capital budget) with
     named "views": buttons under each figure switch the view and show its note, so every
     state of a figure is stable, citable and reachable without scrolling (initViews)
   - tabs for the data explorer
   - a "Save image" button on every chart (PNG at 2x, or SVG) with figure title, source and credit
   Plain D3, no build step. Data come from site/data.js (window.BUDGET). */
(function () {
  "use strict";
  if (!window.d3 || !window.BUDGET) return;
  var B = window.BUDGET;
  var C = {
    resource: "#e0601f", blue: "#257de0", red: "#ec4647", aqua: "#009e7f", violet: "#6a4ce2",
    yellow: "#b7791f", green: "#008a17", grey: "#8a8a8a", light: "#d9d9d9", ink: "#191919", ink2: "#5c5c5c"
  };
  var POP = 10185363;
  var f0 = d3.format(",.0f"), f1 = d3.format(",.1f");
  function bn(v) { return (v < 0 ? "−" : "") + "K" + f1(Math.round(Math.abs(v) / 100) / 10) + "bn"; }
  function tip(evt, html) { if (window.KINA) window.KINA.showTip(evt, html); }
  function untip() { if (window.KINA) window.KINA.hideTip(); }
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var DUR = reduce ? 0 : 650;
  function W(el) { return Math.max(300, el.clientWidth || 700); }
  // Units (site/units.js): every amount goes through cv() and is labelled with uf(); nominal kina when units.js is absent.
  var KU = window.KINA && window.KINA.units;
  function unitNow() { return KU ? KU.current() : "nominal"; }
  function cv(v, ctx) { return KU ? KU.convert(v, ctx) : v; }
  function uf(v, ctx) { return KU && unitNow() !== "nominal" ? KU.fmt(v, ctx) : (ctx && ctx.perPerson ? "K" + f0(v) : bn(v)); }
  function ufOut(c, ctx) { return KU && unitNow() !== "nominal" ? KU.fmt.out(c, ctx) : (ctx && ctx.perPerson ? "K" + f0(c) : bn(c)); }
  function ann(svg, items) { if (window.KINA && window.KINA.annotate) window.KINA.annotate(svg, items); }
  function figUnit(id, ctx) { if (window.KINA && window.KINA.figUnit) window.KINA.figUnit(id, ctx); }

  /* ------------------------------------------------------------------ 1. The 13-year plan, a year apart */
  var plan = (function () {
    var el = document.getElementById("plan-story");
    if (!el) return null;
    var rows = B.plans;
    function series(budget, key) {
      return rows.filter(function (r) { return r.budget === budget && r[key] != null; })
        .map(function (r) { return { x: r.year, raw: r[key], y: cv(r[key], { year: r.year, vintage: budget }) }; })
        .filter(function (p) { return p.y != null; }).sort(function (a, b) { return a.x - b.x; });
    }
    var S;
    function build() { S = {
      mpt27: { label: "Mining and petroleum tax", sub: "this year's plan", color: C.resource, data: series(2027, "mpt") },
      oth27: { label: "All other tax", sub: "this year's plan", color: C.blue, data: series(2027, "tax_excl_mpt") },
      mpt26: { label: "Mining and petroleum tax", sub: "last year's plan", color: C.resource, dash: true, data: series(2026, "mpt") },
      oth26: { label: "All other tax", sub: "last year's plan", color: C.blue, dash: true, data: series(2026, "tax_excl_mpt") },
      debt27: { label: "Debt", sub: "this year's plan", color: C.red, data: series(2027, "debt") },
      debt26: { label: "Debt", sub: "last year's plan", color: C.red, dash: true, data: series(2026, "debt") }
    }; }
    build();
    function pfmt(p, b) { return uf(p.raw, { year: p.x, vintage: b }); }
    var STATES = {
      tax: { show: ["oth27", "mpt27"], y: [0, 45000] },
      mpt: { show: ["oth27", "mpt27", "mpt26"], focus: ["mpt27", "mpt26"], y: [0, 45000], mark: 2027 },
      other: { show: ["oth27", "mpt27", "mpt26", "oth26"], focus: ["oth27", "oth26"], y: [0, 45000], mark: 2034 },
      debt: { show: ["debt27", "debt26"], y: [-5000, 75000], mark: 2034 },
      end: { show: ["debt27", "debt26"], y: [-5000, 75000] }
    };
    var state = "tax", svg, g = {};
    function draw() {
      build();
      figUnit("fig-3", {});
      el.innerHTML = "";
      var w = W(el), narrow = w < 560, h = narrow ? Math.min(window.innerHeight * 0.44, 330) : Math.min(window.innerHeight * 0.7, 470);
      var m = { t: 34, r: narrow ? 86 : 150, b: 26, l: 46 };
      svg = d3.select(el).append("svg").attr("viewBox", [0, 0, w, h]).attr("role", "img").attr("class", "plan-svg");
      g.x = d3.scaleLinear().domain([2018, 2034]).range([m.l, w - m.r]);
      g.y = d3.scaleLinear().range([h - m.b, m.t]);
      g.m = m; g.w = w; g.h = h; g.narrow = narrow;
      svg.append("rect").attr("class", "future").attr("x", g.x(2026.5)).attr("y", m.t - 20).attr("width", g.x(2034) - g.x(2026.5) + 4).attr("height", h - m.b - m.t + 20);
      svg.append("text").attr("class", "axis").attr("x", g.x(2026.5) + 6).attr("y", m.t - 8).text("Plan from 2027 →");
      svg.append("g").attr("class", "axis xaxis").attr("transform", "translate(0," + (h - m.b) + ")")
        .call(d3.axisBottom(g.x).tickValues(narrow ? [2018, 2022, 2026, 2030, 2034] : d3.range(2018, 2035, 2)).tickFormat(d3.format("d")).tickSize(0).tickPadding(8))
        .call(function (s) { s.select(".domain").remove(); });
      g.yaxis = svg.append("g").attr("class", "axis grid yaxis").attr("transform", "translate(" + m.l + ",0)");
      g.lines = svg.append("g");
      g.marks = svg.append("g");
      g.labels = svg.append("g");
      svg.append("rect").attr("x", m.l).attr("y", m.t).attr("width", w - m.l - m.r).attr("height", h - m.t - m.b).attr("fill", "transparent")
        .on("pointermove", function (evt) {
          var yr = Math.round(g.x.invert(d3.pointer(evt)[0]));
          var html = "<b>" + yr + "</b>";
          STATES[state].show.forEach(function (k) {
            var p = S[k].data.find(function (d) { return d.x === yr; });
            if (p) html += '<span class="tiprow"><i style="background:' + S[k].color + '"></i>' + S[k].label + ", " + S[k].sub + ": " + pfmt(p, S[k].dash ? 2026 : 2027) + "</span>";
          });
          tip(evt, html);
        }).on("pointerleave", untip);
      set(state, true);
    }
    function set(s, instant) {
      state = s;
      if (!svg) return;
      var st = STATES[s], d = instant ? 0 : DUR;
      if (unitNow() === "nominal") g.y.domain(st.y);
      else {
        var vals = [];
        st.show.forEach(function (k) { S[k].data.forEach(function (p) { vals.push(p.y); }); });
        g.y.domain([Math.min(0, d3.min(vals)), d3.max(vals) * 1.06]).nice();
      }
      var tf = unitNow() === "nominal" ? function (v) { return v === 0 ? "K0" : bn(v).replace(".0bn", "bn"); } : KU.tick({});
      g.yaxis.transition().duration(d).call(d3.axisLeft(g.y).ticks(5).tickSize(-(g.w - g.m.l - g.m.r)).tickFormat(tf))
        .on("end", function () { g.yaxis.select(".domain").remove(); });
      g.yaxis.select(".domain").remove();
      var line = d3.line().x(function (p) { return g.x(p.x); }).y(function (p) { return g.y(p.y); });
      var keys = st.show;
      var paths = g.lines.selectAll("path").data(keys, function (k) { return k; });
      paths.exit().transition().duration(d / 2).style("opacity", 0).remove();
      var enter = paths.enter().append("path").attr("fill", "none").attr("stroke-linecap", "round")
        .attr("stroke", function (k) { return S[k].color; }).attr("stroke-dasharray", function (k) { return S[k].dash ? "5 4" : null; })
        .attr("d", function (k) { return line(S[k].data); }).style("opacity", 0);
      enter.merge(paths).transition().duration(d)
        .attr("d", function (k) { return line(S[k].data); })
        .attr("stroke-width", function (k) { return st.focus && st.focus.indexOf(k) >= 0 ? 3.2 : 2.4; })
        .style("opacity", function (k) { return !st.focus || st.focus.indexOf(k) >= 0 ? 1 : 0.25; });
      // End labels, pushed apart so they do not overlap.
      var ends = keys.map(function (k) { var last = S[k].data[S[k].data.length - 1]; return { k: k, y: g.y(last.y), v: last.y, p: last }; })
        .sort(function (a, b) { return a.y - b.y; });
      for (var i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 30) ends[i].y = ends[i - 1].y + 30;
      var lab = g.labels.selectAll("g").data(ends, function (e) { return e.k; });
      lab.exit().remove();
      var le = lab.enter().append("g").attr("class", "endlab").style("opacity", 0);
      le.append("text").attr("class", "val").attr("dy", "0.3em");
      le.append("text").attr("class", "lab").attr("dy", "1.45em");
      le.merge(lab).attr("transform", function (e) { return "translate(" + (g.x(2034) + 8) + "," + e.y + ")"; })
        .each(function (e) {
          var t = d3.select(this);
          t.select(".val").attr("fill", S[e.k].color).text(pfmt(e.p, S[e.k].dash ? 2026 : 2027));
          t.select(".lab").text(g.narrow ? S[e.k].sub.replace("'s plan", "") : S[e.k].label.replace("Mining and petroleum tax", "Mining & petroleum") + ", " + S[e.k].sub.replace(" plan", ""));
        })
        .transition().duration(d).style("opacity", function (e) { return !st.focus || st.focus.indexOf(e.k) >= 0 ? 1 : 0.35; });
      // A marker on the year the step talks about.
      g.marks.selectAll("*").remove();
      if (st.mark) {
        var pts = (st.focus || keys).map(function (k) { return { k: k, p: S[k].data.find(function (q) { return q.x === st.mark; }) }; })
          .filter(function (q) { return q.p; });
        g.marks.append("line").attr("class", "guide").attr("x1", g.x(st.mark)).attr("x2", g.x(st.mark)).attr("y1", g.m.t).attr("y2", g.h - g.m.b);
        g.marks.selectAll("circle").data(pts).join("circle").attr("r", 4.5).attr("cx", g.x(st.mark)).attr("cy", function (q) { return g.y(q.p.y); })
          .attr("fill", "#fff").attr("stroke", function (q) { return S[q.k].color; }).attr("stroke-width", 2.2).style("opacity", 0)
          .transition().delay(d).duration(200).style("opacity", 1);
        if (st.mark === 2027) {
          g.marks.selectAll("text.ann").data(pts).join("text").attr("class", "ann").attr("x", g.x(st.mark) - 8).attr("text-anchor", "end")
            .attr("y", function (q) { return g.y(q.p.y) + (S[q.k].dash ? 16 : -8); }).text(function (q) { return pfmt(q.p, S[q.k].dash ? 2026 : 2027); })
            .style("opacity", 0).transition().delay(d).duration(200).style("opacity", 1);
        }
      }
      annotatePlan(s);
    }
    function at(k, yr) { return S[k].data.find(function (p) { return p.x === yr; }); }
    function annotatePlan(s) {
      var items = [];
      var m27 = at("mpt27", 2027), m26 = at("mpt26", 2027), o27 = at("oth27", 2034), o26 = at("oth26", 2034), d27 = at("debt27", 2034), d26 = at("debt26", 2034);
      var pt = function (p, o) { return Object.assign({ x: g.x(p.x), y: g.y(p.y) }, o); };
      if (s === "tax" && m27) items.push(pt(m27, { dx: 36, dy: -40, text: "Mining and petroleum tax steps up in 2027, then levels off" }));
      if (s === "tax" && o27) items.push(pt(at("oth27", 2030), { dx: -40, dy: -46, text: "All other tax keeps rising to 2034" }));
      if (s === "mpt" && m27 && m26) items.push(pt(m26, { dx: 40, dy: 34, text: "Revised up by " + uf(m27.raw - m26.raw, { year: 2027 }) + " in a single Budget" }));
      if (s === "other" && o27 && o26) items.push(pt(o27, { dx: -60, dy: 40, text: "Revised down by " + uf(o26.raw - o27.raw, { year: 2034 }) + " for 2034" }));
      if (s === "debt" && d26) items.push(pt(d26, { dx: -70, dy: -30, text: "Last year's plan: debt fully repaid by 2034" }));
      if (s === "debt" && d27) items.push(pt(at("debt27", 2030), { dx: -40, dy: -40, text: "This year's plan: debt still owed in 2034" }));
      ann(svg, items);
    }
    return { draw: draw, set: set };
  })();

  /* ------------------------------------------------------------------ 2. Spending per person */
  var person = (function () {
    var el = document.getElementById("person-story");
    if (!el) return null;
    var rows0 = B.perPerson.map(function (r) {
      return { label: r.category.replace("Cross-cutting (central pool)", "Cross-cutting pool").replace("GST and betting tax passed to provinces", "GST to provinces")
        .replace("Community and culture", "Community, culture")
        .replace("Agencies spending fees they keep", "Agency fees"), raw: r.kina_m * 1e6 / POP };
    }).sort(function (a, b) { return b.raw - a.raw; });
    var PP = { perPerson: true, year: 2027 }, rows, total;
    function convertRows() {
      rows = rows0.map(function (r) { return Object.assign({}, r, { v: cv(r.raw, PP) }); });
      total = d3.sum(rows, function (r) { return r.v; });
    }
    convertRows();
    var HL = { "edu-health": ["Education", "Health"], interest: ["Interest on debt", "Health"] };
    var COL = { "Education": C.blue, "Health": C.yellow, "Interest on debt": C.red };
    var state = "total", svg, g = {};
    function draw() {
      convertRows();
      figUnit("fig-7", PP);
      el.innerHTML = "";
      var w = W(el), narrow = w < 560, rh = narrow ? 21 : 27, h = rows.length * rh + 20;
      g.w = w; g.h = h; g.rh = rh;
      var lw = narrow ? 128 : 170;
      g.lw = lw;
      svg = d3.select(el).append("svg").attr("viewBox", [0, 0, w, h]).attr("role", "img")
        .attr("aria-label", "2027 Budget per person by area, kina per person");
      g.x = d3.scaleLinear().domain([0, d3.max(rows, function (r) { return r.v; })]).range([0, w - lw - 60]);
      g.total = svg.append("g").attr("class", "bigtotal");
      g.total.append("text").attr("class", "big").attr("x", w / 2).attr("y", h / 2 - 6).attr("text-anchor", "middle").text(ufOut(total, PP));
      g.total.append("text").attr("class", "lab").attr("x", w / 2).attr("y", h / 2 + 22).attr("text-anchor", "middle").text("for every person in Papua New Guinea");
      g.rows = svg.append("g").selectAll("g").data(rows).join("g").attr("transform", function (d, i) { return "translate(0," + (i * rh + 6) + ")"; })
        .on("pointermove", function (evt, d) { tip(evt, "<b>" + d.label + "</b>" + ufOut(d.v, PP) + " a person"); }).on("pointerleave", untip);
      g.rows.append("text").attr("class", "lab").attr("x", lw - 8).attr("y", rh * 0.5).attr("dy", "0.32em").attr("text-anchor", "end").text(function (d) { return d.label; });
      g.rows.append("rect").attr("x", lw).attr("y", 3).attr("height", rh - 8).attr("rx", 2);
      g.rows.append("text").attr("class", "val").attr("y", rh * 0.5).attr("dy", "0.32em").text(function (d) { return ufOut(d.v, PP); });
      set(state, true);
    }
    function set(s, instant) {
      state = s;
      if (!svg) return;
      var d = instant ? 0 : DUR, hl = HL[s];
      g.total.transition().duration(d / 2).style("opacity", s === "total" ? 1 : 0);
      g.rows.transition().duration(d).style("opacity", s === "total" ? 0 : 1);
      g.rows.select("rect").transition().duration(d).delay(function (r, i) { return s === "split" && !instant ? i * 40 : 0; })
        .attr("width", function (r) { return s === "total" ? 0 : g.x(r.v); })
        .attr("fill", function (r) { return hl ? (hl.indexOf(r.label) >= 0 ? COL[r.label] : C.light) : C.violet; });
      g.rows.select(".val").transition().duration(d).attr("x", function (r) { return g.lw + (s === "total" ? 0 : g.x(r.v)) + 6; })
        .style("opacity", function (r) { return !hl || hl.indexOf(r.label) >= 0 ? 1 : 0.45; });
      g.rows.select(".lab").style("font-weight", function (r) { return hl && hl.indexOf(r.label) >= 0 ? 700 : null; });
      var items = [], idx = function (lab) { for (var i = 0; i < rows.length; i++) if (rows[i].label === lab) return i; return -1; };
      var anchor = function (lab, text, k) {
        var i = idx(lab);
        if (i < 0) return;
        var x = g.lw + g.x(rows[i].v) + 4, y = i * g.rh + 6 + g.rh * 0.5;
        var tx = Math.max(g.w * 0.56, x + 70), ty = g.h - 26 - k * 38;
        items.push({ x: x + 40, y: y, dx: tx - x - 40, dy: ty - y, text: text });
      };
      if (s === "split") { anchor("Administration", "Administration and education are the largest areas", 1); anchor("Cross-cutting pool", "Held centrally, not yet assigned to a sector", 0); }
      if (s === "edu-health") anchor("Health", "Some health spending sits in other sectors and in the cross-cutting pool", 0);
      if (s === "interest") anchor("Interest on debt", "Interest buys no current services; without it, spending is " + uf(2859, PP) + " a person (Figure 8)", 0);
      ann(svg, items);
    }
    return { draw: draw, set: set };
  })();

  /* ------------------------------------------------------------------ 3. What the capital budget pays for */
  var capital = (function () {
    var el = document.getElementById("capital-story");
    if (!el) return null;
    var cats = [
      { key: "Building roads, buildings and other assets", short: "Building assets", color: C.aqua, focus: "assets" },
      { key: "Goods and services (running costs)", short: "Goods and services", color: C.violet, focus: "running" },
      { key: "Grants and transfers", short: "Grants and transfers", color: C.yellow, focus: "running" },
      { key: "Wages and existing assets", short: "Other", color: C.grey }
    ];
    var years = [2026, 2027];
    var data;
    function build() {
      data = years.map(function (y) {
        var x0 = 0, rows = B.capital.filter(function (r) { return r.budget === y; }), ctx = { year: y, vintage: y };
        var tot = d3.sum(rows, function (r) { return r.value_kina_m; });
        return { year: y, raw: tot, total: cv(tot, ctx), parts: cats.map(function (c) {
          var r = rows.find(function (q) { return q.category === c.key; }) || { value_kina_m: 0, share: 0 };
          var v = cv(r.value_kina_m, ctx);
          var p = { cat: c, raw: r.value_kina_m, v: v, share: r.value_kina_m / tot, x0: x0, year: y };
          x0 += v; return p;
        }) };
      });
    }
    build();
    var state = "total", svg, g = {};
    function draw() {
      build();
      figUnit("fig-9", {});
      el.innerHTML = "";
      var w = W(el), narrow = w < 560, bh = narrow ? 54 : 74, h = 2 * bh + 130;
      g.bh = bh; g.w = w;
      var lw = narrow ? 52 : 120;
      svg = d3.select(el).append("svg").attr("viewBox", [0, 0, w, h]).attr("role", "img")
        .attr("aria-label", "What the Public Investment Program pays for, 2026 and 2027 Budgets");
      g.x = d3.scaleLinear().domain([0, d3.max(data, function (d) { return d.total; })]).range([lw, w - 10]);
      g.bars = svg.selectAll("g.yr").data(data).join("g").attr("class", "yr").attr("transform", function (d, i) { return "translate(0," + (30 + i * (bh + 50)) + ")"; });
      g.bars.append("text").attr("class", "lab yrlab").attr("x", lw - 10).attr("y", bh / 2).attr("dy", "0.32em").attr("text-anchor", "end")
        .text(function (d) { return narrow ? d.year : d.year + " Budget"; });
      g.bars.append("text").attr("class", "lab").attr("x", lw).attr("y", -8).text(function (d) { return uf(d.raw, { year: d.year, vintage: d.year }) + " in all"; });
      g.seg = g.bars.selectAll("g.seg").data(function (d) { return d.parts; }).join("g").attr("class", "seg")
        .on("pointermove", function (evt, p) { tip(evt, "<b>" + p.cat.key + "</b>" + uf(p.raw, { year: p.year, vintage: p.year }) + " · " + d3.format(".0%")(p.share)); }).on("pointerleave", untip);
      g.seg.append("rect").attr("x", function (p) { return g.x(p.x0); }).attr("width", function (p) { return Math.max(0, g.x(p.x0 + p.v) - g.x(p.x0) - 1.5); })
        .attr("height", bh);
      g.seg.append("text").attr("class", "inbar").attr("x", function (p) { return g.x(p.x0) + 8; }).attr("y", bh / 2).attr("dy", "0.32em")
        .text(function (p) { return p.share > 0.12 ? d3.format(".0%")(p.share) : ""; });
      g.key = svg.append("g").attr("transform", "translate(" + (narrow ? 4 : lw) + "," + (h - (narrow ? 30 : 18)) + ")");
      var kx = 0, ky = 0;
      cats.slice(0, 3).forEach(function (c) {
        var wdt = c.short.length * 7 + 30;
        if (kx && kx + wdt > w - 10) { kx = 0; ky += 18; }
        var k = g.key.append("g").attr("transform", "translate(" + kx + "," + ky + ")");
        k.append("rect").attr("width", 11).attr("height", 11).attr("y", -9).attr("fill", c.color);
        k.append("text").attr("class", "lab").attr("x", 15).text(c.short);
        kx += wdt;
      });
      set(state, true);
    }
    function set(s, instant) {
      state = s;
      if (!svg) return;
      var d = instant ? 0 : DUR;
      g.seg.select("rect").transition().duration(d).attr("fill", function (p) {
        if (s === "total") return C.grey;
        if (s === "all") return p.cat.color;
        return p.cat.focus === s && (s !== "running" || p.cat.short === "Goods and services") ? p.cat.color : C.light;
      });
      g.seg.select("text").transition().duration(d).style("opacity", function (p) {
        return s === "total" ? 0 : s === "all" || (p.cat.focus === s && (s !== "running" || p.cat.short === "Goods and services")) ? 1 : 0;
      });
      g.key.transition().duration(d).style("opacity", s === "total" ? 0 : 1);
      var items = [], seg = function (yi, ci) { var p = data[yi].parts[ci]; return { x: g.x(p.x0 + p.v / 2), y: 30 + yi * (g.bh + 50) + g.bh }; };
      if (s === "assets") items.push(Object.assign(seg(1, 0), { dx: 30, dy: 30, text: "Capital formation: 49% of the PIP in 2026, 40% in 2027" }));
      if (s === "all") items.push(Object.assign(seg(0, 0), { dx: 60, dy: 22, text: "Building assets: 49% of the PIP in 2026, 40% in 2027" }));
      if (s === "all") items.push(Object.assign(seg(1, 2), { dx: -40, dy: 32, text: "Capital transfers rose by about as much as capital formation fell (Figure 10)" }));
      if (s === "running") items.push(Object.assign(seg(1, 1), { dx: 30, dy: 30, text: "Can include design, supervision and maintenance that projects need" }));
      ann(svg, items);
    }
    return { draw: draw, set: set };
  })();

  /* ------------------------------------------------------------------ scrolly engine for the story charts */
  var charts = { plan: plan, person: person, capital: capital };
  function chartFor(name) { return charts[name] || (window.KINA && window.KINA.charts && window.KINA.charts[name]); }

  /* Figure views: <div class="views" data-chart="plan"><button data-view="mpt" data-note="...">…</button></div>
     A button with aria-pressed="true" in the HTML is the default view. */
  // KINA.views[figureId](viewName) sets a figure's view; used by site/router.js for #paper/fig-3?view=debt.
  var K = window.KINA = window.KINA || {};
  K.views = K.views || {};
  function initViews() {
    document.querySelectorAll(".views[data-chart]").forEach(function (box) {
      var name = box.getAttribute("data-chart");
      var wrap = box.closest(".fig");
      var note = wrap && wrap.querySelector(".view-note");
      var buttons = box.querySelectorAll("button[data-view]");
      function show(btn, instant) {
        buttons.forEach(function (b) { b.setAttribute("aria-pressed", b === btn); });
        var ch = chartFor(name);
        if (ch && ch.set) ch.set(btn.getAttribute("data-view"), instant);
        if (note) note.innerHTML = btn.getAttribute("data-note") || "";
      }
      buttons.forEach(function (b) {
        b.addEventListener("click", function () { show(b); if (K.onView && wrap) K.onView(wrap.id, b.getAttribute("data-view")); });
      });
      var first = box.querySelector('button[aria-pressed="true"]') || buttons[0];
      if (first) { show(first, true); box.setAttribute("data-default", first.getAttribute("data-view")); }
      if (wrap && wrap.id) K.views[wrap.id] = function (v) {
        var b = box.querySelector('button[data-view="' + v + '"]');
        if (b) show(b, true);
        return !!b;
      };
      box.hidden = false;
    });
  }
  function initSteps() {
    document.querySelectorAll(".scrolly[data-story]").forEach(function (sec) {
      var ch = charts[sec.getAttribute("data-story")];
      var steps = sec.querySelectorAll(".step");
      if (!ch) return;
      if (!("IntersectionObserver" in window)) { steps.forEach(function (s) { s.classList.add("is-active"); }); return; }
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          steps.forEach(function (s) { s.classList.toggle("is-active", s === e.target); });
          ch.set(e.target.getAttribute("data-step"));
        });
      }, { rootMargin: window.innerWidth < 760 ? "-55% 0px -30% 0px" : "-45% 0px -45% 0px" });
      steps.forEach(function (s) { io.observe(s); });
    });
  }

  /* ------------------------------------------------------------------ tabs for "Explore it yourself" */
  // Hidden panels keep their width (see .tabpanel in site.css), so the charts in them are drawn at the right size.
  // The URL hash (#explorer/<tab>/...) is owned by site/router.js: it calls KINA.showTab and listens via KINA.onTab.
  function initTabs() {
    var nav = document.querySelector(".tabs");
    if (!nav) return;
    var buttons = nav.querySelectorAll("button[data-tab]");
    function show(id) {
      var ok = false;
      buttons.forEach(function (b) { var on = b.getAttribute("data-tab") === id; ok = ok || on; b.setAttribute("aria-selected", on); });
      if (!ok) return false;
      document.querySelectorAll(".tabpanel").forEach(function (p) { p.classList.toggle("on", p.id === id); });
      return true;
    }
    buttons.forEach(function (b) {
      b.addEventListener("click", function () { var id = b.getAttribute("data-tab"); show(id); if (K.onTab) K.onTab(id); });
    });
    K.showTab = show;
    show(buttons[0].getAttribute("data-tab"));
  }

  /* ------------------------------------------------------------------ save any chart as an image */
  var PROPS = ["fill", "fill-opacity", "stroke", "stroke-width", "stroke-opacity", "stroke-dasharray", "stroke-linejoin", "stroke-linecap",
    "opacity", "font-size", "font-weight", "font-style", "font-family", "paint-order", "text-anchor", "dominant-baseline", "visibility", "display"];
  function inline(src, dst) {
    var cs = getComputedStyle(src), s = "";
    PROPS.forEach(function (p) { var v = cs.getPropertyValue(p); if (v) s += p + ":" + v + ";"; });
    dst.setAttribute("style", s);
    for (var i = 0; i < src.children.length; i++) inline(src.children[i], dst.children[i]);
  }
  function exportSvg(fig) {
    var live = fig.querySelector("svg");
    if (!live) return null;
    var v0 = live.viewBox.baseVal, bb = live.getBBox();
    var card = fig.closest(".fig-card");
    if (card && card.classList.contains("ann-off") && live.getAttribute("data-h0")) { // annotations off: drop the key's extra height
      v0 = { x: v0.x, y: v0.y, width: v0.width, height: +live.getAttribute("data-h0") };
      var keyG = live.querySelector(".ann-layer");
      if (keyG) { var disp = keyG.style.display; keyG.style.display = "none"; bb = live.getBBox(); keyG.style.display = disp; }
    }
    // Some labels hang outside the viewBox on the page; widen the image to include them.
    var x0 = Math.min(v0.x, bb.x), y0 = Math.min(v0.y, bb.y);
    var vb = { x: x0, y: y0, width: Math.max(v0.x + v0.width, bb.x + bb.width) - x0, height: Math.max(v0.y + v0.height, bb.y + bb.height) - y0 };
    var w = vb.width, h = vb.height;
    var clone = live.cloneNode(true);
    inline(live, clone);
    clone.querySelectorAll(".more").forEach(function (m) { m.remove(); }); // the "▸ open" hints mean nothing in a picture
    var section = fig.closest(".fig") || fig.closest("section, .scrolly");
    var head = section && (section.querySelector(".fig-title") || section.querySelector("h2"));
    var title = head ? head.textContent.replace(/\s+/g, " ").trim() : "";
    var view = section && section.querySelector('.views button[aria-pressed="true"]');
    if (view && view !== section.querySelector(".views button")) title += " (" + view.textContent.trim() + ")";
    var sfx = section && section.getAttribute("data-export-suffix"); // explorer cards: the chosen view, scope and filters
    if (sfx) title += " (" + sfx + ")";
    var src = section && section.querySelector(".source") ? section.querySelector(".source").textContent.split(/ Download| Data:| Summary data| Grants data| Debt stock data/)[0].replace(/\s+/g, " ").trim() : "";
    var crumbs = fig.querySelector(".crumbs button[aria-current='true']");
    if (crumbs && crumbs.textContent && crumbs.textContent.trim() !== "All") title += (title ? ": " : "") + crumbs.textContent.trim();
    var top = title ? 44 : 10, bottom = 46, pad = 16;
    var ns = "http://www.w3.org/2000/svg";
    var out = document.createElementNS(ns, "svg");
    out.setAttribute("xmlns", ns);
    out.setAttribute("width", w + 2 * pad); out.setAttribute("height", h + top + bottom);
    out.setAttribute("viewBox", [vb.x - pad, vb.y - top, w + 2 * pad, h + top + bottom].join(" "));
    var font = "font-family:Inter,'Segoe UI',system-ui,Arial,sans-serif;";
    var bg = document.createElementNS(ns, "rect");
    bg.setAttribute("x", vb.x - pad); bg.setAttribute("y", vb.y - top); bg.setAttribute("width", w + 2 * pad); bg.setAttribute("height", h + top + bottom); bg.setAttribute("fill", "#fff");
    out.appendChild(bg);
    if (title) {
      var t = document.createElementNS(ns, "text");
      t.setAttribute("x", vb.x); t.setAttribute("y", vb.y - top + 26); t.setAttribute("style", font + "font-size:18px;font-weight:700;fill:#191919");
      t.textContent = title; out.appendChild(t);
    }
    while (clone.firstChild) out.appendChild(clone.firstChild);
    var CS = window.CHECKS || window.CHECKS_SUMMARY;
    var nChecks = CS ? CS.total : "";
    var unitEl = card && card.querySelector(".fc-unit:not([hidden])");
    if (unitEl) src = unitEl.textContent.replace(/\s+/g, " ").trim() + ". " + src;
    var lines = [src, "Data: PNG Treasury Budget tables · github.com/n30dyn4m1c/png-budget2027-dataviz · AI-assisted extraction, " + nChecks + " checks · CC BY 4.0"];
    lines.forEach(function (l, i) {
      if (!l) return;
      var s = document.createElementNS(ns, "text");
      s.setAttribute("x", vb.x); s.setAttribute("y", vb.y + h + 18 + i * 15); s.setAttribute("style", font + "font-size:10.5px;fill:#5c5c5c");
      s.textContent = l.length > 160 ? l.slice(0, 157) + "…" : l; out.appendChild(s);
    });
    return { svg: new XMLSerializer().serializeToString(out), w: w + 2 * pad, h: h + top + bottom };
  }
  function slug(fig) {
    var s = fig.closest(".fig") || fig.closest("section, .scrolly");
    return "png-budget-2027-" + ((s && s.id) || fig.id || "chart");
  }
  function download(href, name) {
    var a = document.createElement("a"); a.href = href; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  }
  function savePng(fig) {
    var x = exportSvg(fig);
    if (!x) return;
    var img = new Image(), scale = 2;
    img.onload = function () {
      var c = document.createElement("canvas"); c.width = x.w * scale; c.height = x.h * scale;
      var ctx = c.getContext("2d"); ctx.scale(scale, scale); ctx.drawImage(img, 0, 0);
      c.toBlob(function (b) { var u = URL.createObjectURL(b); download(u, slug(fig) + ".png"); setTimeout(function () { URL.revokeObjectURL(u); }, 2000); });
    };
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(x.svg);
  }
  function saveSvg(fig) {
    var x = exportSvg(fig);
    if (!x) return;
    var u = URL.createObjectURL(new Blob([x.svg], { type: "image/svg+xml" }));
    download(u, slug(fig) + ".svg");
    setTimeout(function () { URL.revokeObjectURL(u); }, 2000);
  }
  K.saveFigure = function (fig, f) { (f === "png" ? savePng : saveSvg)(fig); };
  function initSave() {
    document.querySelectorAll("figure.chart").forEach(function (fig) {
      if (fig.classList.contains("nosave")) return;
      var bar = document.createElement("div");
      bar.className = "save";
      bar.innerHTML = '<span>Save image:</span> <button type="button" data-f="png">PNG</button> <button type="button" data-f="svg">SVG</button>';
      bar.addEventListener("click", function (e) {
        var b = e.target.closest("button");
        if (!b) return;
        if (!fig.querySelector("svg")) return;
        (b.getAttribute("data-f") === "png" ? savePng : saveSvg)(fig);
      });
      fig.parentNode.insertBefore(bar, fig.nextSibling); // outside the figure: some charts clear their figure on redraw
    });
  }

  /* ------------------------------------------------------------------ boot */
  [plan, person, capital].forEach(function (c) { if (c) c.draw(); });
  initSteps();
  initViews();
  initTabs();
  initSave();
  if (KU) KU.onChange(function () { [plan, person, capital].forEach(function (c) { if (c) c.draw(); }); });
  var lastW = window.innerWidth, timer;
  window.addEventListener("resize", function () {
    if (window.innerWidth === lastW) return;
    lastW = window.innerWidth;
    clearTimeout(timer);
    timer = setTimeout(function () { [plan, person, capital].forEach(function (c) { if (c) c.draw(); }); }, 150);
  });
})();
