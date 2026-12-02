/* ==========================================================================
   Sarv Pariksha — Documentation Hub
   Progressive enhancement only. The page is fully readable with JS disabled.
   ========================================================================== */
(function () {
  "use strict";

  var reduce = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------------------------------------------------------- reveal on view */
  var items = document.querySelectorAll(".rv");

  if (!items.length) return;

  if (reduce || !("IntersectionObserver" in window)) {
    items.forEach(function (el) { el.classList.add("in"); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add("in");
        io.unobserve(e.target);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });

    items.forEach(function (el) { io.observe(el); });

    /* Anything already in view on load should not wait for a scroll. */
    window.addEventListener("load", function () {
      items.forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.top < window.innerHeight && r.bottom > 0) el.classList.add("in");
      });
    });
  }

  /* ------------------------------------------------------------- copy email */
  var btn = document.getElementById("copyBtn");
  var label = document.getElementById("copyLabel");

  function writeClipboard(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    /* Fallback for plain http / older browsers. */
    return new Promise(function (resolve, reject) {
      try {
        var ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.cssText = "position:fixed;top:-1000px;opacity:0";
        document.body.appendChild(ta);
        ta.select();
        var ok = document.execCommand("copy");
        document.body.removeChild(ta);
        ok ? resolve() : reject(new Error("execCommand failed"));
      } catch (err) { reject(err); }
    });
  }

  if (btn && label) {
    btn.addEventListener("click", function () {
      var text = btn.getAttribute("data-copy") || "";
      writeClipboard(text).then(function () {
        label.textContent = "Copied!";
        btn.classList.add("ok");
        setTimeout(function () {
          label.textContent = "Copy address";
          btn.classList.remove("ok");
        }, 1900);
      }).catch(function () {
        label.textContent = "Select it manually";
        setTimeout(function () { label.textContent = "Copy address"; }, 2400);
      });
    });
  }

  /* ----------------------------------------------------------- back to top */
  var toTop = document.getElementById("toTop");
  if (toTop) {
    toTop.addEventListener("click", function (e) {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    });
  }

  /* --------------------------------------------------- active section in nav */
  var links = Array.prototype.slice.call(document.querySelectorAll('.nav a[href^="#"]'));
  if (links.length && "IntersectionObserver" in window) {
    var byId = {};
    links.forEach(function (a) { byId[a.getAttribute("href").slice(1)] = a; });

    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var a = byId[e.target.id];
        if (!a) return;
        if (e.isIntersecting) {
          links.forEach(function (l) { l.removeAttribute("aria-current"); l.style.color = ""; });
          a.setAttribute("aria-current", "true");
          a.style.color = "var(--fg)";
        }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });

    Object.keys(byId).forEach(function (id) {
      var s = document.getElementById(id);
      if (s) spy.observe(s);
    });
  }

  /* ---------------------------------------------- footer year (auto-update) */
  var yr = document.getElementById("year");
  if (yr) yr.textContent = String(new Date().getFullYear());
})();
