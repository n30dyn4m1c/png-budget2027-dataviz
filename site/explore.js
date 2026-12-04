/* Following the kina: the explorer chapters (every table, searchable and sortable).
   Plain D3, no build step. Data come from site/explore-data.js (window.EXPLORE), which
   scripts/build_site_data.py writes from the reconciled CSVs in data/source/.
   Without JavaScript each chapter shows its caption and a link to the CSV. */
(function () {
  "use strict";
  if (!window.d3 || !window.EXPLORE) return;

  var E = window.EXPLORE;
  var C = {
    resource: "#f47230", blue: "#257de0", red: "#ec4647", aqua: "#00b894", violet: "#6a4ce2",
    yellow: "#f2a600", green: "#008a17", grey: "#9a9a9a", ink: "#191919", ink2: "#5c5c5c", rule: "#e6e6e6"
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
            if (v) html += '<span class="tiprow' + (k === d.key ? " on" : "") + '"><i style="background:' + k.color + '"></i>' + esc(k.label) + ": " + km(v) + "</span>";
          });
          if (opt.totalLabel) html += '<span class="tiprow">' + opt.totalLabel + ": " + km(d3.sum(keys, function (k) { return d.cat.values[k.key] || 0; })) + "</span>";
          showTip(evt, html);
        })
        .on("pointerleave", hideTip);
    });
    if (opt.totals) {
      svg.append("g").attr("class", "coltot").selectAll("text").data(stacks).join("text")
        .attr("x", function (s) { return x(s[0].cat.label) + x.bandwidth() / 2; })
        .attr("y", function (s) { return y(d3.max(s, function (d) { return Math.max(d.y0, d.y1); })) - 5; })
        .attr("text-anchor", "middle")
        .text(function (s) { return narrow && cats.length > 6 ? "" : kshort(d3.sum(s, function (d) { return d.v; })); });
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
    return ol;
  }

  /* ------------------------------------------------------------------ data table */
  function dataTable(el, cfg) {
    // cfg: {rows, columns:[{key,label,num,fmt,html,sortVal,cls}], search:[keys], filters:[{key,label,values}],
    //       sort:{key,desc}, pageSize, detail(row)->html, caption, csv}
    var state = { q: "", f: {}, sort: cfg.sort || {}, shown: cfg.pageSize || 25 };
    var root = d3.select(el).append("div").attr("class", "dt");
    var bar = root.append("div").attr("class", "dt-controls");
    if (cfg.search) {
      var lab = bar.append("label").attr("class", "ctl search");
      lab.append("span").text("Search");
      lab.append("input").attr("type", "search").attr("placeholder", cfg.placeholder || "Type a name")
        .on("input", function () { state.q = this.value.trim().toLowerCase(); state.shown = cfg.pageSize || 25; render(); });
    }
    (cfg.filters || []).forEach(function (fl) {
      var opts = [{ value: "", label: "All" }].concat(fl.values.map(function (v) { return { value: v, label: v }; }));
      select(bar.node(), fl.label, opts, "", function (v) { state.f[fl.key] = v; state.shown = cfg.pageSize || 25; render(); });
    });
    var count = root.append("p").attr("class", "dt-count").attr("aria-live", "polite");
    var wrap = root.append("div").attr("class", "dt-wrap");
    var table = wrap.append("table");
    if (cfg.caption) table.append("caption").attr("class", "visually-hidden").text(cfg.caption);
    var thead = table.append("thead").append("tr");
    var tbody = table.append("tbody");
    var more = root.append("button").attr("type", "button").attr("class", "dt-more");

    cfg.columns.forEach(function (c) {
      var th = thead.append("th").attr("scope", "col").attr("class", (c.num ? "num " : "") + (c.cls || ""));
      if (c.sortable === false) { th.text(c.label); return; }
      th.append("button").attr("type", "button").text(c.label).on("click", function () {
        if (state.sort.key === c.key) state.sort.desc = !state.sort.desc;
        else state.sort = { key: c.key, desc: !!c.num };
        render();
      });
    });

    function val(r, c) { return c.sortVal ? c.sortVal(r) : r[c.key]; }

    function render() {
      var rows = cfg.rows.filter(function (r) {
        for (var k in state.f) if (state.f[k] && String(r[k]) !== state.f[k] && !(Array.isArray(r[k]) && r[k].indexOf(state.f[k]) >= 0)
          && !(typeof r[k] === "string" && r[k].split("; ").indexOf(state.f[k]) >= 0)) return false;
        if (!state.q) return true;
        return cfg.search.some(function (k) { return String(r[k] || "").toLowerCase().indexOf(state.q) >= 0; });
      });
      var sc = cfg.columns.find(function (c) { return c.key === state.sort.key; });
      if (sc) rows.sort(function (a, b) {
        var va = val(a, sc), vb = val(b, sc);
        if (va == null) return 1;
        if (vb == null) return -1;
        var o = typeof va === "number" ? va - vb : String(va).localeCompare(String(vb));
        return state.sort.desc ? -o : o;
      });
      thead.selectAll("th").attr("aria-sort", function (d, i) {
        var c = cfg.columns[i];
        return c.key === state.sort.key ? (state.sort.desc ? "descending" : "ascending") : null;
      });
      var tot = cfg.total ? cfg.total(rows) : "";
      count.text(rows.length + (rows.length === 1 ? " row" : " rows") + (tot ? " · " + tot : ""));
      var vis = rows.slice(0, state.shown);
      tbody.selectAll("tr").remove();
      vis.forEach(function (r) {
        var tr = tbody.append("tr");
        cfg.columns.forEach(function (c) {
          var td = tr.append(c.head ? "th" : "td").attr("class", (c.num ? "num " : "") + (c.cls || ""));
          if (c.head) td.attr("scope", "row");
          if (c.html) td.html(c.html(r)); else td.text(c.fmt ? c.fmt(r[c.key], r) : r[c.key]);
        });
        if (cfg.detail) {
          tr.classed("expandable", true).attr("tabindex", 0).attr("aria-expanded", "false");
          var open = function () {
            var nxt = tr.node().nextSibling;
            if (nxt && nxt.classList && nxt.classList.contains("dt-detail")) { nxt.remove(); tr.attr("aria-expanded", "false"); return; }
            var d = document.createElement("tr");
            d.className = "dt-detail";
            d.innerHTML = '<td colspan="' + cfg.columns.length + '">' + cfg.detail(r) + "</td>";
            tr.node().after(d);
            tr.attr("aria-expanded", "true");
          };
          tr.on("click", open).on("keydown", function (evt) { if (evt.key === "Enter" || evt.key === " ") { evt.preventDefault(); open(); } });
        }
      });
      var left = rows.length - vis.length;
      more.style("display", left > 0 ? null : "none")
        .text("Show " + Math.min(left, cfg.pageSize || 25) + " more (" + left + " not shown)")
        .on("click", function () { state.shown += cfg.pageSize || 25; render(); });
    }
    render();
  }

  // A tiny line for six years, as inline SVG.
  function spark(vals, color, idx) {
    var w = 84, h = 22, pts = vals.map(function (v, i) { return v == null ? null : [i, v]; }).filter(Boolean);
    if (pts.length < 2) return "";
    var max = d3.max(pts, function (p) { return p[1]; }), min = Math.min(0, d3.min(pts, function (p) { return p[1]; }));
    var sx = function (i) { return 3 + i * (w - 6) / (vals.length - 1); };
    var sy = function (v) { return h - 3 - (max === min ? 0 : (v - min) / (max - min) * (h - 6)); };
    var d = pts.map(function (p, i) { return (i ? "L" : "M") + sx(p[0]).toFixed(1) + "," + sy(p[1]).toFixed(1); }).join("");
    var dot = idx != null && vals[idx] != null ? '<circle cx="' + sx(idx).toFixed(1) + '" cy="' + sy(vals[idx]).toFixed(1) + '" r="2.4" fill="' + color + '"/>' : "";
    return '<svg class="spark" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + " " + h + '" aria-hidden="true"><path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="1.5"/>' + dot + "</svg>";
  }

  /* ================================================================== chapters */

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
    draw();
    redraws.push(draw);
  }

  // 2. Every revenue line, four estimates.
  function revenueLines() {
    var el = host("revenue-lines-chart");
    if (!el) return;
    var cols = [["y2025_outcome", "2025 outcome"], ["y2026_budget", "2026 Budget"], ["y2026_supplementary", "2026 supplementary"], ["y2027_budget", "2027 Budget"]];
    var colors = [C.grey, "#c7c7c7", C.yellow, C.blue];
    legend(el, cols.map(function (c, i) { return { label: c[1], color: colors[i] }; }));
    var rows = E.revenue_history.filter(function (r) { return r.y2027_budget || r.y2026_budget || r.y2025_outcome; });
    var max = d3.max(rows, function (r) { return Math.max(r.y2025_outcome, r.y2026_budget, r.y2026_supplementary, r.y2027_budget); });
    function dots(r) {
      var scale = d3.scaleSqrt().domain([0, max]).range([0, 100]);
      var s = '<span class="dots">';
      cols.forEach(function (c, i) { s += '<i style="left:' + scale(r[c[0]]).toFixed(2) + "%;background:" + colors[i] + '" title="' + c[1] + ": " + km(r[c[0]]) + '"></i>'; });
      return s + "</span>";
    }
    dataTable(el, {
      rows: rows.map(function (r) { r.change = r.y2027_budget - r.y2026_supplementary; return r; }),
      search: ["item", "group"], placeholder: "e.g. GST, dividends",
      filters: [{ key: "group", label: "Group", values: Array.from(new Set(rows.map(function (r) { return r.group; }))) }],
      pageSize: 50,
      columns: [
        { key: "item", label: "Revenue line", head: true, html: function (r) { return '<span class="lvl' + r.level + '">' + esc(r.item) + "</span>"; } },
        { key: "y2025_outcome", label: "2025 outcome", num: true, fmt: km },
        { key: "y2026_budget", label: "2026 Budget", num: true, fmt: km, cls: "hide-sm" },
        { key: "y2026_supplementary", label: "2026 supp.", num: true, fmt: km },
        { key: "y2027_budget", label: "2027 Budget", num: true, fmt: km },
        { key: "change", label: "Change on supp.", num: true, html: function (r) { return '<span class="' + (r.change < 0 ? "neg" : "pos") + '">' + signed(r.change) + "</span> " + '<span class="muted">' + pctChange(r.y2027_budget, r.y2026_supplementary) + "</span>"; } },
        { key: "dots", label: "All four (square-root scale)", sortable: false, cls: "hide-sm", html: dots }
      ],
      caption: "Revenue by line, 2025 to 2027"
    });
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

  // 4. Tax expenditures: revenue the government chose not to collect.
  function taxExpenditures() {
    var el = host("tax-exp-chart");
    if (!el) return;
    var palettes = {
      "Tax head": [C.blue, C.violet, C.aqua, C.yellow],
      "Objective": [C.resource, C.aqua, C.grey],
      "Type": [C.blue, C.aqua, C.violet, C.yellow, C.resource, C.red, C.grey]
    };
    var mode = "Tax head";
    var ctl = d3.select(el).append("div").attr("class", "controls");
    toggle(ctl.node(), [{ value: "Tax head", label: "By tax" }, { value: "Objective", label: "By purpose" }, { value: "Type", label: "By type" }], mode,
      function (v) { mode = v; draw(); });
    var leg = d3.select(el).append("div").node();
    var box = d3.select(el).append("div").attr("class", "chartbox").node();
    function draw() {
      leg.innerHTML = ""; box.innerHTML = "";
      var rows = E.tax_expenditures.filter(function (r) { return r.breakdown === mode && r.category !== "Total revenue forgone"; });
      var keys = rows.map(function (r, i) { return { key: r.category, label: r.category.replace(/^./, function (c) { return c.toUpperCase(); }), color: palettes[mode][i % palettes[mode].length] }; });
      legend(leg, keys);
      columns(box, ["y2022", "y2023", "y2024", "y2025"].map(function (y) {
        var v = {};
        rows.forEach(function (r) { v[r.category] = r[y]; });
        return { label: y.slice(1), values: v };
      }), keys, { totals: true, totalLabel: "Revenue forgone", aria: "Tax expenditures 2022 to 2025" });
    }
    draw();
    redraws.push(draw);
    var tl = host("tax-exp-table");
    if (!tl) return;
    dataTable(tl, {
      rows: E.tax_expenditure_items.map(function (r) { r.change = r.y2025 - r.y2024; return r; }),
      search: ["item", "tax"], filters: [{ key: "tax", label: "Tax", values: ["Company income tax", "GST", "Excise tax", "Import duty"] }],
      sort: { key: "y2025", desc: true }, pageSize: 15,
      columns: [
        { key: "item", label: "Tax break", head: true },
        { key: "tax", label: "Tax", cls: "hide-sm" },
        { key: "y2023", label: "2023", num: true, fmt: km, cls: "hide-sm" },
        { key: "y2024", label: "2024", num: true, fmt: km },
        { key: "y2025", label: "2025", num: true, fmt: km },
        { key: "change", label: "Change", num: true, html: function (r) { return '<span class="' + (r.change < 0 ? "neg" : "pos") + '">' + signed(r.change) + "</span>"; } }
      ],
      total: function (rows) { return "K" + f1(d3.sum(rows, function (r) { return r.y2025; })) + "m forgone in 2025"; },
      caption: "Every reported tax expenditure, 2023 to 2025"
    });
  }

  // 5. Every agency, 2025 to 2030.
  function agencies() {
    var el = host("agencies-table");
    if (!el) return;
    var sectors = Array.from(new Set(E.agencies.map(function (a) { return a.sector; })));
    var colors = { "Economic": C.violet, "Infrastructure": C.aqua, "Social services": C.violet, "Law and order": C.violet,
      "Administration": C.violet, "Provinces": C.yellow };
    var rows = E.agencies.map(function (a) {
      return { sector: a.sector, vote: a.vote, agency: a.agency, v: a.v, y25: a.v[0], y26: a.v[1], y27: a.v[2], y30: a.v[5],
        change: a.v[2] - a.v[1], pchg: a.v[1] ? a.v[2] / a.v[1] - 1 : null, placed: a.placed };
    });
    dataTable(el, {
      rows: rows, search: ["agency", "vote"], placeholder: "e.g. Health, Police, 240",
      filters: [{ key: "sector", label: "Sector", values: sectors }],
      sort: { key: "y27", desc: true }, pageSize: 25,
      columns: [
        { key: "agency", label: "Agency (vote)", head: true, html: function (r) { return esc(r.agency) + ' <span class="muted">' + esc(r.vote) + "</span>" + (r.placed ? ' <span class="flag" title="Some years are blank in the printed table; they were placed so the sector adds up">≈</span>' : ""); } },
        { key: "sector", label: "Sector", cls: "hide-sm" },
        { key: "y25", label: "2025 actual", num: true, fmt: km, cls: "hide-sm" },
        { key: "y26", label: "2026", num: true, fmt: km },
        { key: "y27", label: "2027", num: true, fmt: km },
        { key: "change", label: "Change", num: true, html: function (r) { return '<span class="' + (r.change < 0 ? "neg" : "pos") + '">' + signed(r.change) + "</span>"; } },
        { key: "pchg", label: "%", num: true, cls: "hide-sm", html: function (r) { return '<span class="muted">' + pctChange(r.y27, r.y26) + "</span>"; } },
        { key: "spark", label: "2025–2030", sortable: false, cls: "hide-sm", html: function (r) { return spark(r.v, colors[r.sector] || C.blue, 2); } }
      ],
      total: function (rs) { return "K" + f1(d3.sum(rs, function (r) { return r.y27; })) + "m in 2027"; },
      caption: "Every agency's budget, 2025 to 2030"
    });
  }

  // 6. Economic classification: what the money buys.
  function economic() {
    var el = host("economic-chart");
    if (!el) return;
    var groups = [
      { key: "Personnel Emoluments", label: "Wages and salaries", color: C.violet },
      { key: "Goods and Other Services", label: "Goods and services", color: C.blue },
      { key: "Current Transfers", label: "Grants and transfers", color: C.yellow },
      { key: "Interest Payments and Borrowing Related Charges", label: "Interest", color: C.red },
      { key: "CAPITAL EXPENDITURE", label: "Capital spending", color: C.aqua },
      { key: "OTHER PAYMENTS", label: "Loan repayments", color: C.grey }
    ];
    var withPrincipal = false;
    var ctl = d3.select(el).append("div").attr("class", "controls");
    toggle(ctl.node(), [{ value: "no", label: "Without loan repayments" }, { value: "yes", label: "With loan repayments" }], "no",
      function (v) { withPrincipal = v === "yes"; draw(); });
    var leg = d3.select(el).append("div").node();
    var box = d3.select(el).append("div").attr("class", "chartbox").node();
    var yrs = ["2025|actual", "2026|approp.", "2027|Budget", "2028|projection", "2029|projection", "2030|projection"];
    function draw() {
      leg.innerHTML = ""; box.innerHTML = "";
      var keys = groups.filter(function (g) { return withPrincipal || g.key !== "OTHER PAYMENTS"; });
      legend(leg, keys);
      columns(box, yrs.map(function (y, i) {
        var v = {};
        E.economic.forEach(function (r) { if (r.total) v[r.item] = r.v[i]; });
        return { label: y, values: v };
      }), keys, { totals: true, totalLabel: "Total", bottom: 40, aria: "Spending by economic type, 2025 to 2030" });
    }
    draw();
    redraws.push(draw);
    var tl = host("economic-table");
    if (!tl) return;
    var label = {};
    groups.forEach(function (g) { label[g.key] = g.label; });
    dataTable(tl, {
      rows: E.economic.filter(function (r) { return !r.total && r.group !== "TOTAL" && r.item !== "Amortisation"; }).map(function (r) {
        return { group: label[r.group] || r.group, code: r.code, item: r.item, v: r.v, y26: r.v[1], y27: r.v[2], change: r.v[2] != null && r.v[1] != null ? r.v[2] - r.v[1] : null };
      }),
      search: ["item", "code"], filters: [{ key: "group", label: "Type", values: groups.map(function (g) { return g.label; }) }],
      sort: { key: "y27", desc: true }, pageSize: 15,
      columns: [
        { key: "item", label: "Item (code)", head: true, html: function (r) { return esc(r.item) + ' <span class="muted">' + esc(r.code) + "</span>"; } },
        { key: "group", label: "Type", cls: "hide-sm" },
        { key: "y26", label: "2026", num: true, fmt: km },
        { key: "y27", label: "2027", num: true, fmt: km },
        { key: "change", label: "Change", num: true, html: function (r) { return r.change == null ? "–" : '<span class="' + (r.change < 0 ? "neg" : "pos") + '">' + signed(r.change) + "</span>"; } },
        { key: "spark", label: "2025–2030", sortable: false, cls: "hide-sm", html: function (r) { return spark(r.v, C.blue, 2); } }
      ],
      caption: "Spending by economic item"
    });
  }

  // 7. Every capital project.
  function projects() {
    var sumEl = host("projects-summary");
    var el = host("projects-table");
    if (!el) return;
    var P = E.pip;
    var sectors = ["Administration", "Infrastructure", "Provinces", "Social services", "Law and order", "Economic"];
    if (sumEl) {
      var mode = "y2027";
      var ctl = d3.select(sumEl).append("div").attr("class", "controls");
      toggle(ctl.node(), [{ value: "y2027", label: "2027" }, { value: "total", label: "Five years, 2027–2031" }], mode, function (v) { mode = v; draw(); });
      var box = d3.select(sumEl).append("div").node();
      var draw = function () {
        box.innerHTML = "";
        var rows = sectors.map(function (s) {
          var ps = P.filter(function (p) { return p.sector === s; });
          var v = d3.sum(ps, function (p) { return mode === "total" ? p.total : p.v[0]; });
          return { label: s, value: v, n: ps.length, color: s === "Infrastructure" ? C.aqua : s === "Provinces" ? C.yellow : C.violet };
        }).sort(function (a, b) { return b.value - a.value; });
        hbars(box, rows, { onHover: function (r) { return "<b>" + r.label + "</b>" + km(r.value) + " across " + r.n + " lines"; } });
      };
      draw();
    }
    var fundingVals = ["Government", "Grant", "Loan"];
    dataTable(el, {
      rows: P.map(function (p) { p.y27 = p.v[0]; return p; }),
      search: ["project", "agency", "pip", "location", "objective"], placeholder: "e.g. road, hospital, Morobe, 06178",
      filters: [{ key: "sector", label: "Sector", values: sectors }, { key: "funding", label: "Funded by", values: fundingVals },
        { key: "type", label: "Type", values: ["Capital investment", "Capacity building"] }],
      sort: { key: "total", desc: true }, pageSize: 25,
      columns: [
        { key: "project", label: "Project", head: true, html: function (r) { return esc(r.project) + ' <span class="muted">' + esc(r.pip) + "</span>"; } },
        { key: "agency", label: "Agency", cls: "hide-sm" },
        { key: "y27", label: "2027", num: true, html: function (r) { return km(r.y27) + (r.exact ? "" : ' <span class="flag" title="The printed table leaves some years blank; the year split is inferred from the agency totals">≈</span>'); } },
        { key: "total", label: "2027–2031", num: true, fmt: km },
        { key: "funding", label: "Funded by", cls: "hide-sm", html: function (r) { return esc(r.funding || "–").replace(/; /g, ", "); } }
      ],
      detail: function (r) {
        var yrs = r.v.map(function (v, i) { return (2027 + i) + ": " + km(v); }).join(" · ");
        return '<div class="detail"><p><b>' + esc(r.agency) + "</b> (vote " + esc(r.vote) + ") · " + esc(r.sector) + " · " + esc(r.type) + "</p>" +
          (r.objective ? "<p><b>Objective.</b> " + esc(r.objective) + "</p>" : "") +
          (r.location ? "<p><b>Location.</b> " + esc(r.location) + "</p>" : "") +
          '<p class="muted">' + yrs + (r.exact ? "" : " (year split inferred)") + "</p></div>";
      },
      total: function (rs) { return "K" + f1(d3.sum(rs, function (r) { return r.y27; })) + "m in 2027, K" + f1(d3.sum(rs, function (r) { return r.total; })) + "m over five years"; },
      caption: "Every Public Investment Program project"
    });
  }

  // 8. Provinces, per person.
  function provinces() {
    var el = host("provinces-chart");
    if (!el) return;
    var metrics = [
      { value: "vote", label: "Provincial government budget (Vol 2A vote)", f: function (p) { return p.y2027_budget; } },
      { value: "grants", label: "Recurrent grants (salaries and function grants)", f: function (p) { return p.total_recurrent_grants; } },
      { value: "function", label: "Function grants only (goods and services)", f: function (p) { return p.subtotal_goods_services; } },
      { value: "pip", label: "Capital projects run by the province", f: function (p) { return p.pip_2027; } },
      { value: "resources", label: "Grants plus GST, royalties and own revenue", f: function (p) { return p.total_resources; } }
    ];
    var cur = metrics[0], perPerson = true;
    var ctl = d3.select(el).append("div").attr("class", "controls");
    select(ctl.node(), "Measure", metrics.map(function (m) { return { value: m.value, label: m.label }; }), cur.value, function (v) {
      cur = metrics.find(function (m) { return m.value === v; }); draw();
    });
    toggle(ctl.node(), [{ value: "pp", label: "Per person" }, { value: "total", label: "Total" }], "pp", function (v) { perPerson = v === "pp"; draw(); });
    var box = d3.select(el).append("div").node();
    var note = d3.select(el).append("p").attr("class", "hint");
    function draw() {
      box.innerHTML = "";
      var rows = E.provinces.map(function (p) {
        var v = cur.f(p);
        var val = perPerson ? v * 1e6 / p.population_2024 : v;
        return { label: p.province, value: val, raw: v, p: p, text: perPerson ? "K" + f0(val) : kshort(v),
          color: p.province === "NCD" || p.province === "Bougainville" ? C.grey : C.yellow };
      }).sort(function (a, b) { return b.value - a.value; });
      hbars(box, rows, { compact: true, onHover: function (r) {
        return "<b>" + r.label + "</b>" + km(r.raw) + " · " + f0(r.p.population_2024) + " people (2024 census)<br>K" + f0(r.raw * 1e6 / r.p.population_2024) + " a person";
      } });
      note.text(cur.value === "grants" || cur.value === "function"
        ? "NCD and Bougainville (grey) sit outside the function grant system: NCD gets one town services grant, and Bougainville's goods and services grants are paid as one block."
        : "Grey: NCD and Bougainville, which are funded differently from the other provinces. Per person uses the 2024 census.");
    }
    draw();
    redraws.push(draw);
    var tl = host("provinces-table");
    if (!tl) return;
    dataTable(tl, {
      rows: E.provinces.map(function (p) {
        return { province: p.province, pop: p.population_2024, vote: p.y2027_budget, vote26: p.y2026_appropriation, health: p.health_function_grant,
          education: p.education_function_grant, transport: p.transport_maintenance_grant, llg: p.total_llg_grants, teachers: p.teacher_salaries,
          gst: p.gst_transfer, royalties: p.mining_petroleum_royalties_dividends, pp: p.y2027_budget * 1e6 / p.population_2024 };
      }),
      sort: { key: "pp", desc: true }, pageSize: 22,
      columns: [
        { key: "province", label: "Province", head: true },
        { key: "pop", label: "People", num: true, fmt: f0, cls: "hide-sm" },
        { key: "vote", label: "Budget 2027", num: true, fmt: km },
        { key: "pp", label: "Per person", num: true, fmt: function (v) { return "K" + f0(v); } },
        { key: "teachers", label: "Teacher salaries", num: true, fmt: km, cls: "hide-sm" },
        { key: "health", label: "Health grant", num: true, fmt: km, cls: "hide-sm" },
        { key: "education", label: "Education grant", num: true, fmt: km, cls: "hide-sm" },
        { key: "transport", label: "Transport grant", num: true, fmt: km, cls: "hide-sm" },
        { key: "llg", label: "Local-level govt grants", num: true, fmt: km, cls: "hide-sm" },
        { key: "gst", label: "GST passed on", num: true, fmt: km, cls: "hide-sm" },
        { key: "royalties", label: "Royalties and dividends", num: true, fmt: km, cls: "hide-sm" }
      ],
      caption: "Provinces: budgets, grants and transfers"
    });
  }

  // 9. Debt.
  function debt() {
    var el = host("debt-stock-chart");
    if (el) {
      var keys = [
        { key: "Treasury bills", label: "Treasury bills", color: C.blue },
        { key: "Treasury bonds", label: "Treasury bonds", color: C.aqua },
        { key: "Domestic loans", label: "Domestic loans", color: "#7fb7ef" },
        { key: "Concessional loans", label: "Concessional loans", color: C.green },
        { key: "Extraordinary loans", label: "Extraordinary loans", color: C.violet },
        { key: "Sovereign bond", label: "Sovereign bond", color: C.resource },
        { key: "Commercial loans", label: "Commercial loans", color: C.red },
        { key: "Monetary gold and SDRs", label: "IMF SDRs and gold", color: C.yellow }
      ];
      var yrs = [["y2025_actual", "2025|actual"], ["y2026_supplementary", "2026|supp."], ["y2027_budget", "2027|Budget"], ["y2028", "2028"], ["y2029", "2029"], ["y2030", "2030"], ["y2031", "2031"], ["y2032", "2032"]];
      legend(el, keys);
      var box = d3.select(el).append("div").attr("class", "chartbox").node();
      var drawStock = function () {
        box.innerHTML = "";
        columns(box, yrs.map(function (y) {
          var v = {};
          E.debt_stock.forEach(function (r) { v[r.instrument] = r[y[0]]; });
          return { label: y[1], values: v };
        }), keys, { totals: true, totalLabel: "Gross debt", bottom: 40, aria: "Government debt by instrument, 2025 to 2032" });
      };
      drawStock();
      redraws.push(drawStock);
    }
    var fl = host("debt-flows-chart");
    if (fl) {
      var inst = [
        { key: "Treasury bills", color: C.blue }, { key: "Treasury bonds", color: C.aqua }, { key: "Domestic loans", color: "#7fb7ef" },
        { key: "Concessional loans", color: C.green }, { key: "Extraordinary loans", color: C.violet }, { key: "Sovereign bond", color: C.resource },
        { key: "Commercial loans", color: C.red }
      ];
      var showBills = false;
      var ctl = d3.select(fl).append("div").attr("class", "controls");
      toggle(ctl.node(), [{ value: "no", label: "Without Treasury bills" }, { value: "yes", label: "With Treasury bills" }], "no", function (v) { showBills = v === "yes"; drawFlows(); });
      var leg2 = d3.select(fl).append("div").node();
      var box2 = d3.select(fl).append("div").attr("class", "chartbox").node();
      var yrs2 = [["y2025_actual", "2025"], ["y2026_supplementary", "2026"], ["y2027", "2027"], ["y2028", "2028"], ["y2029", "2029"], ["y2030", "2030"], ["y2031", "2031"], ["y2032", "2032"]];
      var drawFlows = function () {
        leg2.innerHTML = ""; box2.innerHTML = "";
        var ks = inst.filter(function (k) { return showBills || k.key !== "Treasury bills"; }).map(function (k) { return { key: k.key, label: k.key, color: k.color }; });
        legend(leg2, ks);
        columns(box2, yrs2.map(function (y) {
          var v = {};
          E.debt_financing.forEach(function (r) {
            if (r.flow === "net") return;
            v[r.instrument] = (v[r.instrument] || 0) + r[y[0]];
          });
          return { label: y[1], values: v };
        }), ks, { totals: false, totalLabel: "Net (shown)", aria: "Net borrowing (above zero) and net repayment (below zero) by instrument" });
      };
      drawFlows();
      redraws.push(drawFlows);
    }
    var rk = host("debt-risk-table");
    if (rk) {
      dataTable(rk, {
        rows: E.debt_risk, pageSize: 20,
        columns: [
          { key: "indicator", label: "Indicator", head: true, sortable: false },
          { key: "unit", label: "Unit", sortable: false, cls: "hide-sm" },
          { key: "y2026_supplementary", label: "2026", num: true, sortable: false, fmt: function (v) { return f1(v); } },
          { key: "y2027_budget", label: "2027", num: true, sortable: false, fmt: function (v) { return f1(v); } }
        ],
        caption: "Cost and risk indicators of the public debt"
      });
    }
    var ar = host("arrears-chart");
    if (ar) {
      var akeys = [{ key: "spent", label: "Paid", color: C.blue }, { key: "unspent", label: "Appropriated but not paid", color: "#c7c7c7" }];
      legend(ar, akeys);
      var box3 = d3.select(ar).append("div").attr("class", "chartbox").node();
      var drawAr = function () {
        box3.innerHTML = "";
        columns(box3, E.arrears.filter(function (r) { return r.year !== "Total"; }).map(function (r) {
          return { label: String(r.year), values: { spent: r.expenditure, unspent: Math.max(0, r.revised_appropriation - r.expenditure) } };
        }), akeys, { totals: true, totalLabel: "Revised appropriation", aria: "Arrears program: appropriated and paid, 2020 to 2026" });
      };
      drawAr();
      redraws.push(drawAr);
    }
  }

  [planExplorer, revenueLines, dividends, taxExpenditures, agencies, economic, projects, provinces, debt].forEach(function (f) {
    try { f(); } catch (e) { if (window.console) console.error(e); }
  });
})();
