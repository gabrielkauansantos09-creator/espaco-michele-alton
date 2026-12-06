/* Espaço Michele Alton — interações */

(function () {
  "use strict";

  var reduce = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  var fine = !!(window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches);

  /* ── ano ── */
  var year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());

  /* ── entrada do hero ── */
  window.requestAnimationFrame(function () {
    window.requestAnimationFrame(function () {
      document.body.classList.add("is-ready");
    });
  });

  /* ── progresso ── */
  var bar = document.getElementById("progress");
  var ticking = false;
  function paintProgress() {
    ticking = false;
    if (!bar) return;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    var p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    bar.style.transform = "scaleX(" + p + ")";
  }
  function requestProgress() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(paintProgress);
  }
  window.addEventListener("scroll", requestProgress, { passive: true });
  window.addEventListener("resize", requestProgress);
  paintProgress();

  /* ── header: esconde ao descer, mostra ao subir ── */
  var head = document.getElementById("head");
  var lastY = window.scrollY;
  var headTicking = false;
  function paintHead() {
    headTicking = false;
    if (!head) return;
    var y = window.scrollY;
    head.classList.toggle("is-stuck", y > 8);
    if (y > lastY && y > 220 && !document.body.classList.contains("menu-open")) {
      head.classList.add("is-hidden");
    } else {
      head.classList.remove("is-hidden");
    }
    lastY = y;
  }
  window.addEventListener("scroll", function () {
    if (headTicking) return;
    headTicking = true;
    window.requestAnimationFrame(paintHead);
  }, { passive: true });

  /* ── menu mobile ── */
  var menuBtn = document.getElementById("menuBtn");
  var nav = document.getElementById("nav");
  function setMenu(open) {
    document.body.classList.toggle("menu-open", open);
    if (menuBtn) {
      menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
      menuBtn.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
    }
  }
  if (menuBtn) {
    menuBtn.addEventListener("click", function () {
      setMenu(!document.body.classList.contains("menu-open"));
    });
  }
  if (nav) {
    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) setMenu(false);
    });
  }
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") setMenu(false);
  });
  window.addEventListener("resize", function () {
    if (window.innerWidth > 860) setMenu(false);
  });

  /* ── revelações ── */
  function onScreen(el) {
    var r = el.getBoundingClientRect();
    var vh = window.innerHeight || document.documentElement.clientHeight;
    return r.top < vh * 0.94 && r.bottom > 0;
  }
  /* Varredura por scroll (sem depender de IntersectionObserver,
     que pode não disparar com a aba em segundo plano). */
  var pending = [];
  function watch(selector, className) {
    Array.prototype.forEach.call(document.querySelectorAll(selector), function (el) {
      el.dataset.watchClass = className;
      pending.push(el);
    });
  }
  function sweep() {
    if (!pending.length) return;
    var vh = window.innerHeight || document.documentElement.clientHeight;
    pending = pending.filter(function (el) {
      var r = el.getBoundingClientRect();
      var visible = reduce || (r.top < vh * 0.94 && r.bottom > 0);
      if (!visible) return true;
      el.classList.add(el.dataset.watchClass || "in");
      delete el.dataset.watchClass;
      return false;
    });
  }
  watch(".reveal", "in");
  watch(".clip", "in");
  watch(".rule", "in");
  sweep();

  var sweepTicking = false;
  function requestSweep() {
    if (sweepTicking) return;
    sweepTicking = true;
    window.requestAnimationFrame(function () {
      sweepTicking = false;
      sweep();
    });
  }
  window.addEventListener("scroll", requestSweep, { passive: true });
  window.addEventListener("resize", requestSweep);
  window.addEventListener("load", requestSweep);

  /* ── contadores ── */
  function format(value, decimals) {
    return value.toFixed(decimals).replace(".", ",");
  }
  function countUp(el) {
    var target = parseFloat(el.getAttribute("data-count"));
    var decimals = parseInt(el.getAttribute("data-decimals") || "0", 10);
    if (isNaN(target)) return;
    if (reduce) {
      el.textContent = format(target, decimals);
      return;
    }
    var start = performance.now();
    var duration = 1700;
    function frame(now) {
      var t = Math.min(1, (now - start) / duration);
      var eased = 1 - Math.pow(1 - t, 4);
      el.textContent = format(target * eased, decimals);
      if (t < 1) window.requestAnimationFrame(frame);
    }
    window.requestAnimationFrame(frame);
  }
  var counters = Array.prototype.slice.call(document.querySelectorAll("[data-count]"));
  if (counters.length) {
    if (!("IntersectionObserver" in window) || reduce) {
      counters.forEach(countUp);
    } else {
      var co = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          countUp(entry.target);
          co.unobserve(entry.target);
        });
      }, { threshold: 0.5 });
      counters.forEach(function (el) { co.observe(el); });
    }
  }

  /* ── parallax discreto ── */
  var parallaxItems = Array.prototype.slice.call(document.querySelectorAll("[data-parallax]"));
  var pTicking = false;
  function paintParallax() {
    pTicking = false;
    var vh = window.innerHeight;
    parallaxItems.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) return;
      var offset = (r.top + r.height / 2 - vh / 2) * -0.035;
      offset = Math.max(-16, Math.min(16, offset));
      el.style.transform = "translate3d(0," + offset.toFixed(2) + "px,0)";
    });
  }
  if (parallaxItems.length && !reduce) {
    window.addEventListener("scroll", function () {
      if (pTicking) return;
      pTicking = true;
      window.requestAnimationFrame(paintParallax);
    }, { passive: true });
    window.addEventListener("resize", paintParallax);
    paintParallax();
  }

  /* ── cursor ── */
  if (fine && !reduce) {
    var ring = document.createElement("div");
    ring.className = "cursor-ring";
    document.body.appendChild(ring);

    var rx = window.innerWidth / 2;
    var ry = window.innerHeight / 2;
    var tx = rx;
    var ty = ry;
    var shown = false;

    document.addEventListener("pointermove", function (e) {
      tx = e.clientX;
      ty = e.clientY;
      if (!shown) {
        shown = true;
        ring.style.opacity = "1";
      }
      var interactive = e.target.closest("a, button");
      ring.classList.toggle("is-active", !!interactive);
    }, { passive: true });

    document.addEventListener("pointerleave", function () {
      ring.style.opacity = "0";
    });

    (function follow() {
      rx += (tx - rx) * 0.18;
      ry += (ty - ry) * 0.18;
      ring.style.transform = "translate3d(" + rx.toFixed(1) + "px," + ry.toFixed(1) + "px,0)";
      window.requestAnimationFrame(follow);
    })();
  }

  /* ── aberto / fechado (fuso de Brasília) ── */
  var statusEl = document.getElementById("status");
  var statusText = document.getElementById("statusText");

  function clock() {
    try {
      var parts = new Intl.DateTimeFormat("en-US", {
        timeZone: "America/Sao_Paulo",
        weekday: "short",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false
      }).formatToParts(new Date());
      var m = {};
      parts.forEach(function (p) { m[p.type] = p.value; });
      var days = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
      return { day: days[m.weekday], hour: parseInt(m.hour, 10) % 24 };
    } catch (err) {
      var d = new Date();
      return { day: d.getDay(), hour: d.getHours() };
    }
  }

  function renderStatus() {
    if (!statusEl || !statusText) return;
    var now = clock();
    var openDay = now.day >= 1 && now.day <= 6;
    var open = openDay && now.hour >= 7 && now.hour < 18;
    statusEl.classList.toggle("is-open", open);
    statusEl.classList.toggle("is-closed", !open);
    statusText.textContent = open ? "Aberto agora" : "Fechado agora";
  }
  renderStatus();
  window.setInterval(renderStatus, 60000);
})();
