/* Home page upgrade, 9.12.2026: the "ואז מצלמים." dive, the works index, curtain photos, desktop cursor.
   Runs after main.js (both deferred). Nothing here is needed to read or use the page. */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const gs = window.gsap, ST = window.ScrollTrigger;
  const motion = !reduce && !!(gs && ST);
  if (motion) gs.registerPlugin(ST);

  // ===== "ואז מצלמים.": an ivory sheet with the words cut out of it (SVG mask), the film behind it.
  // Scrolling scales the sheet around the middle of the first letter's stroke until the film fills the screen.
  const cine = $(".cine");
  if (cine && motion) {
    const mask = $(".cine-mask", cine), svg = $("svg", mask), cut = $("text", svg), cutBox = cut.parentNode;
    cine.classList.add("is-live");
    const LINES = ["ואז", "מצלמים."];
    const layout = () => {
      const W = mask.clientWidth, H = mask.clientHeight;
      if (!W || !H) return;
      svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
      $$("rect", svg).forEach((r) => { r.setAttribute("width", W); r.setAttribute("height", H); });
      const two = W < 900;
      const lines = two ? LINES : [LINES.join(" ")];
      // one <text> per line, never <tspan>s inside one <text>: Safari (iPhone) runs the bidi of all
      // the tspans together and scrambles the letters between the lines ("מצל" / "ואזמים.")
      $$("text", cutBox).forEach((t) => { if (t !== cut) t.remove(); });
      const texts = lines.map((t, i) => {
        const el = i ? cut.cloneNode(false) : cut;
        el.textContent = t;
        if (i) cutBox.appendChild(el);
        return el;
      });
      // fit: widest line ≈ 88% of the width, and the block no taller than ~62% of the screen
      let F = 100;
      texts.forEach((t) => t.setAttribute("font-size", F));
      const widest = Math.max(...texts.map((t) => t.getComputedTextLength())) || 1;
      F = Math.min(F * (W * (two ? 0.9 : 0.86)) / widest, (H * 0.62) / (lines.length * 0.9));
      const gap = F * 0.9, y0 = H / 2 - ((lines.length - 1) * gap) / 2 + F * 0.36;
      texts.forEach((t, i) => { t.setAttribute("font-size", F); t.setAttribute("x", W / 2); t.setAttribute("y", y0 + i * gap); });
      aim(F, y0);
    };
    // the zoom must land inside ink, not in the paper between letters: draw the first letter (ו)
    // on a canvas, find the middle of its stroke, and use that as the transform origin
    const aim = (F, baseline) => {
      let ox = 0, oy = baseline - F * 0.3;
      try {
        const ext = cut.getExtentOfChar(0);
        ox = ext.x + ext.width / 2;
        const cs = getComputedStyle(cut), cv = document.createElement("canvas");
        const cx = cv.getContext("2d", { willReadFrequently: true });
        const font = `${cs.fontWeight} ${F}px ${cs.fontFamily}`;
        cx.font = font;
        const m = cx.measureText("ו");
        cv.width = Math.ceil(m.width) + 4; cv.height = Math.ceil(F * 1.4);
        cx.font = font; cx.fillStyle = "#000";
        const base = Math.ceil(F);
        cx.fillText("ו", 2, base);
        const asc = m.actualBoundingBoxAscent || F * 0.7;
        const rowY = Math.round(base - asc * 0.45);
        const row = cx.getImageData(0, rowY, cv.width, 1).data;
        let best = 0, run = 0, start = 0;
        for (let i = 0; i <= cv.width; i++) {
          const ink = i < cv.width && row[i * 4 + 3] > 160;
          if (ink) { if (!run) start = i; run++; }
          else if (run) { if (run > best) { best = run; ox = ext.x + (start - 2) + run / 2; } run = 0; }
        }
        oy = baseline - asc * 0.45;
      } catch (e) { /* keep the rough centre */ }
      mask.style.setProperty("--ox", ox + "px");
      mask.style.setProperty("--oy", oy + "px");
    };
    layout();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { layout(); ST.refresh(); });
    let rw = innerWidth;
    addEventListener("resize", () => { if (innerWidth !== rw) { rw = innerWidth; layout(); } });
    const tl = gs.timeline({ scrollTrigger: { trigger: cine, start: "top top", end: "bottom bottom", scrub: 0.6 } });
    tl.to(mask, { scale: 1.7, ease: "none", duration: 0.3 }, 0)
      .to(mask, { scale: 110, ease: "power3.in", duration: 0.7 }, 0.3)
      .to(mask, { opacity: 0, ease: "none", duration: 0.2 }, 0.72)
      .to(".cine-hint", { opacity: 0, duration: 0.12 }, 0)
      .to([".cine-after", ".cine .film-credit"], { opacity: 1, duration: 0.18 }, 0.82);
  }

  // ===== Works index: on a computer the film frame follows the mouse and tilts with its speed
  const fl = $(".wx-float");
  if (fl && fine && !reduce) {
    const img = $("img", fl);
    let x = innerWidth / 2, y = innerHeight / 2, cx = x, cy = y, on = false, s = 0.6, live = false;
    addEventListener("mousemove", (e) => { x = e.clientX; y = e.clientY; }, { passive: true });
    const tick = () => {
      cx += (x - cx) * 0.14; cy += (y - cy) * 0.14;
      s += ((on ? 1 : 0.6) - s) * 0.12;
      const rot = Math.max(-9, Math.min(9, (x - cx) * 0.06));
      fl.style.transform = `translate3d(${cx}px, ${cy}px, 0) translate(-50%, -50%) rotate(${rot}deg) scale(${s})`;
      if (on || Math.abs(s - 0.6) > 0.01) requestAnimationFrame(tick); else live = false;
    };
    $$(".wx-row").forEach((row) => {
      row.addEventListener("mouseenter", () => {
        img.src = row.dataset.img; on = true; fl.classList.add("is-on");
        if (!live) { live = true; cx = x; cy = y; requestAnimationFrame(tick); }
      });
      row.addEventListener("mouseleave", () => { on = false; fl.classList.remove("is-on"); });
    });
  }

  // ===== Photos open like a curtain and drift inside their frame
  if (!reduce && "IntersectionObserver" in window) {
    $$(".page-home .side img, .page-home .about-photo img, .page-home .yt-photo img").forEach((im) => {
      const w = document.createElement("div");
      w.className = "curtain";
      im.parentNode.insertBefore(w, im); w.appendChild(im);
      // a box clipped to nothing never reports as visible, so watch its frame instead
      const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { w.classList.add("is-open"); io.disconnect(); } }), { threshold: 0.2 });
      io.observe(w.parentNode);
      if (motion) gs.fromTo(im, { scale: 1.16, yPercent: -4 }, { scale: 1.02, yPercent: 4, ease: "none", scrollTrigger: { trigger: w, start: "top bottom", end: "bottom top", scrub: true } });
    });
  }

  // ===== Desktop cursor and pill buttons that lean towards the pointer
  if (fine && !reduce) {
    const c = document.createElement("div");
    c.className = "home-cursor is-hidden"; c.setAttribute("aria-hidden", "true"); c.innerHTML = "<span>לצפייה</span>";
    document.body.appendChild(c);
    let x = -100, y = -100, cx = x, cy = y, moving = false;
    const tick = () => {
      cx += (x - cx) * 0.22; cy += (y - cy) * 0.22;
      c.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
      if (Math.abs(x - cx) + Math.abs(y - cy) > 0.3) requestAnimationFrame(tick); else moving = false;
    };
    addEventListener("mousemove", (e) => {
      x = e.clientX; y = e.clientY;
      if (c.classList.contains("is-hidden") && !e.target.closest(".wx-row")) { cx = x; cy = y; c.classList.remove("is-hidden"); }
      if (!moving) { moving = true; requestAnimationFrame(tick); }
    }, { passive: true });
    document.documentElement.addEventListener("mouseleave", () => c.classList.add("is-hidden"));
    document.addEventListener("mouseover", (e) => {
      c.classList.toggle("is-big", !!e.target.closest(".sit-ex, .work-tile, .about-play"));
      c.classList.toggle("is-hidden", !!e.target.closest(".wx-row, .modal"));
    });
    // the button leans towards the pointer, so the pointer always stays inside it (no flicker at the edge)
    $$(".page-home main .btn").forEach((b) => {
      b.addEventListener("mousemove", (e) => { const r = b.getBoundingClientRect(); b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.2}px, ${(e.clientY - r.top - r.height / 2) * 0.28}px)`; });
      b.addEventListener("mouseleave", () => { b.style.transform = ""; });
    });
  }
  if (ST) addEventListener("load", () => ST.refresh());
})();
