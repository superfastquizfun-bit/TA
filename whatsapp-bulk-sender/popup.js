"use strict";

/* ============================================================
   WhatsApp Bulk Sender Pro — Popup Controller (v3.1)
   ============================================================
   Architecture (lesson-grounded, battle-tested):
   - Keep everything in localStorage so the job survives a page
     reload caused by "Open chat" URL navigation.
   - chrome.storage transfers the pending op for the
     content script to `handlePendingOp` after the reload.
   - Content script owns the WhatsApp Web DOM; popup knows
     the contacts, template, media, log, and per-contact state.
   - "Send" is a launch+poll loop; the content script reports
     back per contact so the popup builds the live log.
   ============================================================ */

const TAB_ORDER = ["contacts", "message", "media", "send"];
const STORAGE = {
  CONTACTS:      "wabs_contacts",
  TEMPLATE:     "wabs_template",
  PRESETS:      "wabs_presets",
  MEDIA:        "wabs_media",
  LOG:          "wabs_log",
  PROGRESS:    "wabs_progress",
  CONFIG:      "wabs_config",
  STATUS:      "wabs_status",
};

const GREETING_PRESETS = [
  "Good morning 👍",
  "Hi there 👋",
  "Hello! Hope you're well.",
  "Hey! Quick update for you.",
  "Happy Monday! 🎉",
  "G'Day mate! 🇦🇺",
  "Howdy! 🤠",
  "Bonjour ! ☀️",
  "Namaste 🙏🌸",
  "As-salamu alaykum 🌙",
  "Hi {name} 👋",
];

const VAR_DEFAULTS = {
  name:         "Friend",
  greetings:    "Hello",
  company:      "My Company",
  phone:        "(auto)",
  custom:       "— no custom message —",
};

const STATUS = {
  UNKNOWN:    "unknown",
  OK:         "ok",
  QR:         "qr",
  NO_TAB:     "notab",
  INTERNAL:   "internal",
};

/* ============================================================
   INIT
   ============================================================ */
window.addEventListener("DOMContentLoaded", () => {
  initTabs();
  initContacts();
  initMessage();
  initMedia();
  initSend();
  initKeyboard();
  updateStatus();
  renderContacts();
  renderMessage();
  renderMedia();
  renderSend();
});

function $(id) { return document.getElementById(id); }
function $$(sel, root) { return (root || document).querySelectorAll(sel); }
function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c])); }
function pad2(n) { return n < 10 ? "0" + n : "" + n; }
function fmtDate() {
  const d = new Date();
  return `${d.getFullYear()}-${pad2(d.getMonth()+1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;
}
function stripPhone(s) {
  if (!s) return "";
  return s.replace(/[^\d+]/g, "");
}
function validPhone(s) {
  const p = stripPhone(s);
  return /^\+?\d{8,15}$/.test(p);
}

/* ============================================================
   TAB NAVIGATION
   ============================================================ */
function initTabs() {
  const bar = $("tabBar");
  bar.addEventListener("click", e => {
    const btn = e.target.closest(".tab-btn"); if (!btn) return;
    switchTab(btn.dataset.tab);
  });
  switchTab(TAB_ORDER[0]);
}
function switchTab(name) {
  const idx = TAB_ORDER.indexOf(name);
  if (idx < 0) return;
  $$(".tab-btn", $("tabBar")).forEach(b => {
    b.classList.toggle("active", b.dataset.tab === name);
  });
  $$(".panel", document.body).forEach(p => {
    p.classList.toggle("hidden", p.id !== "panel" + cap(name));
  });
}

/* ============================================================
   CONTACTS PANEL
   ============================================================ */
function initContacts() {
  $("btnAddRow").addEventListener("click", () => appendRow());
  $("btnClearAll").addEventListener("click", () => {
    if (!confirm("Remove all contacts?")) return;
    contacts = [];
    persist();
    renderContacts();
    tabAllCounts();
    $("statusBadge").hidden = false;
  });
  $("csvFileInput").addEventListener("change", e => { if (e.target.files.length > 0) importCsvFile(e.target.files[0]); });
  $("btnImportCsv").addEventListener("click", () => importCsvText($("csvText").value));
  $("csvText").addEventListener("keydown", e => { if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); importCsvText($("csvText").value); } });
  $("btnUndoDedup").addEventListener("click", () => {
    contacts = lastDedupSnapshot || [];
    lastDedupSnapshot = null;
    $("dedupNotice").classList.add("hidden");
    persist(); renderContacts(); tabAllCounts(); updateReadyCounts();
  });
  $("csvText").addEventListener("focus", () => {}); // just a hook
}

/* ---------- state ---------- */
let contacts = [];
let lastDedupSnapshot = null;

function contactsFromStorage() {
  try { return JSON.parse(localStorage.getItem(STORAGE.CONTACTS) || "[]"); }
  catch { return []; }
}
function persist() {
  try { localStorage.setItem(STORAGE.CONTACTS, JSON.stringify(contacts)); }
  catch { /* quota exceeded — user must clear */ }
}
function loadContacts() {
  contacts = contactsFromStorage();
  if (!contacts.length) {
    appendRow(); appendRow(); appendRow(); // start friendly
  }
  renderContacts();
  tabAllCounts();
  updateReadyCounts();
}

/* ---------- row management ---------- */
function tabAllCounts() {
  $("contactCount").textContent = `${contacts.length} contact${contacts.length === 1 ? "" : "s"}`;
}
function appendRow() {
  contacts.push({
    phone: "",
    name: "",
    greetings: "",
    company: "",
    custom: "",
  });
  persist();
  renderContacts();
  tabAllCounts();
  updateReadyCounts();
  // scroll to bottom
  const body = $("contactBody");
  if (body.lastElementChild) {
    body.lastElementChild.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
}
function removeRow(index) {
  contacts.splice(index, 1);
  persist();
  renderContacts();
  tabAllCounts();
  updateReadyCounts();
}
function cellText(row, field) {
  const v = row[field];
  return v ? v : "";
}

/* ---------- render table ---------- */
function renderContacts() {
  const body = $("contactBody");
  const empty = $("contactEmpty");
  body.innerHTML = "";

  if (!contacts.length) {
    empty.style.display = "flex";
    $("statTotal").textContent = "0";
    $("statWithPhone").textContent = "0";
    $("statReadyStat").style.display = "none";
    return;
  }
  empty.style.display = "none";
  $("statTotal").textContent = contacts.length;

  let withPhone = 0;
  contacts.forEach((row, i) => {
    if (validPhone(row.phone)) withPhone++;
    const rowEl = document.createElement("div");
    rowEl.className = "contact-row";
    const ph = validPhone(row.phone);

    const num = `<div class="td td-num">${i+1}</div>`;
    const phoneTd = row.phone
      ? `<div class="td td-phone${ph ? " ok" : " missing"}" title="${ph ? "Valid international phone" : "Missing/invalid phone"}">${esc(row.phone)}</div>`
      : `<div class="td td-phone missing">+?</div>`;
    const nameTd = renderInline(row, "name", i);
    const greetTd = renderInline(row, "greetings", i);
    const companyTd = renderInline(row, "company", i);
    const customTd = renderInline(row, "custom", i);
    const del = `<div class="td td-del" title="Remove contact" data-idx="${i}"><svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></div>`;

    rowEl.innerHTML = num + phoneTd + nameTd + greetTd + companyTd + customTd + del;
    body.appendChild(rowEl);
  });

  $("statWithPhone").textContent = withPhone;
  updateReadyCounts();
}

/* ---------- inline editing ---------- */
const INLINE_FIELD_MAP = {
  "name":        "name",
  "greetings":   "greetings",
  "company":     "company",
  "custom":      "custom",
};

function renderInline(row, field, idx) {
  const val = row[field] || "";
  const ph = validPhone(row.phone);
  return `<div class="td td-${field}">
    <span class="inline-mask" data-idx="${idx}" data-field="${field}">${esc(val)}</span>
  </div>`;
}

function startInline(row, field, idx) {
  const rowEl = contacts[idx];
  if (!rowEl) return;
  const mask = document.querySelector(`.inline-mask[data-idx="${idx}"][data-field="${field}"]`);
  if (!mask) return;
  const current = rowEl[field] || "";
  const input = document.createElement("input");
  input.className = "inline-input";
  input.value = current;
  input.setAttribute("data-idx", idx);
  input.setAttribute("data-field", field);
  mask.replaceWith(input);
  input.focus();
  input.select();
  input.addEventListener("blur", () => finishInline(idx, field, input.value));
  input.addEventListener("keydown", e => {
    if (e.key === "Enter") { e.preventDefault(); input.blur(); }
    if (e.key === "Escape") { input.value = current; input.blur(); }
  });
}

function finishInline(idx, field, value) {
  if (idx >= contacts.length) return;
  contacts[idx][field] = value.trim();
  persist();
  renderContacts();
  tabAllCounts();
  updateReadyCounts();
  renderMessage();
}

document.addEventListener("click", e => {
  const mask = e.target.closest(".inline-mask");
  if (mask) {
    const idx = +mask.dataset.idx;
    const field = mask.dataset.field;
    e.preventDefault();
    startInline(contacts[idx], field, idx);
  }
  const del = e.target.closest(".td-del");
  if (del) {
    e.preventDefault();
    removeRow(+del.dataset.idx);
  }
});

/* ---------- CSV ---------- */
function importCsvText(text) {
  text = text.trim();
  if (!text) {
    $("csvText").focus();
    return;
  }
  const parsed = parseCsv(text);
  if (!parsed.length) {
    flashDedup("No valid rows found in CSV. Use: phone, name, greetings, company, custom", true);
    return;
  }
  const old = contacts.slice();
  lastDedupSnapshot = old.slice();
  let added = 0, skipped = 0, duplicates = [];
  parsed.forEach(p => {
    const row = toContact(p);
    if (!row.phone || !validPhone(row.phone)) {
      // still add — user can fix manually
      contacts.push(row);
      skipped++;
      return;
    }
    const dupIdx = contacts.findIndex(c => c.phone === row.phone);
    if (dupIdx !== -1 && isIdentical(c => c, row)) {
      duplicates.push(row.phone);
      skipMark(row);
      return;
    }
    contacts.push(row);
    added++;
  });
  persisted();
  renderContacts();
  tabAllCounts();
  updateReadyCounts();
  renderMessage();

  if (duplicates.length) {
    flashDedup(`${added} added · ${skipped} rows with missing phones · ${duplicates.length} duplicate${duplicates.length === 1 ? "" : "s"} skipped (${duplicates.slice(0,3).join(", ")}${duplicates.length > 3 ? "…" : ""})`);
  } else {
    flashDedup(`${added} contacts imported`);
  }
  $("csvText").value = "";
}

function importCsvFile(file) {
  const reader = new FileReader();
  reader.onload = e => importCsvText(e.target.result);
  reader.readAsText(file);
}

function parseCsv(text) {
  const lines = [];
  let cur = "";
  let inQ = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"') { inQ = !inQ; continue; }
    if (ch === ',' && !inQ) { lines.push(cur.trim()); cur = ""; continue; }
    if ((ch === '\n' || ch === '\r') && !inQ) {
      if (cur.trim()) lines.push(cur.trim());
      cur = "";
      if (ch === '\r' && i+1 < text.length && text[i+1] === '\n') i++;
      continue;
    }
    cur += ch;
  }
  if (cur.trim()) lines.push(cur.trim());
  if (!lines.length) return [];
  // first line: header detection
  const headers = guessHeaders(lines[0]);
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const vals = splitCsvLine(lines[i]);
    if (vals.length >= 1 && stripPhone(vals[0]).length > 3) {
      rows.push(zipRow(headers, vals));
    }
  }
  return rows;
}
function guessHeaders(line) {
  const low = line.toLowerCase();
  const phone = /phone|mobile|whatsapp|contact|phone number|cell/.test(low) || /^[\+0]/.test(line.trim());
  const name = /name|full name|contact name|client/.test(low);
  const greet = /greeting|msg|message|salutation|intro/.test(low);
  const company = /company|firm|org|business|work/.test(low);
  const custom = /custom|note|extra|per-contact|pmsg/.test(low);
  return {
    phoneIdx:   phone ? 0 : -1,
    nameIdx:    name ? 1 : -1,
    greetIdx:   greet ? 2 : -1,
    companyIdx: company ? 3 : -1,
    customIdx:  custom ? 4 : -1,
    hasHeader:  low.includes("phone") || low.includes("name") || low.includes("msg"),
  };
}
function splitCsvLine(line) {
  const vals = [];
  let cur = "";
  let inQ = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') { inQ = !inQ; continue; }
    if (ch === ',' && !inQ) { vals.push(cur); cur = ""; continue; }
    cur += ch;
  }
  vals.push(cur);
  return vals;
}
function zipRow(headers, vals) {
  const fixIdx = idx => (idx >= 0 && idx < vals.length) ? unitalic(vals[idx]) : "";
  return {
    phoneRaw:   fixIdx(headers.phoneIdx),
    nameRaw:    fixIdx(headers.nameIdx),
    greetRaw:   fixIdx(headers.greetIdx),
    companyRaw: fixIdx(headers.companyIdx),
    customRaw:  fixIdx(headers.customIdx),
  };
}
function unitalic(s) { return s.replace(/^([\"'])+|([^\"])$/g, "").trim(); }
function toContact(p) {
  let phone = p.phoneRaw;
  // try first token if space-separated
  if (!phone && p.nameRaw) {
    const toks = p.nameRaw.split(/\s+/);
    if (toks[0].startsWith("+") || /^\+?\d{8,}$/.test(toks[0])) {
      phone = toks.shift();
      p.nameRaw = toks.join(" ");
    }
  }
  return {
    phone:        phone || p.phoneRaw || "",
    name:        (p.nameRaw || "").trim(),
    greetings:   (p.greetRaw || "").trim(),
    company:     (p.companyRaw || "").trim(),
    custom:      (p.customRaw || "").trim(),
  };
}
function isIdentical(existing, incoming) {
  if (!incoming.phone) return false;
  const ex = existing;
  return (
    ex.name === incoming.name &&
    ex.greetings === incoming.greetings &&
    ex.company === incoming.company &&
    ex.custom === incoming.custom
  );
}
function skipMark(cand) {
  /* mark duplicate so it's not added twice if CSV re-pasted */
  const row = toContact(cand);
  row._skip = true;
}

/* ---------- dedup flash ---------- */
function flashDedup(msg) {
  const el = $("dedupNotice");
  $("dedupMsg").textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(flashDedup._t);
  flashDedup._t = setTimeout(() => el.classList.add("hidden"), 8000);
}

function updateReadyCounts() {
  const ready = contacts.filter(c => validPhone(c.phone)).length;
  const el = $("statReadyStat");
  if (ready > 0) {
    el.style.display = "inline";
    $("statReady").textContent = ready;
  } else {
    el.style.display = "none";
  }
}

/* ============================================================
   MESSAGE PANEL
   ============================================================ */
function initMessage() {
  $("msgTemplate").addEventListener("input", () => { persistTemplate(); renderMessage(); });
  $("presetsGrid").addEventListener("click", e => {
    const btn = e.target.closest(".greet-btn");
    if (!btn) return;
    const preset = btn.dataset.preset;
    appendToCursor(preset);
  });
}
function loadPresets() {
  try { return JSON.parse(localStorage.getItem(STORAGE.PRESETS) || JSON.stringify(GREETING_PRESETS)); }
  catch { return GREETING_PRESETS; }
}
function persistPresets() { try { localStorage.setItem(STORAGE.PRESETS, JSON.stringify(currentPresets)); } catch {} }

let currentPresets = GREETING_PRESETS;

function renderPresets() {
  const grid = $("presetsGrid");
  grid.innerHTML = currentPresets.map(p =>
    `<button class="greet-btn" data-preset="${esc(p)}" title="Append to cursor">${esc(p)}</button>`
  ).join("");
}
function renderVarChips() {
  const el = $("varChips");
  const tv = $("msgTemplate").value;
  if (!tv) { el.innerHTML = `<span class="no-vars">Type a template to see variables</span>`; return; }
  const vars = extractVars(tv);
  if (!vars.length) { el.innerHTML = `<span class="no-vars">No variables found (use {name}, {greetings}…)</span>`; return; }
  el.innerHTML = vars.map(v => `<span class="var-chip">${esc(v)}</span>`).join("");
}
function renderVarRef() {
  const grid = $("varRefGrid");
  grid.innerHTML = [
    ["{name}", "{name}", "Contact's name (or default)", VAR_DEFAULTS.name],
    ["{greetings}", "{greetings}", "Contact's greeting text", VAR_DEFAULTS.greetings],
    ["{company}", "{company}", "Contact's company", VAR_DEFAULTS.company],
    ["{phone}", "{phone}", "Phone number", VAR_DEFAULTS.phone],
    ["{custom}", "{custom}", "Custom per-contact message", VAR_DEFAULTS.custom],
  ].map(([code, key, desc, def]) => `
    <div class="var-ref-item">
      <span class="var-ref-code">${esc(code)}</span>
      <span class="var-ref-eq">→</span>
      <span class="var-ref-desc">${esc(desc)}</span>
      <div class="var-ref-sample"><code title="Default value">${esc(def)}</code></div>
    </div>
  `).join("");
}
function renderPreview() {
  const box = $("livePreview");
  const tv = $("msgTemplate").value;
  if (!tv || !contacts.length) {
    box.innerHTML = `<p class="preview-empty">Add contacts and type a template to see a preview.</p>`;
    return;
  }
  // pick first contact with a phone
  const demo = contacts.find(c => validPhone(c.phone)) || contacts[0];
  const rendered = renderMessageForContact(tv, demo);
  const hasCustom = demo.custom && String(demo.custom).trim();
  box.innerHTML = hasCustom
    ? `${rendered.text}<div class="custom-tag">custom override</div>`
    : rendered.text;
}

/* ---------- template persistence ---------- */
function loadTemplate() {
  try { return localStorage.getItem(STORAGE.TEMPLATE) || ""; }
  catch { return ""; }
}
function persistTemplate() {
  const tv = $("msgTemplate").value;
  try { localStorage.setItem(STORAGE.TEMPLATE, tv); } catch {}
}

/* ---------- var extraction ---------- */
function extractVars(text) {
  const seen = new Set();
  const re = /\{(\w+)\}|\[(\w+)\]/g;
  let m;
  while ((m = re.exec(text)) !== null) {
    seen.add(m[1]);
  }
  return Array.from(seen);
}

/* ---------- rendering for a contact ---------- */
function renderMessageForContact(template, contact) {
  let text = template;
  text = replace(text, "{name}",       contact.name || VAR_DEFAULTS.name);
  text = replace(text, "{greetings}",  contact.greetings || VAR_DEFAULTS.greetings);
  text = replace(text, "{company}",    contact.company || VAR_DEFAULTS.company);
  text = replace(text, "{phone}",      contact.phone || VAR_DEFAULTS.phone);
  text = replace(text, "{custom}",     contact.custom && String(contact.custom).trim() ? contact.custom : VAR_DEFAULTS.custom);
  // also bracket forms
  text = replace(text, "[name]",       contact.name || VAR_DEFAULTS.name);
  text = replace(text, "[greetings]",  contact.greetings || VAR_DEFAULTS.greetings);
  text = replace(text, "[company]",    contact.company || VAR_DEFAULTS.company);
  text = replace(text, "[phone]",      contact.phone || VAR_DEFAULTS.phone);
  text = replace(text, "[custom]",     contact.custom && String(contact.custom).trim() ? contact.custom : VAR_DEFAULTS.custom);
  return { text, contact };
}
function replace(text, pattern, value) {
  return text.split(pattern).join(value);
}

function renderMessage() {
  const tv = $("msgTemplate").value || loadTemplate();
  $("msgTemplate").value = tv;
  renderVarChips();
  renderPreview();
}

/* ---------- append to cursor ---------- */
function appendToCursor(text) {
  const ta = $("msgTemplate");
  ta.focus();
  const start = ta.selectionStart;
  const end = ta.selectionEnd;
  const before = ta.value.substring(0, start);
  const after = ta.value.substring(end);
  ta.value = before + text + after;
  const newPos = start + text.length;
  ta.selectionStart = ta.selectionEnd = newPos;
  ta.dispatchEvent(new Event("input"));
}

/* ============================================================
   MEDIA PANEL
   ============================================================ */
function initMedia() {
  $("mediaDropZone").addEventListener("click", () => $("mediaFileInput").click());
  const fInput = $("mediaFileInput");
  fInput.addEventListener("change", () => { if (fInput.files.length) readMedia(fInput.files[0]); });
  $("btnRemoveMedia").addEventListener("click", () => { removeMedia(); });
  // drag-drop
  const zone = $("mediaDropZone");
  zone.addEventListener("dragover", e => { e.preventDefault(); zone.classList.add("drag-over"); });
  zone.addEventListener("dragleave", () => zone.classList.remove("drag-over"));
  zone.addEventListener("drop", e => {
    e.preventDefault();
    zone.classList.remove("drag-over");
    if (e.dataTransfer.files.length) readMedia(e.dataTransfer.files[0]);
  });
}

function loadMediaState() {
  const raw = localStorage.getItem(STORAGE.MEDIA);
  if (!raw) return null;
  try { return JSON.parse(raw); }
  catch { return null; }
}

function readMedia(file) {
  if (!file.type.match(/^image\/(png|jpeg|webp|gif)$/)) {
    flashDedup("Unsupported image format. Use PNG, JPG, WebP, or GIF.", true);
    return;
  }
  if (file.size > 5 * 1024 * 1024) {
    flashDedup("Image too large — max 5 MB. Please resize or compress.", true);
    return;
  }
  const reader = new FileReader();
  reader.onload = e => {
    const b64 = e.target.result.split(",")[1];
    const state = {
      name: file.name,
      type: file.type,
      size: file.size,
      data: b64,
    };
    try { localStorage.setItem(STORAGE.MEDIA, JSON.stringify(state)); } catch {
      flashDedup("Media storage limit reached — remove the current image first.", true);
      return;
    }
    renderMedia();
  };
  reader.onerror = () => { flashDedup("Failed to read image.", true); };
  reader.readAsDataURL(file);
}

function removeMedia() {
  try { localStorage.removeItem(STORAGE.MEDIA); } catch {}
  renderMedia();
}

function renderMedia() {
  const st = loadMediaState();
  const empty = $("mediaEmpty");
  const preview = $("mediaPreview");
  if (!st) {
    empty.style.display = "flex";
    preview.classList.add("hidden");
    return;
  }
  empty.style.display = "none";
  preview.classList.remove("hidden");
  $("mediaImg").src = "data:" + st.type + ";base64," + st.data;
  $("mediaName").textContent = st.name;
  $("mediaSize").textContent = fmtSize(st.size);
}

function fmtSize(bytes) {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / 1024 / 1024).toFixed(2) + " MB";
}

/* ============================================================
   SEND PANEL
   ============================================================ */
let sendConfig = {
  mode: "sendall",
  testLimit: 3,
  delay: 3,
};

function loadConfig() {
  try {
    const raw = localStorage.getItem(STORAGE.CONFIG);
    if (raw) sendConfig = Object.assign({}, sendConfig, JSON.parse(raw));
  } catch {}
}
function persistConfig() {
  try { localStorage.setItem(STORAGE.CONFIG, JSON.stringify(sendConfig)); } catch {}
}

function initSend() {
  loadConfig();
  // mode toggle
  $("modeToggle").addEventListener("click", e => {
    const btn = e.target.closest(".mode-btn");
    if (!btn) return;
    const mode = btn.dataset.mode;
    sendConfig.mode = mode;
    $$(".mode-btn", $("modeToggle")).forEach(b => b.classList.toggle("active", b.dataset.mode === mode));
    toggleTestPanel(mode === "test");
    persistConfig();
  });
  $("delayRange").value = sendConfig.delay;
  $("delayVal").textContent = sendConfig.delay + " s";
  $("delayRange").addEventListener("input", () => {
    sendConfig.delay = +$("delayRange").value;
    $("delayVal").textContent = sendConfig.delay + " s";
    persistConfig();
  });
  $("testLimitInput").value = sendConfig.testLimit;
  $("testLimitInput").addEventListener("change", () => {
    let v = +$("testLimitInput").value;
    if (isNaN(v) || v < 1) v = 1;
    if (v > 999) v = 999;
    sendConfig.testLimit = v;
    $("testLimitInput").value = v;
    persistConfig();
  });
  $("btnStartSend").addEventListener("click", startSend);
  $("btnCancel").addEventListener("click", cancelSend);
  $("btnCopyLog").addEventListener("click", copyLog);
  $("btnCloseLog").addEventListener("click", closeLog);
  // preflight when switching to send tab
  $("panelSend").addEventListener("mouseenter", () => { if (!sending) renderSend(); });
}

function renderSend() {
  // mode state
  const isTest = sendConfig.mode === "test";
  toggleTestPanel(isTest);
  $("testLimitInput").value = sendConfig.testLimit;
  $("delayRange").value = sendConfig.delay;
  $("delayVal").textContent = sendConfig.delay + " s";

  // summary cards
  const total = contacts.length;
  const withMedia = !!loadMediaState();
  const vars = extractVars($("msgTemplate").value).length;
  $("sumContacts").textContent = total;
  $("sumMedia").textContent = withMedia ? "✓" : "0";
  $("sumVars").textContent = vars;
  $("sumDelay").textContent = sendConfig.delay + "s";

  // test preview
  renderTestPreview();

  // initial prompt
  updateSendButton();
}

function toggleTestPanel(show) {
  const panel = $("testPanel");
  panel.style.display = show ? "block" : "none";
}

function renderTestPreview() {
  const list = $("testPreviewList");
  const limit = Math.min(sendConfig.testLimit, contacts.length);
  list.innerHTML = "";
  if (!limit) {
    list.innerHTML = `<div class="test-item"><div class="test-body"><p style="color:var(--text-mute);font-size:11px;">No contacts — add contacts and try again.</p></div></div>`;
    return;
  }
  let sent = 0;
  contacts.slice(0, limit).forEach((row, i) => {
    const ok = validPhone(row.phone);
    const item = document.createElement("div");
    item.className = "test-item";
    item.innerHTML = `
      <div class="test-phone">${ok ? esc(row.phone) : '<span style="color:var(--red)">invalid</span>'}</div>
      <div class="test-body">
        <div class="test-name-row">${esc((row.name || "").slice(0,40) || "(no name)")}</div>
        <div class="test-msg">${ok ? esc(renderMessageForContact($("msgTemplate").value || "", row).text) : "<span style='color:var(--red)'>no message — invalid phone</span>"}</div>
      </div>
      <div class="test-status">${ok ? "✓ preview" : "—"}</div>
    `;
    list.appendChild(item);
  });
}

function updateSendButton() {
  const btn = $("btnStartSend");
  const ok = canSend();
  btn.disabled = !ok;
  if (!ok) {
    if (contacts.length === 0) btn.title = "Add at least one contact";
    else if (!validPhoneCount()) btn.title = "At least one contact must have a valid phone number";
    else btn.title = "Fix the issues above first";
  } else {
    btn.title = sending ? "Sending in progress…" : "Start sending";
  }
}

function validPhoneCount() {
  return contacts.filter(c => validPhone(c.phone)).length;
}
function canSend() {
  if (!contacts.length) return false;
  if (validPhoneCount() === 0) return false;
  return true;
}

/* ---------- start ---------- */
function startSend() {
  if (sending) return;
  if (!canSend()) return;

  // preflight: is WhatsApp Web open?
  chrome.tabs.query({ url: "https://web.whatsapp.com/*" }, tabs => {
    if (!tabs.length) {
      flashDedup("Pin the WhatsApp Web tab first — open web.whatsapp.com in a tab.", true);
      updateStatus();
      return;
    }
    // store job state
    persistJobState();
    sending = true;
    $("btnStartSend").disabled = true;
    $("btnCancel").disabled = false;
    $("progressArea").classList.remove("hidden");
    $("progStatus").textContent = "Starting…";
    $("progPct").textContent = "0%";
    $("progFill").style.width = "0%";
    $("progCount").textContent = "0 / " + totalSendCount();
    $("progOk").textContent = "✓ 0 sent";
    $("progFail").classList.add("hidden");
    $("progContactName").textContent = "—";

    // clear old log
    try { localStorage.removeItem(STORAGE.LOG); } catch {}
    try { localStorage.removeItem(STORAGE.PROGRESS); } catch {}

    const mode = sendConfig.mode;
    const limit = mode === "test" ? sendConfig.testLimit : contacts.length;
    const job = {
      mode: mode,
      limit: limit,
      delay: sendConfig.delay,
      media: loadMediaState(),
      template: $("msgTemplate").value,
      startedAt: fmtDate(),
      contactCount: contacts.length,
    };
    try { localStorage.setItem(STORAGE.PROGRESS, JSON.stringify(job)); } catch {}

    // inject content script into the WhatsApp tab and start
    const wtab = tabs[0];
    chrome.tabs.sendMessage(wtab.id, { action: "prepare", job, config: sendConfig }, response => {
      console.log("content prepare:", response?.status);
    });
    // poll for completion
    pollProgress();
  });
}

function totalSendCount() {
  const job = currentJob();
  if (!job) return contacts.length;
  return Math.min(job.limit, contacts.length);
}

function currentJob() {
  try { return JSON.parse(localStorage.getItem(STORAGE.PROGRESS) || "null"); }
  catch { return null; }
}

function persistJobState() {
  const job = {
    mode: sendConfig.mode,
    limit: sendConfig.mode === "test" ? sendConfig.testLimit : contacts.length,
    delay: sendConfig.delay,
    media: loadMediaState(),
    template: $("msgTemplate").value,
    startedAt: fmtDate(),
    contactCount: contacts.length,
  };
  try { localStorage.setItem(STORAGE.PROGRESS, JSON.stringify(job)); } catch {}
}

/* ---------- polling ---------- */
let pollTimer = null;
let lastUpdateAt = 0;

function pollProgress() {
  if (pollTimer) return;
  const tick = () => {
    if (!sending) { stopPoll(); return; }
    updateProgressUI();
    // keep polling
    pollTimer = setTimeout(tick, 700);
  };
  pollTimer = setTimeout(tick, 700);
}
function stopPoll() {
  if (pollTimer) { clearTimeout(pollTimer); pollTimer = null; }
}

function updateProgressUI() {
  const job = currentJob();
  const log = readLog();
  if (!log && !job) return;

  const total = Math.min(job ? job.limit : contacts.length, (job ? job.contactCount : contacts.length));
  const sentCount = log.filter(e => e.status === "sent").length;
  const failCount = log.filter(e => e.status === "failed").length;
  const skipCount = log.filter(e => e.status === "skipped").length;
  const doneCount = sentCount + failCount + skipCount;
  const pct = total > 0 ? Math.min(100, Math.round((doneCount / total) * 100)) : 0;

  $("progCount").textContent = `${doneCount} / ${total}`;
  $("progFill").style.width = pct + "%";
  $("progPct").textContent = pct + "%";
  $("progOk").textContent = `✓ ${sentCount} sent`;
  if (failCount > 0) {
    $("progFail").classList.remove("hidden");
    $("progFail").textContent = `✗ ${failCount} failed`;
  } else {
    $("progFail").classList.add("hidden");
  }

  // last contact being processed
  const last = log[log.length - 1];
  if (last && last.status !== "completed") {
    $("progContactName").textContent = last.name || last.phone || "—";
  } else if (last && last.status === "completed") {
    $("progContactName").textContent = "✓ Done";
  } else {
    $("progContactName").textContent = "—";
  }

  if (pct >= 100 && doneCount > 0) {
    // done
    $("progStatus").textContent = "Completed";
    $("progStatus").className = "prog-status done";
    showLog(log);
    sending = false;
    $("btnStartSend").disabled = false;
    $("btnCancel").disabled = true;
    stopPoll();
  }
}

/* ---------- cancel ---------- */
let cancelToken = false;

function cancelSend() {
  if (!sending) return;
  if (!confirm("Stop sending in progress?")) return;
  cancelToken = true;
  sending = false;
  $("btnStartSend").disabled = true;
  $("btnCancel").disabled = true;
  try {
    localStorage.setItem(STORAGE.PROGRESS, JSON.stringify({ cancelled: true }));
  } catch {}
  chrome.tabs.query({ url: "https://web.whatsapp.com/*" }, tabs => {
    if (tabs[0]) {
      chrome.tabs.sendMessage(tabs[0].id, { action: "cancel" }, () => {});
    }
  });
  showLog(readLog());
  stopPoll();
}

/* ---------- log ---------- */
function readLog() {
  try { return JSON.parse(localStorage.getItem(STORAGE.LOG) || "[]"); }
  catch { return []; }
}
function logEntry(row, status, msg) {
  return {
    id: String(Date.now()) + Math.random().toString(36).slice(2,6),
    phone: row.phone || "",
    name: row.name || "",
    status: status,
    message: msg || "",
    when: fmtDate(),
  };
}
function appendLog(entry) {
  const log = readLog();
  log.push(entry);
  try { localStorage.setItem(STORAGE.LOG, JSON.stringify(log)); } catch {}
}
function writeCurrentProgress(log) {
  try { localStorage.setItem(STORAGE.LOG, JSON.stringify(log)); } catch {}
}
function showLog(log) {
  $("logPanel").classList.remove("hidden");
  $("logStats").innerHTML = `
    <div class="log-stat total"><div class="ls-num">${log.length}</div><div class="ls-lab">Total</div></div>
    <div class="log-stat ok"><div class="ls-num">${log.filter(e => e.status === "sent").length}</div><div class="ls-lab">Sent</div></div>
    <div class="log-stat err"><div class="ls-num">${log.filter(e => e.status === "failed").length}</div><div class="ls-lab">Failed</div></div>
    <div class="log-stat skip"><div class="ls-num">${log.filter(e => e.status === "skipped").length}</div><div class="ls-lab">Skipped</div></div>
  `;
  $("logEntries").innerHTML = log.slice().reverse().map(e => `
    <div class="log-entry ${e.status}">
      <div class="le-icon">${e.status === "sent" ? '✓' : e.status === "failed" ? '✗' : e.status === "skipped" ? '—' : '?'}</div>
      <div class="le-body">
        <div class="le-phone">${esc(e.phone)}</div>
        <div class="le-info">${e.name ? esc(e.name) + " · " : ""}${esc(e.when)}</div>
        ${e.message ? `<div class="le-msg">${esc(e.message)}</div>` : ""}
      </div>
    </div>
  `).join("");
  // scroll to bottom of log entries
  $("logEntries").scrollTop = $("logEntries").scrollHeight;
}

function copyLog() {
  const log = readLog();
  if (!log.length) { flashDedup("No send log to copy.", true); return; }
  const lines = log.slice().reverse().map(e => {
    const tag = e.status === "sent" ? "✓" : e.status === "failed" ? "✗" : "—";
    return `${tag} ${e.phone} ${e.name ? "· " + e.name : ""} — ${e.when}`;
  });
  const text = [
    `Bulk Send — ${fmtDate()}`,
    `Contacts: ${log.length}`,
    `Sent: ${log.filter(e=>e.status==="sent").length} · Failed: ${log.filter(e=>e.status==="failed").length} · Skipped: ${log.filter(e=>e.status==="skipped").length}`,
    "─".repeat(40),
    ...lines,
  ].join("\n");
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => flashDedup("Log copied to clipboard.")).catch(() => fallbackCopy(text));
  } else {
    fallbackCopy(text);
  }
}
function fallbackCopy(text) {
  const ta = document.createElement("textarea");
  ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
  document.body.appendChild(ta); ta.select();
  try { document.execCommand("copy"); flashDedup("Log copied to clipboard."); }
  catch { flashDedup("Could not copy — select and copy manually.", true); }
  document.body.removeChild(ta);
}

function closeLog() {
  $("logPanel").classList.add("hidden");
}

/* ============================================================
   STATUS (WhatsApp Web)
   ============================================================ */
function updateStatus() {
  chrome.tabs.query({ url: "https://web.whatsapp.com/*" }, tabs => {
    const badge = $("statusBadge");
    const dot = $("statusDot");
    const text = $("statusText");
    if (!tabs.length) {
      badge.classList.remove("hidden");
      dot.className = "status-dot err";
      text.textContent = "Not open";
      return;
    }
    badge.classList.remove("hidden");
    // Ask content if WhatsApp is loaded + QR state
    chrome.tabs.sendMessage(tabs[0].id, { action: "getStatus" }, resp => {
      if (!resp) {
        dot.className = "status-dot";
        text.textContent = "Loading…";
        return;
      }
      if (resp.status === "ok") {
        dot.className = "status-dot ok";
        text.textContent = "Connected";
      } else if (resp.status === "qr") {
        dot.className = "status-dot";
        text.textContent = "Scan QR";
      } else if (resp.status === "notab") {
        dot.className = "status-dot err";
        text.textContent = "Not ready";
      } else {
        dot.className = "status-dot";
        text.textContent = resp.status || "Waiting";
      }
    });
  });
}
/* poll status every 4s */
setInterval(updateStatus, 4000);

/* ============================================================
   KEYBOARD SHORTCUTS (friendly UX)
   ============================================================ */
function initKeyboard() {
  document.addEventListener("keydown", e => {
    // Ctrl+Shift+C — copy log from anywhere
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === "C" || e.key === "c")) {
      e.preventDefault();
      copyLog();
    }
    // Ctrl+Shift+R — reset all contacts
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === "R" || e.key === "r")) {
      e.preventDefault();
      if (contacts.length && confirm("Reset all contacts?")) {
        contacts = [];
        persist();
        renderContacts();
        tabAllCounts();
        updateReadyCounts();
        renderMessage();
      }
    }
  });
}

/* ---------- flash ---------- */
function flashDedup(...args) {
  // reused for quick notifications; dedupNotice used as status flash too
  if (args[1]) {
    $("dedupMsg").textContent = args[0];
    $("dedupNotice").classList.remove("hidden");
    clearTimeout(flashDedup._t);
    flashDedup._t = setTimeout(() => $("dedupNotice").classList.add("hidden"), 5000);
  } else {
    // generic short flash
    const note = $("dedupNotice");
    note.classList.remove("hidden");
    $("dedupMsg").textContent = args[0];
    clearTimeout(flashDedup._t);
    flashDedup._t = setTimeout(() => note.classList.add("hidden"), 3000);
  }
}

/* ============================================================
   START SEND — early-run guard
   ============================================================ */
let sending = false;

