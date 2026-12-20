/* ==========================================================================
   DKSFQ Tech — page interactions (one file, guarded per page)
   Loaded after config.js + data.js. Every hook checks for its container first,
   so the same file works on home, /work/, School ERP, Shop OS and /contact/.
   ========================================================================== */
(function () {
  'use strict';

  let activePillar = 'secure';
  let activeProcessIndex = 0;
  let activeFilter = 'all';
  let selectedTopic = 'Custom Software';
  let modalProject = null;
  let shopCart = [];
  let shopUdhaarMode = false;

  const $ = (id) => document.getElementById(id);
  const on = (el, ev, fn) => { if (el) el.addEventListener(ev, fn); };
  const onId = (id, ev, fn) => on($(id), ev, fn);

  /* ---- contact helpers (single source: assets/js/config.js) ---- */
  const C = () => window.DKSFQ_CONTACT;
  function buildWhatsappUrl(msg) { return C().whatsapp(msg); }
  function buildTelegramUrl(msg) { return C().telegram(msg); }
  function buildEmailUrl(subject, body) { return C().mail(subject, body); }

  /* ====================================================================== */
    function selectShieldPillar(key, showBox = true) {
          const info = SHIELD_PILLARS[key];
          if (!info) return;
          activePillar = key;
    
          document.querySelectorAll('.shield-node').forEach(btn => {
            const isSelected = showBox && btn.getAttribute('data-pillar') === key;
            btn.classList.toggle('ring-1', isSelected);
            btn.classList.toggle('ring-cyan-400/60', isSelected);
            btn.classList.toggle('bg-cyan-400/10', isSelected);
          });
    
          const readout = document.getElementById('shieldReadout');
          if (showBox && readout) {
            const titleEl = document.getElementById('shieldPillarTitle');
            titleEl.textContent = info.title;
            titleEl.style.color = info.color;
            document.getElementById('shieldPillarDesc').textContent = info.desc;
            readout.classList.remove('hidden');
            readout.classList.add('flex');
          }
        }

    function renderProcessPipeline() {
          const grid = document.getElementById('processStepsGrid');
          const progress = document.getElementById('processProgressLine');
          const detailBox = document.getElementById('processDetailBox');
    
          const pct = (activeProcessIndex / (PROCESS_STEPS.length - 1)) * 100;
          progress.style.width = pct + '%';
    
          grid.innerHTML = PROCESS_STEPS.map((s, idx) => {
            const isDone = idx <= activeProcessIndex;
            const isCurrent = idx === activeProcessIndex;
            return `
              <button type="button" data-step-idx="${idx}" class="process-step-btn relative z-10 group flex flex-col items-start rounded-2xl border p-3.5 text-left transition hover:-translate-y-1 hover:shadow-lg sm:p-5 ${isCurrent ? 'border-indigo-600 bg-white shadow-md' : 'border-ink/15 bg-white/85 hover:border-indigo-400'}">
                <div class="flex w-full items-center justify-between">
                  <span class="flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-extrabold transition sm:h-9 sm:w-9 sm:text-xs ${isDone ? 'bg-indigo-700 text-white' : 'bg-paper-200 text-ink'}">${s.num}</span>
                  ${idx < PROCESS_STEPS.length - 1 ? '<span class="text-xs font-bold text-ink-muted lg:hidden">↓</span>' : ''}
                </div>
                <h3 class="mt-2.5 font-display text-sm font-bold text-ink sm:mt-4 sm:text-lg">${s.title}</h3>
                <p class="mt-1 text-[11px] leading-relaxed text-ink-muted sm:text-xs">${s.short}</p>
              </button>
            `;
          }).join('');
    
          const curr = PROCESS_STEPS[activeProcessIndex];
          detailBox.innerHTML = `
            <div class="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <p class="text-xs leading-relaxed text-ink sm:text-sm">
                <span class="mr-2 font-bold text-indigo-700">Step ${curr.num} · ${curr.title}:</span>${curr.detail}
              </p>
              <button id="nextStepBtn" type="button" class="shrink-0 rounded-full bg-indigo-700 px-4 py-1.5 text-xs font-bold text-white hover:bg-indigo-600">${activeProcessIndex === PROCESS_STEPS.length - 1 ? 'Restart' : 'Next →'}</button>
            </div>
          `;
        }

    function renderProjects() {
          const spotlight = document.getElementById('featuredSpotlight');
          const grid = document.getElementById('projectsGrid');
      if (!grid) return;
    
          spotlight.classList.toggle('hidden', activeFilter === 'privacy' || activeFilter === 'custom');
    
          const filtered = activeFilter === 'all'
            ? PROJECTS
            : activeFilter === 'products'
              ? []
              : PROJECTS.filter(p => p.category === activeFilter);
    
          grid.innerHTML = filtered.map(p => {
            const borderClass = p.accent === 'cyan'
              ? 'hover:border-cyan-400/60'
              : p.accent === 'lime'
                ? 'hover:border-limebrand/60'
                : 'hover:border-indigo-400/60';
            const badgeClass = p.accent === 'cyan'
              ? 'bg-cyan-400/15 text-cyan-300'
              : p.accent === 'lime'
                ? 'bg-limebrand/15 text-limebrand'
                : 'bg-indigo-400/15 text-indigo-300';
            const iconColor = p.accent === 'cyan'
              ? 'text-cyan-400'
              : p.accent === 'lime'
                ? 'text-limebrand'
                : 'text-indigo-400';
    
            return `
              <article class="flex flex-col justify-between rounded-2xl border border-white/10 bg-navy-900/90 p-4 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl hover:shadow-cyan-950/30 sm:p-6 ${borderClass}">
                <div>
                  <div class="flex items-center justify-between">
                    <span class="rounded-full px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-wider sm:px-3 sm:py-1 sm:text-[10px] ${badgeClass}">${p.badge}</span>
                    <div class="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-navy-800 sm:h-9 sm:w-9">
                      <i data-lucide="${p.icon}" class="h-3.5 w-3.5 sm:h-4 sm:w-4 ${iconColor}"></i>
                    </div>
                  </div>
                  <h3 class="mt-3 font-display text-base font-bold text-white sm:mt-4 sm:text-xl">${p.title}</h3>
                  <p class="mt-1.5 text-xs leading-relaxed text-slate-300 sm:mt-2 sm:text-sm">${p.summary}</p>
                  ${PROJECT_PREVIEWS[p.id] || ''}
                  <div class="mt-3 flex flex-wrap gap-1.5 sm:mt-4 sm:gap-2">
                    ${p.tags.map(t => `<span class="rounded-md border border-white/10 bg-navy-800 px-2 py-0.5 text-[10px] font-medium text-slate-300 sm:px-2.5 sm:py-1 sm:text-[11px]">${t}</span>`).join('')}
                  </div>
                </div>
                <div class="mt-4 border-t border-white/10 pt-3 sm:mt-5 sm:pt-4">
                  <button type="button" data-project-id="${p.id}" class="project-action-btn inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider sm:text-xs ${iconColor} hover:underline">
                    <span>${p.cta}</span>
                    <i data-lucide="arrow-right" class="h-3.5 w-3.5"></i>
                  </button>
                </div>
              </article>
            `;
          }).join('');
    
          if (window.lucide) lucide.createIcons();
          if (typeof initScrollReveal === 'function') initScrollReveal();
        }

    function renderFaqAccordion() {
          const box = document.getElementById('faqAccordion');
          if (!box) return;
          if (box.dataset.ssr === '1' && box.children.length) return;
          box.innerHTML = FAQ_ITEMS.map((item, idx) => {
            const isOpen = idx === activeFaqIndex;
            return `
              <div class="rounded-2xl border ${isOpen ? 'border-indigo-500/40 shadow-md' : 'border-ink/10'} bg-white transition-all duration-200">
                <button type="button" data-faq-idx="${idx}" aria-expanded="${isOpen}" class="faq-toggle-btn flex w-full items-center justify-between gap-3 px-4 py-3 text-left sm:gap-4 sm:px-5 sm:py-4">
                  <span class="font-display text-xs font-bold text-ink sm:text-base">${item.q}</span>
                  <span class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full sm:h-7 sm:w-7 ${isOpen ? 'bg-indigo-600 text-white' : 'bg-paper-100 text-ink'} transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}">
                    <i data-lucide="chevron-down" class="h-3.5 w-3.5 sm:h-4 sm:w-4"></i>
                  </span>
                </button>
                <div class="${isOpen ? 'block' : 'hidden'} border-t border-ink/10 px-4 py-3 text-xs leading-relaxed text-ink-muted sm:px-5 sm:py-3.5 sm:text-sm">
                  ${item.a}
                </div>
              </div>
            `;
          }).join('');
          if (window.lucide) lucide.createIcons();
        }

    function renderErpTab(key) {
          const data = ERP_TABS[key];
          if (!data) return;
          document.querySelectorAll('.erp-tab-btn').forEach(btn => {
            const active = btn.getAttribute('data-erp-tab') === key;
            btn.className = active
              ? 'erp-tab-btn rounded-full bg-cyan-400 px-3.5 py-1.5 text-xs font-bold text-navy-950'
              : 'erp-tab-btn rounded-full border border-white/20 bg-navy-900 px-3.5 py-1.5 text-xs font-semibold text-slate-300';
          });
          document.getElementById('erpPreviewBox').innerHTML = `
            <p class="font-display text-sm font-bold text-white">${data.title}</p>
            <div class="mt-3 space-y-2">
              ${data.rows.map(r => `
                <div class="flex items-center justify-between border-b border-white/10 pb-1.5 text-xs">
                  <span class="text-slate-300">${r[0]}</span>
                  <span class="font-semibold text-cyan-300">${r[1]}</span>
                </div>
              `).join('')}
            </div>
          `;
        }

    function renderShopDemo() {
          document.getElementById('shopItemsGrid').innerHTML = SHOP_CATALOG.map(item => `
            <button type="button" data-item-id="${item.id}" class="shop-add-btn rounded-xl border border-white/15 bg-navy-900 p-2.5 text-left transition hover:border-limebrand">
              <p class="text-xs font-bold text-white">${item.name}</p>
              <div class="mt-1 flex items-center justify-between text-[11px]">
                <span class="font-bold text-limebrand">₹${item.price}</span>
                <span class="text-slate-400">Stock: ${item.stock}</span>
              </div>
            </button>
          `).join('');
    
          const billList = document.getElementById('shopBillList');
          if (shopCart.length === 0) {
            billList.innerHTML = '<p class="text-slate-400">No items added yet. Tap any item above.</p>';
          } else {
            billList.innerHTML = shopCart.map(c => `
              <div class="flex items-center justify-between">
                <span>${c.name} × ${c.qty}</span>
                <span class="font-semibold">₹${c.price * c.qty}</span>
              </div>
            `).join('');
          }
          const total = shopCart.reduce((sum, c) => sum + c.price * c.qty, 0);
          document.getElementById('shopTotalAmt').textContent = '₹' + total;
          document.getElementById('shopPayModeLabel').textContent = shopUdhaarMode ? 'Mode: Udhaar (Credit)' : 'Mode: Cash / UPI';
          document.getElementById('shopToggleModeBtn').textContent = shopUdhaarMode ? 'Switch to Cash/UPI' : 'Switch to Udhaar';
        }

    function setSelectedTopic(topic) {
          if (!topic) return;
          selectedTopic = topic;
          const sel = document.getElementById('serviceSelect');
          if (sel) {
            const hasOption = Array.from(sel.options).some(o => o.value === topic);
            if (hasOption) sel.value = topic;
          }
        }

    function jumpToContact(topic) {
          switchRoute('home');
          if (topic) setSelectedTopic(topic);
          setTimeout(() => {
            const el = document.getElementById('contact');
            if (el) el.scrollIntoView({ behavior: 'smooth' });
          }, 60);
        }

    function closeProjectModal() {
          const modal = document.getElementById('projectModal');
          modal.classList.add('hidden');
          modal.classList.remove('flex');
        }
  /* ====================================================================== *
   *  WIRING — each block runs only when its elements exist on the page
   * ====================================================================== */

  /* ---- shield (home hero) ---- */
  document.querySelectorAll('.shield-node').forEach((node) => {
    node.addEventListener('click', () => selectShieldPillar(node.getAttribute('data-pillar')));
  });
  onId('shieldCoreBtn', 'click', () => {
    const keys = Object.keys(SHIELD_PILLARS);
    selectShieldPillar(keys[(keys.indexOf(activePillar) + 1) % keys.length], true);
  });
  onId('closeShieldReadout', 'click', () => {
    const readout = $('shieldReadout');
    if (readout) { readout.classList.add('hidden'); readout.classList.remove('flex'); }
    document.querySelectorAll('.shield-node').forEach((btn) => {
      btn.classList.remove('ring-1', 'ring-cyan-400/60', 'bg-cyan-400/10');
    });
  });

  /* ---- process pipeline (home) ---- */
  onId('processStepsGrid', 'click', (e) => {
    const btn = e.target.closest('.process-step-btn');
    if (!btn) return;
    activeProcessIndex = Number(btn.getAttribute('data-step-idx'));
    renderProcessPipeline();
  });
  onId('processDetailBox', 'click', (e) => {
    if (e.target.id === 'prevStepBtn' && activeProcessIndex > 0) {
      activeProcessIndex -= 1;
      renderProcessPipeline();
    } else if (e.target.id === 'nextStepBtn') {
      activeProcessIndex = (activeProcessIndex + 1) % PROCESS_STEPS.length;
      renderProcessPipeline();
    }
  });

  /* ---- FAQ accordion (home) ---- */
  onId('faqAccordion', 'click', (e) => {
    const btn = e.target.closest('.faq-toggle-btn');
    if (!btn) return;
    const idx = Number(btn.getAttribute('data-faq-idx'));
    activeFaqIndex = activeFaqIndex === idx ? -1 : idx;
    renderFaqAccordion();
  });
  let activeFaqIndex = 0;

  /* ---- portfolio filters + modal (/work/) ---- */
  onId('projectFilters', 'click', (e) => {
    const btn = e.target.closest('.filter-btn');
    if (!btn) return;
    activeFilter = btn.getAttribute('data-filter');
    document.querySelectorAll('.filter-btn').forEach((b) => {
      const active = b.getAttribute('data-filter') === activeFilter;
      b.className = active
        ? 'filter-btn rounded-full grad-btn px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-white shadow-sm sm:px-4 sm:py-2 sm:text-xs'
        : 'filter-btn rounded-full border border-white/20 bg-navy-900 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-300 hover:border-cyan-400 sm:px-4 sm:py-2 sm:text-xs';
    });
    renderProjects();
  });

  onId('projectsGrid', 'click', (e) => {
    const btn = e.target.closest('[data-project-id]');
    if (!btn) return;
    const p = PROJECTS.find((x) => x.id === btn.getAttribute('data-project-id'));
    if (!p) return;
    modalProject = p;
    const modal = $('projectModal');
    if (!modal) { window.location.href = '/contact/?service=' + encodeURIComponent(p.topic || 'Custom Software'); return; }
    $('modalTag').textContent = p.badge;
    $('modalTitle').textContent = p.title;
    $('modalDesc').textContent = p.summary;
    $('modalAudience').textContent = p.audience;
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    if (window.lucide) window.lucide.createIcons();
  });

  onId('closeModalBtn', 'click', closeProjectModal);
  onId('projectModal', 'click', (e) => { if (e.target === e.currentTarget) closeProjectModal(); });
  onId('modalEnquireBtn', 'click', () => {
    const modal = $('projectModal');
    if (modal) { modal.classList.add('hidden'); modal.classList.remove('flex'); }
    if (modalProject) jumpToContact(modalProject.topic);
  });

  /* ---- School ERP tabs + demo form ---- */
  onId('erpTabs', 'click', (e) => {
    const btn = e.target.closest('.erp-tab-btn');
    if (btn) renderErpTab(btn.getAttribute('data-erp-tab'));
  });
  onId('erpForm', 'submit', (e) => {
    e.preventDefault();
    const school = ($('erpSchoolName') || {}).value ? $('erpSchoolName').value.trim() : '';
    const students = ($('erpStudents') || {}).value ? $('erpStudents').value.trim() : '';
    const contact = ($('erpContact') || {}).value ? $('erpContact').value.trim() : '';
    if (!school || !contact) return;
    const msg = $('erpFormMsg');
    if (msg) { msg.textContent = 'Demo request noted for ' + school + '.'; msg.classList.remove('hidden'); }
    const brief = 'School ERP Demo Request\nSchool: ' + school + '\nStudents: ' + students + '\nContact: ' + contact;
    const em = $('erpEmailLink'), wa = $('erpWaLink'), tg = $('erpTgLink'), links = $('erpQuickLinks');
    if (em) em.href = buildEmailUrl('School ERP Demo — ' + school, brief);
    if (wa) wa.href = buildWhatsappUrl(brief);
    if (tg) tg.href = buildTelegramUrl(brief);
    if (links) { links.classList.remove('hidden'); links.classList.add('inline-flex'); }
  });

  /* ---- Shop OS counter demo ---- */
  onId('shopItemsGrid', 'click', (e) => {
    const btn = e.target.closest('.shop-add-btn');
    if (!btn) return;
    const item = SHOP_CATALOG.find((i) => i.id === btn.getAttribute('data-item-id'));
    if (!item || item.stock <= 0) return;
    item.stock -= 1;
    const existing = shopCart.find((c) => c.id === item.id);
    if (existing) existing.qty += 1;
    else shopCart.push({ id: item.id, name: item.name, price: item.price, qty: 1 });
    const status = $('shopStatusMsg');
    if (status) status.classList.add('hidden');
    renderShopDemo();
  });
  onId('shopToggleModeBtn', 'click', () => { shopUdhaarMode = !shopUdhaarMode; renderShopDemo(); });
  onId('shopCompleteBillBtn', 'click', () => {
    const msg = $('shopStatusMsg');
    if (shopCart.length === 0) {
      if (msg) { msg.textContent = 'Tap at least one item above to create a bill.'; msg.classList.remove('hidden'); }
      return;
    }
    const total = shopCart.reduce((s, c) => s + c.price * c.qty, 0);
    if (msg) {
      msg.textContent = shopUdhaarMode
        ? 'Saved ₹' + total + ' to Customer Udhaar Ledger & updated stock.'
        : 'Saved ₹' + total + ' Cash/UPI bill & updated stock.';
      msg.classList.remove('hidden');
    }
    shopCart = [];
    renderShopDemo();
  });
  onId('shopResetBtn', 'click', () => {
    shopCart = [];
    shopUdhaarMode = false;
    SHOP_CATALOG.forEach((item, i) => { item.stock = [18, 24, 12, 30, 15, 22][i] || item.stock; });
    const msg = $('shopStatusMsg');
    if (msg) msg.classList.add('hidden');
    renderShopDemo();
  });
  onId('shopForm', 'submit', (e) => {
    e.preventDefault();
    const shop = ($('shopNameInput') || {}).value ? $('shopNameInput').value.trim() : '';
    const type = ($('shopTypeInput') || {}).value ? $('shopTypeInput').value.trim() : '';
    const phone = ($('shopPhoneInput') || {}).value ? $('shopPhoneInput').value.trim() : '';
    if (!shop || !phone) return;
    const msg = $('shopFormMsg');
    if (msg) { msg.textContent = 'Early access request noted for ' + shop + '.'; msg.classList.remove('hidden'); }
    const brief = 'Shop OS Setup Request\nShop: ' + shop + '\nType: ' + type + '\nPhone: ' + phone;
    const em = $('shopEmailLink'), wa = $('shopWaLink'), tg = $('shopTgLink'), links = $('shopQuickLinks');
    if (em) em.href = buildEmailUrl('Shop OS Setup — ' + shop, brief);
    if (wa) wa.href = buildWhatsappUrl(brief);
    if (tg) tg.href = buildTelegramUrl(brief);
    if (links) { links.classList.remove('hidden'); links.classList.add('inline-flex'); }
  });

  /* ---- Contact brief builder ---- */
  let lastBriefText = '';
  onId('serviceSelect', 'change', (e) => { selectedTopic = e.target.value; });

  onId('requirementForm', 'submit', (e) => {
    e.preventDefault();
    const name = ($('userName') || {}).value ? $('userName').value.trim() : '';
    const contact = ($('userContact') || {}).value ? $('userContact').value.trim() : '';
    const challenge = ($('userChallenge') || {}).value ? $('userChallenge').value.trim() : '';
    if (!name || !contact || !challenge) return;
    const sel = $('serviceSelect');
    const activeService = sel ? sel.value : selectedTopic;
    lastBriefText = 'Service: ' + activeService + '\nName: ' + name + '\nContact: ' + contact + '\nRequirement: ' + challenge;
    const summary = $('formSummaryText');
    if (summary) summary.textContent = 'Service: ' + activeService + ' · From: ' + name + ' (' + contact + ').';
    window.applyContactLinks(lastBriefText, 'DKSFQ Tech — ' + activeService + ' Brief');
    const success = $('formSuccess');
    if (success) success.classList.remove('hidden');
    if (window.lucide) window.lucide.createIcons();
  });

  onId('copyBriefBtn', 'click', () => {
    if (!lastBriefText) return;
    const done = () => {
      const btn = $('copyBriefBtn');
      if (!btn) return;
      btn.textContent = 'Copied!';
      setTimeout(() => { btn.textContent = 'Copy Brief'; }, 2000);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(lastBriefText).then(done).catch(() => {});
    } else {
      const ta = document.createElement('textarea');
      ta.value = lastBriefText;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); done(); } catch (_) {}
      document.body.removeChild(ta);
    }
  });

  /* ---- deep link: /contact/?service=School%20ERP ---- */
  function preselectServiceFromUrl() {
    const sel = $('serviceSelect');
    if (!sel) return;
    const value = new URLSearchParams(window.location.search).get('service');
    if (!value) return;
    const match = Array.from(sel.options).find((o) => o.value.toLowerCase() === value.toLowerCase());
    if (match) { sel.value = match.value; selectedTopic = match.value; }
  }

  /* ====================================================================== *
   *  BOOT
   * ====================================================================== */
  document.addEventListener('DOMContentLoaded', () => {
    if (typeof window.applyContactLinks === 'function') window.applyContactLinks();
    if (document.querySelector('.shield-node')) selectShieldPillar('secure', false);
    if ($('processStepsGrid')) renderProcessPipeline();
    if ($('projectsGrid')) renderProjects();
    if ($('faqAccordion')) renderFaqAccordion();
    if ($('erpPreviewBox')) renderErpTab('fees');
    if ($('shopItemsGrid')) renderShopDemo();
    preselectServiceFromUrl();
    if (window.lucide) window.lucide.createIcons();
  });

  window.DKSFQ_APP = { renderProjects, renderFaqAccordion, renderErpTab, renderShopDemo, selectShieldPillar };
})();
