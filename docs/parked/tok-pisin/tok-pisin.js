/* Following the kina: language of the Brief (edition 2027.3, phase 6).
   The pill "English | Tok Pisin Brief" (#lang-switch) shows at the top of Brief mode. Tok Pisin shows #tpi-brief in
   place of the English abstract and key findings; Figure 1, the tools and the takeaways below stay in English.
   Hash: #brief?lang=tpi (English is the default and is omitted; ?lang=en is accepted). Loaded before router.js,
   which appends K.lang.params() to Brief hashes and calls K.lang.fromParams() on navigation.
   Without JavaScript both the Tok Pisin and the English text show.
   API: KINA.lang = { current(), set(lang, {silent}), params(), fromParams(p), onChange(fn) } */
(function () {
  "use strict";
  var K = window.KINA = window.KINA || {};
  var body = document.body;
  var LANGS = ["en", "tpi"];
  var cur = "en", subs = [];

  function norm(l) { return LANGS.indexOf(l) >= 0 ? l : "en"; }
  function paint() {
    body.setAttribute("data-lang", cur);
    Array.prototype.forEach.call(document.querySelectorAll("#lang-switch [data-lang-set]"), function (a) {
      a.setAttribute("aria-pressed", a.getAttribute("data-lang-set") === cur ? "true" : "false");
    });
  }
  function set(l, opt) {
    l = norm(l);
    opt = opt || {};
    var changed = l !== cur;
    cur = l;
    paint();
    if (!changed) return;
    subs.forEach(function (fn) { try { fn(cur); } catch (e) { /* keep going */ } });
    if (!opt.silent && K.router && K.router.sync) K.router.sync();
  }
  // Initial state from the hash, before router.js boots.
  var m = /[?&]lang=([a-z]+)/.exec(location.hash || "");
  cur = norm(m ? m[1] : "en");
  body.classList.add("has-lang");
  paint();

  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("[data-lang-set]");
    if (!a || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    e.stopPropagation();
    var l = a.getAttribute("data-lang-set");
    var inPill = !!a.closest("#lang-switch");
    set(l);
    // Leaving the Tok Pisin text from its own link: go to the top of the English Brief.
    var target = document.getElementById(l === "tpi" ? "tpi-brief" : "abstract");
    if (!inPill && target) target.scrollIntoView({ block: "start" });
    if (inPill) { var pill = document.getElementById("lang-switch"); if (pill && pill.getBoundingClientRect().top < 0) pill.scrollIntoView({ block: "start" }); }
  }, true);

  K.lang = {
    current: function () { return cur; },
    set: set,
    params: function () { return cur === "en" ? {} : { lang: cur }; },
    fromParams: function (p) { set((p && p.lang) || "en", { silent: true }); },
    onChange: function (fn) { subs.push(fn); }
  };
})();
