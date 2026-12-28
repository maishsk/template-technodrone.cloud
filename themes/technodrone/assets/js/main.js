/* ============================================================
   Technodrone — interactions
   Vanilla JS, IIFE, no globals. Progressive enhancement:
   everything degrades gracefully without JS.
   ============================================================ */
(function () {
  "use strict";

  var root = document.documentElement;
  var prefersReduced = window.matchMedia("(prefers-color-scheme: reduce)").matches ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Theme toggle (persisted) ----------
     Initial theme is resolved by a tiny inline script in <head>
     to avoid a flash of the wrong theme. Here we only handle the flip. */
  var THEME_KEY = "msk-theme";
  var themeToggle = document.getElementById("themeToggle");

  if (themeToggle) {
    themeToggle.addEventListener("click", function () {
      var next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
      root.setAttribute("data-theme", next);
      try {
        localStorage.setItem(THEME_KEY, next);
      } catch (e) {
        /* storage unavailable (private mode / file://) — ignore */
      }
    });
  }

  /* ---------- Nav scrolled state ---------- */
  var nav = document.getElementById("nav");

  function onScroll() {
    if (!nav) return;
    nav.classList.toggle("scrolled", window.scrollY > 12);
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Mobile menu ---------- */
  var hamburger = document.getElementById("hamburger");
  var navLinks = document.getElementById("navLinks");

  function closeMenu() {
    if (!hamburger || !navLinks) return;
    hamburger.classList.remove("open");
    navLinks.classList.remove("open");
    hamburger.setAttribute("aria-expanded", "false");
  }

  if (hamburger && navLinks) {
    hamburger.addEventListener("click", function () {
      var isOpen = hamburger.classList.toggle("open");
      navLinks.classList.toggle("open", isOpen);
      hamburger.setAttribute("aria-expanded", isOpen ? "true" : "false");
    });

    navLinks.addEventListener("click", function (e) {
      if (e.target.closest("a")) closeMenu();
    });
  }

  /* ---------- Scroll reveal ---------- */
  var revealEls = Array.prototype.slice.call(document.querySelectorAll(".reveal"));

  if (prefersReduced || !("IntersectionObserver" in window)) {
    revealEls.forEach(function (el) {
      el.classList.add("in");
    });
  } else {
    var revealObserver = new IntersectionObserver(
      function (entries, observer) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var el = entry.target;
          var siblings = Array.prototype.slice.call(
            el.parentElement ? el.parentElement.querySelectorAll(".reveal") : [el]
          );
          var idx = siblings.indexOf(el);
          el.style.transitionDelay = (idx > 0 ? Math.min(idx, 6) * 0.06 : 0) + "s";
          el.classList.add("in");
          observer.unobserve(el);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
    );

    revealEls.forEach(function (el) {
      revealObserver.observe(el);
    });
  }

  /* Signal to the inline failsafe (see footer) that reveal wiring ran, so it
     won't prematurely reveal below-the-fold sections that are waiting on scroll. */
  root.classList.add("reveal-ready");

  /* ---------- Animated counters ---------- */
  var statsRow = document.getElementById("stats");

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function runCounters() {
    var nums = Array.prototype.slice.call(statsRow.querySelectorAll("[data-count]"));
    nums.forEach(function (el) {
      var target = parseInt(el.getAttribute("data-count"), 10) || 0;
      var suffix = el.getAttribute("data-suffix") || "";

      if (prefersReduced) {
        el.textContent = target + suffix;
        return;
      }

      var duration = 1400;
      var start = null;

      function step(ts) {
        if (start === null) start = ts;
        var progress = Math.min((ts - start) / duration, 1);
        var value = Math.round(easeOutCubic(progress) * target);
        el.textContent = value + (progress >= 1 ? suffix : "");
        if (progress < 1) requestAnimationFrame(step);
      }

      requestAnimationFrame(step);
    });
  }

  if (statsRow) {
    if (!("IntersectionObserver" in window)) {
      runCounters();
    } else {
      var statsObserver = new IntersectionObserver(
        function (entries, observer) {
          entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            runCounters();
            observer.disconnect();
          });
        },
        { threshold: 0.4 }
      );
      statsObserver.observe(statsRow);
    }
  }
})();
