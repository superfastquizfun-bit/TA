/* ============================================================
   WhatsApp Bulk Sender Pro — Content Script (v2.1)
   Injected into https://web.whatsapp.com/*

   Chat-opening strategy (in priority order):
   1. URL redirect: navigate to https://web.whatsapp.com/?phone=XXX&text=YYY
      → works WITHOUT needing the number saved as a WhatsApp contact
   2. "Open chat" button detector: if WhatsApp shows an intermediate
      "Open" banner, click it programmatically
   3. Sidebar search fallback: if URL method fails (e.g. user has to
      manually confirm), fall back to the sidebar search + click flow

   Fully offline — no data leaves your browser.
   ============================================================ */

(function () {
  'use strict';

  /* ────────────────────────────────────────────────────────
     WhatsApp Web DOM selectors
     Update these if WhatsApp Web changes its DOM.
     ──────────────────────────────────────────────────────── */
  const SEL = {
    // ── Chat opening via URL ─────────────────────────────
    // The "Open chat" / "Start chat" button that appears
    // when WhatsApp Web loads with ?phone= parameter and
    // the number is not yet a contact.
    openChatButton: () => {
      // Try: button with "Open" or "Start chat" text
      const buttons = document.querySelectorAll('button, div[role="button"], span[role="button"]');
      for (const btn of buttons) {
        const text = (btn.innerText || '').trim().toLowerCase();
        if (text.includes('open') || text.includes('start chat') ||
            text.includes('chat with') || text.includes('new chat')) {
          if (btn.offsetParent !== null) return btn;
        }
      }
      // Try by common class patterns
      return document.querySelector(
        'div[class*="action"] button,' +
        '[data-testid="chat-open-button"],' +
        '[data-testid="try-another-way"],' +
        '._3jG6Q button'
      ) || null;
    },

    // The intermediate "number not in contacts" banner
    openChatBanner: () =>
      document.querySelector('[class*="action"]') || null,

    // ── Search input (sidebar search box) ─────────────────
    searchInput: () =>
      document.querySelector('[contenteditable="true"][data-testid="search"]') ||
      document.querySelector('div[contenteditable="true"] ._2EZ_l'),

    // ── Message input in chat footer ──────────────────────
    msgInput: () =>
      document.querySelector('div[contenteditable="true"][data-tab="10"]') ||
      document.querySelector('div[contenteditable="true"] .inputarea') ||
      document.querySelector('[contenteditable="true"]._2S1YI'),

    // ── Send button in footer ─────────────────────────────
    sendButton: () =>
      document.querySelector('span[data-testid="send"]') ||
      document.querySelector('.FooterButtons ._2lqcY'),

    // ── Attach / plus button in footer ────────────────────
    attachButton: () =>
      document.querySelector('span[data-testid="attach"]') ||
      document.querySelector('[data-testid="attach-menu-button"]'),

    // ── Media (image) option in attach menu ───────────────
    mediaOption: () =>
      document.querySelector('div[data-testid="media"]') ||
      document.querySelector('[data-testid="media-attach-button"]'),

    // ── Hidden file upload input ──────────────────────────
    fileInput: () =>
      document.querySelector('input[type="file"][accept*="image"]') ||
      document.querySelector('input[type="file"]'),

    // ── Attach preview area ───────────────────────────────
    attachPreview: () =>
      document.querySelector('[data-testid="attach-preview"]') ||
      document.querySelector('.WV6FTt'),

    // ── Sidebar ───────────────────────────────────────────
    sidebar: () => document.querySelector('[data-testid="sidebar"]'),
  };

  /* ────────────────────────────────────────────────────────
     State
     ──────────────────────────────────────────────────────── */
  let state         = null;
  let currentIndex  = 0;
  let successCount  = 0;
  let failedCount   = 0;
  let skippedCount  = 0;
  let logEntries    = [];
  let cancelled     = false;

  /* ────────────────────────────────────────────────────────
     Utilities
     ──────────────────────────────────────────────────────── */
  function waitFor(fn, intervalMs, timeoutMs) {
    intervalMs = intervalMs || 150;
    timeoutMs  = timeoutMs  || 15000;
    return new Promise((resolve, reject) => {
      const start = Date.now();
      const id = setInterval(() => {
        if (fn()) { clearInterval(id); resolve(true); return; }
        if (Date.now() - start > timeoutMs) {
          clearInterval(id);
          reject(new Error('waitFor timed out after ' + timeoutMs + 'ms'));
        }
      }, intervalMs);
    });
  }

  function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

  function isCancelled() { return cancelled || state?.cancelled; }

  /* ────────────────────────────────────────────────────────
     Cancel via chrome.storage (works even if popup closed)
     ──────────────────────────────────────────────────────── */
  function initCancelListener() {
    chrome.storage.onChanged.addListener((changes) => {
      if (changes.wbs_cancel) cancelled = true;
    });
    chrome.storage.local.get('wbs_cancel', (d) => { if (d.wbs_cancel) cancelled = true; });
  }

  /* ────────────────────────────────────────────────────────
     Report progress back to popup
     ──────────────────────────────────────────────────────── */
  function reportProgress(current, total, done, status, ok, err, skip, contact, log) {
    if (!state) return;
    try {
      chrome.runtime.sendMessage({
        type:          'wbs_progress',
        current, total, done,
        status:        status || '',
        successCount:  ok,
        failedCount:   err,
        skippedCount:  skip,
        contact:       contact || null,
        log:           log || [],
      }).catch(() => {});
    } catch (e) { /* ignore */ }
  }

  /* ────────────────────────────────────────────────────────
     URL-encode a message for the ?text= parameter
     WhatsApp Web accepts URL-encoded text in the redirect.
     ──────────────────────────────────────────────────────── */
  function encodeMessageForUrl(msg) {
    return encodeURIComponent(msg)
      .replace(/%20/g, '+')   // WhatsApp Web prefers + for spaces
      .replace(/%21/g, '!')   // keep ! unencoded where possible
      .replace(/%27/g, "'")
      .replace(/%28/g, '(')
      .replace(/%29/g, ')');
  }

  /* ────────────────────────────────────────────────────────
     Normalize phone for URL: strip +, spaces, dashes.
     WhatsApp Web ?phone= param wants plain digits (no +).
     ──────────────────────────────────────────────────────── */
  function phoneForUrl(raw) {
    return String(raw || '')
      .replace(/[^+0-9]/g, '')
      .replace(/^\+/, '');
  }

  /* ────────────────────────────────────────────────────────
     Open chat via URL redirect.

     Navigates WhatsApp Web to:
       https://web.whatsapp.com/?phone=919876543210&text=hello

     WhatsApp Web will:
       - If the number is a known contact → opens chat directly
       - If not → shows "Open chat" button → user (or our script)
         clicks it → chat opens

     Returns true if chat was successfully opened, false otherwise.
     ──────────────────────────────────────────────────────── */
  function openChatViaUrl(phone, preFilledMessage) {
    return new Promise(async (resolve) => {
      if (isCancelled()) { resolve(false); return; }

      const phoneDigits = phoneForUrl(phone);
      if (!phoneDigits || phoneDigits.length < 7) {
        resolve(false);
        return;
      }

      const textParam = preFilledMessage
        ? '&text=' + encodeMessageForUrl(preFilledMessage)
        : '';

      const url = 'https://web.whatsapp.com/?phone=' + phoneDigits + textParam;

      reportProgress(
        0, state ? state.contacts.length : 1, false,
        '→  Opening chat via URL for ' + phone + '…',
        0, 0, 0, { phone, name: '' }, []
      );

      // Step 1: Navigate WhatsApp Web to the URL
      // Use replace() to avoid polluting browser history
      try {
        window.location.replace(url);
      } catch (e) {
        // If replace fails (sandboxed), try assignment
        try { window.location.href = url; } catch (e2) {
          resolve(false); return;
        }
      }

      // Step 2: Wait for the page to navigate and settle
      // WhatsApp Web is an SPA — the content script stays injected.
      // We wait for either:
      //   a) Chat already open (msg input visible)
      //   b) "Open chat" button appears (to click)
      const settled = await waitForChatOrOpenButton(12000);
      if (isCancelled()) { resolve(false); return; }

      if (settled === 'chat_open') {
        resolve(true);
        return;
      }

      if (settled === 'open_button') {
        // Step 3: Click the "Open chat" button
        const clicked = await clickOpenChatButton();
        if (isCancelled()) { resolve(false); return; }

        if (clicked) {
          // Step 4: Wait for chat to open after clicking
          const chatOpened = await waitForChatOpen(10000);
          resolve(chatOpened);
          return;
        }
      }

      // Neither chat open nor button found within timeout
      // Try one more check after a longer wait
      await sleep(2000);
      if (isCancelled()) { resolve(false); return; }

      const chatInput = SEL.msgInput();
      if (chatInput && chatInput.offsetParent !== null) {
        resolve(true);
        return;
      }

      const openBtn = SEL.openChatButton();
      if (openBtn && openBtn.offsetParent !== null) {
        const clicked = await clickOpenChatButton();
        if (clicked) {
          const chatOpened = await waitForChatOpen(8000);
          resolve(chatOpened);
          return;
        }
      }

      // Still nothing — fall back to search
      resolve(false);
    });
  }

  /* ────────────────────────────────────────────────────────
     Wait for either chat to open OR "Open chat" button to appear.
     Returns: 'chat_open' | 'open_button' | rejects on timeout
     ──────────────────────────────────────────────────────── */
  function waitForChatOrOpenButton(timeoutMs) {
    timeoutMs = timeoutMs || 12000;
    return new Promise((resolve, reject) => {
      const start = Date.now();

      // If chat is already open (erroneously), resolve immediately
      const check = setInterval(() => {
        if (isCancelled()) {
          clearInterval(check);
          reject(new Error('cancelled'));
          return;
        }

        // Check: chat open?
        const msgInput = SEL.msgInput();
        if (msgInput && msgInput.offsetParent !== null &&
            // Make sure we're actually in a chat (not just the input existing)
            document.querySelector('[data-testid="chat-panel"]') ||
            document.querySelector('[class*="chat"]')) {
          // Double-check by looking for a chat header
          const chatHeader = document.querySelector('[class*="chat"] h1') ||
                              document.querySelector('[data-testid="chat-header"]') ||
                              document.querySelector('header[class*="chat"]');
          if (chatHeader || document.querySelector('[class*="footer"]')) {
            clearInterval(check);
            resolve('chat_open');
            return;
          }
        }

        // Check: "Open chat" button visible?
        const openBtn = SEL.openChatButton();
        if (openBtn && openBtn.offsetParent !== null) {
          // Verify it's relevant (contains open/start text)
          const text = (openBtn.innerText || '').trim().toLowerCase();
          if (text.length > 0) {
            clearInterval(check);
            resolve('open_button');
            return;
          }
        }

        // Timeout
        if (Date.now() - start > timeoutMs) {
          clearInterval(check);
          reject(new Error('Timeout waiting for chat or open button'));
        }
      }, 250);
    });
  }

  /* ────────────────────────────────────────────────────────
     Click the "Open chat" / "Start chat" button.
     Tries multiple strategies to ensure the click registers.
     ──────────────────────────────────────────────────────── */
  function clickOpenChatButton() {
    return new Promise(async (resolve) => {
      const btn = SEL.openChatButton();
      if (!btn) { resolve(false); return; }

      // Try 1: regular click
      try {
        btn.click();
        await sleep(300);
        if (isCancelled()) { resolve(false); return; }
        resolve(true);
        return;
      } catch (e) { /* fall through */ }

      // Try 2: dispatch click event
      try {
        btn.dispatchEvent(new MouseEvent('click', {
          bubbles: true, cancelable: true, view: window,
        }));
        await sleep(400);
        if (isCancelled()) { resolve(false); return; }
        resolve(true);
        return;
      } catch (e) { /* fall through */ }

      // Try 3: dispatch mousedown + mouseup + click sequence
      try {
        const rect = btn.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;

        const mouseDown = new MouseEvent('mousedown', {
          bubbles: true, cancelable: true, view: window,
          clientX: cx, clientY: cy,
        });
        const mouseUp = new MouseEvent('mouseup', {
          bubbles: true, cancelable: true, view: window,
          clientX: cx, clientY: cy,
        });
        const clickEv = new MouseEvent('click', {
          bubbles: true, cancelable: true, view: window,
          clientX: cx, clientY: cy,
        });

        btn.dispatchEvent(mouseDown);
        await sleep(50);
        btn.dispatchEvent(mouseUp);
        await sleep(50);
        btn.dispatchEvent(clickEv);
        await sleep(500);

        if (isCancelled()) { resolve(false); return; }
        resolve(true);
        return;
      } catch (e) {
        resolve(false);
      }
    });
  }

  /* ────────────────────────────────────────────────────────
     Wait for chat panel to be open (message input visible).
     ──────────────────────────────────────────────────────── */
  function waitForChatOpen(timeoutMs) {
    timeoutMs = timeoutMs || 10000;
    return new Promise((resolve) => {
      const start = Date.now();
      const poll = setInterval(() => {
        if (isCancelled()) { clearInterval(poll); resolve(false); return; }

        const input = SEL.msgInput();
        if (input && input.offsetParent !== null) {
          // Additional check: is there a chat header?
          const hasChatHeader = !!(document.querySelector('[data-testid="chat-panel"]') ||
                                     document.querySelector('[class*="chat"]') ||
                                     document.querySelector('header[class*="chat"]'));
          clearInterval(poll);
          resolve(true);
          return;
        }

        // If search input is no longer visible, chat may be open
        const search = SEL.searchInput();
        if (!search || search.offsetParent === null) {
          const inp2 = SEL.msgInput();
          if (inp2 && inp2.offsetParent !== null) {
            clearInterval(poll);
            resolve(true);
            return;
          }
        }

        if (Date.now() - start > timeoutMs) {
          clearInterval(poll);
          resolve(false);
        }
      }, 300);
    });
  }

  /* ────────────────────────────────────────────────────────
     ── SIDEBAR SEARCH FALLBACK ─────────────────────────────
     Used when URL method fails.
     Searches the sidebar for the phone number and opens the chat.
     ──────────────────────────────────────────────────────── */
  function openSearchBox() {
    return new Promise((resolve, reject) => {
      const timeout = Date.now() + 10000;
      const poll = setInterval(() => {
        if (isCancelled()) { clearInterval(poll); resolve(false); return; }

        let input = SEL.searchInput();
        if (input && input.offsetParent !== null) {
          clearInterval(poll);
          input.focus();
          const sel = window.getSelection();
          const range = document.createRange();
          range.selectNodeContents(input);
          range.collapse(true);
          sel.removeAllRanges();
          sel.addRange(range);
          resolve(input);
          return;
        }

        // Try clicking the search icon
        const searchIcon = document.querySelector('[data-testid="search"] + div button');
        if (searchIcon && !input) {
          try { searchIcon.click(); } catch (e) {}
        }

        // Try the sidebar search placeholder
        const sidebarSearch = document.querySelector('[data-testid="sidebar"] ._3jG6Q');
        if (sidebarSearch) {
          try { sidebarSearch.click(); } catch (e) {}
        }

        if (Date.now() > timeout) {
          clearInterval(poll);
          reject(new Error('Could not open search box'));
        }
      }, 200);
    });
  }

  function searchContact(phone) {
    return new Promise(async (resolve) => {
      if (isCancelled()) { resolve(false); return; }

      try {
        const input = await openSearchBox();
        if (!input || isCancelled()) { resolve(false); return; }

        // Clear and type
        input.focus();
        const sel = window.getSelection();
        const range = document.createRange();
        range.selectNodeContents(input);
        range.collapse(false);
        sel.removeAllRanges();
        sel.addRange(range);

        try { document.execCommand('selectAll', false, null); } catch (e) {}
        try { document.execCommand('delete', false, null); } catch (e) {}

        const chars = String(phone).split('');
        let idx = 0;
        const typeChars = () => {
          if (isCancelled() || idx >= chars.length) return;
          try {
            document.execCommand('insertText', false, chars[idx]);
            idx++;
            setTimeout(typeChars, 8 + Math.random() * 12);
          } catch (e) {
            input.textContent = phone;
            idx = chars.length;
          }
        };
        typeChars();

        await new Promise(r => {
          const check = setInterval(() => {
            if (idx >= chars.length || isCancelled()) {
              clearInterval(check); r();
            }
          }, 25);
        });

        if (isCancelled()) { resolve(false); return; }

        await sleep(400);

        // Press Enter
        const ev = new KeyboardEvent('keydown', {
          key: 'Enter', code: 'Enter', keyCode: 13, which: 13,
          bubbles: true, cancelable: true,
        });
        input.dispatchEvent(ev);
        await sleep(300);

        // Click first result if available
        const firstResult = document.querySelector(
          '[data-testid="search"] + div div[role="option"]',
          '[data-testid="search"] + div div[role="listbox"] div[role="option"]'
        );
        if (firstResult && !isCancelled()) {
          try { firstResult.click(); } catch (e) {}
          await sleep(400);
        }

        const chatOpen = await waitForChatOpen(10000);
        resolve(chatOpen);
      } catch (e) {
        resolve(false);
      }
    });
  }

  /* ────────────────────────────────────────────────────────
     Type into a contenteditable element (execCommand-based)
     ──────────────────────────────────────────────────────── */
  function typeText(el, text) {
    if (!el || isCancelled()) return Promise.resolve(false);

    return new Promise((resolve) => {
      el.focus();
      const sel = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(el);
      range.collapse(false);
      sel.removeAllRanges();
      sel.addRange(range);

      try { document.execCommand('selectAll', false, null); } catch (e) {}
      try { document.execCommand('delete', false, null); } catch (e) {}

      const chars = String(text).split('');
      let idx = 0;

      const typeNext = () => {
        if (isCancelled() || idx >= chars.length) {
          resolve(idx >= chars.length);
          return;
        }
        try {
          document.execCommand('insertText', false, chars[idx]);
          idx++;
          setTimeout(typeNext, 5 + Math.random() * 12);
        } catch (e) {
          el.textContent = text;
          resolve(true);
        }
      };
      typeNext();
    });
  }

  /* ────────────────────────────────────────────────────────
     Safe click helper
     ──────────────────────────────────────────────────────── */
  function safeClick(el) {
    return new Promise((resolve) => {
      if (!el) { resolve(false); return; }
      try {
        el.click();
        resolve(true);
      } catch (e) {
        try {
          el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
          resolve(true);
        } catch (e2) { resolve(false); }
      }
    });
  }

  /* ────────────────────────────────────────────────────────
     Send text message in an open chat
     ──────────────────────────────────────────────────────── */
  function sendTextMessage(message) {
    return new Promise(async (resolve) => {
      if (isCancelled()) { resolve(false); return; }

      const input = SEL.msgInput();
      if (!input) { resolve(false); return; }

      await sleep(300 + Math.random() * 300);
      if (isCancelled()) { resolve(false); return; }

      const typed = await typeText(input, message);
      if (!typed || isCancelled()) { resolve(false); return; }

      await sleep(250 + Math.random() * 300);
      if (isCancelled()) { resolve(false); return; }

      const btn = SEL.sendButton();
      const clicked = await safeClick(btn);
      if (clicked) await sleep(200);
      resolve(clicked);
    });
  }

  /* ────────────────────────────────────────────────────────
     Attach image + send message
     ──────────────────────────────────────────────────────── */
  function attachAndSendImage(imageDataUrl, message) {
    return new Promise(async (resolve) => {
      if (isCancelled()) { resolve(false); return; }
      if (!imageDataUrl) {
        resolve(await sendTextMessage(message));
        return;
      }

      try {
        // Close emoji panel if open
        const emojiPanel = document.querySelector('[data-testid="emoji-panel"]');
        if (emojiPanel) { try { emojiPanel.style.display = 'none'; } catch (e) {} }

        // Step 1: Click attach button
        const attachBtn = SEL.attachButton();
        if (!attachBtn) {
          resolve(await sendTextMessage(message));
          return;
        }
        await safeClick(attachBtn);
        await sleep(400);
        if (isCancelled()) { resolve(false); return; }

        // Step 2: Open media submenu
        const mediaOpt = SEL.mediaOption();
        if (mediaOpt) {
          await safeClick(mediaOpt);
          await sleep(500);
        } else {
          const galleryOpt = document.querySelector(
            'div[data-testid="menu-item"] div div span:contains("Gallery")'
          );
          if (galleryOpt) { await safeClick(galleryOpt); await sleep(500); }
        }
        if (isCancelled()) { resolve(false); return; }

        // Step 3: Set file on hidden input
        const fileInput = SEL.fileInput();
        if (fileInput) {
          const blob = dataURLToBlob(imageDataUrl);
          const ext = imageDataUrl.match(/data:image\/(\w+)/)?.[1] || 'png';
          const file = new File([blob], 'image.' + ext, { type: blob.type });

          try {
            const dt = new DataTransfer();
            dt.items.add(file);
            fileInput.files = dt.files;
          } catch (e1) {
            try {
              const dt = new DataTransfer();
              dt.items.add(file);
              fileInput.files = dt.files;
            } catch (e2) {
              fileInput.value = imageDataUrl;
            }
          }

          fileInput.dispatchEvent(new Event('change', { bubbles: true }));
          fileInput.dispatchEvent(new Event('input', { bubbles: true }));
        }

        // Step 4: Wait for upload preview
        let previewReady = false;
        const previewCheck = setInterval(() => {
          const p = SEL.attachPreview();
          if (p && p.offsetParent !== null) {
            previewReady = true;
            clearInterval(previewCheck);
          }
        }, 300);
        const previewTimeout = setTimeout(() => clearInterval(previewCheck), 15000);

        try { await waitFor(() => previewReady, 400, 15000); } catch (e) {}
        clearTimeout(previewTimeout);

        if (isCancelled()) { resolve(false); return; }

        // Step 5: Type message
        const input = SEL.msgInput();
        if (input) {
          const typed = await typeText(input, message);
          if (!typed || isCancelled()) { resolve(false); return; }
        }

        // Step 6: Send
        await sleep(400 + Math.random() * 300);
        if (isCancelled()) { resolve(false); return; }

        const btn = SEL.sendButton();
        const clicked = await safeClick(btn);
        await sleep(300);
        resolve(clicked);
      } catch (e) {
        console.warn('[WBS] attachAndSendImage error, falling back:', e);
        resolve(await sendTextMessage(message));
      }
    });
  }

  /* ────────────────────────────────────────────────────────
     Data URL → Blob helper
     ──────────────────────────────────────────────────────── */
  function dataURLToBlob(dataUrl) {
    const parts = dataUrl.split(',');
    if (parts.length < 2) return new Blob();
    const mime = parts[0].match(/:(.*?);/)?.[1] || 'image/png';
    const bytes = atob(parts[1]);
    const ab = new ArrayBuffer(bytes.length);
    const ia = new Uint8Array(ab);
    for (let i = 0; i < bytes.length; i++) ia[i] = bytes.charCodeAt(i);
    return new Blob([ab], { type: mime });
  }

  /* ────────────────────────────────────────────────────────
     Resolve template variables for a contact
     ──────────────────────────────────────────────────────── */
  function resolveForContact(template, contact) {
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

  /* ────────────────────────────────────────────────────────
     ── MAIN SEND LOOP ──────────────────────────────────────
     Strategy per contact:
       1. Try URL method: window.location = ?phone=XXX&text=YYY
       2. If "Open chat" button appears → click it
       3. If chat opens → send message
       4. If URL method fails → fall back to sidebar search
     ──────────────────────────────────────────────────────── */
  async function sendLoop() {
    if (!state) return;

    const { contacts, template, vars, mediaBase64, delayMs } = state;
    const total = contacts.length;

    reportProgress(0, total, false, 'Starting…', 0, 0, 0, null, []);

    for (let i = 0; i < total; i++) {
      if (isCancelled()) {
        reportProgress(i, total, false,
          '⛔  Sending cancelled.', successCount, failedCount, skippedCount, null, logEntries);
        return;
      }

      const contact = contacts[i];
      currentIndex = i + 1;

      const hasCustom = contact.custom && contact.custom.trim().length > 0;
      const msg = hasCustom ? contact.custom.trim() : resolveForContact(template, contact, vars);

      reportProgress(i + 1, total, false,
        `→  Contact ${i+1}/${total}: ${contact.phone}${contact.name ? ' (' + contact.name + ')' : ''}…`,
        successCount, failedCount, skippedCount,
        { phone: contact.phone, name: contact.name || '' }, logEntries);

      // ── Step A: Open chat (URL method first, search fallback) ──
      const urlMethodUsed = await openChatViaUrl(contact.phone, msg);

      let chatOpen = urlMethodUsed;

      // ── Fallback: if URL method didn't work, use sidebar search ──
      if (!chatOpen && !isCancelled()) {
        reportProgress(i + 1, total, false,
          `↓  URL method failed for ${contact.phone}, trying sidebar search…`,
          successCount, failedCount, skippedCount, null, logEntries);

        const searchOk = await searchContact(contact.phone);
        chatOpen = searchOk;
      }

      if (!chatOpen || isCancelled()) {
        if (!isCancelled()) {
          failedCount++;
          logEntries.push({
            phone:   contact.phone,
            name:    contact.name || '',
            message: msg.length > 60 ? msg.slice(0, 60) + '…' : msg,
            status:  'failed',
            reason:  urlMethodUsed ? 'Open chat button not clickable' : 'Chat not found or could not open',
          });
          reportProgress(i + 1, total, false,
            '✗  Could not open chat for ' + contact.phone,
            successCount, failedCount, skippedCount, null, logEntries);
        }
        continue;
      }

      if (isCancelled()) continue;

      // ── Step B: Send message ──────────────────────────────
      reportProgress(i + 1, total, false,
        '✓  Sending to ' + contact.phone,
        successCount, failedCount, skippedCount, null, logEntries);

      // Re-resolve message in case URL param needs separate handling
      const sendMsg = hasCustom ? contact.custom.trim() : resolveForContact(template, contact, vars);

      const sendOk = await attachAndSendImage(mediaBase64, sendMsg);

      // ── Step C: Delay with jitter ──────────────────────────
      if (!isCancelled()) {
        const jitter = Math.round(delayMs * (0.8 + Math.random() * 0.4));
        await sleep(jitter);
      }

      if (sendOk && !isCancelled()) {
        successCount++;
        logEntries.push({
          phone:   contact.phone,
          name:    contact.name || '',
          message: sendMsg.length > 80 ? sendMsg.slice(0, 80) + '…' : sendMsg,
          status:  'sent',
          reason:  hasCustom ? 'custom override' : 'template',
        });
        reportProgress(i + 1, total, false,
          '✓  Sent to ' + contact.phone,
          successCount, failedCount, skippedCount, null, logEntries);
      } else if (!isCancelled()) {
        failedCount++;
        logEntries.push({
          phone:   contact.phone,
          name:    contact.name || '',
          message: sendMsg.length > 60 ? sendMsg.slice(0, 60) + '…' : sendMsg,
          status:  'failed',
          reason:  'Send failed or chat closed',
        });
        reportProgress(i + 1, total, false,
          '✗  Failed for ' + contact.phone,
          successCount, failedCount, skippedCount, null, logEntries);
      }
    }

    // ── Done ─────────────────────────────────────────────────
    cancelled = false;
    reportProgress(
      successCount, total, true,
      successCount === total
        ? '✅  All messages sent!'
        : `✅  Finished — ${successCount} sent, ${failedCount} failed, ${skippedCount} skipped`,
      successCount, failedCount, skippedCount, null, logEntries
    );
    state = null;
  }

  /* ────────────────────────────────────────────────────────
     Handle start message from popup
     ──────────────────────────────────────────────────────── */
  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (!msg || msg.type !== 'wbs_start') return;

    const { contacts, template, vars, mediaBase64, delayMs } = msg;

    if (!contacts || contacts.length === 0) {
      sendResponse({ type: 'wbs_error', error: 'No contacts provided.' });
      return;
    }
    if (!template || template.trim().length === 0) {
      sendResponse({ type: 'wbs_error', error: 'No message template provided.' });
      return;
    }

    initCancelListener();

    state = {
      contacts, template, vars,
      mediaBase64: mediaBase64 || null,
      delayMs:     delayMs || 3000,
      cancelled:   false,
    };

    sendResponse({ type: 'wbs_ok' });

    // Brief delay for popup to update UI
    setTimeout(() => { sendLoop(); }, 400);
  });

})();
