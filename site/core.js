/* Following the kina: shared core, loaded before every other site script.
   - window.KINA: one namespace shared by site.js, explore.js, paper.js, story.js and router.js
   - KINA.PAL: the colour tokens (same values as scripts/common.py and the CSS custom properties)
   - lazy data bundles: heavy payloads are fetched only when a reader opens the mode that needs them

   Lazy-load hook pattern:
     KINA.whenData("explore", fn)  run fn once window.EXPLORE exists (now, or after it loads)
     KINA.need("explore")          start loading (idempotent); returns a Promise
   Hooks registered with whenData run before need()'s Promise resolves, so code chained on
   need(...).then(...) can rely on the charts the hooks draw.
   Elements with data-lazy="<bundle>" get data-state="loading" | "loaded" | "error" for CSS. */
(function () {
  "use strict";
  var K = window.KINA = window.KINA || {};

  K.PAL = {
    resource: "#e0601f", blue: "#257de0", red: "#ec4647", aqua: "#009e7f", violet: "#6a4ce2",
    ochre: "#b7791f", green: "#008a17", grey: "#8a8a8a", ink: "#191919", ink2: "#5c5c5c",
    varUp: "#0f6b7a", varDown: "#8b1e5b"
  };

  var BUNDLES = {
    explore: { src: "site/explore-data.js", global: "EXPLORE", size: "about 420 KB" },
    checks: { src: "site/checks-data.js", global: "CHECKS", size: "about 75 KB" },
    search: { src: "site/search-index.js", global: "SEARCH", size: "about 170 KB" }
  };
  var state = {}, hooks = {}, promises = {};

  function mark(name, s) {
    state[name] = s;
    var els = document.querySelectorAll('[data-lazy="' + name + '"]');
    for (var i = 0; i < els.length; i++) els[i].setAttribute("data-state", s);
  }
  function runHooks(name) {
    var list = hooks[name] || [];
    hooks[name] = [];
    list.forEach(function (fn) { try { fn(); } catch (e) { if (window.console) console.error(e); } });
  }
  function loaded(name) { var b = BUNDLES[name]; return !!(b && window[b.global]); }

  K.bundles = BUNDLES;
  K.isLoaded = loaded;

  K.whenData = function (name, fn) {
    if (loaded(name)) { try { fn(); } catch (e) { if (window.console) console.error(e); } return; }
    (hooks[name] = hooks[name] || []).push(fn);
  };

  K.need = function (name) {
    var b = BUNDLES[name];
    if (!b) return Promise.reject(new Error("Unknown bundle " + name));
    if (promises[name]) return promises[name];
    if (loaded(name)) { mark(name, "loaded"); runHooks(name); return (promises[name] = Promise.resolve()); }
    mark(name, "loading");
    promises[name] = new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = b.src;
      s.async = true;
      s.onload = function () { mark(name, "loaded"); runHooks(name); resolve(); };
      s.onerror = function () { mark(name, "error"); delete promises[name]; reject(new Error("Could not load " + b.src)); };
      document.head.appendChild(s);
    });
    return promises[name];
  };
})();
