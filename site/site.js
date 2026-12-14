/* Following the kina: interactive charts for the PNG 2027 Budget page.
   Plain D3 + d3-sankey, no build step. Data come from site/data.js (window.BUDGET),
   which scripts/build_detail.py writes from the reconciled CSVs.
   Each chart replaces a static image, so the page still works without JavaScript. */
(function () {
  "use strict";
  if (!window.d3 || !d3.sankey || !window.BUDGET) return; // keep the static images

  var B = window.BUDGET;
  var COLOR = {
    resource_tax: "#e0601f", other_tax: "#257de0", interest: "#ec4647", projects: "#009e7f",
    running: "#6a4ce2", provinces: "#b7791f", grants: "#008a17", neutral: "#8a8a8a", ink: "#191919"
  };
  var tip = document.getElementById("tooltip");
  var fmtNum = d3.format(",.1f");

  function kinaM(v) { var u = KU(); return u ? u.fmt(v, { year: 2027 }) + " (" + kinaM0(v) + ")" : kinaM0(v); }
  function kinaShort0(v) { return v >= 1000 ? "K" + d3.format(",.1f")(v / 1000) + "bn" : "K" + d3.format(",.0f")(v) + "m"; }
  // Figure 1 is one year (2027): the unit switcher (site/units.js) only relabels it.
  function KU() { return window.KINA && window.KINA.units && window.KINA.units.current() !== "nominal" ? window.KINA.units : null; }
  function kinaShort(v) { var u = KU(); return u ? u.fmt(v, { year: 2027 }) : kinaShort0(v); }
  function kinaM0(v) { return "K" + fmtNum(v) + "m"; }
  function pct(a, b) { var r = a / b; return r > 0 && r < 0.005 ? "<1%" : d3.format(".0%")(r); }

  function showTip(evt, html) {
    tip.innerHTML = html;
    tip.hidden = false;
    var x = evt.clientX + 14, y = evt.clientY + 14;
    var r = tip.getBoundingClientRect();
    if (x + r.width > window.innerWidth - 8) x = evt.clientX - r.width - 14;
    if (y + r.height > window.innerHeight - 8) y = evt.clientY - r.height - 14;
    tip.style.left = x + "px";
    tip.style.top = y + "px";
  }
  function hideTip() { tip.hidden = true; }

  // Split a label into lines of at most n characters.
  function wrap(text, n) {
    var words = text.split(" "), lines = [], line = "";
    words.forEach(function (w) {
      if ((line + " " + w).trim().length > n && line) { lines.push(line); line = w; }
      else line = (line + " " + w).trim();
    });
    if (line) lines.push(line);
    return lines;
  }

  function addLabel(sel, name, value, anchor, maxChars, inline) {
    if (inline) {
      var ti = sel.append("text").attr("text-anchor", anchor).attr("dy", "0.35em");
      ti.append("tspan").text(name + "  ");
      ti.append("tspan").attr("class", "val").text(value);
      return ti;
    }
    var lines = wrap(name, maxChars);
    var t = sel.append("text").attr("text-anchor", anchor).attr("dy", "0.35em");
    var start = -(lines.length) * 0.55;
    lines.forEach(function (l, i) {
      t.append("tspan").attr("x", 0).attr("dy", i === 0 ? start + "em" : "1.1em").text(l);
    });
    t.append("tspan").attr("x", 0).attr("dy", "1.1em").attr("class", "val").text(value);
    return t;
  }

  /* ---------------------------------------------------------------- 1. Whole budget */
  var SHORT = {
    "Mining and petroleum tax": "Mining & petroleum", "Personal income tax": "Income tax",
    "GST (after refunds)": "GST", "Dividends, fees and other": "Dividends & fees",
    "Wages and salaries": "Wages", "Goods and services": "Goods & services",
    "Tax swap (bookkeeping)": "Tax swap", "Agencies spending fees they keep": "Agency fees",
    "Grants and GST to provinces": "To provinces", "Interest on debt": "Interest",
    "Government-funded projects": "Govt projects", "Donor-funded projects": "Donor projects",
    "Loan-funded projects": "Loan projects", "Surplus (used to pay down debt)": "Surplus"
  };
  var whole = { el: document.getElementById("whole-chart"), step: "all" };

  function drawWhole() {
    var el = whole.el;
    var W = el.clientWidth || 800;
    var narrow = W < 560;
    var H = narrow ? Math.min(560, window.innerHeight * 0.62) : Math.min(640, Math.max(460, W * 0.62));
    var side = narrow ? Math.min(112, W * 0.3) : Math.min(230, W * 0.27);
    var maxChars = narrow ? 14 : 30;

    var mid = "Total revenue and grants";
    var names = [];
    B.whole.forEach(function (d) { if (names.indexOf(d.source) < 0) names.push(d.source); if (names.indexOf(d.target) < 0) names.push(d.target); });
    var role = {};
    B.whole.forEach(function (d) { if (d.target === mid) role[d.source] = d.role; else role[d.target] = d.role; });
    role[mid] = "ink";

    var graph = d3.sankey()
      .nodeId(function (d) { return d.name; })
      .nodeWidth(10).nodePadding(narrow ? 9 : 12)
      .nodeSort(null).linkSort(null)
      .extent([[side, 34], [W - side, H - 6]])({
        nodes: names.map(function (n) { return { name: n }; }),
        links: B.whole.map(function (d) { return { source: d.source, target: d.target, value: d.value_kina_m, role: d.role }; })
      });

    el.innerHTML = "";
    var svg = d3.select(el).append("svg").attr("viewBox", [0, 0, W, H]).attr("role", "img")
      .attr("aria-label", "Flow diagram of the 2027 Budget: K33.4 billion of revenue flows to K33.1 billion of spending and a K250 million surplus.");
    svg.append("text").attr("x", side + 5).attr("y", 14).attr("text-anchor", "end").attr("class", "colhead")
      .style("font-size", "11px").style("font-weight", 700).style("fill", "#5c5c5c").text(narrow ? "MONEY IN" : "WHERE THE MONEY COMES FROM");
    svg.append("text").attr("x", W - side + 5).attr("y", 14).attr("class", "colhead")
      .style("font-size", "11px").style("font-weight", 700).style("fill", "#5c5c5c").text(narrow ? "MONEY OUT" : "WHERE IT GOES");

    svg.append("g").selectAll("path").data(graph.links).join("path")
      .attr("class", function (d) { return "link r-" + d.role; })
      .attr("d", d3.sankeyLinkHorizontal())
      .attr("stroke", function (d) { return COLOR[d.role]; })
      .attr("stroke-width", function (d) { return Math.max(1.5, d.width); })
      .on("mousemove", function (evt, d) {
        var n = d.target.name === mid ? d.source.name : d.target.name;
        showTip(evt, "<b>" + n + "</b>" + kinaM(d.value) + " · " + pct(d.value, 33373.2) + " of the total");
      })
      .on("mouseleave", hideTip);

    var node = svg.append("g").selectAll("g").data(graph.nodes).join("g")
      .attr("class", function (d) { return "node r-" + role[d.name]; })
      .attr("transform", function (d) { return "translate(" + d.x0 + "," + d.y0 + ")"; });
    node.append("rect").attr("width", function (d) { return d.x1 - d.x0; })
      .attr("height", function (d) { return Math.max(1.5, d.y1 - d.y0); })
      .attr("fill", function (d) { return COLOR[role[d.name]]; });
    // Label positions: centre on each node, then push apart so labels never overlap.
    var lineH = narrow ? 12 : 14;
    [true, false].forEach(function (leftSide) {
      var ns = graph.nodes.filter(function (d) { return d.name !== mid && (d.x0 < W / 2) === leftSide; })
        .sort(function (a, b) { return a.y0 - b.y0; });
      ns.forEach(function (d) {
        d.lines = narrow ? 2 : 1;
        d.ly = (d.y0 + d.y1) / 2;
      });
      for (var it = 0; it < 50; it++) {
        for (var i = 1; i < ns.length; i++) {
          var need = (ns[i - 1].lines + ns[i].lines) * lineH / 2 + 2;
          if (ns[i].ly - ns[i - 1].ly < need) ns[i].ly = ns[i - 1].ly + need;
        }
        var over = ns.length ? ns[ns.length - 1].ly + ns[ns.length - 1].lines * lineH / 2 - H : 0;
        if (over > 0) ns.forEach(function (d) { d.ly -= over; });
      }
    });
    node.each(function (d) {
      var g = d3.select(this);
      if (d.name === mid) {
        g.append("text").attr("x", 5).attr("y", -8).attr("text-anchor", "middle").style("font-weight", 700)
          .text(kinaShort(d.value));
        return;
      }
      var left = d.x0 < W / 2;
      var lab = g.append("g").attr("transform", "translate(" + (left ? -6 : 16) + "," + (d.ly - d.y0) + ")");
      addLabel(lab, narrow ? (SHORT[d.name] || d.name) : d.name, kinaShort(d.value), left ? "end" : "start", 40, !narrow);
    });
    node.on("mousemove", function (evt, d) { showTip(evt, "<b>" + d.name + "</b>" + kinaM(d.value)); })
      .on("mouseleave", hideTip);
    whole.svg = svg;
    if (window.KINA.figUnit) window.KINA.figUnit("fig-1", { year: 2027 });
    var byName = {};
    graph.nodes.forEach(function (d) { byName[d.name] = d; });
    var mpt = byName["Mining and petroleum tax"], int = byName["Interest on debt"], sur = byName["Surplus (used to pay down debt)"];
    var cyOf = function (d) { return (d.y0 + d.y1) / 2; };
    if (window.KINA.annotate) window.KINA.annotate(svg, [
      mpt && { x: mpt.x1 + 2, y: cyOf(mpt), dx: 46, dy: -18, wrap: 24, text: "The largest single source: about one kina in four" },
      int && { x: int.x0 - 2, y: cyOf(int), dx: -46, dy: -14, wrap: 24, text: "Interest: 12.1% of spending" },
      sur && { x: sur.x0 - 2, y: cyOf(sur), dx: -46, dy: 4, wrap: 26, text: "The surplus: less than 1% of revenue" }
    ].filter(Boolean));
    setWholeStep(whole.step);
  }

  function setWholeStep(step) {
    whole.step = step;
    if (!whole.svg) return;
    var on = ["resource_tax", "interest", "projects", "ink"].indexOf(step) >= 0;
    whole.svg.classed("dim", on);
    whole.svg.selectAll(".link").classed("on", function () { return on && this.classList.contains("r-" + step); });
    whole.svg.selectAll(".node").classed("on", function (d) {
      return on && (this.classList.contains("r-" + step) || d.name === "Total revenue and grants");
    });
  }

  function initScrolly() {
    var steps = document.querySelectorAll("#whole .step");
    if (!("IntersectionObserver" in window)) { steps.forEach(function (s) { s.classList.add("is-active"); }); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        steps.forEach(function (s) { s.classList.toggle("is-active", s === e.target); });
        setWholeStep(e.target.getAttribute("data-step"));
      });
    }, { rootMargin: window.innerWidth < 760 ? "-68% 0px -12% 0px" : "-45% 0px -45% 0px" });
    steps.forEach(function (s) { io.observe(s); });
  }

  /* ---------------------------------------------------------------- 2. Drill-down explorers */
  function Explorer(el, tree, colorOf, note) {
    var children = {}, value = {}, parent = {}, labels = {};
    tree.links.forEach(function (l) {
      (children[l.parent] = children[l.parent] || []).push(l.child);
      value[l.child] = l.value_kina_m;
      parent[l.child] = l.parent;
      if (l.label) labels[l.child] = l.label;
    });
    this.labels = labels;
    this.rootLabel = tree.rootLabel || "Total";
    value[tree.root] = d3.sum(children[tree.root], function (c) { return value[c]; });
    this.el = el; this.root = tree.root; this.children = children; this.value = value; this.parent = parent;
    this.colorOf = colorOf; this.note = note; this.focus = tree.root;
    // The router (site/router.js) finds drill-downs here to restore and share their state.
    var K = window.KINA || {};
    (K.explorers = K.explorers || []).push(this);
  }

  // Tell the router the reader moved to another node (not called on redraws).
  Explorer.prototype.changed = function () {
    var K = window.KINA;
    if (K && K.onDrill) K.onDrill(this);
  };

  // Open the node whose path of label slugs (below the root) matches; returns false if none does.
  Explorer.prototype.focusPath = function (slugs, slugify) {
    var n = this.root, self = this;
    for (var i = 0; i < slugs.length; i++) {
      var kids = this.children[n] || [];
      var next = kids.filter(function (k) { return slugify(self.lab(k)) === slugs[i] || slugify(k) === slugs[i]; })[0];
      if (!next) break;
      n = next;
    }
    if (!this.children[n]) n = this.parent[n] || this.root; // leaves are shown inside their parent
    this.focus = n;
    this.draw();
    return n !== this.root || !slugs.length;
  };

  // Node ids must be unique; a node may show a shorter label (e.g. "Teacher salaries" in each province).
  Explorer.prototype.lab = function (n) { return this.labels[n] || n; };

  Explorer.prototype.path = function (n) {
    var p = [n];
    while (this.parent[p[0]]) p.unshift(this.parent[p[0]]);
    return p;
  };

  Explorer.prototype.draw = function () {
    var self = this, el = this.el, focus = this.focus, K0 = window.KINA || {};
    var kids = (this.children[focus] || []).slice().sort(function (a, b) { return self.value[b] - self.value[a]; });
    var W = el.clientWidth || 800;
    var narrow = W < 560;
    var pad = narrow ? 40 : 15;
    var H = Math.max(260, kids.length * (pad + 4) + 40);
    var x1 = narrow ? W * 0.36 : W * 0.42;
    var maxChars = narrow ? 26 : 60;

    var graph = d3.sankey().nodeId(function (d) { return d.name; }).nodeWidth(12).nodePadding(pad)
      .nodeSort(null).linkSort(null).extent([[2, 8], [x1, H - 8]])({
        nodes: [{ name: focus }].concat(kids.map(function (k) { return { name: k }; })),
        links: kids.map(function (k) { return { source: focus, target: k, value: Math.max(self.value[k], 0.001) }; })
      });

    el.innerHTML = "";
    // Breadcrumbs
    var crumbs = d3.select(el).append("nav").attr("class", "crumbs").attr("aria-label", "Drill-down path");
    var p = this.path(focus);
    p.forEach(function (n, i) {
      if (i) crumbs.append("span").attr("class", "sep").attr("aria-hidden", "true").text("›");
      crumbs.append("button").attr("type", "button").attr("aria-current", n === focus ? "true" : null)
        .text(n === self.root ? "All" : self.lab(n))
        .on("click", function () { if (n !== focus) { self.focus = n; self.draw(); self.changed(); } });
    });

    var svg = d3.select(el).append("svg").attr("viewBox", [0, 0, W, H]).attr("role", "group")
      .attr("aria-label", self.lab(focus) + ", " + kinaM(this.value[focus]) + ", split into " + kids.length + " parts");

    svg.append("g").selectAll("path").data(graph.links).join("path").attr("class", "link")
      .attr("d", d3.sankeyLinkHorizontal())
      .attr("stroke", function (d) { return self.colorOf(d.target.name, self.path(d.target.name)); })
      .attr("stroke-width", function (d) { return Math.max(1.5, d.width); })
      .on("mousemove", function (evt, d) {
        showTip(evt, "<b>" + self.lab(d.target.name) + "</b>" + kinaM(self.value[d.target.name]) + " · " +
          pct(self.value[d.target.name], self.value[focus]) + " of " + (focus === self.root ? "the total" : self.lab(focus)));
      })
      .on("mouseleave", hideTip)
      .on("click", function (evt, d) { self.open(d.target.name); });

    var node = svg.append("g").selectAll("g").data(graph.nodes).join("g")
      .attr("class", function (d) { return "node" + (self.children[d.name] && d.name !== focus ? " clickable" : ""); })
      .attr("transform", function (d) { return "translate(" + d.x0 + "," + d.y0 + ")"; })
      .attr("tabindex", function (d) { return self.children[d.name] && d.name !== focus ? 0 : null; })
      .attr("role", function (d) { return self.children[d.name] && d.name !== focus ? "button" : null; })
      .attr("aria-label", function (d) { return self.lab(d.name) + ", " + kinaM(self.value[d.name]) + (self.children[d.name] && d.name !== focus ? ". Open" : ""); });

    node.append("rect").attr("width", function (d) { return d.x1 - d.x0; })
      .attr("height", function (d) { return Math.max(2, d.y1 - d.y0); })
      .attr("fill", function (d) { return d.name === focus && focus === self.root ? COLOR.ink : self.colorOf(d.name, self.path(d.name)); });

    node.each(function (d) {
      var g = d3.select(this), h = d.y1 - d.y0;
      if (d.name === focus) {
        var t = g.append("g").attr("transform", "translate(18," + Math.min(h / 2, 40) + ")");
        addLabel(t, focus === self.root ? self.rootLabel : self.lab(focus), kinaM(self.value[focus]), "start", narrow ? 12 : 20);
        return;
      }
      var lab = g.append("g").attr("transform", "translate(18," + Math.max(h, 2) / 2 + ")");
      var t2 = addLabel(lab, self.lab(d.name), kinaM(self.value[d.name]) + "  ·  " + pct(self.value[d.name], self.value[focus]), "start", maxChars, !narrow);
      if (self.children[d.name]) t2.select(".val").append("tspan").attr("class", "more").text("  ▸ open");
    });

    node.filter(function (d) { return self.children[d.name] && d.name !== focus; })
      .on("click", function (evt, d) { self.open(d.name); })
      .on("keydown", function (evt, d) { if (evt.key === "Enter" || evt.key === " ") { evt.preventDefault(); self.open(d.name); } });
    node.on("mousemove", function (evt, d) {
      showTip(evt, "<b>" + self.lab(d.name) + "</b>" + kinaM(self.value[d.name]) +
        (d.name !== self.root ? " · " + pct(self.value[d.name], self.value[self.root]) + " of all" : "") +
        (self.children[d.name] && d.name !== focus ? "<br>Click to open" : ""));
    }).on("mouseleave", hideTip);

    // Entity profiles (site/entity-drawer.js): leaves that are an agency, project, province or tax break
    // open their profile; a focused node that is one gets a "Profile" button next to the breadcrumbs.
    if (this.entityOf && K0.openEntityDrawer) {
      var ent = function (n) { return self.entityOf(n, self.path(n)); };
      var fe = focus !== self.root && ent(focus);
      if (fe) {
        crumbs.append("button").attr("type", "button").attr("class", "crumb-profile")
          .text("Profile ›").attr("aria-label", "Open the profile of " + self.lab(focus))
          .on("click", function () { K0.openEntityDrawer(fe.type, fe.key); });
      }
      var leaves = node.filter(function (d) { return d.name !== focus && !self.children[d.name] && ent(d.name); });
      leaves.classed("clickable", true).attr("tabindex", 0).attr("role", "button")
        .attr("aria-label", function (d) { return self.lab(d.name) + ", " + kinaM(self.value[d.name]) + ". Open profile"; })
        .on("click", function (evt, d) { var e = ent(d.name); hideTip(); K0.openEntityDrawer(e.type, e.key); })
        .on("keydown", function (evt, d) { if (evt.key === "Enter" || evt.key === " ") { evt.preventDefault(); var e = ent(d.name); K0.openEntityDrawer(e.type, e.key); } });
      leaves.each(function () { d3.select(this).select(".val").append("tspan").attr("class", "more").text("  ▸ profile"); });
    }

    var hint = d3.select(el).append("p").attr("class", "hint");
    hint.text(this.note(focus));
  };

  Explorer.prototype.open = function (n) {
    if (!this.children[n]) return;
    this.focus = n;
    hideTip();
    this.draw();
    this.changed();
    var nav = this.el.querySelector(".crumbs button[aria-current='true']");
    if (nav) nav.focus({ preventScroll: true });
  };

  // Colour each branch as in the static figures.
  var REV_BRANCH = { "Taxes": COLOR.other_tax, "Other revenue": COLOR.neutral, "Grants": COLOR.grants };
  function revColor(name, path) {
    if (name === "Mining and petroleum taxes") return COLOR.resource_tax;
    return REV_BRANCH[path[1]] || COLOR.ink;
  }
  var SPEND_BRANCH = {
    "Administration": COLOR.running, "Economic": COLOR.running, "Social services": COLOR.running,
    "Law and order": COLOR.running, "Infrastructure": COLOR.projects, "Provinces": COLOR.provinces,
    "Interest on debt": COLOR.interest
  };
  function spendColor(name, path) { return SPEND_BRANCH[path[1]] || COLOR.ink; }

  var explorers = [];
  function initExplorers() {
    var rev = document.getElementById("revenue-chart");
    var sp = document.getElementById("spending-chart");
    if (rev) explorers.push(new Explorer(rev, B.revenue, revColor, function (f) {
      return f === B.revenue.root ? "Click Taxes, Other revenue or Grants to open them." : "";
    }));
    if (sp) {
      var spx = new Explorer(sp, B.spending, spendColor, function (f) {
        if (f === B.spending.root) return "Not shown: K" + fmtNum(B.spending.principal_excluded) + "m of loan repayments (refinancing). Click a sector to see its agencies, then an agency for its profile.";
        if (f === "Interest on debt") return "Interest only. Repaying the loans themselves (K" + fmtNum(B.spending.principal_excluded) + "m) is not shown.";
        return "";
      });
      // Agencies (sector > agency) open their profile; they are matched by name in the search index.
      spx.entityOf = function (n, path) { return path.length === 3 && path[1] !== "Interest on debt" ? { type: "agency", key: spx.lab(n) } : null; };
      explorers.push(spx);
    }
    explorers.forEach(function (e) { e.draw(); });
  }

  // Let the explorer chapters (site/explore.js) reuse the drill-down.
  // site/core.js created window.KINA first; add to it rather than replace it.
  var KN = window.KINA = window.KINA || {};
  KN.Explorer = Explorer; KN.COLOR = COLOR; KN.showTip = showTip; KN.hideTip = hideTip; KN.addLabel = addLabel; KN.wrap = wrap;
  KN.charts = KN.charts || {};
  KN.charts.whole = { set: setWholeStep };

  /* ---------------------------------------------------------------- boot */
  function redraw() { drawWhole(); explorers.forEach(function (e) { e.draw(); }); }
  if (KN.units) KN.units.onChange(drawWhole);
  drawWhole();
  initScrolly();
  initExplorers();
  var lastW = window.innerWidth, timer;
  window.addEventListener("resize", function () {
    if (window.innerWidth === lastW) return; // ignore mobile address-bar height changes
    lastW = window.innerWidth;
    clearTimeout(timer);
    timer = setTimeout(redraw, 150);
  });
})();
