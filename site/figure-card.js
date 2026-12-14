/* Following the kina: the three-tier figure card (edition 2027.3, phase 3).
   Loaded before the chart scripts (site.js, paper.js, story.js), which then draw into the card it builds.

   Container contract (reuse it for any new figure in later phases). Static HTML, readable without JavaScript:
     <div class="fig" id="fig-N">
       <p class="fig-title"><span class="fig-no">Figure N.</span>Descriptive title</p>  (search index reads this)
       <p class="fig-assert">Finding-led headline, every number already in the text</p>
       <p class="fig-sub">Unit and scope</p>
       <div class="views" data-chart="name" hidden>…</div>         optional view buttons (site/story.js)
       <figure class="chart" id="…">…</figure>
       <p class="view-note"></p>  <p class="notes">Notes: …</p>  <p class="source">Source: …</p>
       <details><summary>Show the numbers</summary><div id="figN-table"></div></details>   (0 or more)
       <p class="fig-links"><a href="#fig-N">Link</a><a href="data/….csv">Data (CSV)</a>…</p>
     </div>
   With JavaScript the card becomes (class .fig-card):
     Tier 1 header.fc-head      .fig-assert (headline), .fig-title, .fig-sub, .fc-unit (current unit), Copy link
     Tier 2 div.fc-body         .fc-controls (the views + "Annotations: On | Off"), .unit-badge, the chart, .view-note
     Tier 3 div.fc-tray         collapsible bar with four tabs: Table | Sources & checks | Notes | Export
   Per-figure settings live in FIGS below: check-name pattern, standard caveats, unit behaviour, generated tables.

   API (window.KINA):
     annotate(svg, items, opt)  callouts on a chart. svg: d3 selection; items: [{x, y, text, dx, dy}] in SVG units.
                                Wide charts get text callouts with leader lines; narrow ones (< 560 px) numbered markers
                                and a key under the chart. Hidden when the card's annotations are Off (also in exports).
     figUnit(figId, ctx)        refresh the card's unit line (ctx as in KINA.units.label) and its badge;
                                figUnit(figId, null, reason) marks the figure as shown in native units.
     cards[figId]               {el, tray, open(tabName)}
     tableSort(table)           click-to-sort on a .tbl's column headers (keyboard accessible) */
(function () {
  "use strict";
  var K = window.KINA = window.KINA || {};
  var B = window.BUDGET || {}, P = window.PAPER || {};
  var f0 = window.d3 ? d3.format(",.0f") : String, f1 = window.d3 ? d3.format(",.1f") : String;

  var CAV = {
    rollover: "Repaying loan principal (K21,827.2 million in 2027, mostly Treasury bills that are replaced within the year) is financing, not spending, and is left out (Section 2.2). Interest is spending.",
    swap: "The one-off K785.0 million tax-debt swap is counted in both revenue and spending in 2027, as Treasury presents it; Table 1's spending lines leave it out.",
    inkind: "K1,993.0 million of donor grants, all but K24.1 million given in kind, are counted as both revenue and spending, so they raise both totals without changing the balance.",
    teachers: "Treasury moved teacher salaries between sectors this year, so sector figures are not compared with 2026.",
    budgeted: "These are budgeted amounts, not money spent: in 2025, capital came in at 83.0% of the estimate and provincial function grants at 49.9% (Section 6).",
    vintage: "Years to 2025 are outcomes; 2026 is the 2026 Budget as reprinted in each Table 1; later years are Treasury's projections.",
    census: "Per-person figures divide 2027 amounts by the 2024 Census count (10,185,363). The population has grown since census night, so they are biased upwards; Units → Per capita → 2027 projection shows by how much.",
    tevintage: "Treasury revises earlier years' tax expenditure estimates between Budgets, so only the latest vintage is used and no trend is drawn."
  };
  // check: pattern over check names in data/checks.csv. units: "amount" (converted), "perPerson", or a string = why it stays native.
  var FIGS = {
    "fig-1": { check: /^Fig 1 |^Total (tax revenue|revenue and grants|expenditure)|^Interest parts|^GST = /, cav: ["rollover", "swap", "inkind"], units: "amount" },
    "fig-2": { check: /^Revenue by vintage|^Revenue history/, cav: ["inkind"], units: "amount" },
    "fig-3": { check: /plan \d{4}: (revenue - spending|projected debt change)|^Table 1 identity/, cav: ["vintage", "swap"], units: "amount" },
    "fig-4": { check: /^Plan revision|^Table 1 identity/, cav: ["swap", "vintage"], units: "amount" },
    "fig-5": { check: /^Table 1 identity|revenue - spending = balance/, cav: ["vintage"], units: "it is already a share of GDP or of non-resource GDP." },
    "fig-6": { check: /^Table 1 identity/, cav: ["budgeted"], units: "it compares outcomes with estimates in per cent." },
    "fig-7": { check: /^Per person|^Table 22|^Province populations sum/, cav: ["census", "teachers", "rollover"], units: "perPerson" },
    "fig-8": { check: /^Per person|^Units: per person/, cav: ["census", "swap", "inkind"], units: "it compares definitions and population bases itself, in kina per person." },
    "fig-9": { check: /^PIP economic|^Fig 4 categories|^Capital definitions/, cav: ["inkind"], units: "amount" },
    "fig-10": { check: /^Capital definitions|^PIP economic/, cav: [], units: "it is already a share of the PIP." },
    "fig-11": { check: /^Interest|^Vote 299|projected debt change/, cav: ["rollover", "vintage"], units: "it is already a share of revenue and of spending." },
    "fig-12": { check: /^Debt|^Table 34/, cav: ["rollover"], units: "it is already a ratio (debt to GDP, to non-resource GDP, and Treasury-bill shares)." },
    "fig-13": { check: /^Provinces|^Province populations|20-province|province service grants per person/, cav: ["census", "budgeted", "teachers"], units: "perPerson" },
    "fig-14": { check: /^Tax expenditure/, cav: ["tevintage"], units: "amount" },
    // Explorer cards (edition 2027.3, phase 4; site/explorer-viz.js). Same contract, class "fig xcard", ids "xf-…".
    "xf-agency-change": { check: /^Agencies:|^D34/, cav: ["budgeted", "teachers"], units: "amount" },
    "xf-projects-treemap": { check: /^Capital projects/, cav: ["budgeted", "inkind"], units: "amount" },
    "xf-province-tiles": { check: /^Provinces|^Province populations|^Explorer tile map|20-province|^D33/, cav: ["census", "budgeted"], units: "perPerson" },
    "xf-province-scatter": { check: /^Provinces|^Province populations|^D33/, cav: ["census", "budgeted"], units: "amount" },
    "xf-debt-timeline": { check: /^Debt timeline|^Debt financing|^Table 34/, cav: ["rollover"], units: "amount" },
    "xf-interest-revenue": { check: /^Interest|projected debt change/, cav: ["vintage", "rollover"], units: "it is already a share of revenue or of spending (D18)." },
    "xf-plan-multiples": { check: /^Plan small multiples|^Table 1 identity|^Plan revision/, cav: ["vintage", "swap"], units: "amount" },
    // Fiscal tools (edition 2027.3, phase 5; site/fiscal-tools.js).
    "fig-bridge": { check: /^Bridge:|^Vote 299|^Total expenditure/, cav: ["rollover"], units: "amount" },
    "fig-stress": { check: /^Stress:|revenue - spending = balance/, cav: ["swap", "budgeted"], units: "it recalculates the balance in kina millions and debt as a share of GDP." },
    "fig-arrears": { check: /^Arrears:/, cav: ["budgeted"], units: "amount" },
    "fig-tax": { check: /^Tax tool:|^Table 22/, cav: ["rollover"], units: "it is in the reader's own kina." }
  };
  var CITE_URL = "https://n30dyn4m1c.github.io/png-budget2027-dataviz/";

  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function plain(e) { return e ? (e.textContent || "").replace(/\s+/g, " ").trim() : ""; }
  function kids(fig, sel) { return Array.prototype.filter.call(fig.children, function (c) { return c.matches(sel); }); }

  /* ------------------------------------------------------------------ annotations */
  function wrapText(t, n) {
    var out = [], line = "";
    String(t).split(/\s+/).forEach(function (w) {
      if ((line + " " + w).trim().length > n && line) { out.push(line); line = w; } else line = (line + " " + w).trim();
    });
    if (line) out.push(line);
    return out;
  }
  K.annotate = function (svg, items, opt) {
    if (!svg || !svg.node || !svg.node()) return;
    opt = opt || {};
    svg.selectAll(".ann-layer").remove();
    items = (items || []).filter(function (a) { return a && a.text && isFinite(a.x) && isFinite(a.y); });
    if (!items.length) return;
    var vb = svg.attr("viewBox").split(/[ ,]+/).map(Number), W = vb[2], H = vb[3];
    var g = svg.append("g").attr("class", "ann-layer").attr("aria-hidden", "true");
    if (W >= 560 && !opt.markers) {
      items.forEach(function (a) {
        var dx = a.dx == null ? 30 : a.dx, dy = a.dy == null ? -24 : a.dy, tx = a.x + dx, ty = a.y + dy;
        var lines = wrapText(a.text, a.wrap || 30);
        var gi = g.append("g").attr("class", "an-g");
        gi.append("line").attr("class", "ann-lead").attr("x1", a.x).attr("y1", a.y).attr("x2", tx).attr("y2", ty);
        gi.append("circle").attr("class", "ann-dot").attr("cx", a.x).attr("cy", a.y).attr("r", 3);
        var t = gi.append("text").attr("class", "ann-text").attr("x", tx + (dx >= 0 ? 4 : -4)).attr("y", ty - (lines.length - 1) * 6.5)
          .attr("text-anchor", dx >= 0 ? "start" : "end");
        lines.forEach(function (l, i) { t.append("tspan").attr("x", tx + (dx >= 0 ? 4 : -4)).attr("dy", i ? "1.15em" : "0.32em").text(l); });
        // Keep the text inside the chart.
        try {
          var bb = t.node().getBBox(), shift = 0;
          if (bb.x + bb.width > vb[0] + W - 2) shift = vb[0] + W - 2 - (bb.x + bb.width);
          if (bb.x < vb[0] + 2) shift = vb[0] + 2 - bb.x;
          if (shift) t.attr("transform", "translate(" + shift + ",0)");
          var sy = 0;
          if (bb.y < vb[1] + 1) sy = vb[1] + 1 - bb.y;
          if (bb.y + bb.height > vb[1] + H - 1) sy = vb[1] + H - 1 - (bb.y + bb.height);
          if (sy) t.attr("transform", "translate(" + shift + "," + sy + ")");
        } catch (e) { /* not rendered yet */ }
      });
      return;
    }
    // Narrow: numbered markers on the chart and a key under it (the SVG grows to hold the key).
    var keyLines = [];
    items.forEach(function (a, i) {
      // Keep each marker inside the chart; one pushed in from an edge moves up a little so it does not sit on a label.
      var mx = Math.max(vb[0] + 9, Math.min(vb[0] + W - 9, a.x)), my = a.y;
      if (Math.abs(mx - a.x) > 4) my = a.y - 14;
      my = Math.max(vb[1] + 9, Math.min(vb[1] + H - 9, my));
      var gi = g.append("g").attr("class", "an-g").attr("transform", "translate(" + mx + "," + my + ")");
      gi.append("circle").attr("class", "ann-mark").attr("r", 8);
      gi.append("text").attr("class", "ann-num").attr("text-anchor", "middle").attr("dy", "0.34em").text(i + 1);
      wrapText(a.text, Math.max(30, Math.floor(W / 6.4))).forEach(function (l, j) { keyLines.push({ n: j ? "" : String(i + 1), t: l }); });
    });
    var y0 = vb[1] + H + 6, lh = 14;
    var key = g.append("g").attr("class", "an-g an-key");
    keyLines.forEach(function (k, i) {
      var t = key.append("text").attr("class", "ann-text").attr("x", vb[0] + 4).attr("y", y0 + 10 + i * lh);
      if (k.n) t.append("tspan").attr("class", "ann-num-k").text(k.n + "  ");
      t.append("tspan").attr("x", vb[0] + 18).text(k.t);
    });
    svg.attr("data-h0", svg.attr("data-h0") || H);
    svg.attr("viewBox", [vb[0], vb[1], W, H + 10 + keyLines.length * lh].join(" "));
    svg.classed("ann-grown", true);
  };

  /* ------------------------------------------------------------------ sortable tables */
  function cellVal(td) {
    var t = (td.textContent || "").replace(/[▲▼]|\(up\)|\(down\)/g, "").trim();
    var n = t.replace(/[K%,\s≈US$]/g, "").replace(/^−/, "-").replace(/[–]/g, "");
    return n !== "" && !isNaN(+n) ? +n : t.toLowerCase();
  }
  K.tableSort = function (table) {
    if (!table || table.getAttribute("data-sortable")) return;
    table.setAttribute("data-sortable", "1");
    var ths = table.querySelectorAll("thead th");
    ths.forEach(function (th, i) {
      th.setAttribute("aria-sort", "none");
      var b = el("button", "th-sort");
      b.type = "button";
      while (th.firstChild) b.appendChild(th.firstChild);
      th.appendChild(b);
      b.addEventListener("click", function () {
        var dir = th.getAttribute("aria-sort") === "ascending" ? "descending" : "ascending";
        ths.forEach(function (o) { o.setAttribute("aria-sort", "none"); });
        th.setAttribute("aria-sort", dir);
        var tb = table.tBodies[0], rows = Array.prototype.slice.call(tb.rows);
        rows.sort(function (a, c) {
          var x = cellVal(a.cells[i]), y = cellVal(c.cells[i]);
          var r = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y));
          return dir === "ascending" ? r : -r;
        });
        rows.forEach(function (r) { tb.appendChild(r); });
      });
    });
  };

  /* ------------------------------------------------------------------ tables for the four story figures */
  function simpleTable(host, cols, rows, caption) {
    var t = el("table", "tbl");
    if (caption) t.appendChild(el("caption", null, esc(caption)));
    var th = "<thead><tr>" + cols.map(function (c) { return '<th scope="col"' + (c.num ? ' class="num"' : "") + ">" + esc(c.label) + "</th>"; }).join("") + "</tr></thead>";
    var tb = "<tbody>" + rows.map(function (r) {
      return "<tr>" + cols.map(function (c) { var v = r[c.key]; return "<td" + (c.num ? ' class="num"' : "") + ">" + (v == null ? "–" : c.fmt ? c.fmt(v) : esc(v)) + "</td>"; }).join("") + "</tr>";
    }).join("") + "</tbody>";
    t.insertAdjacentHTML("beforeend", th + tb);
    host.appendChild(t);
  }
  var GEN = {
    "fig-1": function (h) {
      simpleTable(h, [{ key: "source", label: "From" }, { key: "target", label: "To" }, { key: "value_kina_m", label: "K million", num: true, fmt: f1 },
        { key: "table", label: "Table" }], B.whole || [], "Kina millions, 2027 Budget. Source: 2027 Vol 1 (table per row).");
    },
    "fig-3": function (h) {
      var rows = (B.plans || []).map(function (r) { return { budget: r.budget + " plan", year: r.year, status: r.status, mpt: r.mpt, oth: r.tax_excl_mpt, debt: r.debt }; });
      simpleTable(h, [{ key: "budget", label: "Plan" }, { key: "year", label: "Year" }, { key: "status", label: "Status" },
        { key: "mpt", label: "Mining & petroleum tax", num: true, fmt: f0 }, { key: "oth", label: "All other tax", num: true, fmt: f0 },
        { key: "debt", label: "Debt", num: true, fmt: f0 }], rows, "Kina millions. Source: 2026 and 2027 Vol 1 Table 1.");
    },
    "fig-7": function (h) {
      simpleTable(h, [{ key: "category", label: "Area" }, { key: "kina_m", label: "K million", num: true, fmt: f1 },
        { key: "kina_per_person", label: "Kina per person", num: true, fmt: f0 }], B.perPerson || [],
        "2027 Budget; 2024 Census count 10,185,363. Source: 2027 Vol 1 Tables 7 and 22.");
    },
    "fig-9": function (h) {
      simpleTable(h, [{ key: "budget", label: "Budget" }, { key: "category", label: "Item" }, { key: "value_kina_m", label: "K million", num: true, fmt: f1 },
        { key: "share", label: "Share", num: true, fmt: function (v) { return d3.format(".1%")(v); } }], B.capital || [],
        "Source: 2026 and 2027 Vol 3A Table 4.");
    }
  };

  /* ------------------------------------------------------------------ build one card */
  K.cards = {};
  var TABS = [["table", "Table"], ["sources", "Sources & checks"], ["notes", "Notes"], ["export", "Export"]];
  function linkFor(id) {
    if (K.router && K.router.linkFor) return K.router.linkFor(id, true);
    return location.href.split("#")[0] + "#paper/" + id;
  }
  function copy(text) {
    if (K.router && K.router.copy) return K.router.copy(text);
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return Promise.reject(new Error("no clipboard"));
  }
  function flash(b, msg) {
    var old = b.getAttribute("data-label") || b.textContent;
    b.setAttribute("data-label", old);
    b.textContent = msg;
    clearTimeout(b._t); b._t = setTimeout(function () { b.textContent = old; }, 1600);
  }

  function build(fig) {
    var id = fig.id, cfg = FIGS[id] || { cav: [], units: "native" };
    var title = kids(fig, ".fig-title")[0], assert = kids(fig, ".fig-assert")[0], sub = kids(fig, ".fig-sub")[0];
    var views = kids(fig, ".views")[0], chart = kids(fig, "figure.chart")[0], vnote = kids(fig, ".view-note")[0];
    var notes = kids(fig, ".notes")[0], source = kids(fig, ".source")[0], links = kids(fig, ".fig-links")[0];
    var details = kids(fig, "details");
    var no = title ? plain(title.querySelector(".fig-no")) : "";
    var name = title ? plain(title).replace(no, "").trim() : id;

    // Tier 1: assertion header.
    var head = el("header", "fc-head");
    if (assert) head.appendChild(assert);
    if (title) head.appendChild(title);
    if (sub) head.appendChild(sub);
    var unitLine = el("p", "fc-unit");
    unitLine.hidden = true;
    head.appendChild(unitLine);
    var cl = el("button", "fc-copy", '<svg aria-hidden="true" viewBox="0 0 20 20" width="14" height="14"><path d="M8.5 11.5a3 3 0 0 0 4.2 0l2.6-2.6a3 3 0 0 0-4.2-4.2l-.9.9M11.5 8.5a3 3 0 0 0-4.2 0l-2.6 2.6a3 3 0 0 0 4.2 4.2l.9-.9" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg><span>Copy link</span>');
    cl.type = "button";
    cl.setAttribute("aria-label", "Copy link to " + (no || id).replace(/\.$/, ""));
    cl.addEventListener("click", function () {
      var url = linkFor(id), span = cl.querySelector("span");
      copy(url).then(function () { flash(span, "Copied"); }, function () { window.prompt("Copy this link:", url); });
    });
    head.appendChild(cl);

    // Tier 2: chart, views and the annotation toggle.
    var body = el("div", "fc-body");
    var ctl = el("div", "fc-controls");
    if (views) ctl.appendChild(views);
    kids(fig, ".xctl").forEach(function (x) { ctl.appendChild(x); }); // explorer cards' own controls
    var ann = el("div", "fc-ann", '<span class="fc-ann-k" id="' + id + '-ann-k">Annotations:</span>' +
      '<span class="seg" role="group" aria-labelledby="' + id + '-ann-k"><button type="button" data-ann="on" aria-pressed="true">On</button><button type="button" data-ann="off" aria-pressed="false">Off</button></span>');
    ann.addEventListener("click", function (e) {
      var b = e.target.closest("button[data-ann]");
      if (!b) return;
      var on = b.getAttribute("data-ann") === "on";
      fig.classList.toggle("ann-off", !on);
      ann.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
    });
    ctl.appendChild(ann);
    body.appendChild(ctl);
    if (chart) body.appendChild(chart);
    if (vnote) body.appendChild(vnote);

    // Tier 3: the audit tray.
    var tray = el("div", "fc-tray");
    var tbtn = el("button", "fc-tray-toggle", '<span class="fc-tray-k">Audit tray</span> <span class="fc-tray-list">Table · Sources &amp; checks · Notes · Export</span><svg aria-hidden="true" viewBox="0 0 12 12" width="11" height="11"><path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>');
    tbtn.type = "button";
    tbtn.setAttribute("aria-expanded", "false");
    tbtn.setAttribute("aria-controls", id + "-tray");
    var tbody = el("div", "fc-tray-body");
    tbody.id = id + "-tray";
    tbody.hidden = true;
    var tl = el("div", "fc-tabs");
    tl.setAttribute("role", "tablist");
    tl.setAttribute("aria-label", (no || id) + " audit tray");
    var panels = {};
    TABS.forEach(function (t, i) {
      var b = el("button", null, t[1]);
      b.type = "button"; b.id = id + "-tab-" + t[0];
      b.setAttribute("role", "tab"); b.setAttribute("aria-controls", id + "-tp-" + t[0]);
      b.setAttribute("aria-selected", i === 0 ? "true" : "false"); b.tabIndex = i === 0 ? 0 : -1;
      b.setAttribute("data-tab", t[0]);
      tl.appendChild(b);
      var p = el("div", "fc-panel fc-p-" + t[0]);
      p.id = id + "-tp-" + t[0]; p.setAttribute("role", "tabpanel"); p.setAttribute("aria-labelledby", b.id); p.tabIndex = 0;
      p.hidden = i !== 0;
      panels[t[0]] = p;
    });
    tbody.appendChild(tl);
    TABS.forEach(function (t) { tbody.appendChild(panels[t[0]]); });
    tray.appendChild(tbtn);
    tray.appendChild(tbody);

    // Table tab.
    var csv = links ? Array.prototype.filter.call(links.querySelectorAll("a"), function (a) { return /\.(csv|txt)$/.test(a.getAttribute("href") || ""); }) : [];
    var tblHost = el("div", "fc-tables");
    details.forEach(function (d, i) {
      var label = plain(d.querySelector("summary"));
      Array.prototype.slice.call(d.children).forEach(function (c) {
        if (c.tagName === "SUMMARY") return;
        if (i > 0 || !/Show the numbers/.test(label)) tblHost.appendChild(el("h4", "fc-h", esc(label)));
        tblHost.appendChild(c);
      });
      d.remove();
    });
    if (GEN[id]) { var gh = el("div", "fc-gen"); GEN[id](gh); tblHost.appendChild(gh); }
    panels.table.appendChild(tblHost);
    var legend = el("p", "fc-small fc-approx");
    legend.hidden = true;
    legend.innerHTML = '<span class="badge b-approx">≈</span> a year split that Treasury\'s table leaves blank, placed by the dataset to match the printed totals.';
    panels.table.appendChild(legend);
    panels.table.appendChild(el("p", "fc-small", "Click a column heading to sort. " + (csv.length ? "Full data: " + csv.map(function (a) { return '<a href="' + a.getAttribute("href") + '">' + esc(plain(a)) + "</a>"; }).join(" · ") : "")));

    // Sources & checks tab.
    if (source) panels.sources.appendChild(source);
    var chk = el("div", "fc-checks");
    var CS = window.CHECKS_SUMMARY;
    chk.innerHTML = '<p><span class="chk-badge ' + (CS && CS.failed ? "fail" : "ok") + '">' + (CS ? f0(CS.total) + " checks · " + f0(CS.failed) + " fail" : "Checks") +
      '</span> run every time the data are rebuilt. <a href="#audit/app-a">Appendix A</a> · <a href="data/checks.csv">checks.csv</a></p><div class="fc-chk-list" data-lazy="checks"></div>';
    panels.sources.appendChild(chk);
    if (csv.length) panels.sources.appendChild(el("p", "fc-small", "Data: " + csv.map(function (a) { return '<a href="' + a.getAttribute("href") + '">' + esc(a.getAttribute("href")) + "</a>"; }).join(" · ")));

    // Notes tab.
    if (notes) panels.notes.appendChild(notes);
    var cav = (cfg.cav || []).map(function (k) { return "<li>" + esc(CAV[k]) + "</li>"; }).join("");
    if (cav) panels.notes.appendChild(el("ul", "fc-cav", cav));
    var unitNote = el("p", "fc-small fc-unitnote");
    panels.notes.appendChild(unitNote);
    if (!notes && !cav) panels.notes.insertBefore(el("p", "fc-small", "No caveats beyond the source note."), unitNote);

    // Export tab.
    var exp = el("div", "fc-export");
    exp.innerHTML = '<p class="fc-exp-row"><span>Image</span><button type="button" data-f="png">PNG (2×)</button><button type="button" data-f="svg">SVG</button></p>' +
      '<p class="fc-exp-row"><span>Data</span>' + (csv.length ? csv.map(function (a) {
        var h = a.getAttribute("href"); return '<a class="btn" href="' + h + '" download>' + (/\.txt$/.test(h) ? "SankeyMATIC (.txt)" : esc(plain(a).replace(/\s*\(CSV\)/, "")) + " (CSV)") + "</a>";
      }).join("") : '<span class="fc-small">No separate file</span>') + "</p>";
    var tp = fig.closest(".tabpanel"), citeHash = tp ? "#explorer/" + tp.id.replace(/^explore-/, "") + "/" + id : "#paper/" + id;
    var cite = "[Author name] (2026). " + (no ? no + " " : "") + name + ". In: Following the kina: an open, checked reading of Papua New Guinea's 2027 National Budget, version 2027.2. " + CITE_URL + citeHash + ". Data: PNG Treasury, 2026 and 2027 National Budgets (CC BY 4.0).";
    exp.insertAdjacentHTML("beforeend", '<p class="fc-exp-k">Citation</p><p class="fc-cite">' + esc(cite) + '</p><p class="fc-exp-row"><button type="button" data-act="cite">Copy citation</button><button type="button" data-act="link">Copy link</button></p>');
    exp.addEventListener("click", function (e) {
      var b = e.target.closest("button");
      if (!b) return;
      if (b.getAttribute("data-f")) {
        if (!chart || !chart.querySelector("svg") || !K.saveFigure) { flash(b, "Chart not drawn"); return; }
        K.saveFigure(chart, b.getAttribute("data-f"));
      } else if (b.getAttribute("data-act") === "cite") {
        copy(cite).then(function () { flash(b, "Copied"); }, function () { window.prompt("Copy this citation:", cite); });
      } else if (b.getAttribute("data-act") === "link") {
        var u = linkFor(id);
        copy(u).then(function () { flash(b, "Copied"); }, function () { window.prompt("Copy this link:", u); });
      }
    });
    panels.export.appendChild(exp);
    if (links) links.remove();

    // Assemble.
    fig.innerHTML = "";
    fig.appendChild(head);
    fig.appendChild(body);
    fig.appendChild(tray);
    fig.classList.add("fig-card");

    var loadedChecks = false;
    function select(name, focus) {
      TABS.forEach(function (t) {
        var on = t[0] === name, b = tl.querySelector('[data-tab="' + t[0] + '"]');
        b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1;
        panels[t[0]].hidden = !on;
        if (on && focus) b.focus();
      });
      if (name === "table") {
        panels.table.querySelectorAll("table.tbl").forEach(K.tableSort);
        legend.hidden = !/≈/.test(panels.table.textContent.replace(legend.textContent, ""));
      }
      if (name === "sources" && !loadedChecks && K.need) {
        loadedChecks = true;
        K.whenData("checks", function () { listChecks(chk.querySelector(".fc-chk-list"), cfg.check); });
        K.need("checks").catch(function () { chk.querySelector(".fc-chk-list").textContent = "The check list did not load; see data/checks.csv."; });
      }
    }
    function open(name) {
      tbody.hidden = false; tbtn.setAttribute("aria-expanded", "true"); tray.classList.add("open");
      select(name || "table");
    }
    tbtn.addEventListener("click", function () {
      var o = tbody.hidden;
      tbody.hidden = !o; tbtn.setAttribute("aria-expanded", String(o)); tray.classList.toggle("open", o);
      if (o) select(tl.querySelector('[aria-selected="true"]').getAttribute("data-tab"));
    });
    tl.addEventListener("click", function (e) { var b = e.target.closest("[role=tab]"); if (b) select(b.getAttribute("data-tab")); });
    tl.addEventListener("keydown", function (e) {
      var i = TABS.map(function (t) { return t[0]; }).indexOf(tl.querySelector('[aria-selected="true"]').getAttribute("data-tab"));
      var n = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? TABS.length - 1 : null;
      if (n == null) return;
      e.preventDefault();
      select(TABS[(n + TABS.length) % TABS.length][0], true);
    });
    K.cards[id] = { el: fig, tray: tray, open: open, unitLine: unitLine, unitNote: unitNote, cfg: cfg };
  }

  function listChecks(host, re) {
    var CH = window.CHECKS;
    if (!host || !CH) return;
    var rows = CH.rows.filter(function (r) { return re && re.test(r.check); });
    if (!rows.length) { host.innerHTML = '<p class="fc-small">No check is specific to this figure; its inputs are covered by the checks in Appendix A.</p>'; return; }
    var by = { ok: 0, noted: 0, FAIL: 0 };
    rows.forEach(function (r) { by[r.status] = (by[r.status] || 0) + 1; });
    var shown = rows.filter(function (r) { return r.status !== "ok"; }).concat(rows.filter(function (r) { return r.status === "ok"; })).slice(0, 8);
    host.innerHTML = '<p><strong>' + rows.length + " checks on this figure's inputs:</strong> " + by.ok + " ok" + (by.noted ? ", " + by.noted + " noted (gaps in Treasury's own tables)" : "") +
      ", " + (by.FAIL || 0) + " fail.</p><ul class=\"fc-chk\">" + shown.map(function (r) {
        return '<li><span class="st-' + r.status + '">' + r.status + "</span> " + esc(r.check) + ' <span class="muted">(' + esc(r.published_in) + ")</span></li>";
      }).join("") + "</ul>" + (rows.length > shown.length ? '<p class="fc-small">… and ' + (rows.length - shown.length) + ' more in <a href="#audit/app-a">Appendix A</a>.</p>' : "");
  }

  /* ------------------------------------------------------------------ unit line and badge */
  K.figUnit = function (figId, ctx, reason) {
    var c = K.cards[figId];
    if (!c || !K.units) return;
    var u = K.units.current();
    if (reason) {
      K.units.native(c.el, reason);
      c.unitLine.hidden = true;
      c.unitNote.textContent = u === "nominal" ? "" : "Units: this figure stays in its own units because " + reason;
      return;
    }
    K.units.native(c.el, null);
    var lab = K.units.label(ctx || {});
    c.unitLine.hidden = u === "nominal";
    c.unitLine.innerHTML = '<span class="fc-unit-k">Units</span> ' + esc(lab) + (u === "usd" && K.units.provisional() ? ' <span class="badge b-prov">provisional</span>' : "");
    c.unitNote.textContent = "Units: " + lab + ". The table and the CSV keep kina as printed.";
  };

  function boot() {
    document.querySelectorAll(".fig[id^='fig-'], .fig.xcard").forEach(function (f) {
      try { build(f); } catch (e) { if (window.console) console.error(e); }
    });
    // Figures that stay in native units say so when another unit is chosen.
    function natives() {
      Object.keys(FIGS).forEach(function (id) { if (FIGS[id].units !== "amount" && FIGS[id].units !== "perPerson") K.figUnit(id, null, FIGS[id].units); });
    }
    natives();
    if (K.units) K.units.onChange(natives);
    // Print: every tray opens and shows all four tabs (see site.css @media print).
    window.addEventListener("beforeprint", function () {
      Object.keys(K.cards).forEach(function (id) { K.cards[id].open("table"); });
      document.querySelectorAll(".fc-panel").forEach(function (p) { p.hidden = false; });
    });
  }
  boot();
})();
