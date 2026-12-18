/* ============================================================
   WhatsApp Bulk Sender Pro — Content Script (v2.2)
   Injected into https://web.whatsapp.com/*

   Fixed: v2.1 had a critical bug — window.location.replace()
   destroys the content script context, so the Promise from
   openChatViaUrl() hangs forever and the new script instance
   doesn't know a send operation is pending.

   v2.2 fixes this with chrome.storage-based state transfer:
   - Before URL navigation, save full pending op to storage
   - After page reload, new script instance detects it and resumes
   - Sidebar search fallback properly resets WhatsApp Web state

   ============================================================ */

(function () {
  'use strict';

  // ─── Logging ────────────────────────────────────────────
  const LOG = (...args) => console.log('[WBS]', ...args);
  const LOGW = (...args) => console.warn('[WBS]', ...args);
  const LOGE = (...args) => console.error('[WBS]', ...args);

  // ─── Storage keys ───────────────────────────────────────
  const STORE = {
    pendingOp:  'wbs_pending_op',   // pending send operation (for URL nav recovery)
    cancel:     'wbs_cancel',
    media:      'wbs_media',
  };

  // ─── WhatsApp Web DOM selectors ─────────────────────────
  const SEL = {
    // "Open chat" / "Start chat" button (intermediate screen)
    // Appears when WhatsApp Web loads with ?phone= and number
    // is not a saved contact.
    openChatButton: () => {
      // Strategy 1: buttons with relevant text
      const candidates = document.querySelectorAll(
        'button, [role="button"], div[role="button"], ' +
        'span[role="button"], a[role="button"]'
      );
      for (const el of candidates) {
        if (!el.offsetParent) continue;
        const txt = (el.innerText || '').trim().toLowerCase();
        if (txt.length === 0) continue;
        if (txt.includes('open') ||
            txt.includes('start chat') ||
            txt.includes('chat with') ||
            txt.includes('new chat') ||
            txt.includes('message')) {
          // Exclude buttons that are clearly NOT the open button
          // (e.g. "Cancel", "Skip", logo buttons)
          if (txt.includes('cancel') || txt.includes('skip') ||
              txt.includes('later') || txt.includes('not now')) continue;
          LOG('Found open-chat button by text:', txt);
          return el;
        }
      }

      // Strategy 2: CSS selectors for known button patterns
      const selectors = [
        'div[class*="action"] button',
        'div[class*="action"] div[role="button"]',
        '[data-testid="chat-open-button"]',
        '[data-testid="try-another-way"]',
        '[data-testid="action-button"]',
        '[data-testid="confirm-chat-open"]',
        '._3jG6Q button',
        '._2lQ5Y button',
        'div[class*="two"] button',   // two-button confirmation UI
        'div[class*="footer"] button', // fallback in footer area
      ];
      for (const sel of selectors) {
        const el = document.querySelector(sel);
        if (el && el.offsetParent) {
          LOG('Found open-chat button by selector:', sel);
          return el;
        }
      }

      return null;
    },

    // Banner / overlay that appears with the open button
    openChatOverlay: () =>
      document.querySelector('[class*="action"]') ||
      document.querySelector('[class*="confirm"]') ||
      document.querySelector('[class*="overlay"]'),

    // Sidebar search input
    searchInput: () =>
      document.querySelector('[contenteditable="true"][data-testid="search"]') ||
      document.querySelector('div[contenteditable="true"] ._2EZ_l') ||
      document.querySelector('input[placeholder*="Search"]') ||
      document.querySelector('div[contenteditable="true"][data-testid="chat-search"]'),

    // Message input in chat footer
    msgInput: () =>
      document.querySelector('div[contenteditable="true"][data-tab="10"]') ||
      document.querySelector('div[contenteditable="true"] .inputarea') ||
      document.querySelector('[contenteditable="true"]._2S1YI') ||
      document.querySelector('div[contenteditable="true"][data-testid="message-input"]'),

    // Send button
    sendButton: () =>
      document.querySelector('span[data-testid="send"]') ||
      document.querySelector('.FooterButtons ._2lqcY') ||
      document.querySelector('[data-testid="send-button"]') ||
      document.querySelector('button[data-testid="send"]'),

    // Attach button
    attachButton: () =>
      document.querySelector('span[data-testid="attach"]') ||
      document.querySelector('[data-testid="attach-menu-button"]') ||
      document.querySelector('button[data-testid="attach"]'),

    // Media/gallery option in attach menu
    mediaOption: () =>
      document.querySelector('div[data-testid="media"]') ||
      document.querySelector('[data-testid="media-attach-button"]') ||
      document.querySelector('div[data-testid="menu-item"] div div span:contains("Gallery")'),

    // Hidden file input
    fileInput: () =>
      document.querySelector('input[type="file"][accept*="image"]') ||
      document.querySelector('input[type="file"]'),

    // Attach preview (uploaded image shows here)
    attachPreview: () =>
      document.querySelector('[data-testid="attach-preview"]') ||
      document.querySelector('.WV6FTt') ||
      document.querySelector('[class*="preview"]'),

    // Sidebar container
    sidebar: () => document.querySelector('[data-testid="sidebar"]'),

    // Chat panel (to confirm we're in a chat)
    chatPanel: () =>
      document.querySelector('[data-testid="chat-panel"]') ||
      document.querySelector('[class*="chat-panel"]') ||
      document.querySelector('[class*="chat"]'),

    // Footer (present when chat is open)
    footer: () => document.querySelector('[data-testid="footer"]') ||
                   document.querySelector('.footer') ||
                   document.querySelector('[class*="footer"]'),
  };

  // ─── State ─────────────────────────────────────────────
  let state         = null;
  let currentIndex  = 0;
  let successCount  = 0;
  let failedCount   = 0;
  let skippedCount  = 0;
  let logEntries    = [];
  let cancelled     = false;

  // Flag: set true after we've already tried the URL method
  // for the first contact. Prevents retrying URL method on resume.
  let urlMethodTried = false;

  // ─── Utilities ─────────────────────────────────────────
  function waitFor(fn, intervalMs, timeoutMs) {
    intervalMs = intervalMs || 150;
    timeoutMs  = timeoutMs  || 15000;
    return new Promise((resolve, reject) => {
      const start = Date.now();
      const id = setInterval(() => {
        if (fn()) { clearInterval(id); resolve(true); return; }
        if (isCancelled()) { clearInterval(id); reject(new Error('cancelled')); return; }
        if (Date.now() - start > timeoutMs) {
          clearInterval(id);
          reject(new Error('waitFor timed out after ' + timeoutMs + 'ms'));
        }
      }, intervalMs);
    });
  }

  function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
  function rand(min, max) { return min + Math.random() * (max - min); }

  function isCancelled() { return cancelled || state?.cancelled; }

  function phoneForUrl(raw) {
    return String(raw || '').replace(/[^+0-9]/g, '').replace(/^\+/, '');
  }

  function encodeMsg(msg) {
    return encodeURIComponent(msg).replace(/%20/g, '+');
  }

  // ─── Cancel handling ───────────────────────────────────
  function initCancelListener() {
    chrome.storage.onChanged.addListener((changes) => {
      if (changes[STORE.cancel]) cancelled = true;
    });
    chrome.storage.local.get(STORE.cancel, (d) => {
      if (d[STORE.cancel]) cancelled = true;
    });
  }

  // ─── Progress reporting ────────────────────────────────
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

  // ────────────────────────────────────────────────────────
  // chrome.storage-based pending operation state
  // Used to transfer state across the page reload caused by
  // window.location.replace() in openChatViaUrl().
  //
  // Flow:
  //   1. Old script: save pendingOp to storage → window.location.replace()
  //   2. Page reloads → new script injected
  //   3. New script: check storage for pendingOp on init
  //   4. If found → resume send loop from saved currentIndex
  // ────────────────────────────────────────────────────────

  function savePendingOp(data) {
    chrome.storage.local.set({ [STORE.pendingOp]: data }).catch((e) => {
      LOGE('Failed to save pending op:', e);
    });
  }

  function clearPendingOp() {
    chrome.storage.local.remove(STORE.pendingOp).catch(() => {});
  }

  function getPendingOp() {
    return new Promise((resolve) => {
      chrome.storage.local.get(STORE.pendingOp, (d) => {
        resolve(d[STORE.pendingOp] || null);
      });
    });
  }

  // ────────────────────────────────────────────────────────
  // Detect if we're in the main screen (not a chat)
  // ────────────────────────────────────────────────────────
  function isMainScreen() {
    // In main screen: sidebar is visible, no chat panel, no footer
    const sidebar = SEL.sidebar();
    const chatPanel = SEL.chatPanel();
    const footer = SEL.footer();

    const hasSidebar = sidebar && sidebar.offsetParent !== null;
    const hasChatPanel = chatPanel && chatPanel.offsetParent !== null;
    const hasFooter = footer && footer.offsetParent !== null;

    // Main screen has sidebar and NO chat panel/footer
    if (hasSidebar && !hasChatPanel && !hasFooter) return true;

    // If chat panel and footer are visible, we're in a chat
    if (hasChatPanel || hasFooter) return false;

    // Ambiguous — check for search input (present in main screen)
    const search = SEL.searchInput();
    if (search && search.offsetParent !== null) return true;

    return false;
  }

  // ────────────────────────────────────────────────────────
  // Wait until we're on the main screen (after history.back())
  // ────────────────────────────────────────────────────────
  function waitForMainScreen(timeoutMs) {
    timeoutMs = timeoutMs || 10000;
    return new Promise((resolve) => {
      const start = Date.now();
      const poll = setInterval(() => {
        if (isCancelled()) { clearInterval(poll); resolve(false); return; }
        if (isMainScreen()) {
          clearInterval(poll);
          LOG('Back to main screen');
          resolve(true);
          return;
        }
        if (Date.now() - start > timeoutMs) {
          clearInterval(poll);
          LOG('waitForMainScreen timed out');
          resolve(false);
        }
      }, 300);
    });
  }

  // ────────────────────────────────────────────────────────
  // URL-based chat opening
  //
  // Navigates WhatsApp Web to:
  //   https://web.whatsapp.com/?phone=919876543210&text=Hello%20there
  //
  // WhatsApp Web processes the ?phone= param on page load:
  //   - Saved contact  → opens chat directly
  //   - Not saved      → shows "Open chat" button
  //
  // CRITICAL: window.location.replace() destroys this script.
  // We save the pending operation to chrome.storage BEFORE
  // navigating, so the new script instance (after reload) can
  // pick up where we left off.
  // ────────────────────────────────────────────────────────
  function openChatViaUrl(phone, preFilledMessage) {
    return new Promise((resolve) => {
      if (isCancelled()) { resolve(false); return; }

      const phoneDigits = phoneForUrl(phone);
      if (!phoneDigits || phoneDigits.length < 7) {
        LOGE('Invalid phone for URL:', phone);
        resolve(false);
        return;
      }

      const textParam = preFilledMessage
        ? '&text=' + encodeMsg(preFilledMessage)
        : '';

      const url = 'https://web.whatsapp.com/?phone=' + phoneDigits + textParam;

      LOG('Navigating to URL:', url);

      // Report initial status
      reportProgress(
        0, state ? state.contacts.length : 1, false,
        '→  Opening chat via URL for ' + phone + '…',
        0, 0, 0, { phone, name: '' }, []
      );

      // ── Save pending operation to storage ─────────────
      // This is picked up by the new script instance after reload
      const pendingOp = {
        type:        'url_op',
        phone:       phone,
        message:     preFilledMessage || '',
        index:       state ? state.currentIndex : 0,
        total:       state ? state.contacts.length : 1,
        successCount: state ? state.successCount : 0,
        failedCount:  state ? state.failedCount : 0,
        skippedCount: state ? state.skippedCount : 0,
        logEntries:   (state ? state.logEntries : []).slice(),
        contacts:     state ? state.contacts : [],
        template:     state ? state.template : '',
        vars:         state ? state.vars : [],
        mediaBase64:  state ? state.mediaBase64 : null,
        delayMs:      state ? state.delayMs : 3000,
      };
      savePendingOp(pendingOp);
      LOG('Saved pending op to storage, index:', pendingOp.index);

      // ── Navigate ──────────────────────────────────────
      try {
        window.location.replace(url);
      } catch (e) {
        LOGE('window.location.replace failed:', e);
        try { window.location.href = url; } catch (e2) {
          LOGE('window.location.href also failed:', e2);
          resolve(false);
          return;
        }
      }

      // If we reach here, navigation didn't happen (rare)
      // Resolve with failure — fallback will be attempted
      LOG('URL navigation did not trigger (no reload)');
      resolve(false);
    });
  }

  // ────────────────────────────────────────────────────────
  // Wait for either:
  //   a) Chat already open  →  return 'chat_open'
  //   b) "Open chat" button →  return 'open_button'
  //
  // Called by the NEW script instance after page reload.
  // ────────────────────────────────────────────────────────
  function waitForChatOrOpenButton(timeoutMs) {
    timeoutMs = timeoutMs || 15000;  // increased from 12s
    return new Promise((resolve, reject) => {
      const start = Date.now();

      const poll = setInterval(() => {
        if (isCancelled()) {
          clearInterval(poll);
          reject(new Error('cancelled'));
          return;
        }

        // Check (a): chat open?
        const input = SEL.msgInput();
        const hasInput = input && input.offsetParent !== null;
        const hasChatPanel = SEL.chatPanel() && SEL.chatPanel().offsetParent !== null;
        const hasFooter = SEL.footer() && SEL.footer().offsetParent !== null;

        if (hasInput && (hasChatPanel || hasFooter)) {
          clearInterval(poll);
          LOG('Chat is open (msg input + chat panel/footer detected)');
          resolve('chat_open');
          return;
        }

        // Also check: if sidebar is gone and we have a chat-like header
        const chatHeader = document.querySelector(
          '[class*="chat-header"] h1, ' +
          '[data-testid="chat-header"] h1, ' +
          'header[class*="chat"] h1'
        );
        if (chatHeader && !SEL.sidebar()) {
          clearInterval(poll);
          LOG('Chat header detected, no sidebar — chat open');
          resolve('chat_open');
          return;
        }

        // Check (b): "Open chat" button visible?
        const btn = SEL.openChatButton();
        if (btn && btn.offsetParent !== null) {
          const text = (btn.innerText || '').trim().toLowerCase();
          if (text.length > 0) {
            clearInterval(poll);
            LOG('Open chat button found:', text);
            resolve('open_button');
            return;
          }
        }

        // Timeout
        if (Date.now() - start > timeoutMs) {
          clearInterval(poll);
          LOG('waitForChatOrOpenButton timed out after ' + timeoutMs + 'ms');
          reject(new Error('Timeout'));
        }
      }, 200);
    });
  }

  // ────────────────────────────────────────────────────────
  // Click the "Open chat" button using multiple strategies
  // ────────────────────────────────────────────────────────
  function clickOpenChatButton() {
    return new Promise((resolve) => {
      const btn = SEL.openChatButton();
      if (!btn) {
        LOGE('No open chat button found to click');
        resolve(false);
        return;
      }

      LOG('Clicking open chat button, text:', (btn.innerText || '').trim());

      // Strategy 1: native click
      try {
        btn.click();
        LOG('Clicked via .click()');
        resolve(true);
        return;
      } catch (e) {
        LOGW('btn.click() failed:', e);
      }

      // Strategy 2: dispatch click event
      try {
        btn.dispatchEvent(new MouseEvent('click', {
          bubbles: true, cancelable: true, view: window,
          button: 0, detail: 1,
        }));
        LOG('Clicked via dispatchEvent');
        resolve(true);
        return;
      } catch (e) {
        LOGW('dispatchEvent failed:', e);
      }

      // Strategy 3: full pointer sequence with coordinates
      try {
        const rect = btn.getBoundingClientRect();
        const cx = rect.left + rect.width  / 2;
        const cy = rect.top  + rect.height / 2;

        const mkMouseEvent = (type) => new MouseEvent(type, {
          bubbles: true, cancelable: true, view: window,
          clientX: cx, clientY: cy,
          button: 0, detail: 1,
        });

        btn.dispatchEvent(mkMouseEvent('mousedown'));
        sleep(30).then(() => {
          btn.dispatchEvent(mkMouseEvent('mouseup'));
          sleep(30).then(() => {
            btn.dispatchEvent(mkMouseEvent('click'));
            LOG('Clicked via full pointer sequence');
            resolve(true);
          }).catch(() => resolve(false));
        }).catch(() => resolve(false));
        return;
      } catch (e) {
        LOGE('Pointer sequence failed:', e);
      }

      resolve(false);
    });
  }

  // ────────────────────────────────────────────────────────
  // Sidebar search: open chat for a phone number
  // ────────────────────────────────────────────────────────
  function searchContact(phone) {
    return new Promise(async (resolve) => {
      if (isCancelled()) { resolve(false); return; }

      LOG('Searching for:', phone);

      try {
        // Step 1: open search box
        const input = await openSearchBox();
        if (!input || isCancelled()) {
          LOGE('Could not open search box');
          resolve(false);
          return;
        }

        // Step 2: clear existing text and type the phone number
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
            setTimeout(typeChars, rand(5, 15));
          } catch (e) {
            input.textContent = phone;
            idx = chars.length;
          }
        };
        typeChars();

        await new Promise((r) => {
          const check = setInterval(() => {
            if (idx >= chars.length || isCancelled()) {
              clearInterval(check); r();
            }
          }, 20);
        });

        if (isCancelled()) { resolve(false); return; }

        LOG('Typed phone, waiting for results...');
        await sleep(rand(400, 800));

        // Step 3: press Enter to select first result
        const ev = new KeyboardEvent('keydown', {
          key: 'Enter', code: 'Enter', keyCode: 13, which: 13,
          bubbles: true, cancelable: true,
        });
        input.dispatchEvent(ev);
        await sleep(rand(200, 500));

        // Step 4: also try clicking first search result
        const firstResult = document.querySelector(
          '[data-testid="search"] + div div[role="option"],' +
          '[data-testid="search"] + div div[role="listbox"] div[role="option"],' +
          '._3xXR7 div[role="option"],' +
          'div[role="listbox"] div[role="option"]'
        );
        if (firstResult && firstResult.offsetParent && !isCancelled()) {
          LOG('Clicking first search result');
          try { firstResult.click(); } catch (e) {}
          await sleep(rand(300, 600));
        }

        // Step 5: wait for chat to open
        const chatOpen = await waitForChatOpen(rand(8000, 12000));
        LOG('searchContact result:', chatOpen);
        resolve(chatOpen);
      } catch (e) {
        LOGE('searchContact error:', e);
        resolve(false);
      }
    });
  }

  // ────────────────────────────────────────────────────────
  // Open the sidebar search box
  // ────────────────────────────────────────────────────────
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
          LOG('Search box opened and focused');
          resolve(input);
          return;
        }

        // Try clicking the search icon/button
        const searchIcon = document.querySelector(
          '[data-testid="search"] + div button,' +
          '[data-testid="search-icon"],' +
          '._2EZ_l + div button,' +
          '[data-testid="sidebar"] button[aria-label="Search"]'
        );
        if (searchIcon && !input) {
          try { searchIcon.click(); } catch (e) {}
        }

        // Try clicking the sidebar search placeholder
        const sidebarSearch = document.querySelector(
          '[data-testid="sidebar"] ._3jG6Q,' +
          '[data-testid="sidebar"] [contenteditable]'
        );
        if (sidebarSearch && !input) {
          try { sidebarSearch.click(); } catch (e) {}
        }

        // Try keyboard shortcut: focus search with Ctrl+F / Cmd+K
        if (!input) {
          try {
            document.dispatchEvent(new KeyboardEvent('keydown', {
              key: 'k', ctrlKey: true, metaKey: false,
              bubbles: true,
            }));
          } catch (e) {}
        }

        if (Date.now() > timeout) {
          clearInterval(poll);
          reject(new Error('Could not open search box within 10s'));
        }
      }, 200);
    });
  }

  // ────────────────────────────────────────────────────────
  // Wait for chat panel to be open
  // ────────────────────────────────────────────────────────
  function waitForChatOpen(timeoutMs) {
    timeoutMs = timeoutMs || 10000;
    return new Promise((resolve) => {
      const start = Date.now();
      const poll = setInterval(() => {
        if (isCancelled()) { clearInterval(poll); resolve(false); return; }

        const input = SEL.msgInput();
        const hasInput = input && input.offsetParent !== null;
        const hasChatPanel = SEL.chatPanel() && SEL.chatPanel().offsetParent !== null;
        const hasFooter = SEL.footer() && SEL.footer().offsetParent !== null;

        if (hasInput && (hasChatPanel || hasFooter)) {
          clearInterval(poll);
          resolve(true);
          return;
        }

        // Sidebar search input gone = chat might be open
        const search = SEL.searchInput();
        if (!search || search.offsetParent === null) {
          const input2 = SEL.msgInput();
          if (input2 && input2.offsetParent !== null) {
            clearInterval(poll);
            resolve(true);
            return;
          }
        }

        if (Date.now() - start > timeoutMs) {
          clearInterval(poll);
          resolve(false);
        }
      }, 250);
    });
  }

  // ────────────────────────────────────────────────────────
  // Type into a contenteditable using execCommand
  // ────────────────────────────────────────────────────────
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
          setTimeout(typeNext, rand(5, 15));
        } catch (e) {
          el.textContent = text;
          resolve(true);
        }
      };
      typeNext();
    });
  }

  // ────────────────────────────────────────────────────────
  // Safe click
  // ────────────────────────────────────────────────────────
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

  // ────────────────────────────────────────────────────────
  // Send text message in an open chat
  // ────────────────────────────────────────────────────────
  function sendTextMessage(message) {
    return new Promise(async (resolve) => {
      if (isCancelled()) { resolve(false); return; }

      const input = SEL.msgInput();
      if (!input) {
        LOGE('msgInput not found when trying to send');
        resolve(false);
        return;
      }

      LOG('Typing message, length:', message.length);

      await sleep(rand(200, 500));
      if (isCancelled()) { resolve(false); return; }

      const typed = await typeText(input, message);
      if (!typed || isCancelled()) {
        LOGE('Failed to type message');
        resolve(false);
        return;
      }

      await sleep(rand(200, 500));
      if (isCancelled()) { resolve(false); return; }

      const btn = SEL.sendButton();
      if (!btn) {
        LOGE('Send button not found');
        resolve(false);
        return;
      }

      const clicked = await safeClick(btn);
      if (clicked) await sleep(rand(100, 300));
      resolve(clicked);
    });
  }

  // ────────────────────────────────────────────────────────
  // Attach image + send message
  // ────────────────────────────────────────────────────────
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
          LOGW('Attach button not found, falling back to text-only');
          resolve(await sendTextMessage(message));
          return;
        }
        await safeClick(attachBtn);
        await sleep(rand(300, 600));
        if (isCancelled()) { resolve(false); return; }

        // Step 2: Open media/gallery submenu
        const mediaOpt = SEL.mediaOption();
        if (mediaOpt) {
          await safeClick(mediaOpt);
          await sleep(rand(400, 700));
        } else {
          // Try to find gallery option by text
          const galleryEl = document.querySelector(
            'div[data-testid="menu-item"] div div span'
          );
          // Iterate through menu items to find "Gallery"
          const menuItems = document.querySelectorAll('[data-testid="menu-item"]');
          for (const item of menuItems) {
            if (item.innerText && item.innerText.toLowerCase().includes('gallery')) {
              await safeClick(item);
              await sleep(rand(400, 700));
              break;
            }
          }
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
          LOG('File set on input');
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
        await sleep(rand(300, 600));
        if (isCancelled()) { resolve(false); return; }

        const btn = SEL.sendButton();
        const clicked = await safeClick(btn);
        await sleep(rand(200, 400));
        resolve(clicked);
      } catch (e) {
        LOGE('attachAndSendImage error, falling back to text:', e);
        resolve(await sendTextMessage(message));
      }
    });
  }

  // ────────────────────────────────────────────────────────
  // Data URL → Blob
  // ────────────────────────────────────────────────────────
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

  // ────────────────────────────────────────────────────────
  // Template variable resolution
  // ────────────────────────────────────────────────────────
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

  // ────────────────────────────────────────────────────────
  // ── HANDLE PENDING OPERATION (after page reload) ───────
  //
  // When the content script is re-injected after a URL navigation
  // (window.location.replace in openChatViaUrl), it checks
  // chrome.storage for a pending operation and resumes it.
  //
  // IMPORTANT: When resuming, we're already on the WhatsApp URL page
  // with an "Open chat" button showing. We should NOT call the URL
  // method again — instead, detect and click the button directly.
  // ────────────────────────────────────────────────────────
  async function handlePendingOp() {
    const pending = await getPendingOp();
    if (!pending) return false;

    LOG('📌 Found pending operation in storage, resuming...');
    LOG('   Index:', pending.index, '/', pending.total, 'success:', pending.successCount, 'failed:', pending.failedCount);

    // Restore state from pending op
    state = {
      contacts:    pending.contacts    || [],
      template:    pending.template    || '',
      vars:        pending.vars        || [],
      mediaBase64: pending.mediaBase64  || null,
      delayMs:     pending.delayMs     || 3000,
      currentIndex: pending.index      || 0,
      successCount: pending.successCount || 0,
      failedCount:  pending.failedCount  || 0,
      skippedCount: pending.skippedCount || 0,
      logEntries:   pending.logEntries   || [],
      cancelled:   false,
    };

    // Set flag so sendLoop knows NOT to try URL method again
    // (we're already on the URL page with the button showing)
    urlMethodTried = true;

    // Clear the pending flag — we're handling it now
    clearPendingOp();
    LOG('✅ Cleared pending op, state restored, starting send loop from index:', state.currentIndex);

    // Resume the send loop
    sendLoop();
    return true;
  }

  // ────────────────────────────────────────────────────────
  // ── MAIN SEND LOOP ──────────────────────────────────────
  // ────────────────────────────────────────────────────────
  async function sendLoop() {
    if (!state) return;

    const total = state.contacts.length;
    if (total === 0) {
      reportProgress(0, 0, true, 'No contacts to send to.', 0, 0, 0, null, []);
      return;
    }

    LOG('Send loop starting, total:', total, 'from index:', state.currentIndex, 'urlMethodTried:', urlMethodTried);

    reportProgress(
      state.currentIndex, total, false,
      'Starting...' + (state.currentIndex > 0 ? ' (resuming after navigation)' : ''),
      state.successCount, state.failedCount, state.skippedCount,
      null, state.logEntries
    );

    for (let i = state.currentIndex; i < total; i++) {
      if (isCancelled()) {
        LOG('Cancelled at contact', i + 1);
        reportProgress(i, total, false,
          '⛔  Sending cancelled.', state.successCount, state.failedCount, state.skippedCount,
          null, state.logEntries);
        return;
      }

      const contact = state.contacts[i];
      state.currentIndex = i + 1;

      const hasCustom = contact.custom && contact.custom.trim().length > 0;
      const msg = hasCustom
        ? contact.custom.trim()
        : resolveForContact(state.template, contact, state.vars);

      LOG('Contact', i + 1, '/', total, ':', contact.phone, '| custom:', hasCustom, '| msg_len:', msg.length);

      reportProgress(i + 1, total, false,
        `→  ${i+1}/${total}: ${contact.phone}${contact.name ? ' (' + contact.name + ')' : ''}`,
        state.successCount, state.failedCount, state.skippedCount,
        { phone: contact.phone, name: contact.name || '' },
        state.logEntries);

      // ── Step A: Open chat ─────────────────────────────
      let chatOpen = false;

      // Determine if we need to use the URL method.
      // Use URL method ONLY for the first contact when:
      //   - We haven't tried it yet (urlMethodTried === false)
      //   - AND we're on the main screen (not on the URL page already)
      //
      // When resuming from a pending op (after page reload), we're
      // already on the WhatsApp URL page — check for the "Open chat"
      // button first, don't call URL method again.

      const onMainScreen = isMainScreen();
      const openBtnNow = SEL.openChatButton();
      const hasOpenBtn = openBtnNow && openBtnNow.offsetParent !== null;

      LOG('State: onMainScreen=', onMainScreen, 'hasOpenBtn=', hasOpenBtn, 'urlMethodTried=', urlMethodTried);

      if (!urlMethodTried && onMainScreen && i === state.currentIndex - 1) {
        // ── Use URL method for first contact ────────────
        LOG('Trying URL method for first contact');
        chatOpen = await openChatViaUrl(contact.phone, msg);
        urlMethodTried = true;

        // After navigate, the script is destroyed. If we get here,
        // it means navigation didn't happen (edge case).
        // Check if we're now on the URL page with an "Open chat" button.
        if (!chatOpen) {
          const btnAfterNav = SEL.openChatButton();
          if (btnAfterNav && btnAfterNav.offsetParent !== null) {
            LOG('After URL nav, found open button — clicking');
            const clicked = await clickOpenChatButton();
            if (clicked) {
              await sleep(rand(500, 1000));
              chatOpen = await waitForChatOpen(rand(10000, 15000));
            }
          }
        }
      }

      // ── If still no chat open, handle via button or fallback ──
      if (!chatOpen && !isCancelled()) {
        // Check if we're on the "Open chat" intermediate screen
        const btnNow = SEL.openChatButton();
        if (btnNow && btnNow.offsetParent !== null) {
          const btnText = (btnNow.innerText || '').trim().toLowerCase();
          LOG('On intermediate screen, button text:', btnText);
          const clicked = await clickOpenChatButton();
          if (clicked) {
            await sleep(rand(600, 1200));
            chatOpen = await waitForChatOpen(rand(10000, 15000));
          }
        }

        // Fallback: sidebar search
        if (!chatOpen && !isCancelled()) {
          // Make sure we're on the main screen for sidebar search
          if (!isMainScreen()) {
            LOG('Not on main screen, navigating back...');
            try { window.history.back(); } catch (e) {}
            await sleep(rand(800, 1500));

            const backOk = await waitForMainScreen(rand(8000, 12000));
            if (!backOk) {
              LOG('history.back failed, reloading...');
              try { window.location.reload(); } catch (e) {}
              await sleep(rand(2000, 4000));
            }
          }

          if (!isCancelled() && isMainScreen()) {
            LOG('Using sidebar search fallback for:', contact.phone);
            const searchOk = await searchContact(contact.phone);
            chatOpen = searchOk;
          }
        }
      }

      // ── Handle failure to open chat ───────────────────
      if (!chatOpen || isCancelled()) {
        if (!isCancelled()) {
          state.failedCount++;
          const reason = hasOpenBtn
            ? 'Open chat button not clickable'
            : 'Could not open chat (URL failed, search failed)';
          state.logEntries.push({
            phone:   contact.phone,
            name:    contact.name || '',
            message: msg.length > 60 ? msg.slice(0, 60) + '…' : msg,
            status:  'failed',
            reason,
          });
          reportProgress(i + 1, total, false,
            '✗  Failed: ' + contact.phone,
            state.successCount, state.failedCount, state.skippedCount,
            null, state.logEntries);
        }
        continue;
      }

      if (isCancelled()) continue;

      // ── Step B: Send message ──────────────────────────
      reportProgress(i + 1, total, false,
        '✓  Sending to ' + contact.phone,
        state.successCount, state.failedCount, state.skippedCount,
        null, state.logEntries);

      const sendMsg = hasCustom
        ? contact.custom.trim()
        : resolveForContact(state.template, contact, state.vars);

      const sendOk = await attachAndSendImage(state.mediaBase64, sendMsg);

      // ── Step C: Delay with jitter ─────────────────────
      if (!isCancelled()) {
        const jitter = Math.round(state.delayMs * (0.8 + Math.random() * 0.4));
        LOG('Jitter delay:', jitter, 'ms');
        await sleep(jitter);
      }

      // ── Record result ────────────────────────────────
      if (sendOk && !isCancelled()) {
        state.successCount++;
        state.logEntries.push({
          phone:   contact.phone,
          name:    contact.name || '',
          message: sendMsg.length > 80 ? sendMsg.slice(0, 80) + '…' : sendMsg,
          status:  'sent',
          reason:  hasCustom ? 'custom override' : 'template',
        });
        reportProgress(i + 1, total, false,
          '✓  Sent to ' + contact.phone,
          state.successCount, state.failedCount, state.skippedCount,
          null, state.logEntries);
      } else if (!isCancelled()) {
        state.failedCount++;
        state.logEntries.push({
          phone:   contact.phone,
          name:    contact.name || '',
          message: sendMsg.length > 60 ? sendMsg.slice(0, 60) + '…' : sendMsg,
          status:  'failed',
          reason:  'Send failed or chat closed',
        });
        reportProgress(i + 1, total, false,
          '✗  Failed to send to ' + contact.phone,
          state.successCount, state.failedCount, state.skippedCount,
          null, state.logEntries);
      }
    }

    // ── Done ──────────────────────────────────────────────
    cancelled = false;
    clearPendingOp();
    LOG('Send loop DONE. ✅', state.successCount, '✗', state.failedCount, '⇢', state.skippedCount);

    reportProgress(
      state.successCount, total, true,
      state.successCount === total
        ? '✅  All ' + state.successCount + ' messages sent!'
        : `✅  Done — ${state.successCount} sent, ${state.failedCount} failed, ${state.skippedCount} skipped`,
      state.successCount, state.failedCount, state.skippedCount,
      null, state.logEntries
    );

    state = null;
  }

  // ────────────────────────────────────────────────────────
  // ── MESSAGING ───────────────────────────────────────────
  // ────────────────────────────────────────────────────────
  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (!msg || msg.type !== 'wbs_start') return;

    const { contacts, template, vars, mediaBase64, delayMs } = msg;

    LOG('Received wbs_start. Contacts:', contacts?.length, 'Template length:', template?.length);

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
      contacts,
      template,
      vars       : vars || [],
      mediaBase64: mediaBase64 || null,
      delayMs    : delayMs || 3000,
      currentIndex: 0,
      successCount: 0,
      failedCount : 0,
      skippedCount: 0,
      logEntries  : [],
      cancelled   : false,
    };

    sendResponse({ type: 'wbs_ok' });
    LOG('Send accepted, starting loop...');

    // Small delay so popup can update UI
    setTimeout(() => { sendLoop(); }, 300);
  });

  // ────────────────────────────────────────────────────────
  // ── INIT ────────────────────────────────────────────────
  // ────────────────────────────────────────────────────────
  (async () => {
    LOG('Content script initialized');

    // Check for pending operation (from URL navigation by previous instance)
    const pendingHandled = await handlePendingOp();
    if (pendingHandled) {
      LOG('Handled pending operation, send loop started');
    } else {
      LOG('No pending operation, waiting for wbs_start message');
    }

    // Also check media (in case it was stored by popup)
    chrome.storage.local.get(STORE.media, (d) => {
      if (d[STORE.media]) {
        LOG('Media found in storage, size:', d[STORE.media].length);
      }
    });
  })();

})();
