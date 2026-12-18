/* ============================================================
   WhatsApp Bulk Sender v3 — Popup Controller
   ============================================================ */
(function () {
  'use strict';

  // ── DOM helpers ──────────────────────────────────────
  const $  = (s) => document.querySelector(s);
  const $$ = (s) => Array.from(document.querySelectorAll(s));

  // ── Panel / tab refs ────────────────────────────────
  const tabBtns = $$('.tab-btn');
  const panels = {
    contacts: $('#panelContacts'),
    message:  $('#panelMessage'),
    media:    $('#panelMedia'),
    send:     $('#panelSend'),
  };

  // ── Contacts panel ──────────────────────────────────
  const csvText       = $('#csvText');
  const csvFileInput  = $('#csvFileInput');
  const btnImportCsv  = $('#btnImportCsv');
  const btnAddRow     = $('#btnAddRow');
  const btnClearAll   = $('#btnClearAll');
  const contactBody   = $('#contactBody');
  const contactEmpty  = $('#contactEmpty');
  const dedupNotice   = $('#dedupNotice');
  const dedupMsg      = $('#dedupMsg');
  const btnUndoDedup  = $('#btnUndoDedup');
  const statTotal     = $('#statTotal');
  const statWithPhone = $('#statWithPhone');
  const statReady     = $('#statReady');
  const contactCount  = $('#contactCount');

  // ── Message panel ───────────────────────────────────
  const msgTemplate   = $('#msgTemplate');
  const varChips      = $('#varChips');
  const livePreview   = $('#livePreview');
  const presetsGrid   = $('#presetsGrid');
  const varRefGrid    = $('#varRefGrid');

  // ── Media panel ─────────────────────────────────────
  const mediaZone      = $('#mediaDropZone');
  const mediaEmpty     = $('#mediaEmpty');
  const mediaPreview   = $('#mediaPreview');
  const mediaImg       = $('#mediaImg');
  const mediaName      = $('#mediaName');
  const mediaSize      = $('#mediaSize');
  const mediaFileInput = $('#mediaFileInput');
  const btnRemoveMedia = $('#btnRemoveMedia');

  // ── Send panel ───────────────────────────────────────
  const modeToggle     = $('#modeToggle');
  const modeBtns       = $$('.mode-btn');
  const testPanel      = $('#testPanel');
  const sendSummary    = $('#sendSummary');
  const testLimitInput = $('#testLimitInput');
  const testPreviewList= $('#testPreviewList');
  const sumContacts    = $('#sumContacts');
  const sumMedia       = $('#sumMedia');
  const sumVars        = $('#sumVars');
  const sumDelay       = $('#sumDelay');
  const delayRange     = $('#delayRange');
  const delayVal       = $('#delayVal');
  const btnStartSend   = $('#btnStartSend');
  const btnCancel      = $('#btnCancel');
  const progressArea   = $('#progressArea');
  const progStatus     = $('#progStatus');
  const progPct        = $('#progPct');
  const progFill       = $('#progFill');
  const progCount      = $('#progCount');
  const progOk         = $('#progOk');
  const progFail       = $('#progFail');
  const progContact    = $('#progContactName');
  const logPanel       = $('#logPanel');
  const logStats       = $('#logStats');
  const logEntries     = $('#logEntries');
  const btnCopyLog     = $('#btnCopyLog');
  const btnCloseLog    = $('#btnCloseLog');
  const statusDot      = $('#statusDot');
  const statusText     = $('#statusText');

  // ── Constants ────────────────────────────────────────
  const COLS = [
    { key: 'name',      label: 'Name',      required: false },
    { key: 'greetings', label: 'Greetings', required: false },
    { key: 'company',   label: 'Company',   required: false },
  ];
  const CUSTOM_KEY = 'custom';
  const PHONE_KEY  = 'phone';

  const VAR_DEFS = [
    { name: 'name',       label: 'Contact name',        desc: 'From name column' },
    { name: 'phone',      label: 'Phone number',         desc: 'Normalized number' },
    { name: 'greetings',  label: 'Greetings',           desc: 'From greetings column' },
    { name: 'company',    label: 'Company',             desc: 'From company column' },
    { name: 'custom',     label: 'Custom message',      desc: 'From custom column / override' },
  ];

  const GREETINGS = ['Hello','Good morning','Good afternoon','Good evening','Hi there','Hey','Welcome','Happy holidays'];

  const MAX_MEDIA_MB = 5;
  const MAX_MEDIA_BYTES = MAX_MEDIA_MB * 1024 * 1024;

  // ── State ────────────────────────────────────────────
  let contacts       = [];
  let nextId         = 1;
  let dedupedIds     = new Set();
  let originalIds    = [];

  let mediaBase64    = null;
  let mediaFileName  = null;
  let mediaFileSize  = null;

  let sendMode       = 'sendall';
  let testLimit      = 3;
  let isSending      = false;
  let sendCancelled  = false;

  // ── Chrome storage helpers ──────────────────────────
  const storageGet = (key) => new Promise((res) => chrome.storage.local.get(key, (v) => res(v[key])));
  const storageSet = (obj)  => new Promise((res) => chrome.storage.local.set(obj, res));
  const storageRm  = (key)  => new Promise((res) => chrome.storage.local.remove(key, res));

  // ── Tab watchdog ────────────────────────────────────
  async function checkWabStatus() {
    try {
      const [tab] = await chrome.tabs.query({ url: 'https://web.whatsapp.com/*' });
      const isActive = tab && !tab.url.includes('/logout') && !tab.url.includes('?author');
      if (isActive) {
        statusDot.className = 'status-dot ok';
        statusText.textContent = 'WhatsApp Web';
        return true;
      }
      statusDot.className = 'status-dot err';
      statusText.textContent = 'Not found';
      return false;
    } catch (e) {
      statusDot.className = 'status-dot err';
      statusText.textContent = 'Error';
      return false;
    }
  }
  setInterval(checkWabStatus, 8000);
  checkWabStatus();

  // ── Phone helpers ───────────────────────────────────
  function normalizePhone(raw) {
    const s = String(raw || '').trim().replace(/[^\d+]/g, '');
    if (s.startsWith('00')) return '+' + s.slice(2);
    if (!s.startsWith('+')) return '+' + s;
    return s.replace(/[+]+/g, '+');
  }
  function isValidPhone(raw) {
    return /^[\+]\d{7,15}$/.test(normalizePhone(raw));
  }

  // ── Template helpers ────────────────────────────────
  function parseVars(template) {
    const found = new Set();
    const re = /[\{\[][a-zA-Z_][a-zA-Z0-9_]*[\}\]]/g;
    let m;
    while ((m = re.exec(template || ''))) {
      const inner = m[0].slice(1, -1);
      if (/^[a-zA-Z_]\w*$/.test(inner)) found.add(inner);
    }
    return [...found].sort();
  }

  function renderTemplate(template, contact) {
    if (!template) return '';
    let msg = template;
    const reps = [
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
    for (const [ph, val] of reps) msg = msg.split(ph).join(val);
    return msg;
  }

  function highlightVars(text) {
    return text.replace(/[\{\[][a-zA-Z_]\w*[\}\]]/g,
      '<span class="var-ch">$&</span>');
  }

  // ── Render contact table ────────────────────────────
  function renderContacts() {
    contactBody.innerHTML = '';
    const valid = contacts.filter(c => !dedupedIds.has(c.id));

    if (valid.length === 0) {
      contactEmpty.style.display = 'flex';
      return;
    }
    contactEmpty.style.display = 'none';

    for (let i = 0; i < valid.length; i++) {
      const c = valid[i];
      const tr = document.createElement('div');
      tr.className = 'contact-row' + (dedupedIds.has(c.id) ? ' deduped' : '');
      tr.dataset.id = c.id;

      const hasPhone = c.phone.trim() && isValidPhone(c.phone);

      tr.innerHTML = `
        <div class="td td-num">
          <div class="td-check ${c.sent ? 'checked' : ''}" data-act="toggle"></div>
        </div>
        <div class="td td-phone ${hasPhone ? '' : 'missing'}" title="${escapeAttr(c.phone)}">${c.phone || '—'}</div>
        <div class="td td-name" title="${escapeAttr(c.name)}">${c.name || '—'}</div>
        <div class="td td-greet" title="${escapeAttr(c.greetings)}">${c.greetings || '—'}</div>
        <div class="td td-company" title="${escapeAttr(c.company)}">${c.company || '—'}</div>
        <div class="td td-custom" title="${escapeAttr(c.custom)}">${c.custom ? escapeHtml(c.custom) : '—'}</div>
        <div class="td td-del" data-act="delete" title="Remove">
          <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </div>
      `;

      tr.querySelector('[data-act="delete"]').addEventListener('click', () => {
        contacts = contacts.filter(x => x.id !== c.id);
        dedupedIds.delete(c.id);
        applyDedup();
        renderAll();
        saveContacts();
      });

      tr.querySelector('[data-act="toggle"]').addEventListener('click', () => {
        c.sent = !c.sent;
        renderAll();
      });

      // Double-click to edit
      ['name','greetings','company','custom'].forEach(key => {
        const el = tr.querySelector(`.td-${key === 'name' ? 'name' : key === 'greetings' ? 'greet' : key === 'company' ? 'company' : 'custom'}`);
        el.addEventListener('dblclick', () => startEdit(c, key, el));
      });

      contactBody.appendChild(tr);
    }
  }

  function startEdit(c, key, tdEl) {
    const cur = c[key] || '';
    const inp = document.createElement('input');
    inp.type = 'text';
    inp.value = cur;
    inp.className = 'inline-input';
    tdEl.textContent = '';
    tdEl.appendChild(inp);
    inp.focus();
    inp.select();

    const commit = () => {
      c[key] = inp.value.trim();
      tdEl.textContent = c[key] || '—';
      tdEl.style.cursor = 'text';
      inp.remove();
      renderAll();
      saveContacts();
    };
    inp.addEventListener('blur', commit);
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); inp.blur(); }
      if (e.key === 'Escape') { e.preventDefault(); tdEl.textContent = cur || '—'; tdEl.style.cursor = 'text'; inp.remove(); }
    });
  }

  function escapeHtml(s) {
    return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }
  function escapeAttr(s) {
    return String(s).replace(/"/g,'&quot;').replace(/&/g,'&amp;');
  }

  // ── CSV import ───────────────────────────────────────
  function parseCsv(text) {
    if (!text || !text.trim()) return [];
    const lines = text.split(/\r?\n/).filter(l => l.trim().length > 0);
    const rows = [];
    for (const line of lines) {
      const cells = [];
      let cur = '', inQ = false;
      for (const ch of line) {
        if (ch === '"') { inQ = !inQ; continue; }
        if (ch === ',' && !inQ) { cells.push(cur.trim()); cur = ''; continue; }
        cur += ch;
      }
      cells.push(cur.trim());
      if (cells.some(c => c.length > 0)) rows.push(cells);
    }
    return rows;
  }

  function importCsv(text) {
    const rows = parseCsv(text);
    if (!rows.length) return 0;
    let start = 0;
    const first = rows[0].map(c => c.toLowerCase());
    if (first.some(c => ['phone','name','greetings','company','custom','msg'].includes(c))) start = 1;
    let count = 0;
    for (let i = start; i < rows.length; i++) {
      const cells = rows[i];
      const phone = cells[0] || '';
      if (!phone.trim()) continue;
      addContact(
        phone,
        cells[1] || '',
        cells[2] || '',
        cells[3] || '',
        cells[4] || ''
      );
      count++;
    }
    return count;
  }

  // ── Contacts CRUD ───────────────────────────────────
  function addContact(phone, name, greetings, company, custom) {
    const c = {
      id:        nextId++,
      phone:     String(phone || '').trim(),
      name:      String(name  || '').trim(),
      greetings: String(greetings || '').trim(),
      company:   String(company || '').trim(),
      custom:    String(custom  || '').trim(),
      sent:      false,
    };
    contacts.push(c);
    originalIds.push(c.id);
    applyDedup();
    renderAll();
    saveContacts();
    return c;
  }

  function clearAllContacts() {
    if (!contacts.length) return;
    if (!confirm(`Remove all ${contacts.length} contacts?`)) return;
    contacts = [];
    nextId = 1;
    dedupedIds.clear();
    applyDedup();
    renderAll();
    saveContacts();
  }

  function applyDedup() {
    dedupedIds.clear();
    const seen = new Map();
    for (const c of contacts) {
      const key = c.phone.trim().length > 0 ? normalizePhone(c.phone) : '';
      if (!key) continue;
      if (seen.has(key)) {
        dedupedIds.add(c.id);
      } else {
        seen.set(key, c.id);
      }
    }
    originalIds = contacts.map(c => c.id);
  }

  function undoDedup() {
    dedupedIds.clear();
    renderAll();
  }

  // ── Stats ───────────────────────────────────────────
  function updateStats() {
    const total = contacts.length;
    const withPhone = contacts.filter(c => c.phone.trim() && isValidPhone(c.phone)).length;
    const dups = dedupedIds.size;
    const ready = Math.max(0, withPhone - dups);
    statTotal.textContent     = total;
    statWithPhone.textContent = withPhone;
    statReady.textContent     = ready;
    contactCount.textContent  = total + ' contact' + (total !== 1 ? 's' : '');
    if (dups > 0) {
      dedupNotice.classList.remove('hidden');
      dedupMsg.textContent = `${dups} duplicate${dups > 1 ? 's' : ''} removed · ${ready} unique contact${ready !== 1 ? 's' : ''} remain`;
    } else {
      dedupNotice.classList.add('hidden');
    }
  }

  // ── Render all ──────────────────────────────────────
  function renderAll() {
    renderContacts();
    updateStats();
    renderPreview();
    updateSendPanel();
  }

  // ── Preview ─────────────────────────────────────────
  function renderPreview() {
    const template = msgTemplate.value;
    if (!template) {
      livePreview.innerHTML = '<p class="preview-empty">Type a message template to see a preview here.</p>';
      return;
    }
    const vars = parseVars(template);
    if (!vars.length) {
      livePreview.innerHTML = '<p class="preview-empty">No variables detected. Use {name}, [phone], etc.</p>';
      return;
    }

    const first = contacts.filter(c => !dedupedIds.has(c.id) && isValidPhone(c.phone))
      .find(c => c.name || c.greetings || c.company || c.custom);

    if (!first) {
      livePreview.innerHTML = '<p class="preview-empty">Add a contact with name/details to see a preview.</p>';
      return;
    }

    const hasCustom = first.custom.trim().length > 0;
    const resolved = renderTemplate(template, first);

    let html;
    if (hasCustom) {
      html = `<span class="custom-tag">CUSTOM OVERRIDE</span><br><span class="var-ch">${escapeHtml(first.custom.trim())}</span>`;
      html += `<div style="margin-top:5px;font-size:10px;color:var(--text-dim);border-top:1px solid var(--border-soft);padding-top:3px;">Template resolves to:</div>`;
      html += highlightVars(escapeHtml(resolved));
    } else {
      html = highlightVars(escapeHtml(resolved));
    }
    livePreview.innerHTML = html;
  }

  // ── Variable chips ──────────────────────────────────
  function updateVarChips() {
    const vars = parseVars(msgTemplate.value);
    if (!vars.length) {
      varChips.innerHTML = '<span class="no-vars">No variables detected</span>';
      return;
    }
    varChips.innerHTML = vars.map(v => {
      const def = VAR_DEFS.find(d => d.name === v);
      return `<span class="var-chip" title="${def ? def.desc : v}">{${v}}</span>`;
    }).join('');
  }

  // ── Variable reference panel ───────────────────────
  function buildVarRef() {
    varRefGrid.innerHTML = VAR_DEFS.map(v => `
      <div class="var-ref-item">
        <code class="var-ref-code">{${v.name}}</code>
        <code class="var-ref-code">[${v.name}]</code>
        <span class="var-ref-eq">or</span>
        <span class="var-ref-desc">${v.desc}</span>
      </div>
    `).join('');
  }

  // ── Greeting presets ────────────────────────────────
  function buildPresets() {
    presetsGrid.innerHTML = GREETINGS.map(g =>
      `<button class="greet-btn" data-greet="${escapeAttr(g)}">${g}</button>`
    ).join('');
  }
  presetsGrid.addEventListener('click', (e) => {
    const btn = e.target.closest('.greet-btn');
    if (!btn) return;
    const greet = btn.dataset.greet;
    const cur = msgTemplate.value;
    msgTemplate.value = cur ? (cur.endsWith('\n') ? greet : '\n' + greet) : greet;
    msgTemplate.focus();
    renderPreview();
    updateVarChips();
    updateSendPanel();
  });

  // ── Send panel ──────────────────────────────────────
  function updateSendPanel() {
    const valid = contacts.filter(c => !dedupedIds.has(c.id) && isValidPhone(c.phone));
    const count = sendMode === 'test' ? Math.min(valid.length, testLimit) : valid.length;

    sumContacts.textContent = count;
    sumMedia.textContent    = mediaBase64 ? count : 0;
    sumVars.textContent     = parseVars(msgTemplate.value).length || 0;
    sumDelay.textContent    = delayRange.value + 's';

    if (sendMode === 'test') {
      testPanel.classList.remove('hidden');
      sendSummary.classList.add('hidden');
      renderTestPreview();
    } else {
      testPanel.classList.add('hidden');
      sendSummary.classList.remove('hidden');
    }
  }

  function renderTestPreview() {
    testPreviewList.innerHTML = '';
    const valid = contacts.filter(c => !dedupedIds.has(c.id) && isValidPhone(c.phone));
    const list  = sendMode === 'test' ? valid.slice(0, testLimit) : valid;

    if (!list.length) {
      testPreviewList.innerHTML = '<div style="padding:10px;color:var(--text-mute);font-size:11px;text-align:center;">No contacts to preview. Add contacts first.</div>';
      return;
    }

    for (const c of list) {
      const hasCustom = c.custom.trim().length > 0;
      const template  = msgTemplate.value;
      const body      = hasCustom ? c.custom.trim() : (template ? renderTemplate(template, c) : '');

      const item = document.createElement('div');
      item.className = 'test-item';
      item.innerHTML = `
        <div class="test-phone" title="${escapeAttr(c.phone)}">${c.phone}</div>
        <div class="test-body">
          <div class="test-name-row">${escapeHtml(c.name || 'no name')} · ${escapeHtml(c.greetings || '')} · ${escapeHtml(c.company || '')}</div>
          <div class="test-msg">${hasCustom
            ? escapeHtml(c.custom.trim()) + '<span class="custom-badge">custom</span>'
            : highlightVars(escapeHtml(body))
          }</div>
        </div>
        <div class="test-status">${hasCustom ? 'override' : 'template'}</div>
      `;
      testPreviewList.appendChild(item);
    }
  }

  // ── Tab switching ──────────────────────────────────
  function switchTab(tabId) {
    tabBtns.forEach(b => b.classList.toggle('active', b.dataset.tab === tabId));
    Object.entries(panels).forEach(([id, el]) => {
      el.classList.toggle('hidden', id !== tabId);
    });
    if (tabId === 'message') renderPreview();
    if (tabId === 'send')    updateSendPanel();
  }
  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  // ── Mode toggle ────────────────────────────────────
  modeBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      sendMode = btn.dataset.mode;
      modeBtns.forEach(b => b.classList.toggle('active', b === btn));
      updateSendPanel();
    });
  });

  testLimitInput.addEventListener('input', () => {
    testLimit = Math.max(1, Math.min(999, parseInt(testLimitInput.value, 10) || 3));
    testLimitInput.value = testLimit;
    updateSendPanel();
  });

  // ── Delay ──────────────────────────────────────────
  delayRange.addEventListener('input', () => {
    delayVal.textContent = delayRange.value + ' s';
    updateSendPanel();
  });

  // ── Media ──────────────────────────────────────────
  function handleMediaFile(file) {
    if (!file.type.startsWith('image/')) {
      flashMsg('Please select an image file (PNG, JPG, WebP)', 'warn');
      return;
    }
    if (file.size > MAX_MEDIA_BYTES) {
      flashMsg(`File too large (max ${MAX_MEDIA_MB} MB)`, 'warn');
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      mediaBase64   = e.target.result;
      mediaFileName = file.name;
      mediaFileSize = file.size;
      showMediaPreview();
      saveMedia();
    };
    reader.readAsDataURL(file);
  }

  function showMediaPreview() {
    mediaEmpty.classList.add('hidden');
    mediaPreview.classList.remove('hidden');
    mediaImg.src = mediaBase64;
    mediaName.textContent = mediaFileName || 'image';
    const kb = (mediaFileSize / 1024).toFixed(1);
    mediaSize.textContent = kb > 1024
      ? (mediaFileSize / (1024*1024)).toFixed(2) + ' MB'
      : kb + ' KB';
    mediaZone.classList.remove('drag-over');
  }

  function removeMedia() {
    mediaBase64 = mediaFileName = mediaFileSize = null;
    mediaImg.src = '';
    mediaPreview.classList.add('hidden');
    mediaEmpty.classList.remove('hidden');
    storageRm('wbs_media').catch(() => {});
  }

  function saveMedia() {
    if (!mediaBase64) return storageRm('wbs_media');
    return storageSet({
      wbs_media:      mediaBase64,
      wbs_media_name: mediaFileName,
      wbs_media_size: mediaFileSize,
    });
  }

  // Load persisted media
  storageGet('wbs_media').then(data => {
    if (data && typeof data === 'string' && data.startsWith('data:')) {
      mediaBase64 = data;
      showMediaPreview();
    }
  });

  // Media file inputs
  const mediaChooseLabel = document.querySelector('.media-actions .tb-upload');
  if (mediaChooseLabel) {
    const inp = mediaChooseLabel.querySelector('input[type="file"]');
    if (inp) inp.addEventListener('change', (e) => {
      if (e.target.files[0]) handleMediaFile(e.target.files[0]);
    });
  }
  mediaFileInput.addEventListener('change', (e) => {
    if (e.target.files[0]) handleMediaFile(e.target.files[0]);
  });

  // Drag-and-drop on media zone
  mediaZone.addEventListener('dragover', (e) => { e.preventDefault(); mediaZone.classList.add('drag-over'); });
  mediaZone.addEventListener('dragleave', () => { mediaZone.classList.remove('drag-over'); });
  mediaZone.addEventListener('drop', (e) => {
    e.preventDefault();
    mediaZone.classList.remove('drag-over');
    if (e.dataTransfer.files[0]) handleMediaFile(e.dataTransfer.files[0]);
  });

  btnRemoveMedia.addEventListener('click', removeMedia);

  // ── CSV import events ─────────────────────────────
  btnImportCsv.addEventListener('click', () => {
    const text = csvText.value.trim();
    if (!text) { flashMsg('Paste CSV text first', 'warn'); return; }
    const count = importCsv(text);
    csvText.value = '';
    flashMsg(count > 0 ? `Imported ${count} contacts` : 'No valid rows found', count > 0 ? 'ok' : 'warn');
  });

  csvFileInput.addEventListener('change', (e) => {
    if (e.target.files[0]) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const count = importCsv(ev.target.result);
        flashMsg(count > 0 ? `Imported ${count} contacts from file` : 'No valid rows', count > 0 ? 'ok' : 'warn');
      };
      reader.readAsText(e.target.files[0]);
    }
    e.target.value = '';
  });

  csvText.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      btnImportCsv.click();
    }
  });

  // Drag-and-drop on CSV zone
  const csvZone = $('#csvZone');
  csvZone.addEventListener('dragover', (e) => { e.preventDefault(); e.target.style.borderColor = 'var(--green)'; });
  csvZone.addEventListener('dragleave', () => { e.target.style.borderColor = ''; });
  csvZone.addEventListener('drop', (e) => {
    e.preventDefault();
    e.target.style.borderColor = '';
    if (e.dataTransfer.files[0]) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const count = importCsv(ev.target.result);
        flashMsg(count > 0 ? `Imported ${count} contacts from file` : 'No valid rows', count > 0 ? 'ok' : 'warn');
      };
      reader.readAsText(e.dataTransfer.files[0]);
    }
  });

  // ── Add row / Clear ───────────────────────────────
  btnAddRow.addEventListener('click', () => {
    addContact('', '', '', '', '');
    flashMsg('Row added — fill in phone number');
  });

  btnClearAll.addEventListener('click', clearAllContacts);

  // ── Dedup undo ────────────────────────────────────
  btnUndoDedup.addEventListener('click', undoDedup);

  // ── Flash message ─────────────────────────────────
  function flashMsg(msg, type) {
    type = type || 'info';
    const old = document.querySelector('.flash-msg');
    if (old) old.remove();
    const el = document.createElement('div');
    el.className = 'flash-msg';
    el.style.cssText = `
      position:fixed; bottom:12px; left:50%; transform:translateX(-50%);
      background:${type === 'warn' ? 'var(--yellow)' : 'var(--green)'};
      color:#000; padding:7px 14px; border-radius:20px;
      font-size:12px; font-weight:600; z-index:9999;
      box-shadow:0 4px 16px rgba(0,0,0,0.5);
      animation:toastIn 0.25s ease; max-width:370px; text-align:center;
    `;
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(() => {
      el.style.transition = 'opacity 0.3s';
      el.style.opacity = '0';
      setTimeout(() => el.remove(), 300);
    }, 2500);
  }

  // ── Start Send ─────────────────────────────────────
  btnStartSend.addEventListener('click', async () => {
    if (isSending) return;

    const template = msgTemplate.value.trim();
    if (!template) {
      progStatus.textContent = '⚠  Type a message template first';
      progStatus.className  = 'prog-status err';
      progressArea.classList.remove('hidden');
      progFill.style.width = '0%';
      progCount.textContent = '0 / 0';
      progOk.textContent = '✓ 0 sent';
      progFail.classList.add('hidden');
      return;
    }

    const valid = contacts.filter(c => !dedupedIds.has(c.id) && isValidPhone(c.phone));
    if (!valid.length) {
      progStatus.textContent = '⚠  No valid contacts. Add phone numbers in the Contacts tab.';
      progStatus.className  = 'prog-status err';
      progressArea.classList.remove('hidden');
      progFill.style.width = '0%';
      progCount.textContent = '0 / 0';
      progOk.textContent = '✓ 0 sent';
      progFail.classList.add('hidden');
      return;
    }

    const sendList = sendMode === 'test' ? valid.slice(0, testLimit) : valid;

    sendCancelled = false;
    isSending = true;
    logPanel.classList.add('hidden');
    progressArea.classList.remove('hidden');
    progStatus.className = 'prog-status';
    progStatus.textContent = 'Connecting to WhatsApp Web…';
    progFill.style.width = '0%';
    progPct.textContent = '0%';
    progCount.textContent = `0 / ${sendList.length}`;
    progOk.textContent = '✓ 0 sent';
    progFail.classList.add('hidden');
    btnStartSend.disabled = true;
    btnStartSend.innerHTML =
      '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor"><path d="M12 4V1L4 5l8 4V6c3.31 0 6 2.69 6 6s-2.69 6-6 6-6-2.69-6-6H4c0 4.42 3.58 8 8 8s8-3.58 8-8-3.58-8-8-8z"/></svg> Sending…';
    btnCancel.disabled = false;

    await saveMedia();

    const vars = parseVars(template);

    // Save send state for content script
    await storageSet({
      wbs_send_state: {
        contacts:  sendList.map(c => ({
          id:        c.id,
          phone:     normalizePhone(c.phone),
          name:      c.name.trim(),
          greetings:c.greetings.trim(),
          company:   c.company.trim(),
          custom:    c.custom.trim(),
        })),
        template,
        vars,
        mediaBase64,
        delayMs: parseInt(delayRange.value, 10) * 1000,
      },
      wbs_cancel: false,
    });

    try {
      const response = await chrome.runtime.sendMessage({
        type: 'wbs_start',
        fromPopup: true,
      });

      if (response && response.type === 'wbs_error') {
        progStatus.textContent = '⚠  ' + response.error;
        progStatus.className  = 'prog-status err';
        isSending = false;
        btnStartSend.disabled = false;
        btnStartSend.innerHTML =
          '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg> Start Sending';
        btnCancel.disabled = true;
        return;
      }
    } catch (err) {
      progStatus.textContent = '⚠  Cannot connect to WhatsApp Web. Is the tab open?';
      progStatus.className  = 'prog-status err';
      isSending = false;
      btnStartSend.disabled = false;
      btnStartSend.innerHTML =
        '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg> Start Sending';
      btnCancel.disabled = true;
      return;
    }
  });

  // ── Cancel ─────────────────────────────────────────
  btnCancel.addEventListener('click', () => {
    if (!isSending) return;
    sendCancelled = true;
    storageSet({ wbs_cancel: true }).catch(() => {});
    btnCancel.disabled = true;
    btnCancel.textContent = 'Cancelling…';
    progStatus.textContent = 'Cancelling…';
    progStatus.className = 'prog-status err';
  });

  // ── Progress listener ─────────────────────────────
  chrome.runtime.onMessage.addListener((msg) => {
    if (!msg || msg.type !== 'wbs_progress') return;

    const cur    = msg.current   || 0;
    const total  = msg.total     || 0;
    const done   = msg.done;
    const status = msg.status;
    const ok     = msg.successCount || 0;
    const err    = msg.failedCount  || 0;
    const skip   = msg.skippedCount || 0;
    const contact= msg.contact;
    const log    = msg.log || [];

    const pct = total > 0 ? (cur / total) * 100 : 0;
    progFill.style.width        = pct + '%';
    progPct.textContent          = Math.round(pct) + '%';
    progCount.textContent       = `${cur} / ${total}`;
    progOk.textContent          = `✓ ${ok} sent`;
    if (err > 0) {
      progFail.classList.remove('hidden');
      progFail.textContent = `✗ ${err} failed`;
    }

    if (status) {
      progStatus.textContent = status;
      progStatus.className   = status.startsWith('⛔')
        ? 'prog-status err'
        : status.startsWith('✅')
          ? 'prog-status done'
          : 'prog-status';
    }

    if (contact) {
      progContact.textContent = contact.name || contact.phone || '—';
    }

    if (done === true) {
      progFill.style.width     = '100%';
      progPct.textContent       = '100%';
      progStatus.textContent    = ok === total
        ? `✅  All ${ok} messages sent!`
        : `✅  Done — ${ok} sent, ${err} failed, ${skip} skipped`;
      progStatus.className      = 'prog-status done';

      isSending = false;
      btnStartSend.disabled = false;
      btnStartSend.innerHTML =
        '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg> Start Sending';
      btnCancel.disabled = true;
      storageRm('wbs_cancel').catch(() => {});
      storageRm('wbs_send_state').catch(() => {});

      // Show log
      logEntries.innerHTML = '';
      logStats.innerHTML = '';

      const statsItems = [
        { cls: 'total', num: total,  label: 'Total' },
        { cls: 'ok',    num: ok,     label: 'Sent ✓' },
        { cls: 'err',   num: err,    label: 'Failed ✗' },
        { cls: 'skip',  num: skip,   label: 'Skipped ⇢' },
      ];
      for (const s of statsItems) {
        const el = document.createElement('div');
        el.className = 'log-stat ' + s.cls;
        el.innerHTML = `<div class="ls-num">${s.num}</div><div class="ls-lab">${s.label}</div>`;
        logStats.appendChild(el);
      }

      if (!log.length) {
        logEntries.innerHTML = '<div style="padding:8px;color:var(--text-mute);font-size:11px;text-align:center;">No detailed log.</div>';
      } else {
        for (const entry of log) {
          const div = document.createElement('div');
          div.className = 'log-entry ' + (entry.status === 'sent' ? 'sent' : entry.status === 'failed' ? 'failed' : 'skipped');
          div.innerHTML = `
            <div class="le-icon">
              ${entry.status === 'sent'
                ? '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>'
                : entry.status === 'failed'
                  ? '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>'
                  : '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>'
              }
            </div>
            <div class="le-body">
              <div class="le-phone">${entry.phone}</div>
              <div class="le-info">${escapeHtml(entry.name || '')} · ${escapeHtml(entry.reason || '')}</div>
              <div class="le-msg">${escapeHtml(entry.message || '')}</div>
            </div>
          `;
          logEntries.appendChild(div);
        }
      }

      logPanel.classList.remove('hidden');
      logPanel.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }

    if (done === false && status && status.startsWith('⛔')) {
      isSending = false;
      btnStartSend.disabled = false;
      btnStartSend.innerHTML =
        '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg> Start Sending';
      btnCancel.disabled = true;
      storageRm('wbs_cancel').catch(() => {});
      storageRm('wbs_send_state').catch(() => {});
    }
  });

  // ── Log panel actions ─────────────────────────────
  btnCopyLog.addEventListener('click', () => {
    const text = logEntries.innerText;
    navigator.clipboard.writeText(text).then(
      () => flashMsg('Log copied'),
      () => flashMsg('Could not copy', 'warn')
    );
  });

  btnCloseLog.addEventListener('click', () => {
    logPanel.classList.add('hidden');
  });

  // ── Persist contacts ──────────────────────────────
  function saveContacts() {
    storageSet({ wbs_contacts: contacts }).catch(() => {});
  }

  // ── Load persisted contacts ───────────────────────
  storageGet('wbs_contacts').then(data => {
    if (data && Array.isArray(data) && data.length) {
      contacts = data.map(c => ({
        id:        c.id        || nextId++,
        phone:     c.phone     || '',
        name:      c.name      || '',
        greetings: c.greetings || '',
        company:   c.company   || '',
        custom:    c.custom    || '',
        sent:      c.sent      || false,
      }));
      const maxId = contacts.reduce((m, c) => Math.max(m, c.id), 0);
      nextId = maxId + 1;
      originalIds = contacts.map(c => c.id);
      applyDedup();
      renderAll();
    }
  });

  // ── Initial render ────────────────────────────────
  buildVarRef();
  buildPresets();
  updateVarChips();
  updateSendPanel();
  renderPreview();

})();
