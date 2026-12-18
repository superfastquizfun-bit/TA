/* ============================================================
   app.js — Vrindavan Enclave Medical Store
   drawer · language toggle · quote carousel · open-now chip ·
   redirect modal · forms · stock rendering & filters · toast
   ============================================================ */
(function () {
  "use strict";

  const $ = (s, c) => (c || document).querySelector(s);
  const $$ = (s, c) => Array.from((c || document).querySelectorAll(s));
  const CFG = window.STORE_CONFIG || {};
  const REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------------- Toast ---------------- */
  const toastEl = $("#toast");
  let toastTimer;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 3200);
  }

  /* ---------------- Language (Hindi toggle) ---------------- */
  const LANG_KEY = "ve_lang";
  let lang = localStorage.getItem(LANG_KEY) === "hi" ? "hi" : "en";

  function t(key) {
    const dict = (window.I18N && window.I18N.hi) || {};
    return dict[key];
  }

  function applyLang(next) {
    lang = next === "hi" ? "hi" : "en";
    document.documentElement.lang = lang;
    document.body.classList.toggle("lang-hi", lang === "hi");

    $$("[data-i18n]").forEach((el) => {
      const k = el.getAttribute("data-i18n");
      if (!el.dataset.en) el.dataset.en = el.innerHTML;
      const hi = lang === "hi" ? t(k) : null;
      el.innerHTML = hi != null ? hi : el.dataset.en;
    });
    $$("[data-i18n-ph]").forEach((el) => {
      const k = el.getAttribute("data-i18n-ph");
      if (el.dataset.enPh === undefined) el.dataset.enPh = el.placeholder || "";
      const hi = lang === "hi" ? t(k) : null;
      el.placeholder = hi != null ? hi : el.dataset.enPh;
    });

    const btn = $(".lang-btn");
    if (btn) {
      btn.textContent = lang === "hi" ? "English" : "हिंदी";
      btn.setAttribute("aria-label", lang === "hi" ? "Switch to English" : "हिंदी में बदलें");
    }
    $$(".lang-opt").forEach((o) => {
      o.setAttribute("aria-pressed", String(o.dataset.setLang === lang));
    });

    updateOpenStatus();   // status chip templates
    localStorage.setItem(LANG_KEY, lang);
  }

  const langBtn = $(".lang-btn");
  if (langBtn) langBtn.addEventListener("click", () => applyLang(lang === "hi" ? "en" : "hi"));
  $$(".lang-opt").forEach((opt) => {
    opt.addEventListener("click", () => applyLang(opt.dataset.setLang));
  });

  /* Stock notice: collapsed preview + Read more/less (mobile only) */
  const noticeWrap = $(".notice-wrap");
  if (noticeWrap) {
    const nBtn = noticeWrap.querySelector(".notice-toggle");
    const mqNarrow = window.matchMedia("(max-width: 767px)");
    const syncNotice = () => {
      if (mqNarrow.matches) {
        noticeWrap.classList.add("is-peek");
        if (nBtn) { nBtn.textContent = "Read more"; nBtn.setAttribute("aria-expanded", "false"); }
      } else {
        noticeWrap.classList.remove("is-peek");
      }
    };
    syncNotice();
    if (mqNarrow.addEventListener) mqNarrow.addEventListener("change", syncNotice);
    else if (mqNarrow.addListener) mqNarrow.addListener(syncNotice);
    if (nBtn) nBtn.addEventListener("click", () => {
      const peek = noticeWrap.classList.toggle("is-peek");
      nBtn.textContent = peek ? "Read more" : "Read less";
      nBtn.setAttribute("aria-expanded", String(!peek));
    });
  }

  /* ---------------- Drawer ---------------- */
  const drawer = $("#drawer");
  const overlay = $("#drawer-overlay");
  const menuBtn = $("#menu-btn");
  function setDrawer(open) {
    if (!drawer) return;
    drawer.classList.toggle("open", open);
    overlay.classList.toggle("open", open);
    drawer.setAttribute("aria-hidden", String(!open));
    if (menuBtn) menuBtn.setAttribute("aria-expanded", String(open));
    document.body.style.overflow = open ? "hidden" : "";
    if (open) { const f = drawer.querySelector("a,button"); f && f.focus(); }
    else menuBtn && menuBtn.focus();
  }
  menuBtn && menuBtn.addEventListener("click", () => setDrawer(true));
  overlay && overlay.addEventListener("click", () => setDrawer(false));
  $$("[data-close-drawer]").forEach((b) => b.addEventListener("click", () => setDrawer(false)));

  // aria-current for active page
  const here = (location.pathname.split("/").pop() || "index.html").toLowerCase();
  $$(".drawer a.nav-link").forEach((a) => {
    const href = (a.getAttribute("href") || "").toLowerCase();
    if (href === here || (here === "" && href === "index.html")) a.setAttribute("aria-current", "page");
  });

  /* ---------------- Quote carousel ---------------- */
  const slides = $$(".quote-slide");
  const dotsWrap = $("#quote-dots");
  let qi = 0, qTimer;
  function showQuote(i) {
    if (!slides.length) return;
    qi = (i + slides.length) % slides.length;
    slides.forEach((s, n) => s.classList.toggle("active", n === qi));
    if (dotsWrap) $$("button", dotsWrap).forEach((d, n) => d.setAttribute("aria-selected", String(n === qi)));
  }
  if (slides.length && dotsWrap) {
    slides.forEach((_, n) => {
      const b = document.createElement("button");
      b.type = "button";
      b.setAttribute("aria-label", "Quote " + (n + 1));
      b.setAttribute("aria-selected", String(n === 0));
      b.addEventListener("click", () => { showQuote(n); restartQuotes(); });
      dotsWrap.appendChild(b);
    });
    function restartQuotes() {
      clearInterval(qTimer);
      if (!REDUCED) qTimer = setInterval(() => showQuote(qi + 1), 5200);
    }
    restartQuotes();
    const stage = $("#quote-stage");
    stage && stage.addEventListener("mouseenter", () => clearInterval(qTimer));
    stage && stage.addEventListener("mouseleave", restartQuotes);
    showQuote(0);
  }

  /* ---------------- Open-now status chip ---------------- */
  function istNow() {
    try {
      const parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hour12: false
      }).formatToParts(new Date());
      const h = parseInt(parts.find((p) => p.type === "hour").value, 10);
      const m = parseInt(parts.find((p) => p.type === "minute").value, 10);
      return h * 60 + m;
    } catch (e) {
      const d = new Date(); return d.getHours() * 60 + d.getMinutes();
    }
  }
  function updateOpenStatus() {
    const el = $("#open-status");
    if (!el) return;
    const H = CFG.hours || { openH: 8, closeH: 23, openLabel: "8:00 AM", closeLabel: "11:00 PM" };
    const mins = istNow();
    const open = mins >= H.openH * 60 && mins < H.closeH * 60;
    el.classList.toggle("open", open);
    el.classList.toggle("closed", !open);
    const tpl = lang === "hi"
      ? (open ? (t("status.open") || "Open now · closes {time}") : (t("status.closed") || "Closed · opens {time}"))
      : (open ? "Open now · closes {time}" : "Closed · opens {time}");
    const time = open ? H.closeLabel : H.openLabel;
    el.innerHTML = '<span class="dot" aria-hidden="true"></span>' + tpl.replace("{time}", time);
  }
  updateOpenStatus();

  /* ---------------- Redirect confirmation modal ---------------- */
  const mOverlay = $("#redirect-modal");
  const mDest = $("#redirect-dest");
  let pendingHref = null, lastFocus = null;

  function openRedirect(href, destName) {
    if (!mOverlay) { window.open(href, "_blank", "noopener"); return; }
    pendingHref = href;
    lastFocus = document.activeElement;
    if (mDest) mDest.textContent = destName;
    // update body template with destination
    const body = $("#redirect-body");
    if (body) {
      if (!body.dataset.en) body.dataset.en = body.textContent;
      const tpl = lang === "hi" ? (t("m.body") || body.dataset.en) : body.dataset.en;
      body.textContent = tpl.replace("{dest}", destName);
    }
    mOverlay.classList.add("open");
    mOverlay.setAttribute("aria-hidden", "false");
    $("#redirect-continue").focus();
  }
  function closeRedirect() {
    if (!mOverlay) return;
    mOverlay.classList.remove("open");
    mOverlay.setAttribute("aria-hidden", "true");
    pendingHref = null;
    lastFocus && lastFocus.focus();
  }
  document.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest("a[data-external]");
    if (!a) return;
    e.preventDefault();
    openRedirect(a.href, a.getAttribute("data-dest") || a.hostname);
  });
  $("#redirect-continue") && $("#redirect-continue").addEventListener("click", () => {
    if (pendingHref) {
      const dest = mDest ? mDest.textContent : "";
      window.open(pendingHref, "_blank", "noopener");
      closeRedirect();
      const tpl = t("toast.open") || "Opening {dest}…";
      toast(tpl.replace("{dest}", dest));
    }
  });
  $("#redirect-cancel") && $("#redirect-cancel").addEventListener("click", closeRedirect);
  mOverlay && mOverlay.addEventListener("click", (e) => { if (e.target === mOverlay) closeRedirect(); });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (mOverlay && mOverlay.classList.contains("open")) closeRedirect();
      else if (drawer && drawer.classList.contains("open")) setDrawer(false);
    }
  });

  /* ---------------- Forms (Google Forms when configured, demo otherwise) ---------------- */
  const GF = CFG.gform || {};
  const gformReady = !!(GF.action && GF.entry && GF.entry.name && GF.entry.message);
  if (gformReady) {
    // hide the "demo" note — submissions now really go somewhere
    $$(".form-success .demo-note").forEach((n) => n.classList.add("hidden"));
  }

  function submitToGoogleForm(form) {
    // Classic no-backend pattern: POST into a hidden iframe so the
    // page never navigates away (Google doesn't send CORS headers).
    let iframe = document.querySelector('iframe[name="gf-catch"]');
    if (!iframe) {
      iframe = document.createElement("iframe");
      iframe.name = "gf-catch";
      iframe.title = "form catch frame";
      iframe.style.display = "none";
      document.body.appendChild(iframe);
    }
    const gf = document.createElement("form");
    gf.action = GF.action;
    gf.method = "POST";
    gf.target = "gf-catch";
    gf.acceptCharset = "UTF-8";
    gf.style.display = "none";
    const add = (name, value) => {
      if (!name || value == null || value === "") return;
      const inp = document.createElement("input");
      inp.type = "hidden";
      inp.name = name;
      inp.value = value;
      gf.appendChild(inp);
    };
    const val = (n) => { const el = form.querySelector('[name="' + n + '"]'); return el ? el.value.trim() : ""; };
    add(GF.entry.name, val("name"));
    add(GF.entry.phone, val("phone"));
    add(GF.entry.email, val("email"));
    add(GF.entry.subject, val("subject"));
    add(GF.entry.message, val("message"));
    const consent = form.querySelector('[name="consent"]');
    if (GF.entry.consent && consent && consent.checked) add(GF.entry.consent, GF.consentValue || "Submit");
    document.body.appendChild(gf);
    gf.submit();
    gf.remove();
  }

  function fieldOf(input) { return input.closest(".field"); }
  function validateForm(form) {
    let ok = true;
    $$("[required]", form).forEach((inp) => {
      const wrap = fieldOf(inp) || inp.closest(".consent");
      let bad = false;
      if (inp.type === "checkbox") bad = !inp.checked;
      else if (!inp.value.trim()) bad = true;
      else if (inp.type === "tel") bad = !/^[6-9]\d{9}$/.test(inp.value.replace(/\D/g, "").slice(-10));
      else if (inp.type === "email") bad = !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inp.value.trim());
      if (wrap && wrap.classList) wrap.classList.toggle("invalid", bad);
      if (bad && ok) { inp.focus(); ok = false; }
      else if (bad) ok = false;
    });
    return ok;
  }
  $$("form[data-form]").forEach((form) => {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!validateForm(form)) return;
      if (gformReady) submitToGoogleForm(form);
      const success = form.parentElement.querySelector(".form-success");
      form.classList.add("hidden");
      success && success.classList.add("show");
      success && success.scrollIntoView({ behavior: REDUCED ? "auto" : "smooth", block: "center" });
    });
    $$("input, textarea, select", form).forEach((inp) => {
      inp.addEventListener("input", () => {
        const w = fieldOf(inp) || inp.closest(".consent");
        w && w.classList && w.classList.remove("invalid");
      });
    });
  });
  $$("[data-reset-form]").forEach((b) => b.addEventListener("click", () => {
    const box = b.closest(".form-card, .card, section");
    const form = box && box.querySelector("form[data-form]");
    const success = box && box.querySelector(".form-success");
    success && success.classList.remove("show");
    if (form) { form.reset(); form.classList.remove("hidden"); }
  }));

  /* ---------------- Stock data rendering ---------------- */
  const STATUS = {
    in:  { label: "In Stock",    cls: "pill--ok"   },
    low: { label: "Low Stock",   cls: "pill--warn" },
    out: { label: "Out of Stock",cls: "pill--bad"  }
  };
  function esc(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function medCard(m) {
    const st = STATUS[m.status] || STATUS.in;
    return (
      '<article class="med-card card">' +
        '<div class="med-top">' +
          '<div><div class="med-name">' + esc(m.name) + "</div>" +
          '<div class="med-generic">' + esc(m.generic) + "</div></div>" +
          '<div class="med-badges">' +
            (m.rx ? '<span class="pill pill--rx">Rx</span>' : "") +
            '<span class="pill ' + st.cls + '">' + st.label + "</span>" +
          "</div>" +
        "</div>" +
        '<div class="med-meta">' +
          "<span><b>Mfr:</b> " + esc(m.maker) + "</span>" +
          "<span><b>Category:</b> " + esc(m.category) + "</span>" +
          '<span class="price">MRP ₹' + m.mrp.toFixed(2) + "</span>" +
        "</div>" +
      "</article>"
    );
  }

  // Home "stock peek" — first 3 items
  const peek = $("#stock-peek");
  if (peek && window.STOCK_ITEMS) {
    peek.innerHTML = window.STOCK_ITEMS.slice(0, 3).map((m) => {
      const st = STATUS[m.status] || STATUS.in;
      return (
        '<a class="peek-card" href="stock.html">' +
          '<div class="p-main"><div class="p-name">' + esc(m.name) +
          (m.rx ? ' <span class="pill pill--rx">Rx</span>' : "") + "</div>" +
          '<div class="p-sub">' + esc(m.generic) + "</div></div>" +
          '<span class="pill ' + st.cls + '">' + st.label + "</span>" +
          '<span class="p-price">₹' + m.mrp.toFixed(2) + "</span>" +
        "</a>"
      );
    }).join("");
  }
  // "Updated on" labels
  if (window.STOCK_LAST_UPDATED) {
    $$("[data-stock-updated]").forEach((el) => { el.textContent = window.STOCK_LAST_UPDATED; });
  }

  // Full stock page
  const list = $("#stock-list");
  if (list && window.STOCK_ITEMS) {
    const search = $("#stock-search");
    const catWrap = $("#cat-chips");
    const stWrap = $("#status-chips");
    const count = $("#stock-count");
    const empty = $("#stock-empty");
    let cat = "All", st = "All", q = "";

    function render() {
      const items = window.STOCK_ITEMS.filter((m) => {
        if (cat !== "All" && m.category !== cat) return false;
        if (st !== "All" && STATUS[m.status].label !== st) return false;
        if (q) {
          const hay = (m.name + " " + m.generic + " " + m.maker).toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
      list.innerHTML = items.map(medCard).join("");
      if (count) count.textContent = "Showing " + items.length + " of " + window.STOCK_ITEMS.length + " medicines";
      empty && empty.classList.toggle("show", items.length === 0);
    }
    search && search.addEventListener("input", () => { q = search.value.trim().toLowerCase(); render(); });

    // Preselect category from ?cat= (home page category tiles)
    const preCat = new URLSearchParams(location.search).get("cat");
    if (preCat && catWrap) {
      const match = $$(".chip", catWrap).find((c) => c.dataset.cat === preCat);
      if (match) {
        cat = preCat;
        $$(".chip", catWrap).forEach((x) => x.setAttribute("aria-pressed", String(x === match)));
      }
    }
    catWrap && catWrap.addEventListener("click", (e) => {
      const c = e.target.closest(".chip"); if (!c) return;
      cat = c.dataset.cat;
      $$(".chip", catWrap).forEach((x) => x.setAttribute("aria-pressed", String(x === c)));
      render();
    });
    stWrap && stWrap.addEventListener("click", (e) => {
      const c = e.target.closest(".chip"); if (!c) return;
      st = c.dataset.status;
      $$(".chip", stWrap).forEach((x) => x.setAttribute("aria-pressed", String(x === c)));
      render();
    });
    render();
  }

  /* ---------------- Print (QR poster) ---------------- */
  $$("[data-print]").forEach((b) => b.addEventListener("click", () => window.print()));

  /* ---------------- Init language ---------------- */
  if (lang === "hi") applyLang("hi");
  else applyLang("en"); // ensures en labels on button + captures data-en
})();
