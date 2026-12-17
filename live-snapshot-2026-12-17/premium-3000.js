/* 3000-PREMIUM-LANE-C-2026-12-17 — light trails + scroll reveal + card tilt.
   $0, no deps, respects prefers-reduced-motion, pauses when tab hidden. */
(function () {
  "use strict";
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Scroll reveal */
  try {
    var targets = document.querySelectorAll(
      "section,.card,[class*='card'],[class*='tile'],article,h2"
    );
    if (!reduced && "IntersectionObserver" in window && targets.length) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) { e.target.classList.add("p3k-in"); io.unobserve(e.target); }
        });
      }, { threshold: 0.08, rootMargin: "0px 0px -4% 0px" });
      var n = 0;
      targets.forEach(function (el) {
        if (n++ > 140) return;
        var r = el.getBoundingClientRect();
        if (r.top > window.innerHeight * 0.92) { el.classList.add("p3k-reveal"); io.observe(el); }
      });
    }
  } catch (e) { /* reveal is decorative only */ }

  /* Subtle pointer tilt on cards (fine pointers only) */
  try {
    if (!reduced && window.matchMedia("(pointer:fine)").matches) {
      document.querySelectorAll(".card,[class*='card'],[class*='tile']").forEach(function (el) {
        el.addEventListener("pointermove", function (ev) {
          var r = el.getBoundingClientRect();
          var x = (ev.clientX - r.left) / r.width - 0.5;
          var y = (ev.clientY - r.top) / r.height - 0.5;
          el.style.transform = "translateY(-5px) perspective(900px) rotateX(" +
            (-y * 4).toFixed(2) + "deg) rotateY(" + (x * 5).toFixed(2) + "deg)";
        });
        el.addEventListener("pointerleave", function () { el.style.transform = ""; });
      });
    }
  } catch (e) { /* decorative */ }

  /* Light trails */
  if (reduced) return;
  var canvas = document.createElement("canvas");
  canvas.id = "p3k-trails";
  canvas.setAttribute("aria-hidden", "true");
  document.body.appendChild(canvas);
  var ctx = canvas.getContext("2d");
  var colors = ["0,140,255", "0,245,255", "157,77,255", "255,45,170"];
  var W = 0, H = 0, streaks = [], raf = null;
  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    canvas.style.width = W + "px"; canvas.style.height = H + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function spawn() {
    var fromLeft = Math.random() < 0.5;
    return {
      x: fromLeft ? -160 : W + 160,
      y: Math.random() * H * 0.85,
      vx: (fromLeft ? 1 : -1) * (1.6 + Math.random() * 3.4),
      vy: (Math.random() - 0.5) * 0.55,
      len: 90 + Math.random() * 190,
      c: colors[(Math.random() * colors.length) | 0],
      a: 0.10 + Math.random() * 0.22,
      w: 1 + Math.random() * 1.8
    };
  }
  function frame() {
    ctx.clearRect(0, 0, W, H);
    if (streaks.length < 14 && Math.random() < 0.10) streaks.push(spawn());
    streaks = streaks.filter(function (s) { return s.x > -340 && s.x < W + 340; });
    streaks.forEach(function (s) {
      s.x += s.vx; s.y += s.vy;
      var tailX = s.x - Math.sign(s.vx) * s.len;
      var g = ctx.createLinearGradient(tailX, s.y, s.x, s.y);
      g.addColorStop(0, "rgba(" + s.c + ",0)");
      g.addColorStop(1, "rgba(" + s.c + "," + s.a + ")");
      ctx.strokeStyle = g; ctx.lineWidth = s.w; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(tailX, s.y - s.vy * 18); ctx.lineTo(s.x, s.y); ctx.stroke();
      ctx.fillStyle = "rgba(" + s.c + "," + Math.min(1, s.a + 0.25) + ")";
      ctx.beginPath(); ctx.arc(s.x, s.y, s.w * 1.15, 0, 6.2832); ctx.fill();
    });
    raf = requestAnimationFrame(frame);
  }
  resize();
  window.addEventListener("resize", resize, { passive: true });
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) { if (raf) cancelAnimationFrame(raf); raf = null; }
    else if (!raf) raf = requestAnimationFrame(frame);
  });
  raf = requestAnimationFrame(frame);
})();
