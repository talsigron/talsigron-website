/* Yasmin Communications — the tools pages: "מה המסר?", "מה היית עושה?", "התדריך של 3 דקות" and the tools hub.
   Nothing is sent anywhere. Progress is kept only in this browser (localStorage), so a returning visitor sees what they have not done yet first.
   Content lives in js/tools-data.js. */
(function () {
  "use strict";
  const D = window.TOOLS_DATA || {};
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const store = {
    get(k, d) { try { const v = localStorage.getItem("tools:" + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem("tools:" + k, JSON.stringify(v)); } catch (e) { /* private mode: progress just isn't kept */ } }
  };

  // Weeks start on Sunday, Israel time. Everyone gets the same item first in a given week.
  const EPOCH = Date.UTC(2026, 0, 3, 22); // Sunday 4 Jan 2026, 00:00 in Israel
  const weekNo = () => Math.floor((Date.now() - EPOCH) / (7 * 864e5));
  // This week's item first, then the rest in turn; what this visitor already did goes to the end
  function ordered(name, pool) {
    const n = pool.length;
    if (!n) return [];
    const w = ((weekNo() % n) + n) % n;
    const rot = pool.slice(w).concat(pool.slice(0, w));
    const done = store.get("done:" + name, {});
    return rot.filter((x) => !(x.id in done)).concat(rot.filter((x) => x.id in done));
  }
  const thisWeek = (pool) => (pool.length ? pool[((weekNo() % pool.length) + pool.length) % pool.length] : null);
  const isNew = (item) => {
    if (!item.added) return false;
    const t = Date.parse(item.added + "-01T00:00:00+02:00");
    return t && Date.now() - t < 31 * 864e5;
  };
  function markDone(name, id, ok) {
    const done = store.get("done:" + name, {});
    done[id] = ok ? 1 : 0;
    store.set("done:" + name, done);
  }
  const doneCount = (name) => Object.keys(store.get("done:" + name, {})).length;
  // Stable shuffle, so the right answer is not always in the same place
  function shuffled(arr, seed) {
    let h = 2166136261;
    for (const ch of seed) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
    const a = arr.map((x, i) => [x, i]);
    for (let i = a.length - 1; i > 0; i--) { h = Math.imul(h ^ (h >>> 13), 1274126177); const j = Math.abs(h) % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  // The clear version, written in short lines with a terracotta full stop
  const lines = (arr) => arr.map((l) => "<span>" + esc(l).replace(/\.$/, '<b class="t">.</b>') + "</span>").join(" ");
  const say = (el, text) => { const live = $(".tool-live"); if (live) { live.textContent = ""; setTimeout(() => { live.textContent = text; }, 60); } };
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const into = (el) => { if (!el) return; const r = el.getBoundingClientRect(); if (r.top > innerHeight - 120 || r.top < 70) el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" }); };

  /* ============ "מה המסר?" ============ */
  function messageGame(root) {
    const pool = D.message || [];
    let list = ordered("message", pool), ix = 0, mode = store.get("mode", "keep"), locked = false;
    const card = $(".mm-card", root);
    const modes = $$("[data-mode]", root);

    function setMode(m) {
      mode = m;
      store.set("mode", m);
      modes.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mode === m)));
      render();
    }
    modes.forEach((b) => b.addEventListener("click", () => { if (b.dataset.mode !== mode) setMode(b.dataset.mode); }));

    function progress() {
      const c = $("[data-count]", root);
      if (c) c.textContent = doneCount("message") + " מתוך " + pool.length;
    }

    function render() {
      locked = false;
      if (ix >= list.length) return end();
      const it = list[ix];
      const ask = mode === "keep"
        ? "מה " + it.who + " חייב לדעת? לחצו על החלק הכי חשוב."
        : "מחקו כל מה ש" + it.who + " לא צריך. לחיצה מוחקת, לחיצה נוספת מחזירה.";
      card.innerHTML =
        '<div class="mm-head"><span class="mm-kind">' + esc(it.kind) + (isNew(it) ? ' <em class="mm-new">חדש</em>' : "") + '</span><span class="mm-pos">' + (ix + 1) + " / " + list.length + "</span></div>" +
        '<p class="mm-ask">' + esc(ask) + "</p>" +
        '<p class="mm-text">' + it.segs.map((s, i) => '<span class="seg" role="button" tabindex="0" data-i="' + i + '"' + (mode === "cut" ? ' aria-pressed="false"' : "") + ">" + esc(s[0]) + "</span>").join(" ") + "</p>" +
        '<div class="mm-row">' + (mode === "keep"
          ? '<button class="mm-none" type="button">אין פה את זה</button>'
          : '<button class="btn btn-gold mm-check" type="button">בדיקה</button>') + "</div>" +
        '<div class="mm-out" hidden></div>';
      $$(".seg", card).forEach((el) => {
        const act = () => {
          if (locked) return;
          if (mode === "keep") return answerKeep(+el.dataset.i);
          const on = el.classList.toggle("is-struck");
          el.setAttribute("aria-pressed", String(on));
        };
        el.addEventListener("click", act);
        el.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); act(); } });
      });
      const none = $(".mm-none", card);
      if (none) none.addEventListener("click", () => { if (!locked) answerKeep(-1); });
      const chk = $(".mm-check", card);
      if (chk) chk.addEventListener("click", () => { if (!locked) answerCut(); });
      progress();
    }

    function reveal(it) {
      $$(".seg", card).forEach((el) => {
        const r = it.segs[+el.dataset.i][1];
        el.classList.add(r === "k" ? "is-key" : r === "x" ? "is-cut" : "is-plain");
        el.removeAttribute("tabindex");
        el.removeAttribute("role");
        el.removeAttribute("aria-pressed");
      });
      card.classList.add("is-done");
      const row = $(".mm-row", card);
      if (row) row.remove();
    }

    function out(it, grade, head, detail) {
      locked = true;
      markDone("message", it.id, grade === "yes");
      const o = $(".mm-out", card);
      o.innerHTML =
        '<p class="mm-verdict is-' + grade + '"><strong>' + esc(head) + "</strong> " + esc(detail) + "</p>" +
        '<p class="mm-why">' + esc(it.why) + "</p>" +
        '<div class="mm-after"><p class="mm-tag">כך הייתי כותב</p><p class="mm-clear">' + lines(it.after) + "</p></div>" +
        '<div class="mm-next-row"><button class="btn btn-gold mm-next" type="button">' + (ix + 1 < list.length ? "עוד אחד" : "לסיום") + '</button><a class="text-link" href="contact.html">יש לכם הודעה כזו? בואו נדבר</a></div>';
      o.hidden = false;
      $(".mm-next", o).addEventListener("click", () => { ix++; render(); into(card); const f = $(".seg, .mm-end a", card); if (f) f.focus({ preventScroll: true }); });
      say(o, head + " " + detail);
      progress();
      setTimeout(() => into(o), reduce ? 0 : 450);
    }

    function answerKeep(i) {
      const it = list[ix];
      reveal(it);
      if (i >= 0) $$(".seg", card)[i].classList.add("is-pick");
      if (i < 0) {
        if (it.none) return out(it, "yes", "בדיוק.", "אין כאן מה להשאיר. כל ההודעה היא עטיפה.");
        if (it.noneOk) return out(it, "yes", "גם נכון.", "יש תאריך, אבל מה שהקורא באמת מחפש חסר.");
        return out(it, "no", "לא הפעם.", "זה כן שם, רק קבור בתוך ההודעה. סימנתי אותו.");
      }
      const r = it.segs[i][1];
      if (it.none) return out(it, "no", "לא הפעם.", "אין כאן מידע ש" + it.who + " צריך. אפשר למחוק את כל ההודעה.");
      if (r === "k") return out(it, "yes", "בדיוק.", "זה מה ש" + it.who + " צריך לדעת.");
      if (r === "o") return out(it, "almost", "כמעט.", "זה לא מזיק, אבל זה לא מה ש" + it.who + " מחפש.");
      return out(it, "no", "לא הפעם.", "את זה דווקא אפשר למחוק.");
    }

    function answerCut() {
      const it = list[ix];
      const segs = $$(".seg", card);
      const struck = segs.map((el) => el.classList.contains("is-struck"));
      if (!struck.some(Boolean)) { say(card, "עוד לא מחקתם כלום. לחצו על החלקים שאפשר למחוק."); $(".mm-ask", card).classList.add("is-nudge"); return; }
      const keyHit = it.segs.some((s, i) => s[1] === "k" && struck[i]);
      const missed = it.segs.filter((s, i) => s[1] === "x" && !struck[i]).length;
      segs.forEach((el, i) => { if (it.segs[i][1] === "x" && !struck[i]) el.classList.add("is-miss"); if (it.segs[i][1] === "k" && struck[i]) el.classList.add("is-pick"); el.classList.remove("is-struck"); });
      reveal(it);
      if (keyHit) return out(it, "no", "לא הפעם.", "מחקתם גם את מה ש" + it.who + " צריך לדעת. סימנתי אותו.");
      if (!missed) return out(it, "yes", "בדיוק.", "נשאר רק מה שצריך.");
      return out(it, "almost", "כמעט.", (missed === 1 ? "נשאר עוד חלק אחד" : "נשארו עוד " + missed + " חלקים") + " שאפשר למחוק. סימנתי בקו מקווקו.");
    }

    function end() {
      const right = Object.values(store.get("done:message", {})).filter(Boolean).length;
      card.classList.remove("is-done");
      card.innerHTML =
        '<div class="mm-end"><p class="mm-tag">סיימתם את כל ההודעות</p>' +
        '<p class="mm-clear"><span>' + right + " מתוך " + pool.length + '</span> <span>בדיוק<b class="t">.</b></span></p>' +
        "<p>כל שבוע נכנסת הודעה אחרת לראש התור, ופעם בחודש נוספות חדשות. אפשר גם לעבור שוב, במצב השני.</p>" +
        '<div class="mm-next-row"><button class="btn btn-gold mm-again" type="button">מההתחלה</button><a class="text-link" href="tools.html">לכלים האחרים</a></div></div>';
      $(".mm-again", card).addEventListener("click", () => { list = ordered("message", pool); ix = 0; render(); });
      progress();
    }

    modes.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mode === mode)));
    render();
  }

  /* ============ "מה היית עושה?" ============ */
  function scenarioGame(root) {
    const pool = D.scenario || [];
    let list = ordered("scenario", pool), ix = 0;
    const card = $(".sc-card", root);
    const VERDICT = { best: "גם אני הייתי עושה את זה.", ok: "זה עובד, אבל יש דרך טובה יותר.", no: "את זה הייתי עוצר." };
    const TAG = { best: "מה שאני עושה", ok: "עובד, לא מספיק", no: "עוצרים" };

    function progress() { const c = $("[data-count]", root); if (c) c.textContent = doneCount("scenario") + " מתוך " + pool.length; }

    function render() {
      if (ix >= list.length) return end();
      const it = list[ix];
      const opts = shuffled(it.options, it.id + ":" + weekNo());
      card.classList.remove("is-done");
      card.innerHTML =
        '<div class="mm-head"><span class="mm-kind">' + esc(it.kind) + (isNew(it) ? ' <em class="mm-new">חדש</em>' : "") + '</span><span class="mm-pos">' + (ix + 1) + " / " + list.length + "</span></div>" +
        '<h2 class="sc-title">' + esc(it.title) + "</h2>" +
        '<p class="sc-text">' + esc(it.text) + "</p>" +
        '<p class="mm-ask">מה הייתם עושים?</p>' +
        '<div class="sc-opts">' + opts.map((o, k) => '<button class="sc-opt" type="button" data-v="' + o[0][1] + '"><span class="sc-l" aria-hidden="true">' + "אבג"[k] + "</span><span class=\"sc-t\">" + esc(o[0][0]) + '</span><span class="sc-note" hidden><em>' + esc(TAG[o[0][1]]) + "</em> " + esc(o[0][2]) + "</span></button>").join("") + "</div>" +
        '<div class="mm-out" hidden></div>';
      $$(".sc-opt", card).forEach((b) => b.addEventListener("click", () => answer(it, b)));
      progress();
    }

    function answer(it, b) {
      if (card.classList.contains("is-done")) return;
      card.classList.add("is-done");
      const v = b.dataset.v;
      b.classList.add("is-pick");
      b.setAttribute("aria-pressed", "true");
      $$(".sc-opt", card).forEach((x) => { x.classList.add("is-" + x.dataset.v); $(".sc-note", x).hidden = false; x.disabled = true; });
      markDone("scenario", it.id, v === "best");
      const o = $(".mm-out", card);
      o.innerHTML =
        '<p class="mm-verdict is-' + (v === "best" ? "yes" : v === "ok" ? "almost" : "no") + '"><strong>' + esc(VERDICT[v]) + "</strong></p>" +
        '<div class="sc-steps"><p class="mm-tag">מה אני עושה, לפי הסדר</p><ol>' + it.steps.map((s) => "<li>" + esc(s) + "</li>").join("") + "</ol></div>" +
        '<div class="mm-next-row"><button class="btn btn-gold mm-next" type="button">' + (ix + 1 < list.length ? "לתרחיש הבא" : "לסיום") + "</button>" +
        (it.link ? '<a class="text-link" href="' + esc(it.link[0]) + '">' + esc(it.link[1]) + "</a>" : "") + "</div>";
      o.hidden = false;
      $(".mm-next", o).addEventListener("click", () => { ix++; render(); into(card); const f = $(".sc-opt, .mm-end button", card); if (f) f.focus({ preventScroll: true }); });
      say(o, VERDICT[v]);
      progress();
      setTimeout(() => into(o), reduce ? 0 : 350);
    }

    function end() {
      const right = Object.values(store.get("done:scenario", {})).filter(Boolean).length;
      card.classList.remove("is-done");
      card.innerHTML =
        '<div class="mm-end"><p class="mm-tag">עברתם על כל התרחישים</p>' +
        '<p class="mm-clear"><span>' + right + " מתוך " + pool.length + '</span> <span>כמו שאני הייתי עושה<b class="t">.</b></span></p>' +
        "<p>תרחישים חדשים נכנסים פעם בחודש. ואם יש לכם תרחיש אמיתי, אפשר לשאול אותי ישירות.</p>" +
        '<div class="mm-next-row"><button class="btn btn-gold mm-again" type="button">מההתחלה</button><a class="text-link" href="tool-brief.html">התדריך של 3 דקות</a></div></div>';
      $(".mm-again", card).addEventListener("click", () => { list = ordered("scenario", pool); ix = 0; render(); });
      progress();
    }
    render();
  }

  /* ============ "התדריך של 3 דקות" ============ */
  function brief(root) {
    const form = $("form", root), sheet = $(".brief-sheet", root), body = $(".brief-body", root);
    const val = (n) => { const els = $$('[name="' + n + '"]', form); if (!els.length) return ""; if (els[0].type === "checkbox" || els[0].type === "radio") return els.filter((e) => e.checked).map((e) => e.value).join(", "); return els[0].value.trim(); };
    const both = (a, b) => [val(a), val(b)].filter(Boolean).join(", ");
    let text = "";

    function firstStep(f) {
      if (f.sens === "משבר" || f.when === "היום") return "מתחילים בשיחת טלפון של עשר דקות, לא בסרטון. קודם מחליטים מה אומרים ראשון ומי אומר את זה. אחר כך מחליטים איך.";
      if (/יגיעו/.test(f.act)) return "קודם סוגרים תאריך, מקום ומשפט אחד שגורם לבוא. אחר כך: טיזר שבוע לפני, תזכורת יום לפני, וסיכום שכבר מזמין לפעם הבאה.";
      if (/עובדים/.test(f.who)) return "מתחילים מהעובדים עצמם: מי מהם יספר את זה, בגובה העיניים, ולא בהודעה רשמית.";
      if (f.sens === "יש מתח") return "קודם מקשיבים: מה שואלים עכשיו בקבוצות ובשטח. התשובה לשאלה הזו היא המשפט הראשון.";
      return "מנסחים משפט אחד שהקהל צריך לזכור. ממנו בונים את כל השאר: מי מצטלם, איפה, ובאיזה פורמט.";
    }

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const f = { what: val("what"), who: both("who", "who_other"), act: both("act", "act_other"), line: val("line"), when: val("when"), sens: val("sens"), name: val("name") };
      if (!f.what) { const w = $('[name="what"]', form); w.focus(); w.setAttribute("aria-invalid", "true"); say(w, "חסר: מה קרה, או מה מתוכנן."); return; }
      $('[name="what"]', form).removeAttribute("aria-invalid");
      const rows = [["מה קרה", f.what], ["מי צריך לשמוע", f.who], ["מה הם יעשו אחרי", f.act], ["המשפט שיזכרו", f.line], ["עד מתי", f.when], ["כמה זה רגיש", f.sens]];
      body.innerHTML = rows.map((r) => '<div class="brief-row"><dt>' + esc(r[0]) + "</dt><dd>" + (r[1] ? esc(r[1]) : '<span class="brief-empty">עוד לא ברור, נסגור יחד</span>') + "</dd></div>").join("") +
        '<div class="brief-row brief-first"><dt>הצעד הראשון שלי</dt><dd>' + esc(firstStep(f)) + "</dd></div>";
      const date = new Date().toLocaleDateString("he-IL", { day: "numeric", month: "numeric", year: "numeric" });
      $(".brief-date", sheet).textContent = date + (f.name ? " · " + f.name : "");
      text = "היי טל, הכנתי תדריך באתר" + (f.name ? " (" + f.name + ")" : "") + ":\n\n" + rows.map((r) => "• " + r[0] + ": " + (r[1] || "עוד לא ברור")).join("\n") + "\n\nאשמח לדבר.";
      $(".brief-wa", sheet).href = "https://wa.me/972504226622?text=" + encodeURIComponent(text);
      form.hidden = true;
      sheet.hidden = false;
      $("h2", sheet).focus({ preventScroll: true });
      into(sheet);
    });
    $(".brief-edit", root).addEventListener("click", () => { sheet.hidden = true; form.hidden = false; $('[name="what"]', form).focus({ preventScroll: true }); into(form); });
    $(".brief-print", root).addEventListener("click", () => window.print());
    $(".brief-copy", root).addEventListener("click", (e) => {
      const b = e.currentTarget, done = () => { b.textContent = "הועתק"; setTimeout(() => { b.textContent = "להעתיק"; }, 2000); };
      if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, () => {}); else { const t = document.createElement("textarea"); t.value = text; document.body.appendChild(t); t.select(); try { document.execCommand("copy"); done(); } catch (er) {} t.remove(); }
    });
    // chips with "other": the text box opens only when it is ticked
    $$("[data-other]", root).forEach((cb) => {
      const box = $('[name="' + cb.dataset.other + '"]', root);
      const sync = () => { box.hidden = !cb.checked; if (!cb.checked) box.value = ""; };
      cb.addEventListener("change", () => { sync(); if (cb.checked) box.focus(); });
      sync();
    });
  }

  /* ============ "איך לוקחים סינק מ..." ============ */
  function syncTool(root) {
    const pool = D.sync || [];
    const tabs = $(".sy-tabs", root), card = $(".sy-card", root);
    const wk = thisWeek(pool);
    const li = (s) => "<li>" + esc(s) + "</li>";
    tabs.innerHTML = pool.map((it) => '<button type="button" class="sy-tab" data-id="' + it.id + '" aria-pressed="false">' + esc(it.who) + (wk && it.id === wk.id ? " <em>השבוע</em>" : "") + "</button>").join("");

    function show(id, move) {
      const ix = pool.findIndex((x) => x.id === id);
      if (ix < 0) return;
      const it = pool[ix], nx = pool[(ix + 1) % pool.length];
      markDone("sync", id, true);
      const seen = store.get("done:sync", {});
      $$(".sy-tab", tabs).forEach((b) => { b.setAttribute("aria-pressed", String(b.dataset.id === id)); b.classList.toggle("is-seen", b.dataset.id in seen); });
      card.innerHTML =
        '<div class="mm-head"><span class="mm-kind">איך לוקחים סינק' + (wk && it.id === wk.id ? ' <em class="mm-new">השבוע</em>' : "") + "</span></div>" +
        '<h2 class="sy-title" tabindex="-1">סינק מ' + esc(it.who) + "</h2>" +
        '<div class="sy-cols"><div class="sy-col sy-good"><p class="mm-tag">מה עובד</p><ul>' + it.good.map(li).join("") + "</ul></div>" +
        '<div class="sy-col sy-bad"><p class="mm-tag">מה הורס</p><ul>' + it.bad.map(li).join("") + "</ul></div></div>" +
        '<div class="mm-after sy-ask"><p class="mm-tag">שאלה אחת לפתיחה</p><p class="sy-q">' + esc(it.ask) + "</p></div>" +
        '<div class="mm-next-row"><button class="btn btn-gold sy-next" type="button">הבא: ' + esc(nx.who) + '</button><a class="text-link" href="contact.html">צריכים צילום כזה? בואו נדבר</a></div>';
      $(".sy-next", card).addEventListener("click", () => show(nx.id, true));
      const c = $("[data-count]", root);
      if (c) c.textContent = Object.keys(seen).length + " מתוך " + pool.length;
      try { history.replaceState(null, "", "#" + id); } catch (e) { /* file:// or old browser */ }
      if (move) { into(card); $(".sy-title", card).focus({ preventScroll: true }); }
    }
    tabs.addEventListener("click", (e) => { const b = e.target.closest(".sy-tab"); if (b) show(b.dataset.id); });
    const fromLink = (location.hash || "").slice(1);
    show(pool.some((x) => x.id === fromLink) ? fromLink : wk ? wk.id : pool[0].id);
  }

  /* ============ "30 שניות מול המצלמה" ============ */
  const HE = "\u05D0-\u05EA";
  const wordsOf = (s) => s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w));
  function cameraTool(root) {
    const ta = $("textarea", root), out = $(".cam-out", root), better = $(".cam-better", root);
    const WPS = 2.3, LIMIT = 30;
    // official words: whole words only (Hebrew has no \b), with an optional ו or ש in front.
    // A term that ends in a one-letter prefix ("בהתאם ל") must run straight into the next word.
    const PLAIN = (D.plain || []).map(([w, alt]) => {
      const body = w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/ /g, "\\s+");
      const tail = / [\u05D0-\u05EA]$/.test(w) ? "(?=[" + HE + "])" : "(?![" + HE + "])";
      return { w, alt, re: new RegExp("(^|[^" + HE + "])[וש]?" + body + tail, "g") };
    });
    const FIRST = new RegExp("(^|[^" + HE + "])ו?(אני|אנחנו|אנו|שלי|שלנו|לנו|לי|אותנו|איתנו|אצלנו|אצלי)(?![" + HE + "])");
    const HELLO = /^\s*(שלום|היי|ערב טוב|בוקר טוב|צהריים טובים|שמי|קוראים לי)/;
    const NUM = new RegExp("[0-9]|%|₪|(^|[^" + HE + "])[ובלמהשכ]{0,2}(אחד|אחת|שניים|שתיים|שני|שתי|שלוש|שלושה|ארבע|ארבעה|חמש|חמישה|שש|שישה|שבע|שבעה|שמונה|תשע|תשעה|עשר|עשרה|עשרים|שלושים|ארבעים|חמישים|מאה|מאתיים|מאות|אלף|אלפים|מיליון|מיליארד|עשרות|חצי|רבע)(?![" + HE + "])");
    const SAMPLE = "שלום, אני מנהל אגף החינוך ברשות. ברצוני לעדכן את כלל התושבים כי על מנת לשפר את השירות, הרשות פועלת להרחבת מערך גני הילדים, וזאת בהתאם לתוכנית העבודה השנתית אשר אושרה במסגרת דיוני התקציב, ואנו מזמינים את כלל ההורים לפנות אלינו בהקדם האפשרי לצורך רישום.";
    const SAMPLE_BETTER = ["בספטמבר נפתחים בשכונה שני גנים חדשים.", "יש מקום לכל ילד.", "נרשמים עד סוף החודש, באתר הרשות.", "אני מחכה לראות אתכם בגן."];

    function row(ok, text, extra) { return '<li class="' + (ok ? "is-ok" : "is-warn") + '"><span class="cam-mark" aria-hidden="true">' + (ok ? "✓" : "!") + "</span><span>" + esc(text) + (extra || "") + "</span></li>"; }

    function check() {
      const t = ta.value;
      const n = wordsOf(t).length;
      better.hidden = t.trim() !== SAMPLE;
      if (n < 6) { out.hidden = true; return; }
      const secs = Math.round(n / WPS);
      const sentences = t.split(/[.!?…]+|\n+/).map((s) => s.trim()).filter((s) => wordsOf(s).length);
      const firstN = sentences.length ? wordsOf(sentences[0]).length : n;
      const longs = sentences.filter((s) => wordsOf(s).length > 20).length;
      const found = PLAIN.filter((p) => { p.re.lastIndex = 0; return p.re.test(t); });
      const over = secs - LIMIT;
      let h = '<div class="cam-time' + (over > 0 ? " is-over" : "") + '"><p class="cam-secs">בערך ' + secs + " שניות</p>" +
        '<div class="cam-meter" aria-hidden="true"><span style="width:' + Math.min(100, Math.round((secs / LIMIT) * 100)) + '%"></span></div>' +
        '<p class="cam-sub">' + n + " מילים. " + (over > 0
          ? "ארוך מחצי דקה בערך ב-" + over + " שניות. צריך לוותר על בערך " + (n - Math.round(LIMIT * WPS)) + " מילים."
          : "נכנס בחצי דקה. ב-30 שניות נכנסות בערך 65 עד 70 מילים.") + "</p></div>";
      h += '<ul class="cam-checks">';
      h += row(firstN <= 15, firstN <= 15 ? "המשפט הראשון קצר (" + firstN + " מילים). אותו לומדים בעל פה." : "המשפט הראשון ארוך: " + firstN + " מילים. כדאי עד 15, כי אותו לומדים בעל פה.");
      h += row(!longs, !longs ? "אין משפטים ארוכים מדי." : (longs === 1 ? "יש משפט אחד" : "יש " + longs + " משפטים") + " של יותר מ-20 מילים. מול מצלמה, משפט כזה הוא מקום להיתקע.");
      h += row(!found.length, !found.length ? "אין מילים של מכתב רשמי." : "מילים של מכתב, לא של דיבור:",
        found.length ? '<span class="cam-swaps">' + found.map((p) => "<span><s>" + esc(p.w) + "</s> ← " + esc(p.alt) + "</span>").join("") + "</span>" : "");
      h += row(FIRST.test(t), FIRST.test(t) ? "מדברים בגוף ראשון." : "אין \"אני\" או \"אנחנו\". מול מצלמה מדברים בגוף ראשון, לא \"הרשות פועלת\".");
      h += row(!HELLO.test(t), !HELLO.test(t) ? "פותחים ישר בעניין." : "פותחים בשלום ובשם? השם והתפקיד יופיעו בכתובית. פותחים ישר במה שחשוב.");
      h += row(NUM.test(t), NUM.test(t) ? "יש מספר או עובדה. זה מה שנשאר בראש." : "אין מספר, דוגמה או עובדה. אחד כזה מחזיק את כל המסר.");
      h += "</ul>";
      out.innerHTML = h;
      out.hidden = false;
    }
    let tm;
    ta.addEventListener("input", () => { clearTimeout(tm); tm = setTimeout(check, 250); });
    ta.addEventListener("blur", () => { const n = wordsOf(ta.value).length; if (n >= 6) say(ta, "בערך " + Math.round(n / WPS) + " שניות, " + n + " מילים."); });
    $(".cam-sample", root).addEventListener("click", () => { ta.value = SAMPLE; check(); into(ta); });
    $(".cam-clear", root).addEventListener("click", () => { ta.value = ""; check(); ta.focus(); });
    const bn = wordsOf(SAMPLE_BETTER.join(" ")).length;
    $(".mm-clear", better).innerHTML = lines(SAMPLE_BETTER);
    $(".cam-better-n", better).textContent = bn + " מילים, בערך " + Math.round(bn / WPS) + " שניות. אותו מידע, בלי המכתב.";

    // read it out loud against the clock
    const go = $(".cam-go", root), clock = $(".cam-clock", root), res = $(".cam-res", root);
    let t0 = 0, iv = 0;
    const fmt = (s) => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
    go.addEventListener("click", () => {
      if (!iv) {
        t0 = Date.now(); res.textContent = ""; clock.textContent = "0:00"; clock.classList.remove("is-over");
        iv = setInterval(() => { const s = (Date.now() - t0) / 1000; clock.textContent = fmt(s); clock.classList.toggle("is-over", s > LIMIT); }, 200);
        go.textContent = "סיימתי"; go.setAttribute("aria-pressed", "true");
      } else {
        clearInterval(iv); iv = 0;
        const s = Math.round((Date.now() - t0) / 1000);
        clock.textContent = fmt(s);
        go.textContent = "להקריא שוב"; go.setAttribute("aria-pressed", "false");
        res.textContent = s <= LIMIT ? "הקראתם ב-" + s + " שניות. נכנס." : "הקראתם ב-" + s + " שניות. זה " + (s - LIMIT) + " שניות יותר מחצי דקה.";
        say(res, res.textContent);
      }
    });
  }

  /* ============ "מה התושב שומע" ============ */
  function residentTool(root) {
    const pool = D.resident || [];
    let list = ordered("resident", pool), ix = 0;
    const card = $(".rs-card", root);
    const sentences = (s) => (s.match(/[^.]+\.?/g) || [s]).map((x) => x.trim()).filter(Boolean);
    function progress() { const c = $("[data-count]", root); if (c) c.textContent = doneCount("resident") + " מתוך " + pool.length; }

    function render() {
      if (ix >= list.length) return end();
      const it = list[ix];
      card.classList.remove("is-done");
      card.innerHTML =
        '<div class="mm-head"><span class="mm-kind">' + esc(it.topic) + (isNew(it) ? ' <em class="mm-new">חדש</em>' : "") + '</span><span class="mm-pos">' + (ix + 1) + " / " + list.length + "</span></div>" +
        '<p class="mm-tag rs-l">כך זה יוצא מהרשות</p>' +
        '<p class="rs-org">' + esc(it.org) + "</p>" +
        '<p class="mm-ask rs-ask">איך הייתם אומרים את זה לתושב? חשבו על זה רגע, ואז עברו לצד שלו.</p>' +
        '<div class="mm-row"><button class="btn btn-gold rs-go" type="button">מה התושב שומע</button></div>' +
        '<div class="mm-out" hidden></div>';
      $(".rs-go", card).addEventListener("click", () => turn(it));
      progress();
    }

    function turn(it) {
      if (card.classList.contains("is-done")) return;
      card.classList.add("is-done");
      markDone("resident", it.id, true);
      $(".mm-row", card).remove();
      const o = $(".mm-out", card);
      o.innerHTML =
        '<div class="mm-after"><p class="mm-tag">מה התושב שומע</p><p class="mm-clear rs-res">' + lines(sentences(it.res)) + "</p></div>" +
        '<div class="rs-notes"><p class="mm-tag">מה השתנה</p><ul>' + it.notes.map((n) => "<li>" + esc(n) + "</li>").join("") + "</ul></div>" +
        '<div class="mm-next-row"><button class="btn btn-gold mm-next" type="button">' + (ix + 1 < list.length ? "עוד אחת" : "לסיום") + '</button><a class="text-link" href="contact.html">יש לכם בשורה כזו? בואו נדבר</a></div>';
      o.hidden = false;
      $(".mm-next", o).addEventListener("click", () => { ix++; render(); into(card); const f = $(".rs-go, .mm-end button", card); if (f) f.focus({ preventScroll: true }); });
      say(o, it.res);
      progress();
      setTimeout(() => into(o), reduce ? 0 : 350);
    }

    function end() {
      card.classList.remove("is-done");
      card.innerHTML =
        '<div class="mm-end"><p class="mm-tag">עברתם על כל הבשורות</p>' +
        '<p class="mm-clear"><span>התושב במרכז,</span> <span>לא הרשות<b class="t">.</b></span></p>' +
        "<p>זה כל הסוד. בשורות חדשות נכנסות פעם בחודש.</p>" +
        '<div class="mm-next-row"><button class="btn btn-gold mm-again" type="button">מההתחלה</button><a class="text-link" href="tool-message.html">מה המסר?</a></div></div>';
      $(".mm-again", card).addEventListener("click", () => { list = ordered("resident", pool); ix = 0; render(); });
      progress();
    }
    render();
  }

  /* ============ "לוח השנה של הדובר" ============ */
  const DAY = 864e5;
  const partsOf = (fmt, t) => Object.fromEntries(fmt.formatToParts(new Date(t)).map((x) => [x.type, x.value]));
  // today in Israel, as UTC midnight, so a date never slips across a time zone
  function todayIL() {
    try {
      const p = partsOf(new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Jerusalem", year: "numeric", month: "numeric", day: "numeric" }), Date.now());
      return Date.UTC(+p.year, +p.month - 1, +p.day);
    } catch (e) { const d = new Date(); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()); }
  }
  // Every dated item, at its next date from today, sorted by when to start preparing
  function upcoming() {
    const t0 = todayIL();
    const hmap = {};
    try {
      const heb = new Intl.DateTimeFormat("en-u-ca-hebrew", { day: "numeric", month: "long", timeZone: "UTC" });
      for (let i = 0; i < 400; i++) {
        const t = t0 + i * DAY, p = partsOf(heb, t);
        const m = p.month === "Adar II" ? "Adar" : p.month; // in a leap year, Purim is in the second Adar
        const k = p.day + " " + m;
        if (!(k in hmap)) hmap[k] = t;
      }
    } catch (e) { /* no Hebrew calendar in this browser: only the fixed dates are shown */ }
    const dow = (t) => new Date(t).getUTCDay();
    const out = [];
    (D.calendar || []).forEach((it) => {
      let t;
      if (it.heb) {
        t = hmap[it.heb[0] + " " + it.heb[1]];
        if (t == null) return;
        if (it.id === "c07") { if (dow(t) === 5) t -= DAY; else if (dow(t) === 0) t += DAY; }
        if (it.id === "c08" || it.id === "c09") {
          // Independence Day moves off Friday/Saturday to Thursday, and off Monday to Tuesday. Memorial Day is the day before.
          let a = hmap["5 Iyar"];
          if (a == null) return;
          if (dow(a) === 5) a -= DAY; else if (dow(a) === 6) a -= 2 * DAY; else if (dow(a) === 1) a += DAY;
          t = it.id === "c09" ? a : a - DAY;
          if (t < t0) return;
        }
      } else {
        const y = new Date(t0).getUTCFullYear();
        t = Date.UTC(y, it.greg[0] - 1, it.greg[1]);
        if (t < t0) t = Date.UTC(y + 1, it.greg[0] - 1, it.greg[1]);
      }
      out.push({ it, t, prep: t - it.lead * DAY, days: Math.round((t - t0) / DAY), now: t - it.lead * DAY <= t0 });
    });
    return out.sort((a, b) => a.prep - b.prep || a.t - b.t);
  }
  function calendarTool(root) {
    const box = $(".cal-list", root), more = $(".cal-more", root);
    const list = upcoming();
    const full = new Intl.DateTimeFormat("he-IL", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
    const short = new Intl.DateTimeFormat("he-IL", { day: "numeric", month: "long", timeZone: "UTC" });
    const inDays = (d) => d === 0 ? "היום" : d === 1 ? "מחר" : d === 2 ? "מחרתיים" : "בעוד " + d + " ימים";
    const today = $("[data-today]", root);
    if (today) today.textContent = "נכון להיום, " + full.format(new Date(todayIL()));
    let all = false;
    function render() {
      const show = all ? list : list.slice(0, 5);
      box.innerHTML = '<ol class="cal-ol">' + show.map((e) =>
        '<li class="cal-item' + (e.now ? " is-now" : "") + '">' +
        '<div class="cal-when"><span class="cal-date">' + esc(e.it.when || short.format(new Date(e.t))) + '</span><span class="cal-in">' + esc(inDays(e.days)) + "</span></div>" +
        '<div class="cal-what"><h2 class="cal-name">' + esc(e.it.name) + "</h2>" +
        '<p class="cal-start">' + (e.days === 0 ? "קורה עכשיו" : e.now ? "כבר הזמן להתחיל להכין" : "מתחילים להכין ב-" + esc(short.format(new Date(e.prep)))) + "</p>" +
        '<p class="cal-prep">' + esc(e.it.prep) + "</p></div></li>").join("") + "</ol>";
      more.hidden = all || list.length <= 5;
    }
    more.addEventListener("click", () => { all = true; render(); const f = $$(".cal-item", box)[5]; if (f) { f.setAttribute("tabindex", "-1"); f.focus({ preventScroll: true }); into(f); } });
    render();
  }

  /* ============ tools hub ============ */
  function hub() {
    [["message", "הודעות"], ["scenario", "תרחישים"], ["resident", "בשורות"], ["sync", "סוגי מרואיינים"]].forEach(([name, word]) => {
      const pool = D[name] || [];
      const c = $('[data-hub-count="' + name + '"]');
      if (c && pool.length) {
        const n = doneCount(name);
        c.textContent = n ? (name === "sync" ? "ראיתם " : "עשיתם ") + n + " מתוך " + pool.length + " " + word : pool.length + " " + word + ", מתחלף כל שבוע";
      }
      const w = $('[data-hub-week="' + name + '"]'), it = thisWeek(pool);
      if (w && it) w.textContent = "השבוע: " + (it.title || it.who || it.kind);
    });
    const cal = $('[data-hub-next="calendar"]');
    if (cal) { const u = upcoming().slice(0, 2); if (u.length) cal.textContent = "עכשיו בלוח: " + u.map((e) => e.it.name).join(", "); }
  }

  const root = $("[data-tool]");
  if (!root) return;
  const kind = root.dataset.tool;
  if (kind === "message") messageGame(root);
  else if (kind === "scenario") scenarioGame(root);
  else if (kind === "brief") brief(root);
  else if (kind === "sync") syncTool(root);
  else if (kind === "camera") cameraTool(root);
  else if (kind === "resident") residentTool(root);
  else if (kind === "calendar") calendarTool(root);
  else if (kind === "hub") hub();
})();
