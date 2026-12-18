/* ============================================================
   WhatsApp Bulk Sender Pro — Popup Controller (v2)
   ============================================================ */

(function () {
  'use strict';

  /* ────────────────────────────────────────────────────────
     DOM refs
     ──────────────────────────────────────────────────────── */
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => Array.from(document.querySelectorAll(s));

  const tabBtns          = $$('.tab-btn');
  const panels           = {
    contacts: $('#panel-contacts'),
    message:  $('#panel-message'),
    media:    $('#panel-media'),
    send:     $('#panel-send'),
  };

  // Contacts panel
  const csvText          = $('#csv-text');
  const csvZone          = $('#csv-zone');
  const btnImportCsv     = $('#btn-import-csv');
  const csvFileInput     = $('#csv-file-input');
  const btnAddRow        = $('#btn-add-row');
  const btnClearContacts = $('#btn-clear-contacts');
  const tbody            = $('#contact-tbody');
  const contactEmpty     = $('#contact-empty');
  const dedupBar         = $('#dedup-bar');
  const btnUncheckDedup  = $('#btn-uncheck-dedup');
  const statTotal        = $('#stat-total');
  const statWithPhone    = $('#stat-with-phone');
  const statDuplicates   = $('#stat-duplicates');
  const statReady        = $('#stat-ready');
  const statReadyCount   = $('#stat-ready-count');

  // Message panel
  const msgTemplate      = $('#msg-template');
  const varHighlight     = $('#var-highlight');
  const varList          = $('#var-list');
  const livePreview      = $('#live-preview');
  const greetBtns        = $$('.greet-btn');
  const varRefItems      = $$('.var-ref-item');

  // Media panel
  const mediaArea        = $('#media-area');
  const mediaEmpty       = $('#media-empty');
  const mediaPreview     = $('#media-preview');
  const mediaImg         = $('#media-img');
  const mediaName        = $('#media-name');
  const mediaSize        = $('#media-size');
  const mediaFileInput   = $('#media-file-input');
  const btnRemoveMedia   = $('#btn-remove-media');

  // Send panel
  const modeAllBtn       = $('.mode-btn[data-mode="sendall"]');
  const modeTestBtn      = $('.mode-btn[data-mode="test"]');
  const testModeControls = $('#test-mode-controls');
  const sendModeSummary  = $('#send-mode-summary');
  const testLimitInput   = $('#test-limit');
  const testPreviewList  = $('#test-preview-list');
  const summaryGrid      = $('#summary-grid');
  const sumContacts      = $('#sum-contacts');
  const sumWithMedia     = $('#sum-with-media');
  const sumVars          = $('#sum-vars');
  const sumDelay         = $('#sum-delay');
  const delaySlider      = $('#delay-slider');
  const delayDisplay     = $('#delay-display');
  const btnStartSend     = $('#btn-start-send');
  const btnCancel        = $('#btn-cancel');
  const progressArea     = $('#progress-area');
  const progressStatus   = $('#progress-status');
  const progressPct      = $('#progress-percentage');
  const progressFill     = $('#progress-fill');
  const progressCurrent  = $('#progress-current');
  const progressSuccess  = $('#progress-success');
  const progressFailed   = $('#progress-failed');
  const progressContact  = $('#progress-contact-name');
  const completionLog    = $('#completion-log');
  const logStatsGrid     = $('#log-stats-grid');
  const logEntries       = $('#log-entries');
  const btnCopyLog       = $('#btn-copy-log');
  const btnCloseLog      = $('#btn-close-log');
  const tabWatchdog      = $('#tab-watchdog');
  const watchdogDot      = $('#watchdog-dot');
  const watchdogText     = $('#watchdog-text');

  /* ────────────────────────────────────────────────────────
     Constants
     ──────────────────────────────────────────────────────── */
  const COLS = [
    { key: 'name',      label: 'Name',       required: false },
    { key: 'greetings', label: 'Greetings',  required: false },
    { key: 'company',   label: 'Company',    required: false },
  ];
  const CUSTOM_KEY = 'custom';
  const PHONE_KEY  = 'phone';

  const VAR_FORMATS = [
    { name: 'name',       label: 'Contact name',              desc: 'From name column' },
    { name: 'phone',      label: 'Phone number',              desc: 'Normalized number' },
    { name: 'greetings',  label: 'Greetings',                desc: 'From greetings column' },
    { name: 'company',    label: 'Company',                  desc: 'From company column' },
    { name: 'custom',     label: 'Custom message',           desc: 'From custom column / override' },
  ];

  const GREETING_PRESETS = [
    'Hello', 'Good morning', 'Good afternoon', 'Good evening',
    'Hi there', 'Hey', 'Welcome', 'Happy holidays',
  ];

  const MAX_FILE_SIZE_MB = 5;
  const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;

  /* ────────────────────────────────────────────────────────
     State
     ──────────────────────────────────────────────────────── */
  let contacts          = [];  // { id, phone, name, greetings, company, custom, deduped }
  let nextId            = 1;
  let dedupMap          = null; // { normalized: [ids] }
  let dedupedIds        = new Set();
  let originalContactIds= [];   // snapshot for undo dedup

  let mediaBase64       = null;  // data URL string
  let mediaFileName     = null;
  let mediaFileSize     = null;

  let sendMode          = 'sendall'; // 'sendall' | 'test'
  let testLimit         = 3;

  let isSending         = false;
  let sendAbort         = false;

  /* ────────────────────────────────────────────────────────
     Chrome API helpers
     ──────────────────────────────────────────────────────── */
  function chromeStorageGet(key) {
    return new Promise((resolve) => {
      chrome.storage.local.get(key, (res) => resolve(res[key]));
    });
  }
  function chromeStorageSet(obj) {
    return new Promise((resolve) => {
      chrome.storage.local.set(obj, resolve);
    });
  }
  function chromeStorageRemove(key) {
    return new Promise((resolve) => {
      chrome.storage.local.remove(key, resolve);
    });
  }

  /* ────────────────────────────────────────────────────────
     Tab watchdog — checks WhatsApp Web tab
     ──────────────────────────────────────────────────────── */
  async function checkWhatsAppTab() {
    try {
      const [tab] = await chrome.tabs.query({ url: 'https://web.whatsapp.com/*' });
      if (tab && !tab.url.includes('logout')) {
        watchdogDot.className = 'badge-dot ok';
        watchdogText.textContent = 'WhatsApp Web ✓';
        tabWatchdog.title = 'WhatsApp Web is open';
        return true;
      }
      watchdogDot.className = 'badge-dot err';
      watchdogText.textContent = 'Not found';
      tabWatchdog.title = 'Open web.whatsapp.com';
      return false;
    } catch (e) {
      watchdogDot.className = 'badge-dot err';
      watchdogText.textContent = 'Error';
      return false;
    }
  }

  /* ────────────────────────────────────────────────────────
     Phone number helpers
     ──────────────────────────────────────────────────────── */
  function normalizePhone(raw) {
    if (!raw) return '';
    let s = String(raw).trim()
      .replace(/[—including spaces]/g, '')  // remove spaces & dashes
      .replace(/[ー−\-–—]/g, '')            // remove all dash variants
      .replace(/\s+/g, '')
      .replace(/[()]/g, '');
    // Remove leading zeros after country code
    if (s.startsWith('00')) s = '+' + s.slice(2);
    if (!s.startsWith('+')) s = '+' + s;
    // Strip any non-digit except leading +
    s = s.replace(/[^\d+]/g, '');
    // Ensure + is only at start
    if (s.indexOf('+') > 0) s = '+' + s.replace(/[+]/g, '');
    return s;
  }

  function isValidPhone(raw) {
    const n = normalizePhone(raw);
    return /^[\+]\d{7,15}$/.test(n);
  }

  /* ────────────────────────────────────────────────────────
     Template variable parsing
     ──────────────────────────────────────────────────────── */
  function parseTemplateVars(template) {
    const found = new Set();
    const re = /[\{\[][a-zA-Z_][a-zA-Z0-9_]*[\}\]]/g;
    let m;
    while ((m = re.exec(template || '')) !== null) {
      const inner = m[0].slice(1, -1);
      if (/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(inner)) {
        found.add(inner);
      }
    }
    return [...found].sort();
  }

  function renderVarChips(vars) {
    if (!vars || vars.length === 0) {
      varList.innerHTML = '<span style="color:var(--text-3);font-size:11px;">none detected</span>';
      return;
    }
    varList.innerHTML = vars.map(v => {
      const def = VAR_FORMATS.find(d => d.name === v);
      const label = def ? def.label : v;
      return `<span class="var-chip" title="${label}">{${v}}</span>`;
    }).join('');
  }

  /* ────────────────────────────────────────────────────────
     Template resolution
     ──────────────────────────────────────────────────────── */
  function resolveTemplate(template, contact) {
    if (!template) return '';
    let msg = template;
    const replacements = [
      ['{name}',       contact.name       || ''],
      ['[name]',       contact.name       || ''],
      ['{phone}',      contact.phone      || ''],
      ['[phone]',      contact.phone      || ''],
      ['{greetings}',  contact.greetings  || ''],
      ['[greetings]',  contact.greetings  || ''],
      ['{company}',    contact.company    || ''],
      ['[company]',    contact.company    || ''],
      ['{custom}',     contact.custom     || ''],
      ['[custom]',     contact.custom     || ''],
    ];
    for (const [placeholder, value] of replacements) {
      msg = msg.split(placeholder).join(value);
    }
    // Highlight unresolved variables
    msg = msg.replace(/[\{\[][a-zA-Z_][a-zA-Z0-9_]*[\}\]]/g,
      '<span class="var-unresolved" style="background:var(--red-bg);color:var(--red);border-radius:2px;padding:0 1px;">$&</span>');
    return msg;
  }

  function highlightVarsInText(text) {
    return text.replace(/[\{\[][a-zA-Z_][a-zA-Z0-9_]*[\}\]]/g,
      '<span class="var-resolved">$&</span>');
  }

  /* ────────────────────────────────────────────────────────
     Contact row rendering
     ──────────────────────────────────────────────────────── */
  function renderContactRow(c) {
    const tr = document.createElement('div');
    tr.className = 'contact-row' + (c.deduped ? ' deduped' : '');
    tr.dataset.id = c.id;

    const hasPhone = c.phone.trim().length > 0 && isValidPhone(c.phone);
    const displayName = c.name.trim() || '—';

    tr.innerHTML = `
      <div class="td td-no">
        <div class="td-check ${c.sent ? 'checked' : ''}" data-action="toggle-sent"></div>
      </div>
      <div class="td td-phone ${hasPhone ? '' : 'missing'}">${c.phone || '—'}</div>
      <div class="td td-name" title="${escapeAttr(displayName)}">${escapeHtml(displayName)}</div>
      <div class="td td-greet" title="${(c.greetings||'').replace(/"/g,'&quot;')}">${(c.greetings||'').trim() || '—'}</div>
      <div class="td td-company" title="${(c.company||'').replace(/"/g,'&quot;');}">${(c.company||'').trim() || '—'}</div>
      <div class="td td-custom" title="${(c.custom||'').replace(/"/g,'&quot;');}">${(c.custom||'').trim() ? escapeHtml(c.custom.trim()) : '—'}</div>
      <div class="td td-del" data-action="delete" title="Remove row">
        <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
        </svg>
      </div>
    `;

    // Events
    tr.querySelector('[data-action="delete"]').addEventListener('click', () => deleteContact(c.id));
    tr.querySelector('[data-action="toggle-sent"]').addEventListener('click', () => toggleSent(c.id));

    // Editable: click on name/greet/company/custom to edit inline
    ['name', 'greetings', 'company', 'custom'].forEach(key => {
      const el = tr.querySelector(`.td-${key === 'name' ? 'name' : key === 'greetings' ? 'greet' : key === 'company' ? 'company' : 'custom'}`);
      if (el) {
        el.style.cursor = 'text';
        el.addEventListener('dblclick', () => startInlineEdit(c, key, el));
      }
    });

    return tr;
  }

  function escapeHtml(s) {
    return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }
  function escapeAttr(s) {
    return String(s).replace(/"/g,'&quot;').replace(/&/g,'&amp;');
  }

  /* ────────────────────────────────────────────────────────
     Inline editing
     ──────────────────────────────────────────────────────── */
  function startInlineEdit(c, key, tdEl) {
    const current = c[key] || '';
    const input = document.createElement('input');
    input.type = 'text';
    input.value = current;
    input.className = 'inline-edit-input';
    input.style.cssText = `
      width:100%; background:var(--bg-field); border:1px solid var(--green-line);
      color:var(--text); padding:2px 4px; font-size:11px; font-family:inherit;
      border-radius:3px; outline:none; font-family:'Cascadia Code',Consolas,monospace;
    `;
    tdEl.textContent = '';
    tdEl.appendChild(input);
    input.focus();
    input.select();

    const commit = () => {
      const val = input.value.trim();
      c[key] = val;
      tdEl.textContent = val || '—';
      tdEl.style.cursor = 'text';
      input.remove();
      updateStats();
      renderPreview();
      saveContactsToStorage();
    };
    input.addEventListener('blur', commit);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); input.blur(); }
      if (e.key === 'Escape') { e.preventDefault(); tdEl.textContent = current || '—'; tdEl.style.cursor='text'; input.remove(); }
    });
  }

  /* ────────────────────────────────────────────────────────
     Contact CRUD
     ──────────────────────────────────────────────────────── */
  function addContactRow(phone, name, greetings, company, custom) {
    const c = {
      id:           nextId++,
      phone:        String(phone || '').trim(),
      name:         String(name  || '').trim(),
      greetings:    String(greetings || '').trim(),
      company:      String(company || '').trim(),
      custom:       String(custom  || '').trim(),
      deduped:      false,
      sent:         false,
    };
    contacts.push(c);
    originalContactIds.push(c.id);
    applyDedup();
    renderAll();
    saveContactsToStorage();
    return c;
  }

  function deleteContact(id) {
    contacts = contacts.filter(c => c.id !== id);
    dedupedIds.delete(id);
    applyDedup();
    renderAll();
    saveContactsToStorage();
  }

  function toggleSent(id) {
    const c = contacts.find(x => x.id === id);
    if (c) { c.sent = !c.sent; renderAll(); }
  }

  function clearAllContacts() {
    if (contacts.length === 0) return;
    if (!confirm('Remove all ' + contacts.length + ' contacts?')) return;
    contacts = [];
    nextId = 1;
    dedupedIds = new Set();
    applyDedup();
    renderAll();
    saveContactsToStorage();
  }

  /* ────────────────────────────────────────────────────────
     CSV import
     ──────────────────────────────────────────────────────── */
  function parseCsv(text) {
    if (!text || !text.trim()) return [];
    const rows = [];
    const lines = text.split(/\r?\n/).filter(l => l.trim().length > 0);
    for (const line of lines) {
      // Handle quoted CSV
      const cells = [];
      let cur = '';
      let inQuote = false;
      for (const ch of line) {
        if (ch === '"') { inQuote = !inQuote; continue; }
        if (ch === ',' && !inQuote) { cells.push(cur.trim()); cur = ''; continue; }
        cur += ch;
      }
      cells.push(cur.trim());
      if (cells.length > 0 && cells.some(c => c.length > 0)) {
        rows.push(cells);
      }
    }
    return rows;
  }

  function importCsvFromText(text) {
    const rows = parseCsv(text);
    if (rows.length === 0) return 0;

    // First row = header?
    let startIdx = 0;
    const firstRowLower = rows[0].map(c => c.toLowerCase());
    const hasHeader = firstRowLower.some(c =>
      ['phone','name','greetings','company','custom','msg','message'].includes(c)
    );
    if (hasHeader) startIdx = 1;

    let imported = 0;
    for (let i = startIdx; i < rows.length; i++) {
      const cells = rows[i];
      if (cells.length === 0 || cells.every(c => c.length === 0)) continue;
      const phone  = cells[0] || '';
      const name   = cells[1] || '';
      const greet  = cells[2] || '';
      const comp   = cells[3] || '';
      const cust   = cells[4] || '';
      if (phone.trim().length === 0) continue;
      addContactRow(phone, name, greet, comp, cust);
      imported++;
    }
    return imported;
  }

  function handleCsvFile(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target.result;
      const count = importCsvFromText(text);
      if (count > 0) {
        flashMessage(`Imported ${count} contacts from CSV`);
      } else {
        flashMessage('CSV imported but no valid rows found', 'warning');
      }
    };
    reader.readAsText(file);
  }

  /* ────────────────────────────────────────────────────────
     Deduplication
     ──────────────────────────────────────────────────────── */
  function applyDedup() {
    dedupMap = {};
    dedupedIds = new Set();

    // Group by normalized phone
    for (const c of contacts) {
      const key = c.phone.trim().length > 0 ? normalizePhone(c.phone) : '';
      if (!key) continue;
      if (!dedupMap[key]) dedupMap[key] = [];
      dedupMap[key].push(c.id);
    }

    // Mark duplicates
    for (const [key, ids] of Object.entries(dedupMap)) {
      if (ids.length > 1) {
        // Keep first, mark rest as deduped
        for (let i = 1; i < ids.length; i++) {
          const c = contacts.find(x => x.id === ids[i]);
          if (c) { c.deduped = true; dedupedIds.add(c.id); }
        }
      }
    }

    originalContactIds = contacts.map(c => c.id);
  }

  function undoDedup() {
    for (const c of contacts) c.deduped = false;
    dedupedIds = new Set();
    renderAll();
  }

  /* ────────────────────────────────────────────────────────
     Stats update
     ──────────────────────────────────────────────────────── */
  function updateStats() {
    const total       = contacts.length;
    const withPhone   = contacts.filter(c => c.phone.trim().length > 0 && isValidPhone(c.phone)).length;
    const dups        = dedupedIds.size;
    const ready       = withPhone - dups;

    statTotal.textContent     = total;
    statWithPhone.textContent = withPhone;
    statDuplicates.textContent= dups;

    if (ready > 0) {
      statReady.classList.remove('hidden');
      statReadyCount.textContent = ready;
    } else {
      statReady.classList.add('hidden');
    }

    // Dedup bar
    if (dups > 0) {
      dedupBar.classList.remove('hidden');
      dedupBar.querySelector('.dedup-info span').innerHTML =
        `<strong>${dups} duplicate${dups > 1 ? 's' : ''}</strong> found and removed · <strong>${ready} unique</strong> contact${ready !== 1 ? 's' : ''} remain`;
    } else {
      dedupBar.classList.add('hidden');
    }
  }

  /* ────────────────────────────────────────────────────────
     Render all
     ──────────────────────────────────────────────────────── */
  function renderAll() {
    renderContactTable();
    updateStats();
    renderPreview();
    updateSendSummary();
  }

  function renderContactTable() {
    tbody.innerHTML = '';
    const valid = contacts.filter(c => !c.deduped);

    if (valid.length === 0) {
      contactEmpty.style.display = 'block';
      return;
    }
    contactEmpty.style.display = 'none';

    for (let i = 0; i < valid.length; i++) {
      const c = valid[i];
      const row = renderContactRow(c);
      tbody.appendChild(row);
    }
  }

  /* ────────────────────────────────────────────────────────
     Preview
     ──────────────────────────────────────────────────────── */
  function renderPreview() {
    const template = msgTemplate.value;

    if (!template) {
      livePreview.innerHTML = '<p class="preview-placeholder">Type a message template above to see a live preview here.</p>';
      return;
    }

    const vars = parseTemplateVars(template);
    if (vars.length === 0) {
      livePreview.innerHTML = `<span style="color:var(--text-3)">No variables detected in template. Type using {name}, [phone], etc.</span>`;
      return;
    }

    // Find first contact with some data
    const first = contacts.filter(c => !c.deduped && c.phone.trim().length > 0).find(c =>
      c.name.trim() || c.greetings.trim() || c.company.trim() || c.custom.trim()
    );

    if (!first) {
      livePreview.innerHTML = `<p class="preview-placeholder">Add contacts with names or details in the <strong>Contacts</strong> tab to see a preview here.</p>`;
      return;
    }

    // Check if custom override exists
    const hasCustom = first.custom.trim().length > 0;
    const resolved = resolveTemplate(template, first);

    let html = '';
    if (hasCustom) {
      html +=
        `<span class="custom-marker">CUSTOM OVERRIDE</span><br>` +
        `<span class="var-resolved">${escapeHtml(first.custom.trim())}</span>`;
      html += `<div style="margin-top:6px;font-size:10px;color:var(--text-3);border-top:1px solid var(--border);padding-top:4px;">— Template would resolve to: —</div>`;
      html += resolved;
    } else {
      html = resolved;
    }

    livePreview.innerHTML = html;
  }

  /* ────────────────────────────────────────────────────────
     Send summary (Send tab)
     ──────────────────────────────────────────────────────── */
  function updateSendSummary() {
    const valid = contacts.filter(c => !c.deduped && isValidPhone(c.phone));
    const count = sendMode === 'test' ? Math.min(valid.length, testLimit) : valid.length;

    sumContacts.textContent   = count;
    sumWithMedia.textContent  = mediaBase64 ? count : 0;
    sumVars.textContent       = parseTemplateVars(msgTemplate.value).length || 0;
    sumDelay.textContent      = (parseInt(delaySlider.value, 10)) + 's';

    if (sendMode === 'test') {
      testModeControls.classList.remove('hidden');
      sendModeSummary.classList.add('hidden');
      renderTestPreviewList();
    } else {
      testModeControls.classList.add('hidden');
      sendModeSummary.classList.remove('hidden');
    }
  }

  function renderTestPreviewList() {
    testPreviewList.innerHTML = '';
    const valid = contacts.filter(c => !c.deduped && isValidPhone(c.phone));
    const list  = sendMode === 'test' ? valid.slice(0, testLimit) : valid;

    if (list.length === 0) {
      testPreviewList.innerHTML =
        '<div style="padding:12px;color:var(--text-3);font-size:11.5px;text-align:center;">No contacts to preview. Add contacts first.</div>';
      return;
    }

    for (const c of list) {
      const hasCustom = c.custom.trim().length > 0;
      const template  = msgTemplate.value;
      const body      = hasCustom ? c.custom.trim() : (template ? resolveTemplate(template, c) : '');

      const item = document.createElement('div');
      item.className = 'test-preview-item';
      item.innerHTML = `
        <div class="test-pi-phone" title="${escapeAttr(c.phone)}">${c.phone}</div>
        <div class="test-pi-body">
          <div class="test-pi-name">${escapeHtml(c.name || 'no name')} · ${escapeHtml(c.greetings || '')} · ${escapeHtml(c.company || '')}</div>
          <div class="test-pi-msg">${hasCustom
            ? escapeHtml(c.custom.trim()) + '<span class="custom-badge">custom</span>'
            : highlightVarsInText(escapeHtml(body))
          }</div>
        </div>
        <div class="test-pi-status">${hasCustom ? 'override' : 'template'}</div>
      `;
      testPreviewList.appendChild(item);
    }
  }

  /* ────────────────────────────────────────────────────────
     Media handling
     ──────────────────────────────────────────────────────── */
  function handleMediaFile(file) {
    if (!file.type.startsWith('image/')) {
      flashMessage('Please select an image file (PNG, JPG, WebP)', 'warning');
      return;
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      flashMessage(`File too large (max ${MAX_FILE_SIZE_MB} MB)`, 'warning');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      mediaBase64   = e.target.result;
      mediaFileName = file.name;
      mediaFileSize = file.size;
      showMediaPreview();
    };
    reader.readAsDataURL(file);
  }

  function showMediaPreview() {
    mediaEmpty.classList.add('hidden');
    mediaPreview.classList.remove('hidden');
    mediaImg.src = mediaBase64;
    mediaName.textContent = mediaFileName || 'image';
    const sizeKB = (mediaFileSize / 1024).toFixed(1);
    mediaSize.textContent = sizeKB > 1024 ? (mediaFileSize / (1024*1024)).toFixed(2) + ' MB' : sizeKB + ' KB';
    mediaArea.classList.remove('drag-over');
  }

  function removeMedia() {
    mediaBase64   = null;
    mediaFileName = null;
    mediaFileSize = null;
    mediaImg.src  = '';
    mediaPreview.classList.add('hidden');
    mediaEmpty.classList.remove('hidden');
    chromeStorageRemove('wbs_media').catch(() => {});
  }

  function saveMediaToStorage() {
    if (!mediaBase64) return chromeStorageRemove('wbs_media');
    return chromeStorageSet({
      wbs_media:      mediaBase64,
      wbs_media_name: mediaFileName,
      wbs_media_size: mediaFileSize,
    });
  }

  function loadMediaFromStorage() {
    chromeStorageGet('wbs_media').then((data) => {
      if (data && typeof data === 'string' && data.startsWith('data:')) {
        mediaBase64   = data;
        mediaFileName = '';
        mediaFileSize = 0;
        showMediaPreview();
      }
    });
  }

  /* ────────────────────────────────────────────────────────
     Flash message (toast)
     ──────────────────────────────────────────────────────── */
  function flashMessage(msg, type) {
    type = type || 'info';
    const existing = document.querySelector('.toast-msg');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.className = 'toast-msg';
    toast.style.cssText = `
      position:fixed; bottom:14px; left:50%; transform:translateX(-50%);
      background:${type === 'warning' ? 'var(--yellow)' : 'var(--green)'};
      color:#000; padding:8px 16px; border-radius:20px; font-size:12px;
      font-weight:600; z-index:1000; box-shadow:0 4px 16px rgba(0,0,0,0.5);
      animation:toastIn 0.25s ease; max-width:380px; text-align:center;
    `;
    toast.textContent = msg;
    document.body.appendChild(toast);
    setTimeout(() => {
      toast.style.transition = 'opacity 0.3s';
      toast.style.opacity = '0';
      setTimeout(() => toast.remove(), 300);
    }, 2500);
  }

  /* ────────────────────────────────────────────────────────
     Tab switching
     ──────────────────────────────────────────────────────── */
  function switchTab(tabId) {
    tabBtns.forEach(b => b.classList.toggle('active', b.dataset.tab === tabId));
    Object.entries(panels).forEach(([id, el]) => {
      el.classList.toggle('hidden', id !== tabId);
    });
    if (tabId === 'message') renderPreview();
    if (tabId === 'send')    updateSendSummary();
  }

  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  /* ────────────────────────────────────────────────────────
     Tab watchdog polling
     ──────────────────────────────────────────────────────── */
  setInterval(checkWhatsAppTab, 8000);
  checkWhatsAppTab();

  /* ────────────────────────────────────────────────────────
     Greeting preset buttons
     ──────────────────────────────────────────────────────── */
  greetBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const greet = btn.dataset.greet;
      const cur   = msgTemplate.value;
      const append = cur ? (cur.endsWith('\n') ? greet : '\n' + greet) : greet;
      msgTemplate.value = cur ? cur + '\n' + greet : greet;
      msgTemplate.focus();
      renderPreview();
    });
  });

  /* ────────────────────────────────────────────────────────
     Template → variable chips + preview
     ──────────────────────────────────────────────────────── */
  msgTemplate.addEventListener('input', () => {
    const vars = parseTemplateVars(msgTemplate.value);
    renderVarChips(vars);
    renderPreview();
    updateSendSummary();
  });

  /* ────────────────────────────────────────────────────────
     CSV zone events
     ──────────────────────────────────────────────────────── */
  btnImportCsv.addEventListener('click', () => {
    const text = csvText.value.trim();
    if (!text) { flashMessage('Paste a CSV first', 'warning'); return; }
    const count = importCsvFromText(text);
    csvText.value = '';
    if (count > 0) flashMessage(`Imported ${count} contacts`);
    else flashMessage('No valid rows found', 'warning');
  });

  csvFileInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) handleCsvFile(e.target.files[0]);
    e.target.value = '';
  });

  // Drag-and-drop on CSV zone
  csvZone.addEventListener('dragover', (e) => { e.preventDefault(); csvZone.style.borderColor = 'var(--green)'; });
  csvZone.addEventListener('dragleave', () => { csvZone.style.borderColor = ''; });
  csvZone.addEventListener('drop', (e) => {
    e.preventDefault();
    csvZone.style.borderColor = '';
    const files = e.dataTransfer.files;
    if (files.length > 0 && files[0].type === '' || files[0].name.endsWith('.csv') || files[0].name.endsWith('.tsv')) {
      handleCsvFile(files[0]);
    } else {
      flashMessage('Please drop a .csv file', 'warning');
    }
  });

  /* ────────────────────────────────────────────────────────
     Add row / Clear
     ──────────────────────────────────────────────────────── */
  btnAddRow.addEventListener('click', () => {
    addContactRow('', '', '', '', '');
    flashMessage('Row added — fill in phone number');
  });

  btnClearContacts.addEventListener('click', clearAllContacts);

  /* ────────────────────────────────────────────────────────
     CSV textarea — Enter to import
     ──────────────────────────────────────────────────────── */
  csvText.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      btnImportCsv.click();
    }
  });

  /* ────────────────────────────────────────────────────────
     Dedup undo
     ──────────────────────────────────────────────────────── */
  btnUncheckDedup.addEventListener('click', undoDedup);

  /* ────────────────────────────────────────────────────────
     Media panel events
     ──────────────────────────────────────────────────────── */
  // Choose image button
  const chooseImgLabel = document.querySelector('.media-actions .btn-upload');
  if (chooseImgLabel) {
    const input = chooseImgLabel.querySelector('input[type="file"]');
    if (input) input.addEventListener('change', (e) => {
      if (e.target.files.length > 0) handleMediaFile(e.target.files[0]);
    });
  }

  // Main media file input
  mediaFileInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) handleMediaFile(e.target.files[0]);
  });

  // Drag-and-drop on media area
  mediaArea.addEventListener('dragover', (e) => { e.preventDefault(); mediaArea.classList.add('drag-over'); });
  mediaArea.addEventListener('dragleave', () => { mediaArea.classList.remove('drag-over'); });
  mediaArea.addEventListener('drop', (e) => {
    e.preventDefault();
    mediaArea.classList.remove('drag-over');
    const files = e.dataTransfer.files;
    if (files.length > 0) handleMediaFile(files[0]);
  });

  // Remove media
  btnRemoveMedia.addEventListener('click', removeMedia);

  /* ────────────────────────────────────────────────────────
     Delay slider
     ──────────────────────────────────────────────────────── */
  delaySlider.addEventListener('input', () => {
    delayDisplay.textContent = delaySlider.value + ' s';
    updateSendSummary();
  });

  /* ────────────────────────────────────────────────────────
     Mode toggle
     ──────────────────────────────────────────────────────── */
  modeAllBtn.addEventListener('click', () => {
    sendMode = 'sendall';
    modeAllBtn.classList.add('active');
    modeTestBtn.classList.remove('active');
    updateSendSummary();
  });

  modeTestBtn.addEventListener('click', () => {
    sendMode = 'test';
    modeTestBtn.classList.add('active');
    modeAllBtn.classList.remove('active');
    updateSendSummary();
  });

  testLimitInput.addEventListener('input', () => {
    testLimit = Math.max(1, Math.min(999, parseInt(testLimitInput.value, 10) || 3));
    testLimitInput.value = testLimit;
    updateSendSummary();
  });

  /* ────────────────────────────────────────────────────────
     Start Send
     ──────────────────────────────────────────────────────── */
  btnStartSend.addEventListener('click', async () => {
    if (isSending) return;

    // Validate
    const template = msgTemplate.value.trim();
    if (!template) {
      progressStatus.textContent = '⚠  Type a message template first';
      progressStatus.className  = 'progress-status err';
      progressArea.classList.remove('hidden');
      progressFill.style.width = '0%';
      progressCurrent.textContent = '0 / 0';
      progressSuccess.textContent = '✓ 0 sent';
      progressFailed.classList.add('hidden');
      return;
    }

    const valid = contacts.filter(c => !c.deduped && isValidPhone(c.phone));
    if (valid.length === 0) {
      progressStatus.textContent = '⚠  No valid contacts. Add phone numbers in the Contacts tab.';
      progressStatus.className  = 'progress-status err';
      progressArea.classList.remove('hidden');
      progressFill.style.width = '0%';
      progressCurrent.textContent = '0 / 0';
      progressSuccess.textContent = '✓ 0 sent';
      progressFailed.classList.add('hidden');
      return;
    }

    // Build contacts list for sending
    const sendList = sendMode === 'test'
      ? valid.slice(0, testLimit)
      : valid;

    // Check media — for media, contacts must have phone saved as WhatsApp contact
    if (mediaBase64 && sendMode === 'sendall' && sendList.length > 0) {
      // Proceed — media will be attached per message
    }

    // Clear previous state
    sendAbort = false;
    isSending = true;
    completionLog.classList.add('hidden');
    progressArea.classList.remove('hidden');
    completionLog.classList.add('hidden');
    progressStatus.className = 'progress-status';
    progressStatus.textContent = 'Connecting to WhatsApp Web…';
    progressFill.style.width = '0%';
    progressPct.textContent = '0%';
    progressCurrent.textContent = `0 / ${sendList.length}`;
    progressSuccess.textContent = '✓ 0 sent';
    progressFailed.classList.add('hidden');
    btnStartSend.disabled = true;
    btnStartSend.innerHTML =
      '<span class="btn-ic"><svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M12 4V1L4 5l8 4V6c3.31 0 6 2.69 6 6s-2.69 6-6 6-6-2.69-6-6H4c0 4.42 3.58 8 8 8s8-3.58 8-8-3.58-8-8-8z"/></svg></span>Sending…';
    btnCancel.disabled = false;

    // Save media to storage for content script
    await saveMediaToStorage();

    // Build the payload
    const vars = parseTemplateVars(template);

    // Build log accumulator
    const log = { sent: [], failed: [], skipped: [] };

    // Send to content script
    const payload = {
      type:            'wbs_start',
      contacts:        sendList.map(c => ({
        id:        c.id,
        phone:     normalizePhone(c.phone),
        name:      c.name.trim(),
        greetings:c.greetings.trim(),
        company:   c.company.trim(),
        custom:    hasCustomOverride(c) ? c.custom.trim() : '',
      })),
      template:        template,
      vars:            vars,
      mediaBase64:     mediaBase64 || null,
      delayMs:         parseInt(delaySlider.value, 10) * 1000,
      mode:            sendMode,
      testLimit:       testLimit,
    };

    try {
      const response = await chrome.runtime.sendMessage(payload);

      if (response && response.type === 'wbs_error') {
        progressStatus.textContent = '⚠  ' + response.error;
        progressStatus.className  = 'progress-status err';
        isSending = false;
        btnStartSend.disabled = false;
        btnStartSend.innerHTML =
          '<span class="btn-ic"><svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg></span>Start Sending';
        btnCancel.disabled = true;
        return;
      }
    } catch (err) {
      progressStatus.textContent = '⚠  Could not connect to WhatsApp Web. Is the tab open?';
      progressStatus.className  = 'progress-status err';
      isSending = false;
      btnStartSend.disabled = false;
      btnStartSend.innerHTML =
        '<span class="btn-ic"><svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg></span>Start Sending';
      btnCancel.disabled = true;
      return;
    }
  });

  function hasCustomOverride(c) {
    return c.custom && c.custom.trim().length > 0;
  }

  /* ────────────────────────────────────────────────────────
     Cancel
     ──────────────────────────────────────────────────────── */
  btnCancel.addEventListener('click', () => {
    if (!isSending) return;
    sendAbort = true;
    chromeStorageSet({ wbs_cancel: true }).catch(() => {});
    btnCancel.disabled = true;
    btnCancel.textContent = 'Cancelling…';
    progressStatus.textContent = 'Cancelling…';
    progressStatus.className = 'progress-status err';
  });

  /* ────────────────────────────────────────────────────────
     Progress listener (from content script)
     ──────────────────────────────────────────────────────── */
  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (!msg || msg.type !== 'wbs_progress') return;

    const current = msg.current   || 0;
    const total   = msg.total     || 0;
    const done    = msg.done;
    const status  = msg.status;
    const success = msg.successCount || current;
    const failed  = msg.failedCount  || 0;
    const contact = msg.contact;

    // Update progress bar
    const pct = total > 0 ? (current / total) * 100 : 0;
    progressFill.style.width        = pct + '%';
    progressPct.textContent          = Math.round(pct) + '%';
    progressCurrent.textContent     = `${current} / ${total}`;
    progressSuccess.textContent     = `✓ ${success} sent`;
    if (failed > 0) {
      progressFailed.classList.remove('hidden');
      progressFailed.textContent = `✗ ${failed} failed`;
    }

    if (status) {
      progressStatus.textContent = status;
      progressStatus.className   = status.startsWith('⛔')
        ? 'progress-status err'
        : status.startsWith('✅')
          ? 'progress-status done'
          : 'progress-status';
    }

    if (contact) {
      progressContact.textContent = contact.name || contact.phone || '—';
    }

    if (done === true) {
      // Completion
      const ok  = msg.successCount || 0;
      const err = msg.failedCount  || 0;
      const skip = msg.skippedCount || 0;

      progressFill.style.width     = '100%';
      progressPct.textContent       = '100%';
      progressStatus.textContent    = ok === total
        ? `✅  All ${ok} message${ok !== 1 ? 's' : ''} sent!`
        : `✅  Done — ${ok} sent, ${err} failed, ${skip} skipped`;
      progressStatus.className      = 'progress-status done';

      isSending = false;
      btnStartSend.disabled = false;
      btnStartSend.innerHTML =
        '<span class="btn-ic"><svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg></span>Start Sending';
      btnCancel.disabled = true;

      // Show completion log
      showCompletionLog(msg.log || [], ok, err, skip, total);

      chromeStorageRemove('wbs_cancel').catch(() => {});
    }

    if (done === false && status && status.startsWith('⛔')) {
      isSending = false;
      btnStartSend.disabled = false;
      btnStartSend.innerHTML =
        '<span class="btn-ic"><svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg></span>Start Sending';
      btnCancel.disabled = true;
      chromeStorageRemove('wbs_cancel').catch(() => {});
    }
  });

  /* ────────────────────────────────────────────────────────
     Completion log
     ──────────────────────────────────────────────────────── */
  function showCompletionLog(entries, ok, err, skip, total) {
    logEntries.innerHTML = '';
    logStatsGrid.innerHTML = '';

    // Stats
    const stats = [
      { cls: 'total', num: total,    label: 'Total' },
      { cls: 'ok',    num: ok,       label: 'Sent ✓' },
      { cls: 'err',   num: err,      label: 'Failed ✗' },
      { cls: 'skip',  num: skip,     label: 'Skipped ⇢' },
    ];
    for (const s of stats) {
      const el = document.createElement('div');
      el.className = 'log-stat ' + s.cls;
      el.innerHTML = `<div class="ls-num">${s.num}</div><div class="ls-label">${s.label}</div>`;
      logStatsGrid.appendChild(el);
    }

    if (entries.length === 0) {
      logEntries.innerHTML =
        '<div style="padding:12px;color:var(--text-3);text-align:center;font-size:11.5px;">No detailed log entries.</div>';
    } else {
      for (const e of entries) {
        const div = document.createElement('div');
        div.className = 'log-entry ' + (e.status === 'sent' ? 'sent' : e.status === 'failed' ? 'failed' : 'skipped');
        div.innerHTML = `
          <div class="le-icon">
            ${e.status === 'sent'
              ? '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>'
              : e.status === 'failed'
                ? '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>'
                : '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>'
            }
          </div>
          <div class="le-body">
            <div class="le-phone">${e.phone}</div>
            <div class="le-name">${escapeHtml(e.name || '')} · ${escapeHtml(e.reason || '')}</div>
            <div class="le-msg">${escapeHtml(e.message || '')}</div>
          </div>
        `;
        logEntries.appendChild(div);
      }
    }

    completionLog.classList.remove('hidden');
    completionLog.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }

  /* ────────────────────────────────────────────────────────
     Copy log
     ──────────────────────────────────────────────────────── */
  btnCopyLog.addEventListener('click', () => {
    const text = logEntries.innerText;
    navigator.clipboard.writeText(text).then(
      () => flashMessage('Log copied to clipboard'),
      () => flashMessage('Could not copy', 'warning')
    );
  });

  btnCloseLog.addEventListener('click', () => {
    completionLog.classList.add('hidden');
  });

  /* ────────────────────────────────────────────────────────
     Load persisted state on open
     ──────────────────────────────────────────────────────── */
  function loadPersistedState() {
    // Load media
    loadMediaFromStorage();

    // Contacts saved to storage
    chromeStorageGet('wbs_contacts').then((data) => {
      if (data && Array.isArray(data) && data.length > 0) {
        contacts = data.map(c => ({
          id:        c.id        || nextId++,
          phone:     c.phone     || '',
          name:      c.name      || '',
          greetings: c.greetings || '',
          company:   c.company   || '',
          custom:    c.custom    || '',
          deduped:   c.deduped   || false,
          sent:      c.sent      || false,
        }));
        // Fix nextId to avoid collisions
        const maxId = contacts.reduce((m, c) => Math.max(m, c.id), 0);
        nextId = maxId + 1;
        originalContactIds = contacts.map(c => c.id);
        applyDedup();
        renderAll();
      }
    });
  }

  loadPersistedState();

  /* ────────────────────────────────────────────────────────
     Save contacts to storage (debounced)
     ──────────────────────────────────────────────────────── */
  let saveTimer = null;
  function saveContactsToStorage() {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      chromeStorageSet({ wbs_contacts: contacts }).catch(() => {});
    }, 300);
  }

  /* ────────────────────────────────────────────────────────
     Initial render
     ──────────────────────────────────────────────────────── */
  renderVarChips(parseTemplateVars(msgTemplate.value));
  updateSendSummary();

})();
