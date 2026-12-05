/* Yasmin Communications — shared JS (redesign 2026) */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  // Mobile nav
  window.toggleMobileMenu = function (force) {
    const links = $("#navLinks");
    const btn = $(".nav-toggle");
    if (!links) return;
    const open = typeof force === "boolean" ? force : !links.classList.contains("open");
    links.classList.toggle("open", open);
    document.body.classList.toggle("nav-open", open);
    if (btn) btn.setAttribute("aria-expanded", open ? "true" : "false");
  };
  $$("#navLinks a").forEach((a) =>
    a.addEventListener("click", () => {
      if (window.innerWidth < 980) window.toggleMobileMenu(false);
    })
  );

  document.documentElement.classList.add("js");

  // Sticky header treatment on scroll
  const header = $(".site-header");
  if (header) {
    const setHdr = () => document.documentElement.style.setProperty("--hdr", header.offsetHeight + "px");
    setHdr();
    window.addEventListener("resize", setHdr, { passive: true });
    const onHdr = () => header.classList.toggle("is-scrolled", window.scrollY > 16);
    window.addEventListener("scroll", onHdr, { passive: true });
    onHdr();
  }

  // Hero: muted autoplay loop at the active breakpoint only, so phones never
  // download the desktop file. A muted loop still plays under reduced motion.
  // If iOS blocks autoplay (Low Power Mode), start on first touch or scroll.
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isDesktop = window.matchMedia("(min-width: 900px)").matches;
  const reduceData = window.matchMedia("(prefers-reduced-data: reduce)").matches;

  function armHeroGesture(video) {
    if (video.dataset.gestureArmed) return;
    video.dataset.gestureArmed = "1";
    const evs = ["touchstart", "pointerdown", "click", "scroll"];
    const tryPlay = () => {
      video.muted = true;
      video.playsInline = true;
      const p = video.play();
      if (p && typeof p.then === "function") {
        p.then(() => {
          video.classList.add("is-ready");
          evs.forEach((e) => window.removeEventListener(e, tryPlay));
        }).catch(() => {});
      }
    };
    evs.forEach((e) => window.addEventListener(e, tryPlay, { passive: true }));
  }

  function loadHeroLoop(video) {
    if (!video || video.dataset.loaded || !video.dataset.src) return;
    video.dataset.loaded = "1";
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.loop = true;
    video.setAttribute("muted", "");
    video.setAttribute("playsinline", "");
    video.setAttribute("webkit-playsinline", "");
    video.preload = "auto";
    video.addEventListener("error", () => {
      video.removeAttribute("src");
      video.load();
      video.classList.remove("is-ready");
    }, { once: true });
    const attemptPlay = () => {
      video.muted = true;
      const playPromise = video.play();
      if (playPromise && typeof playPromise.then === "function") {
        playPromise.then(() => {
          video.classList.add("is-ready");
        }).catch(() => {
          armHeroGesture(video);
        });
      } else if (!video.paused) {
        video.classList.add("is-ready");
      } else {
        armHeroGesture(video);
      }
    };
    video.addEventListener("loadeddata", attemptPlay, { once: true });
    video.src = video.dataset.src;
    video.load();
  }
  if (!reduceData) {
    loadHeroLoop(isDesktop ? $("#heroVideoDesktop") : $("#heroVideoMobile"));
  }
  const film = $(".film-video");
  if (film && !reduceData) {
    film.dataset.src = isDesktop ? film.dataset.srcDesktop : film.dataset.srcMobile;
    if ("IntersectionObserver" in window) {
      const near = new IntersectionObserver((es) => {
        if (es.some((e) => e.isIntersecting)) { near.disconnect(); loadHeroLoop(film); }
      }, { threshold: 0.35 });
      near.observe(film);
      const seen = new IntersectionObserver((es) => es.forEach((e) => {
        if (!film.dataset.loaded) return;
        if (e.isIntersecting) { const pr = film.play(); if (pr && pr.catch) pr.catch(() => {}); } else film.pause();
      }), { threshold: 0.05 });
      seen.observe(film);
    } else loadHeroLoop(film);
  }

  // Gentle scroll decoration only. Normal scrolling — no Lenis, no pins, no scrub.
  const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const gsapOk = !!(window.gsap && typeof window.gsap.to === "function");

  function revealStatic() {
    $$(".fade-in").forEach((el) => el.classList.add("visible"));
    $$(".work-tile, .service-row, .svc-card, .value-item, .stat, .article-card, .figure-row, .tl-item, .reveal, .line").forEach((el) =>
      el.classList.add("is-in")
    );
  }

  if (reduceMotion) {
    revealStatic();
  } else if (gsapOk) {
    document.documentElement.classList.add("has-gsap");
    if (window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);

    const hero = $(".hero");
    if (hero && window.ScrollTrigger) {
      // Light parallax only — content stays readable, no pin, no fade-out.
      gsap.set(".hero-media", { scale: 1.05, force3D: true });
      gsap.to(".hero-media", {
        y: isDesktop ? 72 : 24,
        ease: "none",
        scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: 0.4 },
      });
      if ($(".hero-shade")) {
        gsap.to(".hero-shade", {
          y: isDesktop ? 40 : 14,
          ease: "none",
          scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: 0.4 },
        });
      }
    }

    const revealSelector = ".work-tile, .service-row, .svc-card, .value-item, .stat, .article-card, .figure-row, .tl-item, .page-hero, .section-head, .story-split, .cta-band";
    const revealEls = $$(revealSelector).filter((el) => !el.parentElement || !el.parentElement.closest(revealSelector))
      .filter((el) => !(el.classList.contains("work-tile") && el.offsetParent === null));
    revealEls.forEach((el, i) => {
      gsap.from(el, {
        y: isDesktop ? 42 : 20,
        opacity: 0,
        duration: isDesktop ? 1.15 : 0.7,
        ease: "power4.out",
        delay: (i % 6) * (isDesktop ? 0.055 : 0.03),
        scrollTrigger: { trigger: el, start: "top 90%", once: true },
        onStart: () => el.classList.add("visible", "is-in"),
      });
    });

    // Per-line clip reveals. Wrap Hebrew by measuring word tops — no SplitText.
    function wrapLines(el) {
      if (!el || el.dataset.lined || el.querySelector(".line")) return;
      const nodes = Array.from(el.childNodes);
      const parts = [];
      nodes.forEach((n) => {
        if (n.nodeType === 3) {
          n.textContent.split(/(\s+)/).forEach((tok) => {
            if (tok) parts.push({ html: tok.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c])), word: !!tok.trim() });
          });
        } else if (n.nodeType === 1) {
          parts.push({ html: n.outerHTML, word: true });
        }
      });
      el.innerHTML = parts.map((p) => p.word ? '<span class="w">' + p.html + "</span>" : p.html).join("");
      const words = $$(":scope > .w", el);
      const lines = [];
      let current = [], lastTop = null;
      words.forEach((w) => {
        const top = w.offsetTop;
        if (lastTop !== null && Math.abs(top - lastTop) > 2) {
          lines.push(current);
          current = [];
        }
        current.push(w);
        lastTop = top;
      });
      if (current.length) lines.push(current);
      el.innerHTML = lines.map((ws) => {
        const html = ws.map((w) => w.innerHTML).join(" ");
        return '<span class="line"><span class="line-inner">' + html + "</span></span>";
      }).join("");
      el.dataset.lined = "1";
    }
    const lineTargets = $$("[data-split-lines], .section-head h2");
    const revealLines = (el) => {
      const inners = $$(".line-inner", el);
      if (!inners.length) return;
      const inHero = !!el.closest(".hero");
      gsap.set(inners, { yPercent: 110 });
      const vars = {
        yPercent: 0,
        duration: isDesktop ? 1.2 : 0.8,
        ease: "power4.out",
        stagger: 0.08,
        delay: inHero ? 0.2 : 0,
        onStart: () => $$(".line", el).forEach((ln) => ln.classList.add("is-in")),
      };
      if (!inHero) vars.scrollTrigger = { trigger: el, start: "top 88%", once: true };
      gsap.to(inners, vars);
    };
    // Line breaks depend on the web font: split now if it is ready, else once it is (text already on screen stays as is)
    document.body.offsetHeight;
    const fontsReady = !document.fonts || document.fonts.status === "loaded";
    const preset = lineTargets.filter((el) => el.querySelector(".line"));
    const measured = lineTargets.filter((el) => !preset.includes(el));
    const splitAll = (late) => measured.forEach((el) => {
      if (late && el.getBoundingClientRect().top < window.innerHeight) return;
      wrapLines(el);
      revealLines(el);
    });
    preset.forEach(revealLines);
    if (fontsReady) splitAll(false); else document.fonts.ready.then(() => splitAll(true));

    // Work cards: subtle 3D tilt + sheen (desktop / fine pointer only)
    if (canHover) {
      $$(".work-tile").forEach((tile) => {
        const inner = $(".work-tile-inner", tile) || tile;
        const shine = $(".work-shine", tile);
        const featured = tile.parentElement && tile.parentElement.classList.contains("featured-lead") && tile === tile.parentElement.firstElementChild;
        const max = featured ? 3 : 4;
        const rtl = getComputedStyle(document.documentElement).direction === "rtl";
        const dirX = rtl ? -1 : 1;
        gsap.set(inner, { transformPerspective: 1000, transformStyle: "preserve-3d" });
        const rx = gsap.quickTo(inner, "rotationX", { duration: 0.5, ease: "power4.out" });
        const ry = gsap.quickTo(inner, "rotationY", { duration: 0.5, ease: "power4.out" });
        const rz = gsap.quickTo(inner, "z", { duration: 0.5, ease: "power4.out" });
        tile.addEventListener("mousemove", (e) => {
          const r = tile.getBoundingClientRect();
          const x = (e.clientX - r.left) / r.width - 0.5;
          const y = (e.clientY - r.top) / r.height - 0.5;
          tile.classList.add("is-tilting");
          rx(-y * max);
          ry(x * max * dirX);
          rz(14);
          if (shine) {
            shine.style.setProperty("--shine-x", e.clientX - r.left + "px");
            shine.style.setProperty("--shine-y", e.clientY - r.top + "px");
          }
        }, { passive: true });
        const reset = () => {
          tile.classList.remove("is-tilting");
          gsap.to(inner, { rotationX: 0, rotationY: 0, z: 0, duration: 0.75, ease: "power4.out" });
        };
        tile.addEventListener("mouseleave", reset);
        tile.addEventListener("blur", reset);
      });

    }
  } else {
    // CDN failed: light IntersectionObserver fallback
    $$(".line").forEach((el) => el.classList.add("is-in"));
    const fadeEls = $$(".fade-in");
    const items = $$(".work-tile, .service-row, .svc-card, .value-item, .stat, .article-card, .figure-row, .tl-item");
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("visible", "is-in");
            io.unobserve(e.target);
          }
        });
      }, { threshold: 0.08 });
      fadeEls.concat(items).forEach((el) => { el.classList.add("reveal"); io.observe(el); });
    } else {
      revealStatic();
    }
  }

  // Counters
  const counters = $$(".counter");
  if (counters.length) {
    const run = () => {
      counters.forEach((el) => {
        const target = +el.dataset.target;
        const suffix = el.dataset.suffix || "";
        const start = performance.now();
        const dur = 900;
        const tick = (t) => {
          const p = Math.min(1, (t - start) / dur);
          el.textContent = Math.round(target * p) + (p === 1 ? suffix : "");
          if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
    };
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          run();
          io.disconnect();
        }
      });
      const sec = $(".stats") || counters[0];
      io.observe(sec);
    } else run();
  }

  // Portfolio filter
  window.filterVideos = function (category, ev) {
    $$(".filter-btn").forEach((b) => { b.classList.remove("active"); b.setAttribute("aria-pressed", "false"); });
    if (ev && ev.currentTarget) { ev.currentTarget.classList.add("active"); ev.currentTarget.setAttribute("aria-pressed", "true"); }
    $$(".work-tile, .video-item").forEach((item) => {
      const show = category === "all" || item.classList.contains(category);
      item.classList.toggle("hide", !show);
    });
    if (window.syncYears) window.syncYears(category);
    if (window.ScrollTrigger) ScrollTrigger.refresh();
  };

  // Work page: films by year. Each year shows its lead film and a few more; the rest open on demand.
  const yearsRoot = $("#videoYears");
  if (yearsRoot) {
    const wrap = yearsRoot.closest(".works-years");
    const groups = $$(".year-group", yearsRoot);
    const rail = $$(".year-rail a");
    const wide = window.matchMedia("(min-width: 1100px)");
    const plural = (n) => (n === 1 ? "סרטון אחד" : n + " סרטונים");
    groups.forEach((g) => {
      g._tiles = $$(".year-grid > .work-tile", g);
      g._lead = g._tiles.find((t) => t.classList.contains("is-lead"));
      g._btn = $(".year-more", g);
      g._count = $(".year-count", g);
      if (g._btn) g._btn.addEventListener("click", () => {
        const open = !g.classList.contains("is-open");
        g.classList.toggle("is-open", open);
        label(g);
        if (!open && g.getBoundingClientRect().top < 0) g.scrollIntoView({ block: "start" });
        if (window.ScrollTrigger) ScrollTrigger.refresh();
      });
    });
    function label(g) {
      if (!g._btn) return;
      const filtering = wrap.classList.contains("is-filtering");
      const extra = g._tiles.length - (wide.matches ? 6 : 5);
      const open = g.classList.contains("is-open");
      g._btn.hidden = filtering || extra <= 0;
      g._btn.setAttribute("aria-expanded", open ? "true" : "false");
      g._btn.textContent = open ? "להציג פחות" : "עוד " + extra + " מ-" + g.dataset.year;
    }
    let markYear = null;
    window.syncYears = (category) => {
      const filtering = category !== "all";
      wrap.classList.toggle("is-filtering", filtering);
      let any = 0;
      groups.forEach((g, i) => {
        const n = g._tiles.filter((t) => !t.classList.contains("hide")).length;
        any += n;
        g.hidden = n === 0;
        if (g._lead) g._lead.classList.toggle("is-lead", !filtering);
        if (g._count) g._count.textContent = plural(n);
        if (rail[i]) rail[i].classList.toggle("is-empty", n === 0);
        label(g);
      });
      const empty = $(".years-empty", yearsRoot);
      if (empty) empty.hidden = any > 0;
      if (markYear) markYear();
    };
    groups.forEach(label);
    const onWide = () => groups.forEach(label);
    if (wide.addEventListener) wide.addEventListener("change", onWide); else if (wide.addListener) wide.addListener(onWide);
    if (rail.length) {
      let cur = -1, tick = 0;
      const mark = () => {
        tick = 0;
        const line = window.innerHeight * 0.4;
        let i = -1;
        groups.forEach((g, k) => { if (g.offsetParent !== null && (i < 0 || g.getBoundingClientRect().top <= line)) i = k; });
        if (i < 0 || i === cur) return;
        const first = cur < 0;
        cur = i;
        rail.forEach((a, k) => a.classList.toggle("is-on", k === i));
        const on = rail[i], box = on.parentElement, r = on.getBoundingClientRect();
        // keep the chip in view inside the rail, but never move the page itself
        if (!first && box.scrollWidth > box.clientWidth && r.top >= 0 && r.bottom <= window.innerHeight) on.scrollIntoView({ inline: "center", block: "nearest" });
      };
      markYear = mark;
      window.addEventListener("scroll", () => { if (!tick) tick = requestAnimationFrame(mark); }, { passive: true });
      mark();
    }
  }

  const applyWorkHash = () => {
    const cat = (location.hash || "").replace(/^#/, "");
    if (!["all", "community", "crisis", "social", "events", "sport", "politics", "ai"].includes(cat)) return;
    const btn = Array.from(document.querySelectorAll(".filter-btn")).find((b) =>
      (b.getAttribute("onclick") || "").includes("'" + cat + "'")
    );
    window.filterVideos(cat, btn ? { currentTarget: btn } : null);
  };
  applyWorkHash();
  window.addEventListener("hashchange", applyWorkHash);

  // Service-card hover clips (desktop, motion allowed)
  const canHoverClip =
    window.matchMedia("(hover: hover) and (pointer: fine)").matches &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (canHoverClip) {
    $$(".svc-card").forEach((card) => {
      const media = card.querySelector(".svc-card-media");
      const clip = card.querySelector(".svc-card-clip");
      if (!media || !clip) return;
      let loadStarted = false;
      const ensureSrc = () => {
        if (loadStarted) return;
        const src = clip.getAttribute("data-src");
        if (!src) return;
        loadStarted = true;
        clip.src = src;
      };
      const play = () => {
        ensureSrc();
        const run = () => {
          const p = clip.play();
          if (p && p.catch) p.catch(() => {});
          media.classList.add("is-playing");
        };
        if (clip.readyState >= 2) run();
        else clip.addEventListener("canplay", run, { once: true });
      };
      const stop = () => {
        media.classList.remove("is-playing");
        clip.pause();
      };
      card.addEventListener("mouseenter", play);
      card.addEventListener("mouseleave", stop);
      card.addEventListener("focusin", play);
      card.addEventListener("focusout", (e) => {
        if (!card.contains(e.relatedTarget)) stop();
      });
    });
  }

  // Video modal
  window.playVideo = function (id) {
    const iframe = $("#videoIframe");
    const modal = $("#videoModal");
    if (!iframe || !modal) return;
    iframe.src = "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1&rel=0";
    modal.classList.add("open");
    document.body.classList.add("no-scroll");
  };
  window.closeModal = function () {
    const iframe = $("#videoIframe");
    const modal = $("#videoModal");
    if (iframe) iframe.src = "";
    if (modal) modal.classList.remove("open");
    document.body.classList.remove("no-scroll");
  };
  const modal = $("#videoModal");
  if (modal) {
    modal.addEventListener("click", (e) => {
      if (e.target === modal) window.closeModal();
    });
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      window.closeModal();
      if ($("#navLinks") && $("#navLinks").classList.contains("open")) window.toggleMobileMenu(false);
    }
  });

  // FAQ
  $$(".faq-item button").forEach((btn) => {
    btn.addEventListener("click", () => {
      const item = btn.closest(".faq-item");
      const was = item.classList.contains("open");
      $$(".faq-item").forEach((i) => i.classList.remove("open"));
      if (!was) item.classList.add("open");
    });
  });

  // Accessibility
  window.toggleAccMenu = function () {
    const m = $("#accMenu");
    if (m) m.classList.toggle("open");
  };
  window.accGray = function () {
    document.body.classList.toggle("acc-gray");
  };
  window.accLarge = function () {
    document.body.classList.toggle("acc-large");
  };
  window.accReset = function () {
    document.body.classList.remove("acc-gray", "acc-large");
  };

  // Back to top
  const topBtn = $(".back-to-top");
  const onScroll = () => {
    if (!topBtn) return;
    topBtn.classList.toggle("visible", window.scrollY > 500);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  if (topBtn) topBtn.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

  // YouTube thumb fallback if maxres is missing
  $$("img[data-yt]").forEach((img) => {
    img.addEventListener("error", () => {
      const id = img.dataset.yt;
      if (id && !img.dataset.fallback) {
        img.dataset.fallback = "1";
        img.src = "https://img.youtube.com/vi/" + id + "/hqdefault.jpg";
      }
    });
  });

  // Stills galleries: plain lightbox (arrows, swipe, Esc). Next is to the left, as in Hebrew reading order.
  (function () {
    const items = $$(".g-item");
    if (!items.length) return;
    const lb = document.createElement("div");
    lb.className = "lightbox";
    lb.setAttribute("role", "dialog");
    lb.setAttribute("aria-modal", "true");
    lb.setAttribute("aria-label", "תצוגת תמונה");
    lb.innerHTML =
      '<button class="lb-close" type="button" aria-label="סגירה">×</button>' +
      '<button class="lb-prev" type="button" aria-label="התמונה הקודמת">›</button>' +
      '<figure><img alt=""><figcaption></figcaption></figure>' +
      '<button class="lb-next" type="button" aria-label="התמונה הבאה">‹</button>';
    document.body.appendChild(lb);
    const img = $("img", lb), cap = $("figcaption", lb);
    let set = [], i = 0, last = null;
    const show = (n) => {
      i = (n + set.length) % set.length;
      const a = set[i];
      img.src = a.getAttribute("href");
      img.alt = $("img", a).alt;
      cap.textContent = (a.dataset.caption || "") + " · " + (i + 1) + " / " + set.length;
    };
    const open = (a) => {
      set = $$(".g-item", a.closest(".gallery-grid"));
      last = a;
      show(set.indexOf(a));
      lb.classList.add("open");
      document.body.classList.add("no-scroll");
      $(".lb-close", lb).focus();
    };
    const close = () => {
      lb.classList.remove("open");
      document.body.classList.remove("no-scroll");
      img.removeAttribute("src");
      if (last) last.focus();
    };
    items.forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); open(a); }));
    $(".lb-close", lb).addEventListener("click", close);
    $(".lb-next", lb).addEventListener("click", () => show(i + 1));
    $(".lb-prev", lb).addEventListener("click", () => show(i - 1));
    lb.addEventListener("click", (e) => { if (e.target === lb || e.target.tagName === "FIGURE") close(); });
    document.addEventListener("keydown", (e) => {
      if (!lb.classList.contains("open")) return;
      if (e.key === "Escape") close();
      else if (e.key === "ArrowLeft") show(i + 1);
      else if (e.key === "ArrowRight") show(i - 1);
    });
    let x0 = null;
    lb.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener("touchend", (e) => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0;
      x0 = null;
      if (Math.abs(dx) > 45) show(i + (dx > 0 ? 1 : -1));
    });
  })();

  // Contact form: WhatsApp (reliable) + FormSubmit email option
  window.initContactForm = function (formId) {
    const form = document.getElementById(formId);
    if (!form) return;
    const status = $("#formStatus");
    const setStatus = (type, msg) => {
      if (!status) return;
      status.className = "form-status " + type;
      status.textContent = msg;
    };

    const payload = () => {
      const data = new FormData(form);
      return {
        name: (data.get("name") || "").toString().trim().slice(0, 80),
        phone: (data.get("phone") || "").toString().trim().slice(0, 30),
        message: (data.get("message") || "").toString().trim().slice(0, 3000),
      };
    };

    // Spam guards. People never see the trap field, scripts that fill every field do. And one send per half minute.
    const trapped = () => { const t = form.querySelector("[name='fax_number']"); return !!(t && t.value); };
    const PAUSE = 30000;
    let lastSent = 0;
    try { lastSent = +sessionStorage.getItem("formSent") || 0; } catch (e) {}

    const waBtn = form.querySelector("[data-send='whatsapp']");
    if (waBtn) {
      waBtn.addEventListener("click", (e) => {
        e.preventDefault();
        if (!form.reportValidity()) return;
        const p = payload();
        const text = `היי טל, הפנייה מהאתר:%0Aשם: ${encodeURIComponent(p.name)}%0Aטלפון: ${encodeURIComponent(p.phone)}%0A%0A${encodeURIComponent(p.message)}`;
        window.open("https://wa.me/972504226622?text=" + text, "_blank", "noopener");
        setStatus("ok", "פתחנו עבורכם וואטסאפ עם הפרטים. אם החלון נחסם, השתמשו בכפתור הוואטסאפ הקבוע.");
      });
    }

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!form.reportValidity()) return;
      if (trapped()) { setStatus("err", "לא הצלחנו לשלוח דרך השרת. אפשר לשלוח בוואטסאפ או להתקשר: 050-4226622."); return; }
      if (Date.now() - lastSent < PAUSE) { setStatus("ok", "ההודעה הקודמת נשלחה. אפשר לשלוח עוד אחת בעוד חצי דקה."); return; }
      const p = payload();
      const submitBtn = form.querySelector("[type='submit']");
      if (submitBtn) submitBtn.disabled = true;
      try {
        const res = await fetch("https://formsubmit.co/ajax/talsigronuzan@gmail.com", {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
            name: p.name,
            phone: p.phone,
            message: p.message,
            _subject: "פנייה חדשה מהאתר — יסמין תקשורת",
            _template: "table",
          }),
        });
        const json = await res.json().catch(() => ({}));
        if (res.ok && (json.success === "true" || json.success === true)) {
          setStatus("ok", "ההודעה נשלחה. אחזור אליכם בהקדם.");
          form.reset();
          lastSent = Date.now();
          try { sessionStorage.setItem("formSent", String(lastSent)); } catch (e) {}
        } else if (res.ok) {
          setStatus(
            "err",
            "לא בטוח שההודעה הגיעה. כדי שלא תלך לאיבוד, שלחו אותה בוואטסאפ או התקשרו: 050-4226622."
          );
        } else {
          throw new Error("bad status");
        }
      } catch (err) {
        const subject = encodeURIComponent("פנייה מהאתר — " + p.name);
        const body = encodeURIComponent("שם: " + p.name + "\nטלפון: " + p.phone + "\n\n" + p.message);
        setStatus(
          "err",
          "לא הצלחנו לשלוח דרך השרת. אפשר לשלוח בוואטסאפ, או לפתוח מייל ידנית."
        );
        window.location.href = "mailto:talsigronuzan@gmail.com?subject=" + subject + "&body=" + body;
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });
  };

  // Home: the editor's pen. The page itself is the finished state; the short play runs once per visit.
  (function pen() {
    const root = $("#pen");
    if (!root) return;
    window.__pen = true;
    const html = document.documentElement;
    const stage = $(".pen-stage", root);
    const settle = () => html.classList.remove("pen-wait");

    // The before/after examples take turns: the old conclusion leaves, a new notice arrives, the pen passes, the new conclusion lands.
    const exs = $$(".pen-ex", root), afters = $$(".pen-after .pen-clear", root);
    const N = Math.min(exs.length, afters.length);
    const pauseBtn = $(".pen-pause", root), count = $(".pen-n", root);
    let cur = Math.max(0, exs.findIndex((e) => e.classList.contains("is-on")));
    let timer = 0, busy = false, waiting = false, paused = false, inView = true, hover = false;
    const READ = 750, HOLD = 6200;
    const mark = (list, i) => list.forEach((el, k) => {
      el.classList.toggle("is-on", k === i);
      if (k === i) el.removeAttribute("aria-hidden"); else el.setAttribute("aria-hidden", "true");
    });
    const label = (i) => { if (count) count.textContent = i + 1 + "/" + N; };
    const can = () => !paused && inView && !hover && !document.hidden && !root.classList.contains("is-playing");
    const queue = (ms) => {
      clearTimeout(timer);
      waiting = false;
      timer = setTimeout(() => { if (can()) go((cur + 1) % N); else waiting = true; }, ms);
    };
    const wake = () => { if (waiting && !busy && can()) queue(1500); };
    const go = (i) => {
      if (busy) return;
      busy = true;
      const ex = exs[i], af = afters[i];
      afters.forEach((a) => a.classList.remove("is-on", "is-in"));
      ex.classList.add("is-fresh");
      mark(exs, i);
      label(i);
      setTimeout(() => {
        ex.classList.remove("is-fresh");
        setTimeout(() => {
          af.classList.add("is-in");
          mark(afters, i);
          cur = i;
          busy = false;
          queue(HOLD);
        }, $$(".w", ex).length * 30 + 380);
      }, READ);
    };
    const rotate = (first) => {
      if (N < 2 || !pauseBtn) return;
      pauseBtn.hidden = false;
      pauseBtn.addEventListener("click", () => {
        paused = !paused;
        pauseBtn.classList.toggle("is-paused", paused);
        pauseBtn.setAttribute("aria-label", paused ? "להמשיך בהחלפת הדוגמאות" : "לעצור את החלפת הדוגמאות");
        if (paused) { clearTimeout(timer); waiting = true; } else wake();
      });
      if ("IntersectionObserver" in window) {
        new IntersectionObserver((en) => { inView = en[0].isIntersecting; wake(); }, { threshold: 0.2 }).observe($(".pen-final", root));
      }
      document.addEventListener("visibilitychange", wake);
      if (window.matchMedia("(hover: hover)").matches) {
        [$(".pen-paper", root), $(".pen-after", root)].forEach((el) => {
          el.addEventListener("mouseenter", () => { hover = true; });
          el.addEventListener("mouseleave", () => { hover = false; wake(); });
        });
      }
      queue(first);
    };
    if (reduceMotion) {
      // no movement: the same button simply shows the next example
      if (N > 1 && pauseBtn) {
        pauseBtn.hidden = false;
        pauseBtn.classList.add("is-step");
        pauseBtn.setAttribute("aria-label", "לדוגמה הבאה");
        pauseBtn.addEventListener("click", () => { cur = (cur + 1) % N; mark(exs, cur); mark(afters, cur); label(cur); });
      }
      settle();
      return;
    }
    if (!stage) { settle(); rotate(4500); return; }
    let seen = false;
    try { seen = sessionStorage.getItem("pen") === "1"; sessionStorage.setItem("pen", "1"); } catch (e) {}
    let W = [], raf = 0, built = false, rotating = false;
    const q = (c) => $(c, stage);
    const cl = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
    const io = (x) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);
    const build = () => {
      if (built) return;
      built = true;
      // the play uses the example that is on the page right now
      const doc = q(".pen-doc"), ex = exs[cur];
      doc.textContent = "";
      $$(".w", ex).forEach((w, i) => {
        const s = document.createElement("span");
        s.className = "w" + (w.classList.contains("k") ? " k" : "");
        s.textContent = w.textContent;
        s.appendChild(document.createElement("i"));
        if (i) doc.appendChild(document.createTextNode(" "));
        doc.appendChild(s);
      });
      const h = $(".hand", ex);
      if (h) q(".hand").textContent = h.textContent;
      W = $$(".w", doc);
    };
    const END = 5.6;
    const render = (t) => {
      const S = 1.1, E = 3.3, n = W.length;
      q(".e1").style.opacity = 1 - cl(t, 0.9, 1.2);
      q(".e2").style.opacity = cl(t, 1.1, 1.4);
      W.forEach((w, i) => {
        const a = S + ((E - S) * i) / n, p = cl(t, a, a + 0.16), k = w.classList.contains("k");
        w.firstElementChild.style.transform = "scaleX(" + io(p) + ")";
        w.style.color = k || p === 0 ? "" : "rgb(" + ((28 + p * 90) | 0) + "," + ((26 + p * 84) | 0) + "," + ((22 + p * 76) | 0) + ")";
        w.style.fontWeight = k && p > 0.5 ? 800 : "";
      });
      const h = io(cl(t, 3.5, 4.5)), hand = q(".hand");
      hand.style.clipPath = "inset(-20px -20px -20px " + (1 - h) * 105 + "%)";
      hand.style.opacity = h > 0 ? 1 : 0;
      stage.style.opacity = 1 - cl(t, END - 0.4, END);
    };
    const finish = () => {
      cancelAnimationFrame(raf);
      stage.hidden = true;
      stage.style.opacity = "";
      root.classList.remove("is-playing");
      root.classList.add("is-revealing");
      settle();
      if (!rotating) { rotating = true; rotate(HOLD); }
    };
    const play = () => {
      build();
      root.classList.remove("is-revealing");
      root.classList.add("is-playing");
      stage.hidden = false;
      settle();
      const t0 = performance.now();
      const loop = (now) => {
        const t = (now - t0) / 1000;
        if (t >= END) { finish(); return; }
        render(t);
        raf = requestAnimationFrame(loop);
      };
      render(0);
      raf = requestAnimationFrame(loop);
    };
    stage.addEventListener("click", finish);
    if (seen) { settle(); rotating = true; rotate(4500); return; }
    const start = () => { if (!root.classList.contains("is-playing") && !root.classList.contains("is-revealing")) play(); };
    if (document.fonts && document.fonts.ready) {
      Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 900))]).then(start);
    } else start();
  })();

  // Home: one situation open at a time (browsers without <details name>)
  const sits = $$("details.sit");
  sits.forEach((d) => d.addEventListener("toggle", () => {
    if (d.open) sits.forEach((o) => { if (o !== d) o.open = false; });
  }));

  // Strategy page: keep the first-hour sheet on the phone (share sheet where there is one, plain download elsewhere)
  $$("[data-save-sheet]").forEach((a) => a.addEventListener("click", async (e) => {
    if (!navigator.canShare || !window.fetch) return;
    e.preventDefault();
    try {
      const blob = await (await fetch(a.href)).blob();
      const file = new File([blob], "first-hour.png", { type: blob.type || "image/png" });
      if (!navigator.canShare({ files: [file] })) throw new Error("no files");
      await navigator.share({ files: [file], title: "השעה הראשונה" });
    } catch (err) {
      if (err && err.name === "AbortError") return;
      const l = document.createElement("a");
      l.href = a.href; l.download = "first-hour.png";
      document.body.appendChild(l); l.click(); l.remove();
    }
  }));

  // A short voice note from Tal. Nothing shows until a real recording is listed here:
  // "page-name.html": { src: "audio/....mp3", label: "טל, 20 שניות" }
  const VOICE = {};
  (function voice() {
    const page = (location.pathname.split("/").pop() || "index.html").toLowerCase();
    const v = VOICE[page] || (window.TAL_VOICE || {})[page];
    const host = $("[data-voice]") || $(".page-hero") || $(".pen-say");
    if (!v || !v.src || !host) return;
    const audio = new Audio();
    audio.preload = "none";
    audio.src = v.src;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "voice";
    btn.setAttribute("aria-label", "להשמיע הקלטה קצרה של טל");
    btn.innerHTML = '<span class="voice-ic" aria-hidden="true">▶</span><span>לשמוע את טל</span><span class="voice-bar" aria-hidden="true"><i></i></span><small>' + (v.label || "טל, כמה שניות") + "</small>";
    const ic = btn.firstElementChild, bar = $(".voice-bar i", btn);
    btn.addEventListener("click", () => { if (audio.paused) { const pr = audio.play(); if (pr && pr.catch) pr.catch(() => {}); } else audio.pause(); });
    audio.addEventListener("play", () => { ic.textContent = "❚❚"; });
    audio.addEventListener("pause", () => { ic.textContent = "▶"; });
    audio.addEventListener("ended", () => { ic.textContent = "▶"; bar.style.width = "0"; });
    audio.addEventListener("timeupdate", () => { if (audio.duration) bar.style.width = (100 * audio.currentTime) / audio.duration + "%"; });
    host.appendChild(btn);
  })();

  // Phones: while reading down the page only the WhatsApp button stays; the accessibility button returns on the way up
  let lastY = window.scrollY;
  window.addEventListener("scroll", () => {
    const y = window.scrollY;
    if (Math.abs(y - lastY) < 8) return;
    document.body.classList.toggle("fabs-min", y > lastY && y > 300);
    lastY = y;
  }, { passive: true });

  // Reading frame: a thin terracotta line runs around the screen as the page is read and closes at the bottom.
  // It starts at the top right and goes left, the way Hebrew is read. Phones get round corners a little wider than the screen's own,
  // so the glass does not hide the line in the corners; desktop gets a slight one.
  (function () {
    const NS = "http://www.w3.org/2000/svg";
    const box = document.createElement("div");
    box.className = "read-frame";
    box.setAttribute("aria-hidden", "true");
    const svg = document.createElementNS(NS, "svg");
    const path = document.createElementNS(NS, "path");
    svg.appendChild(path);
    box.appendChild(svg);
    document.body.appendChild(box);
    const coarse = window.matchMedia("(pointer: coarse)");
    const doc = document.scrollingElement || document.documentElement;
    let len = 0, raf = 0;
    function shape() {
      const W = box.clientWidth, H = box.clientHeight;
      if (!W || !H) return;
      const sw = parseFloat(getComputedStyle(box).getPropertyValue("--rf-w")) || 3;
      const i = sw / 2;
      const cr = parseFloat(getComputedStyle(box).getPropertyValue("--rf-r")) || (coarse.matches ? 64 : 10);
      const r = Math.max(0, Math.min(cr, (W - 2 * i) / 2, (H - 2 * i) / 2));
      const x0 = i, x1 = W - i, y0 = i, y1 = H - i;
      svg.setAttribute("viewBox", "0 0 " + W + " " + H);
      svg.setAttribute("width", W);
      svg.setAttribute("height", H);
      path.setAttribute("d",
        "M" + (x1 - r) + " " + y0 + "H" + (x0 + r) + "A" + r + " " + r + " 0 0 0 " + x0 + " " + (y0 + r) +
        "V" + (y1 - r) + "A" + r + " " + r + " 0 0 0 " + (x0 + r) + " " + y1 +
        "H" + (x1 - r) + "A" + r + " " + r + " 0 0 0 " + x1 + " " + (y1 - r) +
        "V" + (y0 + r) + "A" + r + " " + r + " 0 0 0 " + (x1 - r) + " " + y0);
      len = 2 * (x1 - x0 - 2 * r) + 2 * (y1 - y0 - 2 * r) + 2 * Math.PI * r;
      path.style.strokeDasharray = len + " " + len;
      draw();
    }
    function draw() {
      raf = 0;
      const max = doc.scrollHeight - window.innerHeight;
      box.classList.toggle("is-off", max < 120);
      let p = max > 0 ? window.scrollY / max : 0;
      if (max - window.scrollY < 2) p = 1;
      p = Math.min(1, Math.max(0, p));
      path.style.strokeDashoffset = String(len * (1 - p));
    }
    const ask = () => { if (!raf) raf = requestAnimationFrame(draw); };
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", shape, { passive: true });
    if (window.ResizeObserver) {
      new ResizeObserver(shape).observe(box);
      new ResizeObserver(ask).observe(document.body);
    }
    if (coarse.addEventListener) coarse.addEventListener("change", shape);
    window.addEventListener("load", shape);
    shape();
  })();

  // Articles: one key sentence gets a soft marker that draws in once, when it comes into view
  (function () {
    const marks = $$("mark.key");
    if (!marks.length) return;
    if (!("IntersectionObserver" in window)) { marks.forEach((m) => m.classList.add("is-on")); return; }
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("is-on"); io.unobserve(e.target); }
    }), { rootMargin: "0px 0px -18% 0px", threshold: 0.6 });
    marks.forEach((m) => io.observe(m));
  })();

  document.addEventListener("DOMContentLoaded", () => {
    if ($("#contactForm")) window.initContactForm("contactForm");
  });
})();
