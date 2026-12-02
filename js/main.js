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

  // Sticky header treatment on scroll
  const header = $(".site-header");
  if (header) {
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
    const revealEls = $$(revealSelector).filter((el) => !el.parentElement || !el.parentElement.closest(revealSelector));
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
    if (window.ScrollTrigger) ScrollTrigger.refresh();
  };

  const applyWorkHash = () => {
    const cat = (location.hash || "").replace(/^#/, "");
    if (!["all", "community", "crisis", "social", "events", "sport", "politics"].includes(cat)) return;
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
        name: (data.get("name") || "").toString().trim(),
        phone: (data.get("phone") || "").toString().trim(),
        message: (data.get("message") || "").toString().trim(),
      };
    };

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
        } else if (res.ok) {
          setStatus(
            "ok",
            "אם זו הפנייה הראשונה מהשרת הזה, ייתכן שתתקבל אצל טל הודעת אישור במייל. בינתיים אפשר גם לשלוח בוואטסאפ."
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

  document.addEventListener("DOMContentLoaded", () => {
    if ($("#contactForm")) window.initContactForm("contactForm");
  });
})();
