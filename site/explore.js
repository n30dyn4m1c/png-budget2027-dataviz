/* Following the kina: the explorer chapters (every table, searchable and sortable).
   Plain D3, no build step. Data come from site/explore-data.js (window.EXPLORE), which
   scripts/build_site_data.py writes from the reconciled CSVs in data/source/.
   Without JavaScript each chapter shows its caption and a link to the CSV.
   Lazy loading (edition 2027.3): the chart kit below is defined at once, because the paper's
   figures (site/paper.js) use it. The chapters need explore-data.js (about 420 KB), which is
   loaded only when a reader opens Explorer mode: KINA.whenData("explore", ...) at the end. */
(function () {
  "use strict";
  if (!window.d3) return;

  var E; // window.EXPLORE, set when the bundle arrives
  var C = {
    resource: "#e0601f", blue: "#257de0", red: "#ec4647", aqua: "#009e7f", violet: "#6a4ce2",
    yellow: "#b7791f", green: "#008a17", grey: "#8a8a8a", ink: "#191919", ink2: "#5c5c5c", rule: "#e6e6e6"
  };
  var tip = document.getElementById("tooltip");
  var f1 = d3.format(",.1f"), f0 = d3.format(",.0f"), fp = d3.format("+.0%");

  function km(v) { return v == null ? "–" : "K" + f1(v) + "m"; }
  function kshort(v) {
    if (v == null) return "–";
    if (v === 0) return "K0";
    var a = Math.abs(v), s = v < 0 ? "−" : "";
    if (a >= 1000) return s + "K" + d3.format(",.1f")(a / 1000) + "bn";
    if (a >= 10) return s + "K" + f0(a) + "m";
    return s + "K" + d3.format(",.1f")(a) + "m";
  }
  function signed(v) { return v == null ? "–" : (v > 0 ? "+" : v < 0 ? "−" : "") + "K" + f1(Math.abs(v)) + "m"; }
  function pctChange(a, b) {
    if (a == null || b == null || !b) return "";
    var r = a / b - 1;
    if (!isFinite(r)) return "";
    return Math.abs(r) < 0.005 ? "0%" : fp(r).replace("-", "−");
  }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  function showTip(evt, html) {
    tip.innerHTML = html;
    tip.hidden = false;
    var x = evt.clientX + 14, y = evt.clientY + 14, r = tip.getBoundingClientRect();
    if (x + r.width > window.innerWidth - 8) x = evt.clientX - r.width - 14;
    if (y + r.height > window.innerHeight - 8) y = evt.clientY - r.height - 14;
    tip.style.left = x + "px"; tip.style.top = y + "px";
  }
  function hideTip() { tip.hidden = true; }

  function host(id) {
    var el = document.getElementById(id);
    if (!el) return null;
    el.innerHTML = "";
    el.classList.add("live");
    return el;
  }

  // Redraw on width change only (mobile browsers fire resize on scroll).
  var redraws = [], lastW = window.innerWidth;
  window.addEventListener("resize", function () {
    if (window.innerWidth === lastW) return;
    lastW = window.innerWidth;
    clearTimeout(window.__exploreT);
    window.__exploreT = setTimeout(function () { redraws.forEach(function (f) { f(); }); }, 150);
  });

  function legend(el, items) {
    var ul = d3.select(el).append("ul").attr("class", "legend");
    items.forEach(function (it) {
      var li = ul.append("li");
      li.append("span").attr("class", "sw" + (it.dash ? " dash" : "")).style("background", it.dash ? null : it.color)
        .style("border-color", it.color);
      li.append("span").text(it.label);
    });
  }

  function select(el, label, options, value, onChange) {
    var wrap = d3.select(el).append("label").attr("class", "ctl");
    wrap.append("span").text(label);
    var s = wrap.append("select");
    options.forEach(function (o) {
      if (o.group) {
        var g = s.append("optgroup").attr("label", o.group);
        o.items.forEach(function (it) { g.append("option").attr("value", it.value).text(it.label); });
      } else s.append("option").attr("value", o.value).text(o.label);
    });
    s.property("value", value);
    s.on("change", function () { onChange(this.value); });
    return s;
  }

  function toggle(el, options, value, onChange) {
    var g = d3.select(el).append("div").attr("class", "seg").attr("role", "group");
    options.forEach(function (o) {
      g.append("button").attr("type", "button").attr("aria-pressed", o.value === value).text(o.label)
        .on("click", function () {
          g.selectAll("button").attr("aria-pressed", false);
          d3.select(this).attr("aria-pressed", true);
          onChange(o.value);
        });
    });
  }

  /* ------------------------------------------------------------------ line chart */
  function lineChart(el, series, opt) {
    opt = opt || {};
    var W = el.clientWidth || 640, narrow = W < 560;
    var m = { t: 18, r: narrow ? 64 : 120, b: 28, l: narrow ? 46 : 60 };
    var H = opt.height || (narrow ? 260 : 320);
    var all = [];
    series.forEach(function (s) { s.values.forEach(function (v) { all.push(v); }); });
    var x = d3.scaleLinear().domain(opt.xDomain || d3.extent(all, function (d) { return d.x; })).range([m.l, W - m.r]);
    var ext = d3.extent(all, function (d) { return d.y; });
    var lo = Math.min(0, ext[0]), hi = Math.max(0, ext[1]);
    var y = d3.scaleLinear().domain([lo, hi]).nice().range([H - m.b, m.t]);
    var svg = d3.select(el).append("svg").attr("viewBox", [0, 0, W, H]).attr("role", "img")
      .attr("aria-label", opt.aria || "Line chart");
    var yfmt = opt.yFormat || kshort;
    svg.append("g").attr("class", "grid").selectAll("line").data(y.ticks(5)).join("line")
      .attr("x1", m.l).attr("x2", W - m.r).attr("y1", y).attr("y2", y);
    svg.append("g").attr("class", "axis").selectAll("text").data(y.ticks(5)).join("text")
      .attr("x", m.l - 6).attr("y", y).attr("dy", "0.32em").attr("text-anchor", "end").text(yfmt);
    var xt = x.ticks(narrow ? 5 : 9).filter(Number.isInteger);
    svg.append("g").attr("class", "axis").selectAll("text").data(xt).join("text")
      .attr("x", x).attr("y", H - m.b + 18).attr("text-anchor", "middle").text(String);
    if (lo < 0) svg.append("line").attr("class", "zero").attr("x1", m.l).attr("x2", W - m.r).attr("y1", y(0)).attr("y2", y(0));
    if (opt.markX != null) {
      svg.append("rect").attr("class", "future").attr("x", x(opt.markX)).attr("y", m.t)
        .attr("width", Math.max(0, W - m.r - x(opt.markX))).attr("height", H - m.b - m.t);
      svg.append("text").attr("class", "axis note").attr("x", x(opt.markX) + 4).attr("y", m.t + 10).text(opt.markLabel || "plan");
    }
    var line = d3.line().defined(function (d) { return d.y != null; }).x(function (d) { return x(d.x); }).y(function (d) { return y(d.y); });
    series.forEach(function (s) {
      svg.append("path").attr("d", line(s.values)).attr("fill", "none").attr("stroke", s.color)
        .attr("stroke-width", s.width || 2.25).attr("stroke-dasharray", s.dash ? "5 4" : null);
    });
    // End labels, nudged apart so they never overlap.
    var ends = series.map(function (s) {
      var last = s.values[s.values.length - 1];
      return { s: s, y: y(last.y), v: last };
    }).sort(function (a, b) { return a.y - b.y; });
    for (var i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 26) ends[i].y = ends[i - 1].y + 26;
    ends.forEach(function (e) {
      var t = svg.append("text").attr("class", "endlab").attr("x", W - m.r + 6).attr("y", e.y).attr("dy", "-0.1em")
        .attr("fill", e.s.color);
      t.append("tspan").attr("class", "val").text(yfmt(e.v.y));
      t.append("tspan").attr("x", W - m.r + 6).attr("dy", "1.15em").attr("class", "lab").text(e.s.short || e.s.name);
    });
    // Hover: one guide line and a tooltip with every series at that year.
    var xs = Array.from(new Set(all.map(function (d) { return d.x; }))).sort(d3.ascending);
    var guide = svg.append("line").attr("class", "guide").attr("y1", m.t).attr("y2", H - m.b).style("opacity", 0);
    svg.append("rect").attr("x", m.l).attr("y", m.t).attr("width", W - m.l - m.r).attr("height", H - m.t - m.b)
      .attr("fill", "transparent")
      .on("pointermove", function (evt) {
        var px = d3.pointer(evt)[0], xv = x.invert(px);
        var nearest = xs.reduce(function (a, b) { return Math.abs(b - xv) < Math.abs(a - xv) ? b : a; });
        guide.attr("x1", x(nearest)).attr("x2", x(nearest)).style("opacity", 1);
        var html = "<b>" + nearest + "</b>";
        series.forEach(function (s) {
          var p = s.values.find(function (d) { return d.x === nearest; });
          if (p && p.y != null) html += '<span class="tiprow"><i style="background:' + s.color + '"></i>' + esc(s.name) + ": " + yfmt(p.y) + "</span>";
        });
        showTip(evt, html);
      })
      .on("pointerleave", function () { guide.style("opacity", 0); hideTip(); });
    svg.scales = { x: x, y: y };
    // opt.ann: [{x: year, y: value, text, dx, dy}] in data units (site/figure-card.js draws them)
    if (opt.ann && window.KINA && window.KINA.annotate) {
      window.KINA.annotate(svg, opt.ann.filter(function (a) { return a && a.y != null; })
        .map(function (a) { return { x: x(a.x), y: y(a.y), dx: a.dx, dy: a.dy, text: a.text, wrap: a.wrap }; }));
    }
    return svg;
  }

  /* ------------------------------------------------------------------ stacked / grouped columns */
  function columns(el, cats, keys, opt) {
    // cats: [{label, values:{key:v}}], keys: [{key,label,color}]; negative values stack downwards.
    opt = opt || {};
    var W = el.clientWidth || 640, narrow = W < 560;
    var m = { t: 14, r: 12, b: opt.bottom || 34, l: narrow ? 50 : 62 };
    var H = opt.height || (narrow ? 280 : 340);
    var stacks = cats.map(function (c) {
      var pos = 0, neg = 0;
      return keys.map(function (k) {
        var v = c.values[k.key] || 0, y0, y1;
        if (v >= 0) { y0 = pos; y1 = pos + v; pos = y1; } else { y0 = neg; y1 = neg + v; neg = y1; }
        return { cat: c, key: k, v: v, y0: y0, y1: y1 };
      });
    });
    var lo = d3.min(stacks, function (s) { return d3.min(s, function (d) { return Math.min(d.y0, d.y1); }); });
    var hi = d3.max(stacks, function (s) { return d3.max(s, function (d) { return Math.max(d.y0, d.y1); }); });
    var y = d3.scaleLinear().domain([Math.min(0, lo), Math.max(0, hi)]).nice().range([H - m.b, m.t]);
    var x = d3.scaleBand().domain(cats.map(function (c) { return c.label; })).range([m.l, W - m.r]).padding(0.28);
    var svg = d3.select(el).append("svg").attr("viewBox", [0, 0, W, H]).attr("role", "img").attr("aria-label", opt.aria || "Column chart");
    svg.append("g").attr("class", "grid").selectAll("line").data(y.ticks(5)).join("line")
      .attr("x1", m.l).attr("x2", W - m.r).attr("y1", y).attr("y2", y);
    svg.append("g").attr("class", "axis").selectAll("text").data(y.ticks(5)).join("text")
      .attr("x", m.l - 6).attr("y", y).attr("dy", "0.32em").attr("text-anchor", "end").text(opt.yFormat || kshort);
    var xl = svg.append("g").attr("class", "axis").selectAll("text").data(cats).join("text")
      .attr("x", function (c) { return x(c.label) + x.bandwidth() / 2; }).attr("y", H - m.b + 16).attr("text-anchor", "middle");
    xl.each(function (c) {
      var parts = String(c.label).split("|");
      var t = d3.select(this);
      parts.forEach(function (p, i) { t.append("tspan").attr("x", x(c.label) + x.bandwidth() / 2).attr("dy", i ? "1.1em" : 0).text(p); });
    });
    svg.append("line").attr("class", "zero").attr("x1", m.l).attr("x2", W - m.r).attr("y1", y(0)).attr("y2", y(0));
    stacks.forEach(function (s) {
      svg.append("g").selectAll("rect").data(s.filter(function (d) { return d.v; })).join("rect")
        .attr("x", function (d) { return x(d.cat.label); }).attr("width", x.bandwidth())
        .attr("y", function (d) { return y(Math.max(d.y0, d.y1)); })
        .attr("height", function (d) { return Math.max(0.5, Math.abs(y(d.y0) - y(d.y1)) - 1); })
        .attr("fill", function (d) { return d.key.color; })
        .on("pointermove", function (evt, d) {
          var html = "<b>" + esc(String(d.cat.label).replace("|", " ")) + "</b>";
          keys.slice().reverse().forEach(function (k) {
            var v = d.cat.values[k.key];
            if (v) html += '<span class="tiprow' + (k === d.key ? " on" : "") + '"><i style="background:' + k.color + '"></i>' + esc(k.label) + ": " + (opt.fmt || km)(v) + "</span>";
          });
          if (opt.totalLabel) html += '<span class="tiprow">' + opt.totalLabel + ": " + (opt.fmt || km)(d3.sum(keys, function (k) { return d.cat.values[k.key] || 0; })) + "</span>";
          showTip(evt, html);
        })
        .on("pointerleave", hideTip);
    });
    if (opt.totals) {
      svg.append("g").attr("class", "coltot").selectAll("text").data(stacks).join("text")
        .attr("x", function (s) { return x(s[0].cat.label) + x.bandwidth() / 2; })
        .attr("y", function (s) { return y(d3.max(s, function (d) { return Math.max(d.y0, d.y1); })) - 5; })
        .attr("text-anchor", "middle")
        .text(function (s) { return narrow && cats.length > 6 ? "" : (opt.totFmt || kshort)(d3.sum(s, function (d) { return d.v; })); });
    }
    svg.scales = { x: x, y: y };
    // opt.ann: [{cat: index, key, text, dx, dy}]: a callout from the right edge of that segment
    if (opt.ann && window.KINA && window.KINA.annotate) {
      window.KINA.annotate(svg, opt.ann.map(function (a) {
        var seg = stacks[a.cat] && stacks[a.cat].filter(function (d) { return d.key.key === a.key; })[0];
        if (!seg) return null;
        return { x: x(seg.cat.label) + x.bandwidth(), y: y((seg.y0 + seg.y1) / 2), dx: a.dx, dy: a.dy, text: a.text, wrap: a.wrap };
      }));
    }
    return svg;
  }

  /* ------------------------------------------------------------------ horizontal bars (HTML) */
  function hbars(el, rows, opt) {
    opt = opt || {};
    var max = opt.max || d3.max(rows, function (r) { return Math.abs(r.value); }) || 1;
    var ol = d3.select(el).append("ol").attr("class", "hbars" + (opt.compact ? " compact" : ""));
    var li = ol.selectAll("li").data(rows).join("li").attr("class", function (r) { return r.cls || null; });
    li.append("span").attr("class", "hb-label").text(function (r) { return r.label; });
    var track = li.append("span").attr("class", "hb-track");
    track.append("span").attr("class", "hb-bar")
      .style("width", function (r) { return Math.max(0.3, 100 * Math.abs(r.value) / max) + "%"; })
      .style("background", function (r) { return r.color || C.blue; });
    track.append("span").attr("class", "hb-val").html(function (r) { return r.text || kshort(r.value); });
    if (opt.onHover) li.on("pointermove", function (evt, r) { showTip(evt, opt.onHover(r)); }).on("pointerleave", hideTip);
    if (opt.onClick) {
      li.classed("clickable", true).attr("tabindex", 0).attr("role", "button")
        .attr("aria-label", function (r) { return r.label + ", " + (r.text || kshort(r.value)).replace(/<[^>]+>/g, "") + ". Open profile"; })
        .on("click", function (evt, r) { hideTip(); opt.onClick(r); })
        .on("keydown", function (evt, r) { if (evt.key === "Enter" || evt.key === " ") { evt.preventDefault(); opt.onClick(r); } });
    }
    return ol;
  }


  /* ================================================================== time series */
  // 1. The 13-year plan, any line, both Budgets.
  function planExplorer() {
    var el = host("plan-explorer");
    if (!el) return;
    var lines = E.plan.lines;
    var byName = {};
    lines.forEach(function (l) { byName[l.name] = l; });
    var quick = ["Total Revenue", "Tax Revenue Minus MPT", "MPT", "Total Expenditure", "Interest Payment (Debt Service)",
      "Capital Investment Component", "BUDGET BALANCE (Deficit to Surplus)", "Debt (peak in 2026)", "Debt (peak in 2026): % of GDP (passed peak in 2023)",
      "Number of teachers"];
    var nice = function (n) {
      return n.replace("Debt (peak in 2026): % of GDP (passed peak in 2023)", "Debt as % of GDP").replace("Debt (peak in 2026)", "Debt")
        .replace("BUDGET BALANCE (Deficit to Surplus)", "Budget balance").replace(" (1)", "").replace("MPT", "mining and petroleum tax (MPT)")
        .replace("Tax Revenue Minus mining and petroleum tax (MPT)", "Tax other than mining and petroleum tax");
    };
    var cur = "Total Revenue";
    var ctl = d3.select(el).append("div").attr("class", "controls");
    var chips = ctl.append("div").attr("class", "chips");
    quick.forEach(function (q) {
      if (byName[q]) chips.append("button").attr("type", "button").attr("data-line", q).text(nice(q).replace(/^./, function (c) { return c.toUpperCase(); }))
        .on("click", function () { set(q); });
    });
    var sel = select(ctl.node(), "Any line of Table 1", lines.map(function (l) { return { value: l.name, label: nice(l.name) }; }), cur, set);
    var chart = d3.select(el).append("div").attr("class", "chartbox").node();
    var note = d3.select(el).append("p").attr("class", "hint");
    function draw() {
      chart.innerHTML = "";
      var l = byName[cur], unit = l.unit;
      var fmt = unit === "percent" ? function (v) { return d3.format(".1f")(v) + "%"; } : unit === "count" ? f0 : kshort;
      var series = [];
      [["2026", "Last year's plan (2026 Budget)", C.grey, true], ["2027", "This year's plan (2027 Budget)", C.blue, false]].forEach(function (s) {
        var d = l.data[s[0]];
        if (!d) return;
        series.push({ name: s[1], short: s[0] === "2027" ? "2027 Budget" : "2026 Budget", color: s[2], dash: s[3],
          values: Object.keys(d).map(function (y) { return { x: +y, y: d[y] }; }).sort(function (a, b) { return a.x - b.x; }) });
      });
      lineChart(chart, series, { yFormat: fmt, xDomain: [2018, 2034], markX: 2026.5, markLabel: "2027 onwards: plan",
        aria: nice(cur) + ", 2018 to 2034, in the 2026 and 2027 Budgets" });
      chips.selectAll("button").attr("aria-pressed", function () { return this.getAttribute("data-line") === cur; });
      var d26 = l.data["2026"], d27 = l.data["2027"];
      var txt = "";
      if (d26 && d27 && d26["2034"] != null && d27["2034"] != null) {
        txt = "In 2034: " + fmt(d27["2034"]) + " in this year's plan, against " + fmt(d26["2034"]) + " in last year's.";
      } else if (!d26) txt = "This line is new in the 2027 Budget's table.";
      note.text(txt + " Years up to 2025 are outcomes; 2026 is the latest Budget estimate in each table.");
    }
    function set(v) { cur = v; sel.property("value", v); draw(); }
    // Router and search: #explorer/plan/<line-slug> shows that line (slug as KINA.slugify).
    if (window.KINA) window.KINA.planLine = function (key) {
      var sl = window.KINA.slugify || function (t) { return t; };
      var hit = lines.filter(function (l) { return l.name === key || sl(l.name) === key; })[0];
      if (hit) set(hit.name);
      return !!hit;
    };
    draw();
    redraws.push(draw);
  }


  // 3. Dividends by state-owned holding company.
  function dividends() {
    var el = host("dividends-chart");
    if (!el) return;
    var cols = [["y2024_actual", "2024|actual"], ["y2025_actual", "2025|actual"], ["y2026_budget", "2026|Budget"],
      ["y2026_supplementary", "2026|supp."], ["y2026_to_october", "2026 to|October"], ["y2027_budget", "2027|Budget"]];
    var keys = [{ key: "Kumul Petroleum Holdings (KPHL)", label: "Kumul Petroleum (KPHL)", color: C.resource },
      { key: "Kumul Mineral Holdings (KMHL)", label: "Kumul Mineral (KMHL)", color: C.yellow },
      { key: "Kumul Consolidated Holdings (KCHL) and other SOEs", label: "Kumul Consolidated (KCHL) and other", color: C.violet }];
    legend(el, keys);
    var box = d3.select(el).append("div").attr("class", "chartbox").node();
    function draw() {
      box.innerHTML = "";
      columns(box, cols.map(function (c) {
        var v = {};
        E.dividends.forEach(function (r) { v[r.entity] = r[c[0]]; });
        return { label: c[1], values: v };
      }), keys, { totals: true, totalLabel: "Total", bottom: 40, aria: "Dividends to the state by holding company, 2024 to 2027" });
    }
    draw();
    redraws.push(draw);
  }


  /* ------------------------------------------------------------------ flow diagram (any number of columns) */
  // links: [{source, target, value, color}], nodes coloured by opt.nodeColor(name). Labels show name and value.
  function flow(el, links, opt) {
    opt = opt || {};
    var W = el.clientWidth || 800, narrow = W < 560;
    var names = [];
    links.forEach(function (l) { [l.source, l.target].forEach(function (n) { if (names.indexOf(n) < 0) names.push(n); }); });
    // Count nodes per column to size the height.
    var g0 = d3.sankey().nodeId(function (d) { return d.name; }).nodeWidth(12).nodePadding(10).extent([[0, 0], [100, 100]])({
      nodes: names.map(function (n) { return { name: n }; }), links: links.map(function (l) { return Object.assign({}, l); })
    });
    var perCol = d3.rollup(g0.nodes, function (v) { return v.length; }, function (d) { return d.depth; });
    var ncol = d3.max(g0.nodes, function (d) { return d.depth; }) + 1;
    var maxN = d3.max(Array.from(perCol.values()));
    // On phones labels wrap onto several lines, so leave room for the tallest one.
    var maxLines = narrow ? d3.max(g0.nodes, function (d) { return KINA.wrap(d.name, 16).length + 1; }) : 2;
    var pad = narrow ? Math.max(22, maxLines * 12) : 16;
    var H = opt.height || Math.max(300, maxN * (pad + (narrow ? 6 : 14)) + (narrow ? 140 : 30));
    // Margins fit the longest label in the first and last columns (about 6.6px a character on desktop).
    var longest = function (depthTest) {
      return d3.max(g0.nodes.filter(depthTest), function (d) { return d.name.length + 7; }) || 10;
    };
    var cap = narrow ? 0.30 : 0.34;
    var lm = narrow ? W * 0.30 : Math.min(W * cap, longest(function (d) { return d.depth === 0; }) * 6.6 + 14);
    var rm = narrow ? W * 0.30 : Math.min(W * cap, longest(function (d) { return !d.sourceLinks.length; }) * 6.6 + 26);
    var graph = d3.sankey().nodeId(function (d) { return d.name; }).nodeWidth(12).nodePadding(pad)
      .nodeAlign(d3.sankeyJustify).nodeSort(opt.sort === false ? null : undefined)
      .extent([[lm, 10], [W - rm, H - 10]])({
        nodes: names.map(function (n) { return { name: n }; }), links: links.map(function (l) { return Object.assign({}, l); })
      });
    var svg = d3.select(el).append("svg").attr("viewBox", [0, 0, W, H]).attr("role", "img").attr("aria-label", opt.aria || "Flow diagram");
    svg.append("g").selectAll("path").data(graph.links).join("path").attr("class", "link")
      .attr("d", d3.sankeyLinkHorizontal()).attr("stroke", function (d) { return d.color || opt.nodeColor(d.target.name) || C.grey; })
      .attr("stroke-width", function (d) { return Math.max(1.2, d.width); })
      .on("pointermove", function (evt, d) { showTip(evt, "<b>" + esc(d.source.name) + " → " + esc(d.target.name) + "</b>" + km(d.value)); })
      .on("pointerleave", hideTip);
    var node = svg.append("g").selectAll("g").data(graph.nodes).join("g").attr("class", "node")
      .attr("transform", function (d) { return "translate(" + d.x0 + "," + d.y0 + ")"; });
    node.append("rect").attr("width", function (d) { return d.x1 - d.x0; }).attr("height", function (d) { return Math.max(1.5, d.y1 - d.y0); })
      .attr("fill", function (d) { return opt.nodeColor(d.name) || C.ink; });
    node.on("pointermove", function (evt, d) { showTip(evt, "<b>" + esc(d.name) + "</b>" + km(d.value)); }).on("pointerleave", hideTip);
    node.each(function (d) {
      var g = d3.select(this), h = Math.max(1.5, d.y1 - d.y0);
      var first = d.depth === 0, last = !d.sourceLinks.length;
      var anchor = first ? "end" : "start";
      var x = first ? -6 : 18;
      var lab = g.append("g").attr("transform", "translate(" + x + "," + h / 2 + ")");
      var maxChars = narrow ? 16 : (first || last ? 44 : 22);
      KINA.addLabel(lab, d.name, kshort(d.value), anchor, maxChars, !narrow && !(!first && !last) && d.name.length < maxChars + 6);
    });
    return svg;
  }

  // entityOf(node, path) -> { type, key } makes nodes open their profile (site/entity-drawer.js).
  function explorer(id, tree, colorOf, note, entityOf) {
    var el = host(id);
    if (!el || !window.KINA) return;
    var ex = new KINA.Explorer(el, tree, colorOf, note || function () { return ""; });
    if (entityOf) ex.entityOf = entityOf;
    ex.draw();
    redraws.push(function () { ex.draw(); });
  }

  function flowBox(id, build) {
    var el = host(id);
    if (!el) return;
    var box = d3.select(el).append("div").attr("class", "chartbox").node();
    var draw = function () { box.innerHTML = ""; build(box); };
    draw();
    redraws.push(draw);
  }

  function unique(name, used, extra) {
    var n = name;
    if (used[n]) n = name + " (" + extra + ")";
    var k = 2;
    while (used[n]) n = name + " (" + extra + " " + (k++) + ")";
    used[n] = true;
    return n;
  }

  /* ================================================================== chapters */

  // Tax breaks: from each tax, to the total given up, to the kind of break.
  function taxExpenditures() {
    var T = E.tax_expenditures;
    var heads = T.filter(function (r) { return r.breakdown === "Tax head" && r.category !== "Total revenue forgone"; });
    var types = T.filter(function (r) { return r.breakdown === "Type" && r.category !== "Total revenue forgone"; });
    var total = "Tax given up in 2025";
    var cap = function (s) { return s.replace(/^./, function (c) { return c.toUpperCase(); }); };
    var colors = { "Goods and services tax": C.blue, "Company income tax": C.violet, "Import duty": C.aqua, "Excise tax": C.yellow };
    flowBox("tax-exp-chart", function (box) {
      var links = heads.map(function (r) { return { source: cap(r.category), target: total, value: r.y2025, color: colors[r.category] }; })
        .concat(types.filter(function (r) { return r.y2025 > 0; }).map(function (r) { return { source: total, target: cap(r.category) + " ", value: r.y2025, color: C.grey }; }));
      flow(box, links, { nodeColor: function (n) { if (n === total) return C.ink; var k = Object.keys(colors).find(function (c) { return cap(c) === n || c === n; }); return k ? colors[k] : C.grey; },
        aria: "Tax breaks in 2025: by tax on the left, by kind of break on the right" });
    });
    // Every tax break, by tax.
    var used = {}, links = [];
    var taxName = { "GST": "Goods and services tax", "Company income tax": "Company income tax", "Excise tax": "Excise tax", "Import duty": "Import duty" };
    var taxEntity = {};
    E.tax_expenditure_items.forEach(function (r, i) {
      if (!(r.y2025 > 0)) return;
      var parent = taxName[r.tax], child = unique(cap(r.item), used, r.tax);
      taxEntity[child] = { type: "taxbreak", key: { x: i } };
      links.push({ parent: parent, child: child, label: cap(r.item), value_kina_m: r.y2025 });
    });
    Object.keys(taxName).forEach(function (k) {
      var v = d3.sum(links.filter(function (l) { return l.parent === taxName[k]; }), function (l) { return l.value_kina_m; });
      links.push({ parent: "Tax breaks 2025", child: taxName[k], value_kina_m: v });
    });
    explorer("tax-exp-items", { root: "Tax breaks 2025", rootLabel: "Tax given up, 2025", links: links },
      function (n, path) { return colors[(path[1] || "").toLowerCase()] || colors[path[1]] || C.blue; },
      function (f) { return f === "Tax breaks 2025" ? "Click a tax to see each tax break in it, then a tax break for its profile. Tax breaks worth less than K0.1m in 2025 are left out." : ""; },
      function (n) { return taxEntity[n] || null; });
  }

  // Partners: who gives, how, and into the development budget.
  function partners() {
    if (!window.BUDGET) return;
    var P = window.BUDGET.partners;
    flowBox("partners-flow", function (box) {
      var links = [];
      P.rows.forEach(function (r) {
        var name = r.partner.replace(" (ADB)", "").replace("Not assigned to a partner in Table 21", "Not assigned to a partner");
        // On phones, partners giving under K100m in all are grouped, so the diagram stays readable.
        if (box.clientWidth < 560 && (r.grants || 0) + (r.loans || 0) + (r.counterpart || 0) < 100) name = "Other partners";
        [["grants", "Grants"], ["loans", "Loans"], ["counterpart", "Government counterpart funds"]].forEach(function (k) {
          if (!(r[k[0]] > 0.05)) return;
          var same = links.find(function (l) { return l.source === name && l.target === k[1]; });
          if (same) same.value += r[k[0]]; else links.push({ source: name, target: k[1], value: r[k[0]] });
        });
      });
      ["Grants", "Loans", "Government counterpart funds"].forEach(function (k) {
        var v = d3.sum(links.filter(function (l) { return l.target === k; }), function (l) { return l.value; });
        links.push({ source: k, target: "Development budget", value: v });
      });
      var col = { "Grants": C.green, "Loans": C.yellow, "Government counterpart funds": C.grey, "Development budget": C.ink };
      links.forEach(function (l) { l.color = (l.target === "Development budget" ? col[l.source] : col[l.target]); });
      flow(box, links, { nodeColor: function (n) { return col[n] || C.ink2; }, aria: "Development partners' grants and loans flowing into the development budget" });
    });
  }

  // Spending by what it buys: type, then item.
  function economic() {
    var groups = {
      "Personnel Emoluments": ["Wages and salaries", C.violet], "Goods and Other Services": ["Goods and services", C.blue],
      "Current Transfers": ["Grants and transfers", C.yellow], "Interest Payments and Borrowing Related Charges": ["Interest", C.red],
      "CAPITAL EXPENDITURE": ["Capital spending", C.aqua]
    };
    var links = [], used = {};
    E.economic.forEach(function (r) {
      var g = groups[r.group];
      if (!g) return;
      if (r.total) { links.push({ parent: "Spending by type", child: g[0], value_kina_m: r.v[2] }); return; }
      if (r.v[2] > 0.05) links.push({ parent: g[0], child: unique(r.item, used, g[0]), value_kina_m: r.v[2] });
    });
    var colorOf = {};
    Object.keys(groups).forEach(function (k) { colorOf[groups[k][0]] = groups[k][1]; });
    explorer("economic-chart", { root: "Spending by type", rootLabel: "Spending, 2027 (excl. loan repayments)", links: links },
      function (n, path) { return colorOf[path[1]] || C.blue; },
      function (f) { return f === "Spending by type" ? "Click a type to see what is in it. Loan repayments (K21.8bn) are left out." : ""; });
  }

  // Capital projects: funding into sectors, then sector → agency → project.
  function projects() {
    flowBox("projects-funding", function (box) {
      var links = [];
      E.sector_funding.forEach(function (r) {
        [["gopng_capital", "Government"], ["grants", "Donor grants"], ["loans", "Loans"]].forEach(function (k) {
          if (r[k[0]] > 0) links.push({ source: k[1], target: r.sector, value: r[k[0]] });
        });
      });
      var col = { "Government": C.blue, "Donor grants": C.green, "Loans": C.yellow };
      links.forEach(function (l) { l.color = col[l.source]; });
      flow(box, links, { nodeColor: function (n) { return col[n] || C.ink; }, aria: "Who pays for the 2027 projects, by sector" });
    });
    var links = [], used = {}, agencyOf = {};
    var byAgency = d3.rollup(E.pip, function (v) { return d3.sum(v, function (p) { return p.v[0]; }); }, function (p) { return p.sector; }, function (p) { return p.agency; });
    byAgency.forEach(function (agencies, sector) {
      links.push({ parent: "Projects 2027", child: sector, value_kina_m: d3.sum(Array.from(agencies.values())) });
      agencies.forEach(function (v, a) {
        if (v <= 0) return;
        var id = unique(a, used, sector);
        agencyOf[a + "|" + sector] = id;
        links.push({ parent: sector, child: id, label: a, value_kina_m: v });
      });
    });
    var entity = {};
    E.pip.forEach(function (p, i) {
      if (!(p.v[0] > 0)) return;
      var parent = agencyOf[p.agency + "|" + p.sector];
      var child = unique(p.project + " ·" + p.pip + p.vote, used, p.agency);
      entity[child] = { type: "project", key: { x: i } };
      entity[parent] = { type: "agency", key: p.vote };
      links.push({ parent: parent, child: child, label: p.project + (p.exact ? "" : " ≈"), value_kina_m: p.v[0] });
    });
    var col = { "Infrastructure": C.aqua, "Provinces": C.yellow };
    explorer("projects-chart", { root: "Projects 2027", rootLabel: "Projects, 2027", links: links },
      function (n, path) { return col[path[1]] || C.violet; },
      function (f) { return f === "Projects 2027" ? "Click a sector, then an agency, to see each project; click a project for its profile. ≈ marks a project whose split between years is inferred." : ""; },
      function (n) { return entity[n] || null; });
  }

  // Provinces: what each province receives, and from where.
  function provinces() {
    var parts = [
      ["Teacher salaries", function (p) { return p.teacher_salaries + p.teacher_leave_fares; }, C.violet],
      ["Public servant salaries", function (p) { return p.ps_salaries + p.ps_leave_fares + p.village_court_allowances + p.land_mediation_allowances; }, C.violet],
      ["Health function grant", function (p) { return p.health_function_grant; }, C.yellow],
      ["Education function grant", function (p) { return p.education_function_grant; }, C.yellow],
      ["Transport maintenance grant", function (p) { return p.transport_maintenance_grant; }, C.yellow],
      ["Other function and administration grants", function (p) { return p.primary_production_grant + p.village_courts_grant + p.land_mediation_grant + p.other_service_delivery_grant + p.administration_grant; }, C.yellow],
      ["Grants to local-level governments", function (p) { return p.total_llg_grants; }, C.yellow],
      ["GST passed on", function (p) { return p.gst_transfer; }, C.blue],
      ["Mining and petroleum royalties and dividends", function (p) { return p.mining_petroleum_royalties_dividends; }, C.resource],
      ["Bookmakers' tax and own revenue", function (p) { return p.bookmakers_tax + p.own_source_revenue; }, C.grey]
    ];
    var colorOfPart = {};
    parts.forEach(function (x) { colorOfPart[x[0]] = x[2]; });
    var root = "Provinces 2027", links = [], provIndex = {};
    E.provinces.forEach(function (p, i) { provIndex[p.province] = i; });
    E.provinces.forEach(function (p) {
      var kids = parts.map(function (x) { return { label: x[0], v: x[1](p) }; }).filter(function (k) { return k.v > 0.05; });
      links.push({ parent: root, child: p.province, value_kina_m: d3.sum(kids, function (k) { return k.v; }) });
      kids.forEach(function (k) { links.push({ parent: p.province, child: p.province + ": " + k.label, label: k.label, value_kina_m: k.v }); });
    });
    explorer("provinces-flow", { root: root, rootLabel: "Grants and transfers to provinces, 2027", links: links },
      function (n, path) {
        if (path.length > 2) return colorOfPart[n.split(": ")[1]] || C.yellow;
        return path[1] === "NCD" || path[1] === "Bougainville" ? C.grey : C.yellow;
      },
      function (f) {
        if (f === root) return "Click a province to see what it receives. Salaries here are teachers and public servants paid through the provinces.";
        if (f === "NCD") return "NCD is outside the function grant system: it gets a town services grant (shown as a local-level government grant) and most of the GST.";
        if (f === "Bougainville") return "Bougainville's goods and services grants are paid as one block through its own vote, so only salaries are shown here.";
        return "";
      },
      function (n, path) { return path.length >= 2 ? { type: "province", key: { x: provIndex[path[1]] } } : null; });
    // Per person: the provincial government budget (Vol 2A vote).
    var el = host("provinces-chart");
    if (!el) return;
    var box = d3.select(el).append("div").node();
    var draw = function () {
      box.innerHTML = "";
      hbars(box, E.provinces.map(function (p, i) {
        var pp = p.y2027_budget * 1e6 / p.population_2024;
        return { label: p.province, value: pp, text: "K" + f0(pp), p: p, i: i, color: p.province === "NCD" || p.province === "Bougainville" ? C.grey : C.yellow };
      }).sort(function (a, b) { return b.value - a.value; }), { compact: true, onHover: function (r) {
        return "<b>" + r.label + "</b>" + km(r.p.y2027_budget) + " for " + f0(r.p.population_2024) + " people<br>Click for the profile";
      }, onClick: window.KINA && window.KINA.openEntityDrawer ? function (r) { window.KINA.openEntityDrawer("province", { x: r.i }); } : null });
    };
    draw();
    redraws.push(draw);
  }

  // Debt: how 2027's repayments are paid for, and what is owed.
  function debt() {
    flowBox("debt-flows-chart", function (box) {
      var F = E.debt_financing, links = [], col = {
        "Treasury bills": C.blue, "Treasury bonds": C.aqua, "Domestic loans": "#7fb7ef", "Concessional loans": C.green,
        "Extraordinary loans": C.violet, "Commercial loans": C.red, "Budget surplus": C.ink };
      var mid = "Loan repayments, 2027";
      F.forEach(function (r) {
        if (r.flow === "borrowing" && r.y2027 > 0) links.push({ source: "New " + r.instrument.toLowerCase().replace("treasury", "Treasury"), target: mid, value: r.y2027, color: col[r.instrument] });
        if (r.flow === "repayment" && r.y2027 < 0) links.push({ source: mid, target: r.instrument, value: -r.y2027, color: col[r.instrument] });
      });
      links.push({ source: "Budget surplus", target: mid, value: 250.0, color: C.ink });
      flow(box, links, { nodeColor: function (n) { return n === mid ? C.ink : col[n] || col[n.replace(/^New /, "").replace(/^./, function (c) { return c.toUpperCase(); })] || C.grey; },
        aria: "2027: new borrowing and the surplus on the left pay for loan repayments on the right" });
    });
    flowBox("debt-stock-flow", function (box) {
      var S = {}, links = [];
      E.debt_stock.forEach(function (r) { S[r.instrument] = r.y2027_budget; });
      var col = { "Treasury bills": C.blue, "Treasury bonds": C.aqua, "Domestic loans": "#7fb7ef", "Concessional loans": C.green,
        "Extraordinary loans": C.violet, "Sovereign bond": C.resource, "Commercial loans": C.red, "Monetary gold and SDRs": C.yellow,
        "Owed at home (domestic)": C.ink2, "Owed abroad (external)": C.ink2 };
      ["Treasury bills", "Treasury bonds", "Domestic loans"].forEach(function (k) { links.push({ source: k, target: "Owed at home (domestic)", value: S[k], color: col[k] }); });
      ["Concessional loans", "Extraordinary loans", "Sovereign bond", "Monetary gold and SDRs", "Commercial loans"].forEach(function (k) { links.push({ source: k, target: "Owed abroad (external)", value: S[k], color: col[k] }); });
      links.push({ source: "Owed at home (domestic)", target: "Debt at end of 2027", value: S["Domestic debt"], color: C.grey });
      links.push({ source: "Owed abroad (external)", target: "Debt at end of 2027", value: S["External debt"], color: C.grey });
      flow(box, links, { nodeColor: function (n) { return col[n] || C.ink; }, aria: "Government debt at the end of 2027 by instrument" });
    });
    var el = host("debt-stock-chart");
    if (el) {
      var keys = [
        { key: "Treasury bills", label: "Treasury bills", color: C.blue }, { key: "Treasury bonds", label: "Treasury bonds", color: C.aqua },
        { key: "Domestic loans", label: "Domestic loans", color: "#7fb7ef" }, { key: "Concessional loans", label: "Concessional loans", color: C.green },
        { key: "Extraordinary loans", label: "Extraordinary loans", color: C.violet }, { key: "Sovereign bond", label: "Sovereign bond", color: C.resource },
        { key: "Commercial loans", label: "Commercial loans", color: C.red }, { key: "Monetary gold and SDRs", label: "IMF SDRs and gold", color: C.yellow }];
      var yrs = [["y2025_actual", "2025"], ["y2026_supplementary", "2026"], ["y2027_budget", "2027"], ["y2028", "2028"], ["y2029", "2029"], ["y2030", "2030"], ["y2031", "2031"], ["y2032", "2032"]];
      legend(el, keys);
      var box = d3.select(el).append("div").attr("class", "chartbox").node();
      var draw = function () {
        box.innerHTML = "";
        columns(box, yrs.map(function (y) {
          var v = {};
          E.debt_stock.forEach(function (r) { v[r.instrument] = r[y[0]]; });
          return { label: y[1], values: v };
        }), keys, { totals: true, totalLabel: "Gross debt", height: 260, aria: "Government debt by instrument, 2025 to 2032" });
      };
      draw();
      redraws.push(draw);
    }
  }

  // Let the discussion-paper figures (site/paper.js) reuse this chart kit.
  if (window.KINA) {
    window.KINA.kit = { hbars: hbars, lineChart: lineChart, columns: columns, legend: legend, toggle: toggle, kshort: kshort, km: km, esc: esc,
      onResize: function (f) { redraws.push(f); } };
  }

  function chapters() {
    E = window.EXPLORE;
    [planExplorer, dividends, taxExpenditures, partners, economic, projects, provinces, debt].forEach(function (f) {
      try { f(); } catch (e) { if (window.console) console.error(e); }
    });
  }
  if (window.KINA && window.KINA.whenData) window.KINA.whenData("explore", chapters);
  else if (window.EXPLORE) chapters();
})();
