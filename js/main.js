/* Yasmin Communications — shared JS (redesign 2026) */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  // Mobile nav
  window.toggleMobileMenu = function () {
    const links = $("#navLinks");
    const btn = $(".nav-toggle");
    if (!links) return;
    const open = !links.classList.contains("open");
    links.classList.toggle("open", open);
    if (btn) btn.setAttribute("aria-expanded", open ? "true" : "false");
  };
  $$("#navLinks a").forEach((a) =>
    a.addEventListener("click", () => {
      if (window.innerWidth < 960) window.toggleMobileMenu();
    })
  );

  // Sticky header treatment on scroll
  const header = $(".site-header");
  if (header) {
    const onHdr = () => header.classList.toggle("is-scrolled", window.scrollY > 16);
    window.addEventListener("scroll", onHdr, { passive: true });
    onHdr();
  }

  // Hero stills (per visible breakpoint)
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isDesktop = window.matchMedia("(min-width: 900px)").matches;
  const visibleSlides = $$(isDesktop ? ".hero-media-desktop .hero-slides img" : ".hero-media-mobile .hero-slides img");
  if (visibleSlides.length > 1 && !reduceMotion) {
    let i = 0;
    setInterval(() => {
      visibleSlides[i].classList.remove("is-active");
      i = (i + 1) % visibleSlides.length;
      visibleSlides[i].classList.add("is-active");
    }, 7000);
  }

  // Responsive muted YouTube hero:
  // landscape 16:9 on desktop, portrait 9:16 on mobile — never swap sources across breakpoints
  function loadHeroVideo(wrap) {
    if (!wrap || wrap.dataset.loaded) return;
    const id = wrap.dataset.video;
    if (!id) return;
    wrap.dataset.loaded = "1";
    const src =
      "https://www.youtube-nocookie.com/embed/" +
      encodeURIComponent(id) +
      "?autoplay=1&mute=1&controls=0&rel=0&modestbranding=1&playsinline=1&loop=1&playlist=" +
      encodeURIComponent(id) +
      "&enablejsapi=0&showinfo=0&iv_load_policy=3&disablekb=1&fs=0";
    const iframe = document.createElement("iframe");
    iframe.src = src;
    iframe.title = "רקע וידאו";
    iframe.allow = "autoplay; encrypted-media; picture-in-picture";
    iframe.setAttribute("tabindex", "-1");
    iframe.setAttribute("aria-hidden", "true");
    wrap.appendChild(iframe);
    iframe.addEventListener("load", () => wrap.classList.add("is-ready"));
  }

  const reduceData = window.matchMedia("(prefers-reduced-data: reduce)").matches;
  // Desktop only: muted looping 16:9 YouTube. Mobile uses portrait stills —
  // YouTube's mobile embed chrome (end cards / "watch on YouTube") is not reliable as a full-bleed hero.
  const heroWrap = isDesktop ? $("#heroVideoDesktop") : null;
  if (heroWrap && !reduceMotion && !reduceData) {
    const load = () => loadHeroVideo(heroWrap);
    if ("requestIdleCallback" in window) requestIdleCallback(load, { timeout: 1800 });
    else setTimeout(load, 500);
  }

  // Fade-in
  const fadeEls = $$(".fade-in");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("visible");
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.08 }
    );
    fadeEls.forEach((el) => io.observe(el));
  } else {
    fadeEls.forEach((el) => el.classList.add("visible"));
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
    $$(".video-item").forEach((item) => {
      const show = category === "all" || item.classList.contains(category);
      item.classList.toggle("hide", !show);
    });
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
    if (e.key === "Escape") window.closeModal();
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
  if (topBtn) topBtn.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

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
