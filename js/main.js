/* Yasmin Communications — shared JS (redesign 2026) */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  // Mobile nav (preview-tile overlay below 980px)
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

  // Hero stills (mobile Ken Burns). Desktop uses a poster + HTML5 scrub video.
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isDesktop = window.matchMedia("(min-width: 900px)").matches;
  const reduceData = window.matchMedia("(prefers-reduced-data: reduce)").matches;
  const visibleSlides = $$(".hero-media-mobile .hero-slides img");
  if (!isDesktop && visibleSlides.length > 1 && !reduceMotion) {
    let i = 0;
    setInterval(() => {
      visibleSlides[i].classList.remove("is-active");
      i = (i + 1) % visibleSlides.length;
      visibleSlides[i].classList.add("is-active");
    }, 7000);
  }

  // Assign src only on the active breakpoint so phones never download the desktop file.
  // Desktop: preload metadata, then scroll-scrub currentTime (no long pin).
  // Mobile: optional short muted loop if video/hero-mobile.mp4 exists; otherwise stills stay.
  function loadBreakpointVideo(video, { loop, onReady }) {
    if (!video || video.dataset.loaded || !video.dataset.src) return;
    video.dataset.loaded = "1";
    const fail = () => {
      video.removeAttribute("src");
      video.load();
      video.classList.remove("is-ready");
    };
    video.preload = "metadata";
    video.muted = true;
    video.playsInline = true;
    video.addEventListener("error", fail, { once: true });
    video.addEventListener("loadedmetadata", () => {
      video.classList.add("is-ready");
      if (onReady) onReady(video);
    }, { once: true });
    video.src = video.dataset.src;
    video.load();
    if (loop) {
      video.loop = true;
      video.play().catch(() => {});
    }
  }
  window.__heroVideo = null;
  if (!reduceMotion && !reduceData) {
    if (isDesktop) {
      window.__heroVideo = $("#heroVideoDesktop");
    } else {
      const mv = $("#heroVideoMobile");
      if (mv && mv.dataset.src) loadBreakpointVideo(mv, { loop: true });
    }
  }

  // GSAP + ScrollTrigger + Lenis (desktop). Reduced-motion and mobile stay light.
  const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const gsapOk = !!(window.gsap && typeof window.gsap.to === "function");
  let lenis = null;

  function revealStatic() {
    $$(".fade-in").forEach((el) => el.classList.add("visible"));
    $$(".work-tile, .service-row, .value-item, .stat, .article-card, .figure-row, .tl-item, .reveal, .line").forEach((el) =>
      el.classList.add("is-in")
    );
  }

  if (reduceMotion) {
    revealStatic();
  } else if (gsapOk) {
    document.documentElement.classList.add("has-gsap");
    if (window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);

    if (isDesktop && canHover && typeof window.Lenis === "function") {
      document.documentElement.classList.add("has-lenis");
      lenis = new Lenis({
        duration: 1.15,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
        syncTouch: false,
        orientation: "vertical",
        gestureOrientation: "vertical",
      });
      lenis.on("scroll", () => {
        if (window.ScrollTrigger) ScrollTrigger.update();
      });
      gsap.ticker.add((time) => lenis.raf(time * 1000));
      gsap.ticker.lagSmoothing(0);
      // dir=rtl safety: if Lenis introduces horizontal overflow, drop it.
      requestAnimationFrame(() => {
        if (!lenis) return;
        const overflowX = document.documentElement.scrollWidth - window.innerWidth;
        if (overflowX > 40) {
          lenis.destroy();
          lenis = null;
          document.documentElement.classList.remove("has-lenis");
        }
      });
    }

    const hero = $(".hero");
    if (hero && window.ScrollTrigger) {
      gsap.set(".hero-media", { scale: isDesktop ? 1.08 : 1.04, force3D: true });
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: hero,
          start: "top top",
          end: "bottom top",
          scrub: isDesktop ? 0.6 : 0.2,
        },
      });
      // 2–3 depth layers; mobile travel is much smaller
      tl.to(".hero-media", { y: isDesktop ? 180 : 36, ease: "none" }, 0);
      tl.to(".hero-shade", { y: isDesktop ? 110 : 22, ease: "none" }, 0);
      if ($(".hero-grain")) tl.to(".hero-grain", { y: isDesktop ? 70 : 14, ease: "none" }, 0);
      if (isDesktop) tl.to(".hero-content", { y: 80, opacity: 0.16, ease: "none" }, 0);

      const heroVid = window.__heroVideo;
      if (isDesktop && heroVid) {
        loadBreakpointVideo(heroVid, {
          loop: false,
          onReady: (video) => {
            const arm = () => {
              video.pause();
              const scrub = () => {
                const d = video.duration;
                if (!d || !isFinite(d)) return;
                const r = hero.getBoundingClientRect();
                const p = Math.min(1, Math.max(0, -r.top / (hero.offsetHeight || 1)));
                const next = p * Math.max(0, d - 0.05);
                if (Math.abs(video.currentTime - next) > 0.05) {
                  try { video.currentTime = next; } catch (err) {}
                }
              };
              window.addEventListener("scroll", scrub, { passive: true });
              if (lenis) lenis.on("scroll", scrub);
              if (window.ScrollTrigger) {
                ScrollTrigger.create({
                  trigger: hero,
                  start: "top top",
                  end: "bottom top",
                  scrub: 0.55,
                  onUpdate: scrub,
                });
                ScrollTrigger.refresh();
              }
              scrub();
            };
            const played = video.play();
            if (played && typeof played.then === "function") played.then(arm).catch(arm);
            else arm();
          },
        });
      }
    }

    const revealEls = $$(".work-tile, .service-row, .value-item, .stat, .article-card, .figure-row, .tl-item, .page-hero, .section-head, .story-split, .cta-band");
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
    lineTargets.forEach((el) => wrapLines(el));
    lineTargets.forEach((el) => {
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
    });

    // Work cards: subtle 3D tilt + sheen (desktop / fine pointer only)
    if (canHover) {
      $$(".work-tile").forEach((tile) => {
        const inner = $(".work-tile-inner", tile) || tile;
        const shine = $(".work-shine", tile);
        const featured = tile.parentElement && tile.parentElement.classList.contains("featured-lead") && tile === tile.parentElement.firstElementChild;
        const max = featured ? 6 : 8;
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

      // React Bits-style magnetic pull on primary actions
      $$(".btn, .header-cta, .text-link").forEach((btn) => {
        const mx = gsap.quickTo(btn, "x", { duration: 0.55, ease: "power4.out" });
        const my = gsap.quickTo(btn, "y", { duration: 0.55, ease: "power4.out" });
        btn.addEventListener("mousemove", (e) => {
          const r = btn.getBoundingClientRect();
          mx((e.clientX - (r.left + r.width / 2)) * 0.22);
          my((e.clientY - (r.top + r.height / 2)) * 0.28);
        }, { passive: true });
        btn.addEventListener("mouseleave", () => { mx(0); my(0); });
      });
    }
  } else {
    // CDN failed: light IntersectionObserver fallback
    $$(".line").forEach((el) => el.classList.add("is-in"));
    const fadeEls = $$(".fade-in");
    const items = $$(".work-tile, .service-row, .value-item, .stat, .article-card, .figure-row, .tl-item");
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
    $$(".filter-btn").forEach((b) => b.classList.remove("active"));
    if (ev && ev.currentTarget) ev.currentTarget.classList.add("active");
    $$(".work-tile, .video-item").forEach((item) => {
      const show = category === "all" || item.classList.contains(category);
      item.classList.toggle("hide", !show);
    });
    if (window.ScrollTrigger) ScrollTrigger.refresh();
  };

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
      if (lenis) lenis.scrollTo(0, { duration: 1.2 });
      else window.scrollTo({ top: 0, behavior: "smooth" });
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
