/* Following the kina: entity profiles (agency, project, province, tax break) in a slide-over drawer.

   Public API (later phases link chart clicks here):
     KINA.openEntityDrawer(type, id)      type: agency | project | province | taxbreak
                                          id:   the search-index id (vote "245", "201-05611", "east-sepik",
                                                "gst-zero-rating-on-certain-supplies"); a name or
                                                { x: <index in the EXPLORE array> } also works and is resolved.
                                          Navigates to #entity/<type>/<id> (the router renders the drawer).
     KINA.closeEntityDrawer()             close it and restore the hash the reader came from
     KINA.entityIndex()                   Promise of the parsed search index (window.SEARCH), see below
     KINA.renderEntity(type, id)          used by the router; renders without touching the hash

   Data: site/search-index.js (window.SEARCH, lazy bundle "search", built by scripts/build_site_data.py)
   holds every row with its derived shares, ranks and source line; the project objective comes from the
   explorer bundle (window.EXPLORE), loaded on demand. No number is computed here except formatting. */
(function () {
  "use strict";
  var K = window.KINA = window.KINA || {};
  var TYPES = { agency: "Agency", project: "Project", province: "Province", taxbreak: "Tax Break" };
  var COL = { agency: "#6a4ce2", project: "#009e7f", province: "#b7791f", taxbreak: "#257de0" };

  /* ------------------------------------------------------------------ index */
  var parsed = null;
  function parse(S) {
    var out = { raw: S, byType: {}, byId: {}, byX: {} };
    ["agency", "project", "province", "taxbreak", "plan", "figure", "glossary"].forEach(function (t) {
      var f = S[t].f, rows = S[t].r.map(function (r) {
        var o = { type: t };
        f.forEach(function (k, i) { o[k] = r[i]; });
        return o;
      });
      out.byType[t] = rows;
      out.byId[t] = {};
      out.byX[t] = {};
      rows.forEach(function (o) { out.byId[t][o.id] = o; if (o.x != null) out.byX[t][o.x] = o; });
    });
    // Projects carry only their vote; their agency and sector come from the agency row.
    out.byType.project.forEach(function (p) {
      var a = out.byId.agency[p.vote];
      p.agency = a ? a.name : ""; p.sector = a ? a.sector : "";
      p.typeName = S.project_types[p.type] || "";
      p.placementText = S.placements[p.placement] || "";
      p.exact = p.placementText === "printed" || p.placementText === "no amounts printed";
    });
    out.projectsOf = {};
    out.byType.project.forEach(function (p) { (out.projectsOf[p.vote] = out.projectsOf[p.vote] || []).push(p); });
    out.provinceOfVote = {};
    out.byType.province.forEach(function (p) { out.provinceOfVote[p.vote] = p; });
    return out;
  }
  K.entityIndex = function () {
    if (parsed) return Promise.resolve(parsed);
    var go = function () { parsed = parsed || parse(window.SEARCH); return parsed; };
    if (window.SEARCH) return Promise.resolve(go());
    return K.need("search").then(go);
  };
  function resolve(ix, type, key) {
    if (key == null) return null;
    if (typeof key === "object") {
      if (key.x != null) return ix.byX[type][key.x] || null;
      key = key.id || key.name;
    }
    var s = String(key);
    if (ix.byId[type][s]) return ix.byId[type][s];
    var low = s.toLowerCase();
    return ix.byType[type].filter(function (o) {
      return o.name.toLowerCase() === low || (o.aka && o.aka.toLowerCase() === low);
    })[0] || null;
  }

  /* ------------------------------------------------------------------ formatting */
  var f1 = d3.format(",.1f"), f0 = d3.format(",.0f");
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function km(v) {
    if (v == null) return "–";
    if (v !== 0 && Math.abs(v) < 0.05) return (v < 0 ? "−" : "") + "<K0.1m";
    return (v < 0 ? "−" : "") + "K" + f1(Math.abs(v)) + "m";
  }
  function pc(v) { return v == null ? "–" : (v > 0 && v < 0.05 ? "<0.1" : f1(v)) + "%"; }
  function change(abs, rel, from) {
    if (abs == null) return '<span class="ed-muted">No ' + esc(from) + " figure to compare with</span>";
    var up = abs > 0, flat = Math.abs(abs) < 0.05;
    var cls = flat ? "" : up ? "var-up" : "var-down";
    return '<span class="' + cls + '">' + (up ? "+" : flat ? "" : "−") + "K" + f1(Math.abs(abs)) + "m" +
      (rel == null ? "" : " (" + (rel > 0 ? "+" : rel < 0 ? "−" : "") + f1(Math.abs(rel)) + "%)") + "</span> from " + esc(from);
  }
  function link(type, o, text) {
    return '<a href="#entity/' + type + "/" + encodeURIComponent(o.id) + '" data-entity="' + type + '">' + esc(text || o.name) + "</a>";
  }

  /* ------------------------------------------------------------------ the drawer element */
  var root, panel, bodyEl, titleEl, kindEl, subEl, scrim, lastFocus = null, current = null, quiet = false;
  function build() {
    if (root) return;
    scrim = document.createElement("div");
    scrim.className = "ed-scrim"; scrim.hidden = true;
    scrim.addEventListener("click", function () { K.closeEntityDrawer(); });
    root = document.createElement("aside");
    root.className = "entity-drawer"; root.id = "entity-drawer";
    root.setAttribute("role", "dialog"); root.setAttribute("aria-modal", "true");
    root.setAttribute("aria-labelledby", "ed-title"); root.hidden = true;
    root.innerHTML =
      '<div class="ed-head"><p class="ed-kind" id="ed-kind"></p>' +
      '<button type="button" class="ed-close" aria-label="Close profile" title="Close (Esc)">' +
      '<svg aria-hidden="true" viewBox="0 0 20 20" width="18" height="18"><path d="M5 5l10 10M15 5L5 15" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button>' +
      '<h2 class="ed-title" id="ed-title" tabindex="-1"></h2><p class="ed-sub" id="ed-sub"></p></div>' +
      '<div class="ed-body" id="ed-body"></div>';
    document.body.appendChild(scrim);
    document.body.appendChild(root);
    panel = root;
    bodyEl = root.querySelector(".ed-body"); titleEl = root.querySelector(".ed-title");
    kindEl = root.querySelector(".ed-kind"); subEl = root.querySelector(".ed-sub");
    root.querySelector(".ed-close").addEventListener("click", function () { K.closeEntityDrawer(); });
    root.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !K.searchOpen) { e.stopPropagation(); K.closeEntityDrawer(); return; }
      if (e.key !== "Tab") return;
      var f = Array.prototype.filter.call(root.querySelectorAll("a[href], button:not([disabled]), [tabindex='0']"),
        function (el) { return el.offsetParent !== null; });
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    });
    bodyEl.addEventListener("click", onBodyClick);
  }
  function show() {
    build();
    if (root.hidden) {
      lastFocus = document.activeElement && document.activeElement !== document.body ? document.activeElement : null;
      root.hidden = false; scrim.hidden = false;
      // next frame: let the transition run
      requestAnimationFrame(function () { root.classList.add("open"); scrim.classList.add("open"); });
      document.body.classList.add("entity-open");
    }
  }
  function hide() {
    if (!root || root.hidden) return;
    root.classList.remove("open"); scrim.classList.remove("open");
    root.hidden = true; scrim.hidden = true;
    document.body.classList.remove("entity-open");
    current = null;
    if (lastFocus && document.contains(lastFocus)) { try { lastFocus.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
    lastFocus = null;
  }
  K.isEntityOpen = function () { return !!(root && !root.hidden); };

  /* ------------------------------------------------------------------ open / close */
  K.openEntityDrawer = function (type, key) {
    if (!TYPES[type]) return Promise.reject(new Error("Unknown entity type " + type));
    return K.entityIndex().then(function (ix) {
      var o = resolve(ix, type, key);
      if (!o) throw new Error("No " + type + " " + JSON.stringify(key));
      var h = "#entity/" + type + "/" + encodeURIComponent(o.id);
      if (K.router && K.router.go) K.router.go(h); else K.renderEntity(type, o.id);
      return o;
    });
  };
  K.closeEntityDrawer = function () {
    if (K.router && K.router.closeEntity) K.router.closeEntity(); else hide();
  };
  K.hideEntityDrawer = hide; // router: close without touching the hash
  if (K.units) K.units.onChange(function () {
    if (!current || !K.isEntityOpen()) return;
    var c = current.split("/"), y = bodyEl.scrollTop; current = null; quiet = true;
    K.renderEntity(c[0], c.slice(1).join("/")).then(function () { quiet = false; bodyEl.scrollTop = y; });
  });

  K.renderEntity = function (type, id) {
    show();
    var key = type + "/" + id;
    if (current === key) return Promise.resolve();
    current = key;
    kindEl.innerHTML = '<span class="badge b-' + type + '">' + (TYPES[type] || type) + "</span>";
    titleEl.textContent = "Loading…"; subEl.textContent = ""; bodyEl.innerHTML = "";
    return K.entityIndex().then(function (ix) {
      if (current !== key) return;
      var o = resolve(ix, type, decodeURIComponent(id));
      if (!o) {
        titleEl.textContent = "Not found";
        bodyEl.innerHTML = '<p class="ed-muted">No ' + esc((TYPES[type] || type).toLowerCase()) + ' with id “' + esc(id) +
          '” is in the dataset. <a href="#explorer">Open the explorer</a>.</p>';
        return;
      }
      titleEl.textContent = o.name;
      RENDER[type](o, ix);
      if (!quiet) { titleEl.focus({ preventScroll: true }); bodyEl.scrollTop = 0; }
    }, function () {
      titleEl.textContent = "Could not load the data";
      bodyEl.innerHTML = '<p class="ed-muted">The search index (site/search-index.js) did not load. Reload the page to try again.</p>';
    });
  };

  /* ------------------------------------------------------------------ pieces */
  // Units (site/units.js): the headline and the multi-year bars follow the chosen unit; facts stay in kina as printed.
  function KU() { return K.units && K.units.current() !== "nominal" ? K.units : null; }
  function headline(value, label, chg, year) {
    var u = KU();
    var big = u ? u.fmt(value, { year: year }) : km(value);
    if (u) label += ' <span class="ed-muted">(' + km(value) + " as printed; " + esc(u.label({})) + ")</span>";
    return '<div class="ed-headline"><p class="ed-big">' + big + '</p><p class="ed-big-label">' + label + "</p>" +
      (chg ? '<p class="ed-change">' + chg + "</p>" : "") + "</div>";
  }
  function facts(rows) {
    return '<dl class="ed-facts">' + rows.filter(Boolean).map(function (r) { return "<div><dt>" + r[0] + "</dt><dd>" + r[1] + "</dd></div>"; }).join("") + "</dl>";
  }
  function section(title, inner, cls) { return '<section class="ed-sec' + (cls ? " " + cls : "") + '"><h3>' + title + "</h3>" + inner + "</section>"; }

  // Multi-year bars. bars: [{label, value, sub, on}]
  function spark(el, bars, color, aria) {
    var u = KU();
    if (u) {
      bars = bars.map(function (b) { return Object.assign({}, b, { raw: b.value, value: u.convert(b.value, { year: +b.label }) }); });
      aria = aria.replace(/, kina millions$/, "") + ", " + u.label({});
      var n = document.createElement("p");
      n.className = "ed-note ed-unit";
      n.textContent = "Units: " + u.label({}) + (u.current() === "usd" && u.provisional() ? ". The exchange rate is provisional." : ".");
      el.parentNode.insertBefore(n, el.nextSibling);
    }
    var fv = function (b) { return u ? u.fmt.out(b.value, {}) + " (" + km(b.raw) + ")" : km(b.value); };
    var W = Math.max(240, el.clientWidth || 380), H = 118, m = { t: 18, r: 4, b: 30, l: 4 };
    var vals = bars.map(function (b) { return b.value || 0; });
    var lo = Math.min(0, d3.min(vals)), hi = Math.max(0, d3.max(vals)) || 1;
    var x = d3.scaleBand().domain(bars.map(function (b) { return b.label; })).range([m.l, W - m.r]).padding(0.22);
    var y = d3.scaleLinear().domain([lo, hi]).range([H - m.b, m.t]);
    var svg = d3.select(el).append("svg").attr("viewBox", [0, 0, W, H]).attr("width", "100%").attr("role", "img")
      .attr("aria-label", aria + ": " + bars.map(function (b) { return b.label + " " + fv(b); }).join(", "));
    svg.append("line").attr("x1", m.l).attr("x2", W - m.r).attr("y1", y(0)).attr("y2", y(0)).attr("class", "ed-axis");
    var g = svg.selectAll("g.b").data(bars).join("g").attr("class", "b");
    g.append("rect").attr("x", function (b) { return x(b.label); }).attr("width", x.bandwidth())
      .attr("y", function (b) { return y(Math.max(0, b.value || 0)); })
      .attr("height", function (b) { return Math.max(b.value ? 1 : 0, Math.abs(y(b.value || 0) - y(0))); })
      .attr("fill", color).attr("fill-opacity", function (b) { return b.on ? 1 : 0.42; })
      .append("title").text(function (b) { return b.label + (b.sub ? " (" + b.sub + ")" : "") + ": " + fv(b); });
    var small = x.bandwidth() < 46;
    g.append("text").attr("class", function (b) { return "ed-bv" + (b.on ? " on" : ""); })
      .attr("x", function (b) { return x(b.label) + x.bandwidth() / 2; })
      .attr("y", function (b) { return y(Math.max(0, b.value || 0)) - 4; }).attr("text-anchor", "middle")
      .text(function (b) {
        if (b.value == null) return "–";
        if (u) { var k = u.current(); return k === "gdp" ? d3.format(Math.abs(b.value) < 0.1 ? ".3f" : ".2f")(b.value) : small || k === "per_capita" ? d3.format(",.0f")(b.value) : f1(b.value); }
        return small ? d3.format(",.0f")(b.value) : f1(b.value);
      });
    g.append("text").attr("class", "ed-bx").attr("x", function (b) { return x(b.label) + x.bandwidth() / 2; })
      .attr("y", H - m.b + 13).attr("text-anchor", "middle").text(function (b) { return b.label; });
    g.append("text").attr("class", "ed-bs").attr("x", function (b) { return x(b.label) + x.bandwidth() / 2; })
      .attr("y", H - m.b + 25).attr("text-anchor", "middle").text(function (b) { return b.sub || ""; });
  }
  function sparkBlock(id, title, note) {
    return section(title, '<div class="ed-spark" id="' + id + '"></div>' + (note ? '<p class="ed-note">' + note + "</p>" : ""));
  }
  // Labelled share bars (HTML)
  function shareBars(rows, total, color) {
    var max = d3.max(rows, function (r) { return r.value; }) || 1;
    return '<ol class="ed-bars">' + rows.map(function (r) {
      return '<li><span class="ed-bl">' + (r.html || esc(r.label)) + '</span><span class="ed-bt"><span class="ed-bb" style="width:' +
        Math.max(0.5, 100 * r.value / max) + "%;background:" + (r.color || color) + '"></span></span><span class="ed-bvv">' + km(r.value) +
        (total ? ' <span class="ed-muted">' + pc(100 * r.value / total) + "</span>" : "") + "</span></li>";
    }).join("") + "</ol>";
  }

  function provenance(type, o, ix, extra) {
    var s = ix.raw.src[type];
    var doc = o.doc || s.doc, tab = o.table || s.table, page = o.page != null ? o.page : s.page;
    var placed = (type === "agency" && o.placed) || (type === "project" && !o.exact);
    var placeText = type === "agency" ? "Some blank years in Treasury's table were placed to match the sector totals."
      : type === "project" ? "Treasury's table leaves the year split unclear: " + esc(o.placementText) + "." : "";
    var url = location.href.split("#")[0] + "#entity/" + type + "/" + encodeURIComponent(o.id);
    return '<footer class="ed-prov"><h3>Source</h3>' + facts([
      ["Volume", esc(doc)], ["Table", esc(tab)],
      ["Page", page != null ? esc(page) : '<span class="ed-muted">not recorded in the source table</span>'],
      ["Data", '<a href="' + s.file + '">' + esc(s.file.replace("data/source/", "")) + "</a>, line " + o.ln + (extra || "")]
    ]) + (placed ? '<p class="ed-placed"><span class="badge b-approx" title="Year split placed, not printed">≈ placed</span> ' + placeText + "</p>" : "") +
      (s.note ? '<p class="ed-note">' + esc(s.note) + "</p>" : "") +
      '<div class="ed-actions"><button type="button" data-act="link" data-url="' + esc(url) + '">Copy link</button>' +
      '<button type="button" data-act="csv" data-file="' + s.file + '" data-ln="' + o.ln + '">Copy CSV row</button>' +
      '<button type="button" data-act="dl" data-file="' + s.file + '" data-ln="' + o.ln + '" data-name="' + esc(type + "-" + o.id) + '">Download CSV row</button></div>' +
      '<p class="ed-status" aria-live="polite"></p></footer>';
  }

  /* ------------------------------------------------------------------ renderers */
  var RENDER = {};
  RENDER.agency = function (a, ix) {
    var T = ix.raw.totals, prov = ix.provinceOfVote[a.id];
    subEl.innerHTML = "Vote " + esc(a.id) + " · " + esc(a.sector) + " sector" + (a.aka ? " · name as printed by Treasury (shown elsewhere as “" + esc(a.aka) + "”)" : "");
    var projs = (ix.projectsOf[a.id] || []).slice().sort(function (p, q) { return (q.v[0] || 0) - (p.v[0] || 0); });
    var html = headline(a.v[2], "2027 Budget (Volume 2A appropriation, includes any loan repayments)", change(a.chg, a.chg_pct, "the 2026 appropriation"), 2027) +
      facts([["Share of " + esc(a.sector), pc(a.share_sector) + ' <span class="ed-muted">of ' + km(T.sectors[a.sector][1]) + "</span>"],
        ["Share of all agencies", pc(a.share_total) + ' <span class="ed-muted">of ' + km(T.budget_2027) + "</span>"],
        ["2025 actual", km(a.v[0])], ["2026 appropriation", km(a.v[1])],
        prov ? ["Province profile", link("province", prov)] : null]) +
      sparkBlock("ed-spark", "2025 to 2030", "2025 actual, 2026 appropriation, 2027 Budget, 2028–2030 projections." + (a.placed ? " ≈ some blank years placed (see Source)." : ""));
    if (projs.length) {
      var byType = d3.rollups(projs, function (v) { return d3.sum(v, function (p) { return p.v[0] || 0; }); }, function (p) { return p.typeName || "Not stated"; });
      var byFund = d3.rollups(projs, function (v) { return d3.sum(v, function (p) { return p.v[0] || 0; }); }, function (p) { return p.funding || "Not stated"; });
      var list = projs.map(function (p) {
        return '<li><span class="ed-pn">' + link("project", p) + (p.exact ? "" : ' <span class="badge b-approx" title="Year split placed">≈</span>') +
          '</span><span class="ed-pv">' + km(p.v[0]) + "</span></li>";
      }).join("");
      html += section("Projects in the Public Investment Program (" + projs.length + ")",
        '<p class="ed-note">' + km(a.pip2027) + " in 2027 across " + projs.length + " project line" + (projs.length > 1 ? "s" : "") +
        " (Volumes 3A and 3B). Part of the vote above, not in addition to it.</p>" +
        '<ol class="ed-plist">' + list + "</ol>");
      html += section("Breakdown of the 2027 projects",
        "<h4>By kind of project</h4>" + shareBars(byType.map(function (d) { return { label: d[0], value: d[1] }; }).sort(function (p, q) { return q.value - p.value; }), a.pip2027, COL.project) +
        "<h4>By funding source named</h4>" + shareBars(byFund.map(function (d) { return { label: d[0], value: d[1] }; }).sort(function (p, q) { return q.value - p.value; }), a.pip2027, "#8a8a8a") +
        '<p class="ed-note">Volume 2A Table 2 prints the economic classification (wages, goods and services, transfers, capital) only for the Budget as a whole, not by agency, so this profile shows the project budget by kind and named funding source instead.</p>');
    } else {
      html += section("Projects", '<p class="ed-muted">No project lines for this vote in Volumes 3A and 3B. Volume 2A Table 2 prints the economic classification only for the whole Budget, not by agency.</p>');
    }
    html += provenance("agency", a, ix);
    bodyEl.innerHTML = html;
    spark(bodyEl.querySelector("#ed-spark"), [2025, 2026, 2027, 2028, 2029, 2030].map(function (y, i) {
      return { label: String(y), value: a.v[i], on: y === 2027, sub: ["actual", "approp.", "Budget", "proj.", "proj.", "proj."][i] };
    }), a.sector === "Provinces" ? COL.province : COL.agency, a.name + ", kina millions");
  };

  RENDER.project = function (p, ix) {
    var a = ix.byId.agency[p.vote];
    subEl.innerHTML = (p.pip ? "PIP " + esc(p.pip) + " · " : "") + esc(p.typeName || "Project") + " · " + esc(p.sector);
    var funds = p.funding ? p.funding.split(/;\s*/) : [];
    var fundMap = { Government: "GoPNG (government funds)", Grant: "Donor grant", Loan: "Concessional loan" };
    var html = headline(p.v[0], "2027 (Volume 3A/3B project schedule)",
      '<span class="ed-muted">No 2026 figure: Volumes 3A and 3B print 2027–2031 only.</span>', 2027) +
      facts([["Agency", a ? link("agency", a) + ' <span class="ed-muted">vote ' + esc(p.vote) + "</span>" : esc(p.vote)],
        ["Share of agency's projects", p.share_agency_pip == null ? "–" : pc(p.share_agency_pip) + (a ? ' <span class="ed-muted">of ' + km(a.pip2027) + "</span>" : "")],
        ["Five-year total", km(p.total)],
        ["Location", p.location ? esc(p.location) : '<span class="ed-muted">not printed</span>']]) +
      section("Objective", '<p class="ed-objective" id="ed-objective"><span class="ed-muted">Loading…</span></p>') +
      section("Funding", (funds.length ? '<p class="ed-chips">' + funds.map(function (f) {
        return '<span class="chip f-' + f.toLowerCase() + '">' + esc(fundMap[f] || f) + "</span>";
      }).join("") + "</p>" : '<p class="ed-muted">No funding source printed.</p>') +
        '<p class="ed-note">Volumes 3A and 3B name each project\'s funding sources. The split in kina between government funds, donor grants and loans is not in this dataset\'s project table, so no amounts by source are shown.</p>') +
      sparkBlock("ed-spark", "Five-year profile, 2027 to 2031", p.exact ? "" : "≈ the split between years is placed, not printed (see Source).") +
      provenance("project", p, ix);
    bodyEl.innerHTML = html;
    spark(bodyEl.querySelector("#ed-spark"), [2027, 2028, 2029, 2030, 2031].map(function (y, i) {
      return { label: String(y), value: p.v[i], on: y === 2027, sub: i ? "plan" : "Budget" };
    }), COL.project, p.name + ", kina millions");
    var fill = function () {
      var E = window.EXPLORE, r = E && E.pip && E.pip[p.x], el = document.getElementById("ed-objective");
      if (!el) return;
      el.innerHTML = r && r.objective ? esc(r.objective) : '<span class="ed-muted">No objective printed.</span>';
    };
    if (window.EXPLORE) fill(); else K.need("explore").then(fill, function () {
      var el = document.getElementById("ed-objective"); if (el) el.innerHTML = '<span class="ed-muted">Could not load.</span>';
    });
  };

  RENDER.province = function (p, ix) {
    var A = ix.raw.prov_avg, ag = ix.byId.agency[p.vote];
    subEl.innerHTML = "Vote " + esc(p.vote) + " · " + f0(p.pop) + " people (2024 census)";
    var groups = { personnel: "Salaries paid through the province", goods: "Goods and services grants", own: "Own and shared revenue" };
    var gcol = { personnel: "#6a4ce2", goods: "#b7791f", own: "#257de0" };
    var parts = p.parts.filter(function (x) { return x[1] > 0.0005; });
    var tot = d3.sum(parts, function (x) { return x[1]; });
    var comp = Object.keys(groups).map(function (g) {
      var rows = parts.filter(function (x) { return x[2] === g; });
      if (!rows.length) return "";
      return "<h4>" + groups[g] + " <span class=\"ed-muted\">" + km(d3.sum(rows, function (x) { return x[1]; })) + "</span></h4>" +
        shareBars(rows.map(function (x) { return { label: x[0], value: x[1], color: gcol[g] }; }).sort(function (a, b) { return b.value - a.value; }), tot);
    }).join("");
    var rank = function (r) { return r == null ? '<span class="ed-muted">not ranked</span>' : r + " of " + p.n_ranked; };
    var vs = function (v, avg) {
      var d = v - avg;
      return '<span class="' + (d >= 0 ? "var-up" : "var-down") + '">' + "K" + f0(Math.abs(d)) + "</span> " + (d >= 0 ? "above" : "below");
    };
    var html = headline(p.v[2], "2027 provincial government vote (Volume 2A)", change(p.chg, p.chg_pct, "the 2026 appropriation"), 2027) +
      (p.flags.length ? '<div class="ed-flags" role="note">' + p.flags.map(function (f) { return "<p>" + esc(f) + "</p>"; }).join("") + "</div>" : "") +
      section("Per person, 2027", facts([
        ["Service-delivery grants", "K" + f0(p.service_pp) + (p.comparable ? " · " + vs(p.service_pp, A.service_pp_20) + " the 20-province average (K" + f0(A.service_pp_20) + ")" : "") +
          '<br><span class="ed-muted">Rank ' + rank(p.rank_service) + " (1 = most per person) · average of all 22: K" + f0(A.service_pp_all) + "</span>"],
        ["Provincial vote", "K" + f0(p.vote_pp) + (p.comparable ? " · " + vs(p.vote_pp, A.vote_pp_20) + " the 20-province average (K" + f0(A.vote_pp_20) + ")" : "") +
          '<br><span class="ed-muted">Rank ' + rank(p.rank_vote) + " · average of all 22: K" + f0(A.vote_pp_all) + "</span>"],
        ["All resources (Appendix 1 Table 2)", p.total_resources ? "K" + f0(p.resources_pp) + ' <span class="ed-muted">· all 22: K' + f0(A.resources_pp_all) + "</span>"
          : '<span class="ed-muted">Table 2 prints no figures for ' + esc(p.name) + "</span>"]
      ]) + '<p class="ed-note">Per person = kina ÷ 2024 census population. Averages are totals ÷ total population (derived figure D30, awaiting the author\'s spot-check); the paper\'s Figure 13 uses the median of the 20 provinces (K' + f0(A.service_pp_20_median) + ", D24).</p>") +
      section("What the province receives, 2027 (Appendix 1)", facts([
        ["Total recurrent grants", km(p.recurrent) + ' <span class="ed-muted">salaries ' + km(p.personnel) + " + goods and services " + km(p.goods) + "</span>"],
        ["Own and shared revenue", km(p.own_revenue)], ["Total resources (Table 2)", km(p.total_resources)]]) +
        '<p class="ed-note">Table 2\'s total resources are its grants column (the goods and services grants) plus own and shared revenue; salaries paid through the province are not in it.</p>' + comp) +
      sparkBlock("ed-spark", "Provincial government vote, 2025 to 2030", "2025 actual, 2026 appropriation, 2027 Budget, 2028–2030 projections (Volume 2A Table 1).") +
      (ag ? section("Agency profile", "<p>" + link("agency", ag) + " · " + (ix.projectsOf[p.vote] || []).length + " project lines</p>") : "") +
      provenance("province", p, ix, '; <a href="data/source/population_provinces.csv">population_provinces.csv</a>, line ' + p.ln_pop);
    bodyEl.innerHTML = html;
    spark(bodyEl.querySelector("#ed-spark"), [2025, 2026, 2027, 2028, 2029, 2030].map(function (y, i) {
      return { label: String(y), value: p.v[i], on: y === 2027, sub: ["actual", "approp.", "Budget", "proj.", "proj.", "proj."][i] };
    }), COL.province, p.name + " provincial vote, kina millions");
  };

  RENDER.taxbreak = function (t, ix) {
    subEl.innerHTML = esc(t.tax) + " · revenue given up";
    var html = headline(t.v[2], "2025 revenue forgone (latest year in Table 29)", change(t.chg, t.chg_pct, "2024"), 2025) +
      facts([["Share of " + esc(t.tax) + " tax breaks", pc(t.share_head) + ' <span class="ed-muted">of ' + km(t.head_total) + "</span>"],
        ["Share of all tax breaks", pc(t.share_total) + ' <span class="ed-muted">of ' + km(ix.raw.totals.tax_2025) + "</span>"],
        ["2023", km(t.v[0])], ["2024", km(t.v[1])]]) +
      sparkBlock("ed-spark", "2023 to 2025", "Treasury's tax expenditure statement covers 2022–2025; item detail starts in 2023. There is no 2026 or 2027 estimate.") +
      provenance("taxbreak", t, ix);
    bodyEl.innerHTML = html;
    spark(bodyEl.querySelector("#ed-spark"), [2023, 2024, 2025].map(function (y, i) {
      return { label: String(y), value: t.v[i], on: y === 2025 };
    }), COL.taxbreak, t.name + ", kina millions");
  };

  /* ------------------------------------------------------------------ actions */
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (resolve, reject) {
      var ta = document.createElement("textarea");
      ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      var ok = false; try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
      ta.remove(); if (ok) resolve(); else reject(new Error("copy failed"));
    });
  }
  var csvCache = {};
  function csvRow(file, ln) {
    var p = csvCache[file] || (csvCache[file] = fetch(file).then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); }));
    return p.then(function (txt) {
      var lines = txt.replace(/\r/g, "").split("\n");
      if (!lines[ln - 1]) throw new Error("line " + ln);
      return lines[0] + "\n" + lines[ln - 1] + "\n";
    }, function (e) { delete csvCache[file]; throw e; });
  }
  function status(btn, msg) {
    var s = btn.closest(".ed-prov").querySelector(".ed-status");
    s.textContent = msg;
    clearTimeout(s._t); s._t = setTimeout(function () { s.textContent = ""; }, 2500);
  }
  function onBodyClick(e) {
    var b = e.target.closest && e.target.closest("button[data-act]");
    if (!b) return;
    var act = b.getAttribute("data-act");
    if (act === "link") {
      var url = b.getAttribute("data-url");
      copyText(url).then(function () { status(b, "Link copied."); }, function () { window.prompt("Copy this link:", url); });
      return;
    }
    var file = b.getAttribute("data-file"), ln = +b.getAttribute("data-ln");
    csvRow(file, ln).then(function (row) {
      if (act === "csv") return copyText(row).then(function () { status(b, "CSV header and row copied."); });
      var blob = new Blob([row], { type: "text/csv" });
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = b.getAttribute("data-name") + ".csv";
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
      status(b, "Downloaded.");
    }).catch(function () {
      status(b, "Could not read " + file + " (open the site through a web server, or use the file link above).");
    });
  }

  // Escape closes the drawer when focus is elsewhere on the page (not while search is open).
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && K.isEntityOpen() && !K.searchOpen && !(root && root.contains(e.target))) K.closeEntityDrawer();
  });
})();
