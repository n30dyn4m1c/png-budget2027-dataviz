/* Following the kina: the story layer.
   - a "guess first" opener
   - three scrollytelling charts (the 13-year plan, spending per person, the capital budget)
     whose state changes as each step scrolls into view
   - tabs for the "Explore it yourself" section
   - a "Save image" button on every chart (PNG at 2x, or SVG), for the blog posts
   Plain D3, no build step. Data come from site/data.js (window.BUDGET). */
(function () {
  "use strict";
  if (!window.d3 || !window.BUDGET) return;
  var B = window.BUDGET;
  var C = {
    resource: "#f47230", blue: "#257de0", red: "#ec4647", aqua: "#00b894", violet: "#6a4ce2",
    yellow: "#f2a600", green: "#008a17", grey: "#9a9a9a", light: "#d9d9d9", ink: "#191919", ink2: "#5c5c5c"
  };
  var POP = 10185363;
  var f0 = d3.format(",.0f"), f1 = d3.format(",.1f");
  function bn(v) { return (v < 0 ? "−" : "") + "K" + f1(Math.round(Math.abs(v) / 100) / 10) + "bn"; }
  function tip(evt, html) { if (window.KINA) window.KINA.showTip(evt, html); }
  function untip() { if (window.KINA) window.KINA.hideTip(); }
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var DUR = reduce ? 0 : 650;
  function W(el) { return Math.max(300, el.clientWidth || 700); }

  /* ------------------------------------------------------------------ 0. Guess first */
  function guess() {
    var el = document.getElementById("guess");
    if (!el) return;
    var interest = 4003.0, health = 3434.9, total = 33123.2; // Vol 1 Table 7 (interest, total); Table 22 (health)
    var actual = 100 * interest / total, healthPer = 100 * health / total;
    var input = el.querySelector("input"), out = el.querySelector("output"), btn = el.querySelector("button");
    var res = el.querySelector(".guess-result"), chart = el.querySelector(".guess-chart");
    input.addEventListener("input", function () { out.textContent = "K" + input.value; });
    btn.addEventListener("click", function () {
      var g = +input.value;
      btn.disabled = true; input.disabled = true;
      var rows = [
        { label: "Your guess", v: g, color: C.ink2 },
        { label: "Interest on debt", v: actual, color: C.red },
        { label: "Health, for comparison", v: healthPer, color: C.yellow }
      ];
      var w = W(chart), lw = Math.min(170, w * 0.38), h = rows.length * 44 + 10;
      var x = d3.scaleLinear().domain([0, Math.max(20, g)]).range([0, w - lw - 60]);
      var svg = d3.select(chart).append("svg").attr("viewBox", [0, 0, w, h]).attr("role", "img")
        .attr("aria-label", "Your guess K" + g + " against the actual K" + f1(actual) + " of every K100 spent going on interest");
      var row = svg.selectAll("g").data(rows).join("g").attr("transform", function (d, i) { return "translate(0," + (i * 44 + 8) + ")"; });
      row.append("text").attr("x", lw - 10).attr("y", 15).attr("text-anchor", "end").attr("class", "lab").text(function (d) { return d.label; });
      row.append("rect").attr("x", lw).attr("height", 22).attr("rx", 2).attr("fill", function (d) { return d.color; }).attr("width", 0)
        .transition().duration(DUR).delay(function (d, i) { return i * 250; }).attr("width", function (d) { return Math.max(2, x(d.v)); });
      row.append("text").attr("class", "val").attr("y", 16).attr("x", function (d) { return lw + Math.max(2, x(d.v)) + 6; })
        .style("opacity", 0).text(function (d) { return "K" + (d.label === "Your guess" ? f0(d.v) : f1(d.v)); })
        .transition().delay(function (d, i) { return DUR + i * 250; }).style("opacity", 1);
      var diff = g - actual;
      res.innerHTML = "<strong>About K12 of every K100</strong> goes on interest on the government's debt. That is more than health gets (about K10). " +
        (Math.abs(diff) < 2 ? "You were close." : diff < 0 ? "Most people guess lower." : "That is less than you guessed.") +
        " Scroll on to see where the rest goes.";
      res.hidden = false;
    });
  }

  /* ------------------------------------------------------------------ 1. The 13-year plan, a year apart */
  var plan = (function () {
    var el = document.getElementById("plan-story");
    if (!el) return null;
    var rows = B.plans;
    function series(budget, key) {
      return rows.filter(function (r) { return r.budget === budget && r[key] != null; })
        .map(function (r) { return { x: r.year, y: r[key] }; }).sort(function (a, b) { return a.x - b.x; });
    }
    var S = {
      mpt27: { label: "Mining and petroleum tax", sub: "this year's plan", color: C.resource, data: series(2027, "mpt") },
      oth27: { label: "All other tax", sub: "this year's plan", color: C.blue, data: series(2027, "tax_excl_mpt") },
      mpt26: { label: "Mining and petroleum tax", sub: "last year's plan", color: C.resource, dash: true, data: series(2026, "mpt") },
      oth26: { label: "All other tax", sub: "last year's plan", color: C.blue, dash: true, data: series(2026, "tax_excl_mpt") },
      debt27: { label: "Debt", sub: "this year's plan", color: C.red, data: series(2027, "debt") },
      debt26: { label: "Debt", sub: "last year's plan", color: C.red, dash: true, data: series(2026, "debt") }
    };
    var STATES = {
      tax: { show: ["oth27", "mpt27"], y: [0, 45000] },
      mpt: { show: ["oth27", "mpt27", "mpt26"], focus: ["mpt27", "mpt26"], y: [0, 45000], mark: 2027 },
      other: { show: ["oth27", "mpt27", "mpt26", "oth26"], focus: ["oth27", "oth26"], y: [0, 45000], mark: 2034 },
      debt: { show: ["debt27", "debt26"], y: [-5000, 75000], mark: 2034 },
      end: { show: ["debt27", "debt26"], y: [-5000, 75000] }
    };
    var state = "tax", svg, g = {};
    function draw() {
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
            if (p) html += '<span class="tiprow"><i style="background:' + S[k].color + '"></i>' + S[k].label + ", " + S[k].sub + ": " + bn(p.y) + "</span>";
          });
          tip(evt, html);
        }).on("pointerleave", untip);
      set(state, true);
    }
    function set(s, instant) {
      state = s;
      if (!svg) return;
      var st = STATES[s], d = instant ? 0 : DUR;
      g.y.domain(st.y);
      g.yaxis.transition().duration(d).call(d3.axisLeft(g.y).ticks(5).tickSize(-(g.w - g.m.l - g.m.r)).tickFormat(function (v) { return v === 0 ? "K0" : bn(v).replace(".0bn", "bn"); }))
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
      var ends = keys.map(function (k) { var last = S[k].data[S[k].data.length - 1]; return { k: k, y: g.y(last.y), v: last.y }; })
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
          t.select(".val").attr("fill", S[e.k].color).text(bn(e.v));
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
            .attr("y", function (q) { return g.y(q.p.y) + (S[q.k].dash ? 16 : -8); }).text(function (q) { return bn(q.p.y); })
            .style("opacity", 0).transition().delay(d).duration(200).style("opacity", 1);
        }
      }
    }
    return { draw: draw, set: set };
  })();

  /* ------------------------------------------------------------------ 2. Spending per person */
  var person = (function () {
    var el = document.getElementById("person-story");
    if (!el) return null;
    var rows = B.perPerson.map(function (r) {
      return { label: r.category.replace("Cross-cutting (central pool)", "Cross-cutting pool").replace("GST and betting tax passed to provinces", "GST to provinces")
        .replace("Community and culture", "Community, culture")
        .replace("Agencies spending fees they keep", "Agency fees"), v: r.kina_m * 1e6 / POP };
    }).sort(function (a, b) { return b.v - a.v; });
    var total = d3.sum(rows, function (r) { return r.v; });
    var HL = { "edu-health": ["Education", "Health"], interest: ["Interest on debt", "Health"] };
    var COL = { "Education": C.blue, "Health": C.yellow, "Interest on debt": C.red };
    var state = "total", svg, g = {};
    function draw() {
      el.innerHTML = "";
      var w = W(el), narrow = w < 560, rh = narrow ? 21 : 27, h = rows.length * rh + 20;
      var lw = narrow ? 128 : 170;
      g.lw = lw;
      svg = d3.select(el).append("svg").attr("viewBox", [0, 0, w, h]).attr("role", "img")
        .attr("aria-label", "2027 Budget per person by area, kina per person");
      g.x = d3.scaleLinear().domain([0, d3.max(rows, function (r) { return r.v; })]).range([0, w - lw - 60]);
      g.total = svg.append("g").attr("class", "bigtotal");
      g.total.append("text").attr("class", "big").attr("x", w / 2).attr("y", h / 2 - 6).attr("text-anchor", "middle").text("K" + f0(total));
      g.total.append("text").attr("class", "lab").attr("x", w / 2).attr("y", h / 2 + 22).attr("text-anchor", "middle").text("for every person in Papua New Guinea");
      g.rows = svg.append("g").selectAll("g").data(rows).join("g").attr("transform", function (d, i) { return "translate(0," + (i * rh + 6) + ")"; })
        .on("pointermove", function (evt, d) { tip(evt, "<b>" + d.label + "</b>K" + f0(d.v) + " a person"); }).on("pointerleave", untip);
      g.rows.append("text").attr("class", "lab").attr("x", lw - 8).attr("y", rh * 0.5).attr("dy", "0.32em").attr("text-anchor", "end").text(function (d) { return d.label; });
      g.rows.append("rect").attr("x", lw).attr("y", 3).attr("height", rh - 8).attr("rx", 2);
      g.rows.append("text").attr("class", "val").attr("y", rh * 0.5).attr("dy", "0.32em").text(function (d) { return "K" + f0(d.v); });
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
    var data = years.map(function (y) {
      var x0 = 0, rows = B.capital.filter(function (r) { return r.budget === y; });
      var tot = d3.sum(rows, function (r) { return r.value_kina_m; });
      return { year: y, total: tot, parts: cats.map(function (c) {
        var r = rows.find(function (q) { return q.category === c.key; }) || { value_kina_m: 0, share: 0 };
        var p = { cat: c, v: r.value_kina_m, share: r.value_kina_m / tot, x0: x0 };
        x0 += r.value_kina_m; return p;
      }) };
    });
    var state = "total", svg, g = {};
    function draw() {
      el.innerHTML = "";
      var w = W(el), narrow = w < 560, bh = narrow ? 54 : 74, h = 2 * bh + 130;
      var lw = narrow ? 52 : 120;
      svg = d3.select(el).append("svg").attr("viewBox", [0, 0, w, h]).attr("role", "img")
        .attr("aria-label", "What the Public Investment Program pays for, 2026 and 2027 Budgets");
      g.x = d3.scaleLinear().domain([0, d3.max(data, function (d) { return d.total; })]).range([lw, w - 10]);
      g.bars = svg.selectAll("g.yr").data(data).join("g").attr("class", "yr").attr("transform", function (d, i) { return "translate(0," + (30 + i * (bh + 50)) + ")"; });
      g.bars.append("text").attr("class", "lab yrlab").attr("x", lw - 10).attr("y", bh / 2).attr("dy", "0.32em").attr("text-anchor", "end")
        .text(function (d) { return narrow ? d.year : d.year + " Budget"; });
      g.bars.append("text").attr("class", "lab").attr("x", lw).attr("y", -8).text(function (d) { return bn(d.total) + " in all"; });
      g.seg = g.bars.selectAll("g.seg").data(function (d) { return d.parts; }).join("g").attr("class", "seg")
        .on("pointermove", function (evt, p) { tip(evt, "<b>" + p.cat.key + "</b>" + bn(p.v) + " · " + d3.format(".0%")(p.share)); }).on("pointerleave", untip);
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
    }
    return { draw: draw, set: set };
  })();

  /* ------------------------------------------------------------------ scrolly engine for the story charts */
  var charts = { plan: plan, person: person, capital: capital };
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
  function initTabs() {
    var nav = document.querySelector(".tabs");
    if (!nav) return;
    var buttons = nav.querySelectorAll("button[data-tab]");
    function show(id, scroll) {
      buttons.forEach(function (b) { b.setAttribute("aria-selected", b.getAttribute("data-tab") === id); });
      document.querySelectorAll(".tabpanel").forEach(function (p) { p.classList.toggle("on", p.id === id); });
      if (scroll) document.getElementById("explore").scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
    }
    buttons.forEach(function (b) { b.addEventListener("click", function () { show(b.getAttribute("data-tab")); history.replaceState(null, "", "#" + b.getAttribute("data-tab")); }); });
    function fromHash() {
      var t = location.hash && document.getElementById(location.hash.slice(1));
      if (!t) return;
      var panel = t.closest(".tabpanel");
      if (panel) { show(panel.id); if (t !== panel) setTimeout(function () { t.scrollIntoView(); }, 50); else show(panel.id, true); }
    }
    window.addEventListener("hashchange", fromHash);
    document.querySelectorAll("a[data-open]").forEach(function (a) {
      a.addEventListener("click", function (e) { e.preventDefault(); show(a.getAttribute("data-open"), true); });
    });
    show(buttons[0].getAttribute("data-tab"));
    fromHash();
  }

  /* ------------------------------------------------------------------ save any chart as an image */
  var PROPS = ["fill", "fill-opacity", "stroke", "stroke-width", "stroke-opacity", "stroke-dasharray", "stroke-linejoin", "stroke-linecap",
    "opacity", "font-size", "font-weight", "font-family", "paint-order", "text-anchor", "dominant-baseline", "visibility", "display"];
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
    // Some labels hang outside the viewBox on the page; widen the image to include them.
    var x0 = Math.min(v0.x, bb.x), y0 = Math.min(v0.y, bb.y);
    var vb = { x: x0, y: y0, width: Math.max(v0.x + v0.width, bb.x + bb.width) - x0, height: Math.max(v0.y + v0.height, bb.y + bb.height) - y0 };
    var w = vb.width, h = vb.height;
    var clone = live.cloneNode(true);
    inline(live, clone);
    clone.querySelectorAll(".more").forEach(function (m) { m.remove(); }); // the "▸ open" hints mean nothing in a picture
    var section = fig.closest("section, .scrolly");
    var title = section && section.querySelector("h2") ? section.querySelector("h2").textContent.trim() : "";
    var src = section && section.querySelector(".source") ? section.querySelector(".source").textContent.split(/ Download| Summary data| Grants data| Debt stock data/)[0].trim() : "";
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
    var lines = [src, "Analysis by the author with Claude (Anthropic) · github.com/n30dyn4m1c/png-budget2027-dataviz · CC BY 4.0"];
    lines.forEach(function (l, i) {
      if (!l) return;
      var s = document.createElementNS(ns, "text");
      s.setAttribute("x", vb.x); s.setAttribute("y", vb.y + h + 18 + i * 15); s.setAttribute("style", font + "font-size:10.5px;fill:#5c5c5c");
      s.textContent = l.length > 160 ? l.slice(0, 157) + "…" : l; out.appendChild(s);
    });
    return { svg: new XMLSerializer().serializeToString(out), w: w + 2 * pad, h: h + top + bottom };
  }
  function slug(fig) {
    var s = fig.closest("section, .scrolly");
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
  guess();
  [plan, person, capital].forEach(function (c) { if (c) c.draw(); });
  initSteps();
  initTabs();
  initSave();
  var lastW = window.innerWidth, timer;
  window.addEventListener("resize", function () {
    if (window.innerWidth === lastW) return;
    lastW = window.innerWidth;
    clearTimeout(timer);
    timer = setTimeout(function () { [plan, person, capital].forEach(function (c) { if (c) c.draw(); }); }, 150);
  });
})();
