/* ============================================================
   WhatsApp Bulk Sender Pro — Content Script (v3.1)
   ============================================================
   Learn + build:
   - whatsapp://send?phone= as PRIMARY open (injects hidden <a>,
     clicks it, polls for OPENED / MODAL / FAILED). No page reload.
   - URL-nav fallback saves pending op BEFORE window.location.replace()
     so the content script after reload can `handlePendingOp`.
   - handlePendingOp polls the "Open chat" button (15 s), clicks it
     (full pointer sequence), waits for chat to open, then starts send.
   - sendLoop detects chatAlreadyOpen (msg input + footer on main screen)
     so contact 0 skips the open step.
   - pointer/mouse full event sequence on every click (React-proof).
   - Modal classification via text regexes (invalid, warning, continue,
     conflict) — handles all popups that WhatsApp throws.
   - QR-code detection (canvas with qr class/data) → auto-pause.
   - Body-text warning scan → auto-stop.
   - Human-like typing option (token chunking + random delays, shows
     "typing…").
   - chrome.storage pending op for reload survival.
   ============================================================ */

const CONTENT = {
  TAG:        "WABS",
  QP:         "window.__wabs_progress",

  /* chrome.storage keys */
  STATUS:     "wabs_content_status",
  PENDING:    "wabs_content_pending",

  /* state lives here (lost on reload — restored from pending op) */
  currentOp:  null,
  state:      null,
  cancelled:  false,
  paused:     false,
  tabLocked:  false,
  alreadyWarnedBody: false,
  modalHandledAt: 0,
};

/* ---------- expose globals to event handler ---------- */
self.CW = CONTENT;
self.wabsLog = function(msg) {
  console.log(`[WABS content] ${msg}`);
};

/* ============================================================
   CHROME API WRAPPERS (MV3 message channel)
   ============================================================ */
async function storageGetAll() {
  return new Promise((resolve, reject) => {
    chrome.storage.local.get(null, (items) => {
      if (chrome.runtime.lastError) reject(chrome.runtime.lastError);
      else resolve(items);
    });
  });
}
async function storageSet(obj) {
  return new Promise((resolve, reject) => {
    chrome.storage.local.set(obj, () => {
      if (chrome.runtime.lastError) reject(chrome.runtime.lastError);
      else resolve();
    });
  });
}
async function storageRemove(keys) {
  return new Promise((resolve, reject) => {
    chrome.storage.local.remove(keys, () => {
      if (chrome.runtime.lastError) reject(chrome.runtime.lastError);
      else resolve();
    });
  });
}

/* ============================================================
   RECV — message router from popup
   ============================================================ */
chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  wabsLog("recv: " + (msg.action || "?"));
  try {
    if (msg.action === "prepare") {
      wabsLog("prepare job");
      CW.state = msg.job;
      CW.currentOp = msg.config;
      CW.cancelled = false;
      CW.paused = false;
      CW.tabLocked = false;
      CW.alreadyWarnedBody = false;
      CW.modalHandledAt = 0;
      sendResponse({ status: "ready" });
      return true;
    }
    if (msg.action === "cancel") {
      wabsLog("cancel requested");
      CW.cancelled = true;
      CW.paused = false;
      sendResponse({ status: "cancelled" });
      return true;
    }
    if (msg.action === "getStatus") {
      const st = getStatusObject();
      sendResponse(st);
      return true;
    }
    sendResponse({ status: "ok" });
  } catch (e) {
    console.error("[WABS] recv error", e);
    sendResponse({ status: "error", error: String(e) });
  }
  return false;
});

/* ============================================================
   KEEPUP — poll for pending op after reload
   ============================================================ */
// After a reload (e.g. URL nav "Open chat"), look for pending op
// in chrome.storage every 1 s until sentLoop kicks in.
async function keepupLoop() {
  try {
    const items = await storageGetAll();
    const p = items[CW.PENDING];
    if (!p) {
      // no pending — check if there's an existing op running
      // (handled by sendLoop after open)
      return;
    }
    // Only one handler: if we're not the active handler, take it.
    // (single content script per tab)
    const handled = await tryPendingOp(p);
    if (handled) {
      await storageRemove([CW.PENDING]);
    }
  } catch (e) {
    wabsLog("keepup error: " + e.message);
  }
}

async function tryPendingOp(p) {
  wabsLog("tryPendingOp");
  if (CW.cancelled) { await storageRemove([CW.PENDING]); return true; }
  if (!p || !p.job) return false;

  // If WhatsApp isn't loaded yet, wait a bit
  if (!isWhatsappReady()) {
    wabsLog("not ready yet");
    return false;
  }

  CW.state = p.job;
  CW.currentOp = p.config || {};
  CW.cancelled = false;
  CW.paused = false;
  CW.tabLocked = false;
  CW.alreadyWarnedBody = false;
  CW.modalHandledAt = 0;

  wabsLog("pending op restored — calling sendLoop");
  try {
    await sendLoop();
    await storageRemove([CW.PENDING]);
    return true;
  } catch (e) {
    wabsLog("sendLoop error from pending: " + e.message);
    await storageRemove([CW.PENDING]);
    return true;
  }
}

let keepupTimer = null;
function startKeepupLoop() {
  if (keepupTimer) return;
  keepupTimer = setInterval(keepupLoop, 1000);
}

/* ============================================================
   MAIN ENTRY — sendLoop (called from prepare/handlePendingOp)
   ============================================================ */
async function sendLoop() {
  wabsLog("sendLoop start");
  if (!CW.state) { wabsLog("no state"); return; }
  if (CW.cancelled) return;

  const job = CW.state;
  const mode = CW.currentOp.mode || "sendall";
  const limit = mode === "test" ? (CW.currentOp.testLimit || job.limit || job.contactCount) : (job.limit || job.contactCount);
  const template = job.template || "";
  const baseDelay = (CW.currentOp.delay || job.delay || 3) * 1000;
  const media = job.media || null;

  wabsLog(`mode=${mode} limit=${limit} delay=${baseDelay}ms media=${!!media}`);

  // Wait for WhatsApp to be ready
  await waitForWhatsapp({ timeoutMs: 20000 });
  if (CW.cancelled) return;
  if (CW.paused) return;

  // Ensure chat panel area exists (QR screen or main)
  // If QR code is showing, abort.
  await ensureMainScreen({ timeoutMs: 15000 });
  if (CW.cancelled) return;

  const contacts = activeContacts();
  const effectiveLimit = Math.min(limit, contacts.length);
  const log = [];

  // Open chat for first contact if needed (or skip if already open)
  let firstIdx = 0;
  let chatAlreadyOpenHere = false;

  // Detect if chat is already open (msg input visible + footer visible,
  // not on main/QR screen)
  if (isChatOpen()) {
    chatAlreadyOpenHere = true;
    wabsLog("chat already open — skipping open for contact 0");
  } else {
    // open chat for first contact
    firstIdx = await openChatFor(contacts[0], template);
    if (firstIdx === -1) {
      await recordLog(log, contacts[0], "failed", "Could not open chat");
      await sendFinish(log, job);
      return;
    }
    await waitForChatOpenMs({ timeoutMs: 12000 });
    if (CW.cancelled) return;
    // small settle
    await sleep(600);
  }

  // Iterate remaining
  let i = firstIdx + 1;
  for (i; i < effectiveLimit; i++) {
    if (CW.cancelled) break;
    if (CW.paused) {
      await waitForUnpause();
      continue;
    }

    const row = contacts[i];
    await handleOneRow(row, template, baseDelay, media, log, effectiveLimit);
  }

  await sendFinish(log, job);
}

/* ============================================================
   WAIT FOR WHATSAPP READY
   ============================================================ */
async function waitForWhatsapp(opts) {
  const timeout = opts && opts.timeoutMs ? opts.timeoutMs : 15000;
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (CW.cancelled) return;
    if (isWhatsappReady()) return;
    await sleep(500);
  }
  wabsLog("waitForWhatsApp timed out");
}

function isWhatsappReady() {
  // Detect main/chat screens (not QR)
  const qr = document.querySelector("canvas.qr-canvas, canvas[class*=qr], canvas[data-module*=qr]");
  if (qr && !isMainScreen()) return false; // QR still showing
  // Must have main elements
  const app = document.getElementById("app") || document.querySelector("[data-testid=app]");
  const footer = document.querySelector('[data-testid="sticky_bar"]') ||
                 document.querySelector("#footer") ||
                 document.querySelector("[data-testid='chat_list_footer']");
  const search = document.querySelector('[data-testid="search"]') ||
                 document.getElementById("sidebar-search") ||
                 document.querySelector("[data-testid='chat_search']");
  if (!app) return false;
  return app.offsetParent !== null && app.getClientRects().length > 0;
}

async function ensureMainScreen(opts) {
  const timeout = opts && opts.timeoutMs ? opts.timeoutMs : 12000;
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (CW.cancelled) return;
    if (CW.paused) { await waitForUnpause(); continue; }
    // QR code check
    const qr = document.querySelector("canvas.qr-canvas, canvas[class*=qr], canvas[data-module*=qr]");
    if (qr && qr.getBoundingClientRect().width > 10) {
      wabsLog("QR code still showing — pausing");
      CW.paused = true;
      notifyTab({ type: "qr_shown", msg: "QR code detected — please scan it" });
      await sleep(2000);
      continue;
    }
    if (isMainScreen()) return;
    await sleep(400);
  }
  // still not main
}

function isMainScreen() {
  const app = document.getElementById("app") || document.querySelector("[data-testid=app]");
  if (!app) return false;
  // Activate panel or chat list visible
  const panels = document.querySelectorAll('[data-testid="panel"]');
  const list = document.querySelector('[data-testid="chat_list"]') ||
               document.querySelector("#chat-list") ||
               document.querySelector("[data-testid='chat_list']");
  return panels.length > 0 || !!(list && list.offsetParent);
}

function isChatOpen() {
  // Message input visible + footer present + not on main screen
  if (isMainScreen()) {
    // still on main — check if an individual chat is visible
    const msgInput = document.querySelector('[data-testid="conversation_edit_area"]') ||
                     document.querySelector('[data-testid="chat_title"]') ||
                     document.querySelector("div[contenteditable='true']");
    const footer = document.querySelector('[data-testid="sticky_bar"]') ||
                   document.querySelector("#footer");
    return !!msgInput && !!footer && msgInput.offsetParent !== null;
  }
  return false;
}

async function waitForChatOpenMs(opts) {
  const timeout = opts && opts.timeoutMs ? opts.timeoutMs : 10000;
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (CW.cancelled) return;
    if (CW.paused) { await waitForUnpause(); continue; }
    if (isChatOpen()) return;
    await sleep(350);
  }
}

async function waitForUnpause() {
  while (CW.paused) {
    if (CW.cancelled) return;
    await sleep(400);
  }
}

/* ============================================================
   OPEN CHAT FOR A CONTACT
   ============================================================ */
async function openChatFor(row, template) {
  const phone = row.phone;
  if (!phone || !validPhone(phone)) {
    wabsLog("invalid phone: " + phone);
    return -1;
  }
  // Strategy 1: whatsapp://open?phone= (no reload)
  const opened = await openChatByWhatsappLink(phone);
  if (opened === "opened") {
    wabsLog("chat opened via whatsapp:// link");
    return 0; // success
  }
  if (opened === "modal") {
    // modal shown — handle it (invalid contact, etc.)
    await handleModal();
    // after modal handled, check if we can continue
    // (if invalid, sendLoop will skip)
    return -1;
  }
  if (opened === "failed") {
    wabsLog("whatsapp:// resulted in failure modal");
    return -1;
  }
  // Strategy 2: URL nav fallback — saves pending op
  wabsLog("whatsapp:// didn't open — trying URL nav");
  try {
    await openChatByUrlNav(phone, template);
  } catch (e) {
    wabsLog("url nav failed: " + e.message);
  }
  // After url nav, the content script reloaded — sendLoop will be
  // called by keepupLoop after handlePendingOp handles the Open chat button.
  // We return -1 here because this path is async across reload.
  return -1;
}

/* ------ strategy 1: whatsapp:// (invisible anchor + click) ------ */
async function openChatByWhatsappLink(phone) {
  wabsLog("openChatByWhatsappLink: " + phone);
  // Create invisible anchor
  const a = document.createElement("a");
  a.href = "whatsapp://send?phone=" + encodeURIComponent(phone);
  a.style.cssText = "position:absolute;left:-9999px;top:-9999px;opacity:0;pointer-events:none;";
  document.body.appendChild(a);
  // Click it with full pointer sequence
  clickEl(a);
  document.body.removeChild(a);

  // Poll for result: chat opened, invalid modal, or no effect
  // Give it ~4 s
  const timeout = 4000;
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (CW.cancelled) return "failed";
    if (CW.paused) { await waitForUnpause(); continue; }

    // If a chat opened (msg input visible on a chat panel)
    if (isChatOpen()) {
      return "opened";
    }
    // Check for invalid/warning modal
    const modal = getTopModal();
    if (modal) {
      const cls = classifyModal(modal);
      if (cls === "CONTINUE" || cls === "CONFLICT") {
        // keep polling — user may need to click
        wabsLog("modal visible: " + cls);
      }
      if (cls === "INVALID" || cls === "WARNING") {
        wabsLog("modal classified: " + cls);
        return "modal";
      }
    }

    // No modal and no chat — still waiting
    await sleep(150);
  }

  // After timeout, check one more time
  if (isChatOpen()) return "opened";
  const m = getTopModal();
  if (m && classifyModal(m) === "INVALID") return "modal";
  if (m && classifyModal(m) === "WARNING") return "modal";
  // Still nothing — probably android/ios vs web issue
  return "failed";
}

/* ------ strategy 2: URL nav fallback ------ */
async function openChatByUrlNav(phone, template) {
  wabsLog("openChatByUrlNav: " + phone);

  // Save pending op in chrome.storage BEFORE navigating
  const job = CW.state;
  const config = CW.currentOp;
  try {
    await storageSet({
      [CW.PENDING]: {
        job: job,
        config: config,
        savedAt: new Date().toISOString(),
      },
    });
    wabsLog("pending op saved");
  } catch (e) {
    wabsLog("failed to save pending op: " + e.message);
  }

  // Navigate
  const url = "https://web.whatsapp.com/contact/" + encodeURIComponent(phone);
  window.location.replace(url);
}

/* ============================================================
   HANDLE PENDING OP (polls for "Open chat" button)
   ============================================================ */
async function handlePendingOp() {
  wabsLog("handlePendingOp start");
  if (CW.cancelled) return;
  if (!CW.state) return;

  const phone = (CW.state && CW.state.contactCount ? null : null);
  // We need the first contact's phone — stored in job? job is the whole state.
  // Actually, store the phone in the pending op.
  // Better: look at current state.
  const contact = firstContact();
  if (!contact || !contact.phone) {
    wabsLog("no contact to open");
    return;
  }

  // Wait for the "Open chat" button to appear
  const btn = await waitForOpenChatButton({ timeoutMs: 15000 });
  if (!btn) {
    wabsLog("Open chat button not found within timeout");
    return;
  }

  // Click it with full sequence
  clickEl(btn);
  wabsLog("Open chat button clicked");

  // Wait for chat to open
  await waitForChatOpenMs({ timeoutMs: 12000 });
  if (CW.cancelled) return;

  // Small settle
  await sleep(600);

  // Now start sendLoop
  wabsLog("handlePendingOp: chat open — starting sendLoop");
  await sendLoop();
}

async function waitForOpenChatButton(opts) {
  const timeout = opts && opts.timeoutMs ? opts.timeoutMs : 12000;
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (CW.cancelled) return null;
    if (CW.paused) { await waitForUnpause(); continue; }
    const btn = findOpenChatButton();
    if (btn) return btn;
    await sleep(300);
  }
  return null;
}

function findOpenChatButton() {
  // Look for "Open chat" button in various forms
  // Known WhatsApp class names
  const selectors = [
    '[data-testid="open-chat-button"]',
    'button[data-testid="open-chat-button"]',
    'button:has-text("Open chat")', // not valid CSS
    'div[role="button"]:has-text("Open chat")',
  ];

  // Use xpath for text match
  try {
    const xpath = "//button[contains(translate(., 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz'), 'open chat')]|//div[contains(@role,'button') and contains(translate(., 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz'), 'open chat')]";
    const nodes = document.evaluate(xpath, document, null, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null);
    for (let i = 0; i < nodes.snapshotLength; i++) {
      const n = nodes.snapshotItem(i);
      if (n && n.offsetParent !== null) return n;
    }
  } catch (e) {}

  // Also try simple selectors
  const simple = document.querySelector('[data-testid="compose-btn"]') ||
                 document.querySelector('[data-testid="new-chat-button"]') ||
                 document.querySelector("#main > div > div:nth-child(1) > div > span > div > div:nth-child(2) > div > div > div > div > div > div > div");
  if (simple && isClickable(simple)) return simple;

  // Look for any button containing "open chat"
  const all = document.querySelectorAll("button, div[role='button']");
  for (const b of all) {
    if (!b.offsetParent) continue;
    const txt = (b.innerText || b.textContent || "").toLowerCase();
    if (txt.includes("open chat") || txt.includes("new chat")) {
      if (isClickable(b)) return b;
    }
  }
  return null;
}

function isClickable(el) {
  if (!el) return false;
  const r = el.getBoundingClientRect();
  return r.width > 4 && r.height > 4 && el.offsetParent !== null;
}

function firstContact() {
  if (!CW.state) return null;
  // If we have the contacts stored inline in job, use them
  return CW.state.contactArray ? CW.state.contactArray[0] : null;
}

function activeContacts() {
  if (CW.state && CW.state.contactArray) return CW.state.contactArray;
  // fallback: parse from storage
  return [];
}

/* ============================================================
   SEND ONE ROW
   ============================================================ */
async function handleOneRow(row, template, baseDelay, media, log, total) {
  wabsLog("handleOneRow: " + (row.phone || "") + " idx " + log.length);

  // 1. Open chat for this contact (skip if chat already open from prev)
  if (!isChatOpen()) {
    const opened = await openChatFor(row, template);
    if (opened === -1) {
      await recordLog(log, row, "failed", "Could not open chat");
      return;
    }
    // wait for chat to open after click
    await waitForChatOpenMs({ timeoutMs: 8000 });
    if (CW.cancelled) return;
    await sleep(500);
  }

  // 2. Type and send
  await sendOneMessage(row, template, media, baseDelay, log, total);
}

async function sendOneMessage(row, template, media, baseDelay, log, total) {
  // Ensure chat still open
  if (!isChatOpen()) {
    await recordLog(log, row, "failed", "Chat closed");
    return;
  }

  // 3. Type the message (human-like or fast)
  const msg = buildMessage(row, template);
  wabsLog("built message for " + (row.phone || ""));
  if (!msg) {
    await recordLog(log, row, "skipped", "empty message");
    return;
  }

  // Set message in textarea
  const input = findMsgInput();
  if (!input) {
    await recordLog(log, row, "failed", "Message input not found");
    return;
  }

  // Optional: human-like typing
  const doHuman = isHumanTypingEnabled();
  if (doHuman) {
    typeHuman(input, msg);
  } else {
    typeText(input, msg);
  }

  // 4. Wait for typing indicator to settle (if human mode, give it time)
  if (doHuman) await sleep(Math.min(baseDelay, 1500));
  await sleep(300);

  // 5. Send (Enter key)
  await sendMsg(input);

  // 6. Wait for send to complete + progress indicator
  await waitForSendComplete(input, { timeoutMs: 6000 });

  // 7. Record log
  await recordLog(log, row, "sent", "Message sent");

  // 8. Delay between messages (jitter ±20%)
  const jitter = baseDelay * (0.8 + Math.random() * 0.4);
  wabsLog(`delay: ${jitter}ms`);
  await sleep(jitter);

  // 9. Scan for warnings in body (ban, restriction)
  checkPageWarning();
}

/* ============================================================
   BUILD MESSAGE
   ============================================================ */
function buildMessage(row, template) {
  if (!template) return null;
  let msg = template;

  // Bracket form {var}
  msg = replaceVar(msg, "{name}",       row.name || "Friend");
  msg = replaceVar(msg, "{greetings}",  row.greetings || "Hello");
  msg = replaceVar(msg, "{company}",    row.company || "My Company");
  msg = replaceVar(msg, "{phone}",      row.phone || "");
  msg = replaceVar(msg, "{custom}",     row.custom && String(row.custom).trim() ? row.custom : "");

  // Bracket form [var]
  msg = replaceVar(msg, "[name]",       row.name || "Friend");
  msg = replaceVar(msg, "[greetings]",  row.greetings || "Hello");
  msg = replaceVar(msg, "[company]",    row.company || "My Company");
  msg = replaceVar(msg, "[phone]",      row.phone || "");
  msg = replaceVar(msg, "[custom]",     row.custom && String(row.custom).trim() ? row.custom : "");

  // Trim empty lines
  return msg.split("\n").map(s => s.trim()).filter(Boolean).join("\n\n");
}
function replaceVar(msg, pattern, value) {
  return msg.split(pattern).join(value);
}

/* ============================================================
   TYPING
   ============================================================ */
function typeText(el, text) {
  // Fast reliable: execCommand insertText
  const ta = makeContentEditableSafe(el);
  ta.focus();
  // clear existing
  ta.textContent = "";
  // Insert text
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    try {
      document.execCommand("insertText", false, ch);
    } catch (e) {
      // fallback: set textContent at end
      ta.textContent = text;
      break;
    }
  }
}
function makeContentEditableSafe(el) {
  if (el.contentEditable === "true" || el.tagName === "DIV" && el.getAttribute("contenteditable") === "true") {
    return el;
  }
  // If textarea, wrap in contenteditable? No — WhatsApp uses contenteditable div.
  // Try to find the real input if el is a fallback.
  const real = document.querySelector('[data-testid="conversation_edit_area"]') ||
               document.querySelector("div[contenteditable='true']");
  return real || el;
}
async function typeHuman(el, text) {
  const ta = makeContentEditableSafe(el);
  ta.focus();
  ta.textContent = "";
  const tokens = tokenizeMessage(text);
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    try {
      document.execCommand("insertText", false, tok);
    } catch (e) {
      ta.textContent = text;
      return;
    }
    // Delay between tokens (40–180ms)
    const delay = 30 + Math.random() * 150;
    await sleep(delay);
    // Sometimes type a space if token has trailing space
  }
}
function tokenizeMessage(text) {
  // Split into words and punctuation for human-like typing
  const tokens = [];
  let cur = "";
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === " " || ch === "\n") {
      if (cur) tokens.push(cur);
      cur = "";
      if (ch === "\n") tokens.push("\n");
      else tokens.push(" ");
    } else if (/[.,!?;:]/.test(ch)) {
      if (cur) tokens.push(cur);
      cur = "";
      tokens.push(ch);
    } else {
      cur += ch;
    }
  }
  if (cur) tokens.push(cur);
  return tokens;
}

/* ============================================================
   SEND (Enter)
   ============================================================ */
async function sendMsg(input) {
  // Focus input
  input.focus();
  // Press Enter
  pressKey(input, "Enter");
  wabsLog("Enter pressed");
  await sleep(200);
}

function pressKey(el, key) {
  const opts = {
    key: key,
    code: key === "Enter" ? "Enter" : "Escape",
    keyCode: key === "Enter" ? 13 : 27,
    which: key === "Enter" ? 13 : 27,
    bubbles: true,
    cancelable: true,
  };
  el.dispatchEvent(new KeyboardEvent("keydown", opts));
  el.dispatchEvent(new KeyboardEvent("keypress", opts));
  el.dispatchEvent(new KeyboardEvent("keyup", opts));
}

/* ============================================================
   WAIT FOR SEND COMPLETE
   ============================================================ */
async function waitForSendComplete(input, opts) {
  const timeout = opts && opts.timeoutMs ? opts.timeoutMs : 5000;
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (CW.cancelled) return;
    // Check for send confirmation UI or double tick (sent icon)
    // Simple: wait until the message appears in chat
    const msgs = document.querySelectorAll('[data-testid="message"]');
    if (msgs.length > 0) {
      // Check last message text matches (rough)
      const last = msgs[msgs.length - 1];
      if (last && last.textContent.includes(input.textContent.slice(0, 20))) {
        wabsLog("message appeared in chat");
        return;
      }
    }
    await sleep(200);
  }
}

/* ============================================================
   RECORD LOG
   ============================================================ */
async function recordLog(log, row, status, msg) {
  const entry = {
    id: Math.random().toString(36).slice(2, 10),
    phone: row.phone || "",
    name: row.name || "",
    status: status,
    msg: msg || "",
    t: new Date().toISOString(),
  };
  log.push(entry);
  // Also persist to chrome.storage for the popup
  persistLog(log);
}

/* ============================================================
   SEND FINISH
   ============================================================ */
async function sendFinish(log, job) {
  wabsLog("sendFinish — log:", log.length, "entries");
  try {
    const summary = {
      total: log.length,
      sent: log.filter(e => e.status === "sent").length,
      failed: log.filter(e => e.status === "failed").length,
      skipped: log.filter(e => e.status === "skipped").length,
      completedAt: new Date().toISOString(),
    };
    await storageSet({
      [CW.STATUS]: { log: log, summary, job },
    });
  } catch (e) {
    console.error("[WABS] failed to persist log", e);
  }
  // Clear current op
  CW.cancelled = true;
  CW.paused = false;
  try {
    await storageRemove([CW.PENDING]);
  } catch {}
  // Notify tab
  notifyTab({ type: "finished", data: log });
}

/* ============================================================
   PERSIST LOG (to chrome.storage, for popup)
   ============================================================ */
async function persistLog(log) {
  try {
    await storageSet({
      [CW.STATUS]: { log: log },
    });
  } catch (e) {
    console.error("[WABS] persistLog error", e);
  }
}

/* ============================================================
   CLICK — full pointer/mouse event sequence (React-proof)
   ============================================================ */
function clickEl(el) {
  if (!el || !el.offsetParent) {
    wabsLog("clickEl: not clickable");
    return;
  }
  wabsLog("clickEl: " + (el.tagName || el.dataset?.testid || ""));

  // Bring into view if needed (offscreen — scroll into view)
  const r = el.getBoundingClientRect();
  if (r.top < 0 || r.bottom > window.innerHeight || r.left < 0 || r.right > window.innerWidth) {
    el.scrollIntoView({ behavior: "auto", block: "center" });
    // wait a tick
    sleep(50);
  }

  const x = r.left + r.width / 2;
  const y = r.top + r.height / 2;

  // pointerdown
  const pd = new PointerEvent("pointerdown", {
    bubbles: true, cancelable: true, pointerType: "mouse",
    clientX: x, clientY: y, button: 0,
  });
  el.dispatchEvent(pd);

  // mousedown
  const md = new MouseEvent("mousedown", {
    bubbles: true, cancelable: true, button: 0,
    clientX: x, clientY: y,
  });
  el.dispatchEvent(md);

  // mouseup
  const mu = new MouseEvent("mouseup", {
    bubbles: true, cancelable: true, button: 0,
    clientX: x, clientY: y,
  });
  el.dispatchEvent(mu);

  // click
  const cl = new MouseEvent("click", {
    bubbles: true, cancelable: true, button: 0,
    clientX: x, clientY: y,
  });
  el.dispatchEvent(cl);

  // If the element is a link, also simulate URL navigation
  if (el.tagName === "A" && el.href) {
    wabsLog("anchor click — href: " + el.href);
    // Don't actually navigate (content script may lose context)
    // But for whatsapp:// link, the click should trigger it
  }
}

/* ============================================================
   MODAL DETECTION + CLASSIFICATION + HANDLING
   ============================================================ */
const MODAL_INVALID_RE  = /invalid|not found|cannot|error|doesn't exist|doesn.?t exist|unknown contact/i;
const MODAL_WARNING_RE  = /warning|careful|account restricted|action required|verify|suspended/gi;
const MODAL_CONTINUE_RE = /continue|try again|next/gi;
const MODAL_CONFLICT_RE = /conflict|duplicate|already|exists/gi;

function getTopModal() {
  // Look for any visible modal overlay
  // WhatsApp modals are often in a dialog or div[role="dialog"]
  const dialogs = document.querySelectorAll('div[role="dialog"], div[role="alertdialog"], .Modal, [class*="modal"]');
  for (const d of dialogs) {
    if (d.offsetParent === null) continue;
    const rect = d.getBoundingClientRect();
    if (rect.width > 50 && rect.height > 30) {
      return d;
    }
  }
  // Also check for popups
  const popups = document.querySelectorAll('[aria-modal="true"]');
  for (const p of popups) {
    if (p.offsetParent === null) continue;
    const rect = p.getBoundingClientRect();
    if (rect.width > 50 && rect.height > 30) return p;
  }
  return null;
}
function classifyModal(modal) {
  if (!modal) return null;
  const text = modal.textContent || modal.innerText || "";
  if (MODAL_INVALID_RE.test(text)) return "INVALID";
  if (MODAL_WARNING_RE.test(text)) return "WARNING";
  if (MODAL_CONTINUE_RE.test(text)) return "CONTINUE";
  if (MODAL_CONFLICT_RE.test(text)) return "CONFLICT";
  return "OTHER";
}
async function handleModal() {
  const now = Date.now();
  if (now - CW.modalHandledAt < 3000) {
    wabsLog("modal already handled recently");
    return;
  }
  const modal = getTopModal();
  if (!modal) return;
  const cls = classifyModal(modal);
  wabsLog("modal class: " + cls);

  if (cls === "INVALID") {
    // Click "OK" or "Cancel" or close button
    const btn = findModalActionButton(modal, /ok|close|cancel|got it|understand/i);
    if (btn) {
      clickEl(btn);
      CW.modalHandledAt = now;
    }
    return;
  }
  if (cls === "WARNING") {
    // Warning modal — might be "Continue" or "Cancel"
    const cont = findModalActionButton(modal, /continue|try again|next|proceed/i);
    const cancel = findModalActionButton(modal, /cancel|close|ok|got it/i);
    if (cont) {
      clickEl(cont);
      CW.modalHandledAt = now;
    } else if (cancel) {
      clickEl(cancel);
      CW.modalHandledAt = now;
    }
    return;
  }
  if (cls === "CONTINUE") {
    const btn = findModalActionButton(modal, /continue|try again|next|proceed|ok|close/i);
    if (btn) {
      clickEl(btn);
      CW.modalHandledAt = now;
    }
    return;
  }
  if (cls === "CONFLICT") {
    const btn = findModalActionButton(modal, /ok|close|cancel|continue/i);
    if (btn) {
      clickEl(btn);
      CW.modalHandledAt = now;
    }
    return;
  }
  // OTHER — try close button
  const closeBtn = findModalCloseButton(modal);
  if (closeBtn) {
    clickEl(closeBtn);
    CW.modalHandledAt = now;
  }
}

function findModalActionButton(modal, pattern) {
  const btns = modal.querySelectorAll("button, div[role='button'], span[role='button']");
  for (const b of btns) {
    if (!b.offsetParent) continue;
    const txt = (b.innerText || b.textContent || "").toLowerCase();
    if (pattern.test(txt)) return b;
  }
  // Also try by class
  const common = modal.querySelector("button[class*='button']") ||
                modal.querySelector("button[class*='primary']") ||
                modal.querySelector("button:nth-child(1)");
  if (common && isClickable(common)) return common;
  return null;
}
function findModalCloseButton(modal) {
  const x = modal.querySelector("button[class*='close']") ||
            modal.querySelector("button[aria-label*='close']") ||
            modal.querySelector("div[class*='close']") ||
            modal.querySelector("button:last-child");
  if (x && isClickable(x)) return x;
  return null;
}

/* ============================================================
   QR CODE DETECTION
   ============================================================ */
async function checkQrCode() {
  const qr = document.querySelector("canvas.qr-canvas, canvas[class*=qr], canvas[data-module*=qr]");
  if (!qr) return false;
  const r = qr.getBoundingClientRect();
  if (r.width > 10 && r.height > 10) {
    wabsLog("QR code detected");
    return true;
  }
  return false;
}

/* ============================================================
   WARNING / BAN DETECTION (page body)
   ============================================================ */
const BODY_WARNING_RE = /account restricted|your account has been|temporarily banned|action required|verify your|phone number banned|whatsapp has identified|automated|spam|too many messages/i;

function checkPageWarning() {
  if (CW.alreadyWarnedBody) return;
  const bodyText = document.body ? document.body.textContent || "" : "";
  if (BODY_WARNING_RE.test(bodyText)) {
    wabsLog("WARNING detected in page body");
    CW.alreadyWarnedBody = true;
    CW.cancelled = true;
    notifyTab({ type: "warning", msg: "Warning detected — send stopped" });
  }
}

/* ============================================================
   FIND MESSAGE INPUT
   ============================================================ */
function findMsgInput() {
  // WhatsApp uses a contenteditable div or textarea
  const sel = '[data-testid="conversation_edit_area"]' ||
              'div[contenteditable="true"]' ||
              'div[role="textbox"]' ||
              '#input' ||
              '._3uDSi' ||
              'textarea';
  const el = document.querySelector(sel);
  if (el && el.offsetParent !== null) return el;

  // fallback: search all contenteditable
  const all = document.querySelectorAll("div[contenteditable], textarea");
  for (const e of all) {
    if (e.offsetParent === null) continue;
    const r = e.getBoundingClientRect();
    if (r.width > 50 && r.height > 12) return e;
  }
  return null;
}

/* ============================================================
   STATUS OBJECT FOR GETSTATUS
   ============================================================ */
function getStatusObject() {
  const qr = checkQrCode();
  if (qr) return { status: "qr" };
  if (!isWhatsappReady()) return { status: "notab" };
  if (isChatOpen()) return { status: "ok" };
  if (isMainScreen()) return { status: "ok" };
  return { status: "notab" };
}

/* ============================================================
   NOTIFY TAB (send data back to popup)
   ============================================================ */
function notifyTab(data) {
  chrome.runtime.sendMessage(data, () => {
    if (chrome.runtime.lastError) {
      console.warn("[WABS] notify failed", chrome.runtime.lastError);
    }
  });
}

/* ============================================================
   UTILITY
   ============================================================ */
function validPhone(phone) {
  if (!phone) return false;
  const p = String(phone).replace(/[^\d+]/g, "");
  return /^\+?\d{8,15}$/.test(p);
}
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/* ============================================================
   INIT — run on every load
   ============================================================ */
(async function init() {
  wabsLog("content script init");
  // Start keepup loop (picks up pending op after reload)
  startKeepupLoop();

  // Listen for install/restore events
  chrome.runtime.onInstalled.addListener(() => {
    wabsLog("installed — clearing stale state");
    storageRemove([CW.STATUS, CW.PENDING]).catch(() => {});
  });

  // Handle storage changes from other scripts
  chrome.storage.onChanged.addListener((changes, _area) => {
    if (changes[CW.PENDING]) {
      wabsLog("pending op changed — reloading keepup");
      keepupLoop();
    }
    if (changes[CW.STATUS]) {
      // popup reads this; no action needed here
    }
  });

  wabsLog("content script ready");
})();
