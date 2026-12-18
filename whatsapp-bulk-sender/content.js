/* ============================================================
   WhatsApp Bulk Sender v3 — Content Script
   Injected into https://web.whatsapp.com/*
   ============================================================ */
(function () {
  'use strict';
  const LOG  = (...a) => console.log('[WBS]', ...a);
  const LOGW = (...a) => console.warn('[WBS]', ...a);
  const LOGE = (...a) => console.error('[WBS]', ...a);

  // ── Storage keys ──────────────────────────────────
  const SK = {
    pendingOp: 'wbs_pending_op',
    cancel:    'wbs_cancel',
    sendState: 'wbs_send_state',
    media:     'wbs_media',
  };

  // ── WhatsApp Web DOM selectors ─────────────────────
  const SEL = {
    // Search input in sidebar
    searchInput: () =>
      document.querySelector('[contenteditable="true"][data-testid="search"]') ||
      document.querySelector('div[contenteditable="true"][data-testid*="search"]') ||
      document.querySelector('div[contenteditable="true"] ._2EZ_l'),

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
      document.querySelector('[data-testid="send-button"]'),

    // Attach button
    attachButton: () =>
      document.querySelector('span[data-testid="attach"]') ||
      document.querySelector('[data-testid="attach-menu-button"]'),

    // Media/gallery option in attach menu
    mediaOption: () => {
      const items = document.querySelectorAll('[data-testid="menu-item"]');
      for (const item of items) {
        if (item.innerText && item.innerText.toLowerCase().includes('gallery')) return item;
        const span = item.querySelector('span');
        if (span && span.innerText && span.innerText.toLowerCase().includes('gallery')) return item;
      }
      return document.querySelector('div[data-testid="media"]') ||
             document.querySelector('[data-testid="media-attach-button"]') ||
             null;
    },

    // Hidden file input
    fileInput: () =>
      document.querySelector('input[type="file"][accept*="image"]') ||
      document.querySelector('input[type="file"]'),

    // Attach preview area
    attachPreview: () =>
      document.querySelector('[data-testid="attach-preview"]') ||
      document.querySelector('.WV6FTt') ||
      document.querySelector('[class*="preview"]'),

    // Sidebar
    sidebar: () => document.querySelector('[data-testid="sidebar"]'),

    // Footer (visible when chat is open)
    footer: () =>
      document.querySelector('[data-testid="footer"]') ||
      document.querySelector('.footer') ||
      document.querySelector('[class*="footer"]'),

    // "Open chat" / "Start chat" button (intermediate screen)
    openChatButton: () => {
      // Strategy 1: scan buttons for relevant text
      const els = document.querySelectorAll(
        'button, [role="button"], div[role="button"], span[role="button"], a[role="button"], div[class*="action"] button'
      );
      for (const el of els) {
        if (!el.offsetParent) continue;
        const txt = (el.innerText || '').trim().toLowerCase();
        if (!txt) continue;
        if (txt.includes('cancel') || txt.includes('skip') || txt.includes('later') || txt.includes('not now') || txt.includes('close')) continue;
        if (txt.includes('open') || txt.includes('start chat') || txt.includes('chat with') || txt.includes('new chat') || txt.includes('message') || txt.length < 2) {
          LOG('Found open-chat button by text:', txt);
          return el;
        }
      }
      // Strategy 2: specific selectors
      const selectors = [
        'div[class*="action"] button',
        'div[class*="action"] div[role="button"]',
        '[data-testid="chat-open-button"]',
        '[data-testid="try-another-way"]',
        '[data-testid="action-button"]',
        '[data-testid="confirm-chat-open"]',
        '._3jG6Q button',
        '._2lQ5Y button',
        'div[class*="two"] button',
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

    // The overlay/banner containing the open button
    openChatOverlay: () =>
      document.querySelector('[class*="action"]') ||
      document.querySelector('[class*="confirm"]') ||
      document.querySelector('[class*="overlay"]'),
  };

  // ── State ──────────────────────────────────────────
  let state        = null;
  let currentIndex = 0;
  let successCount = 0;
  let failedCount  = 0;
  let skippedCount = 0;
  let logEntries   = [];
  let cancelled    = false;

  // ── Flags ──────────────────────────────────────────
  let urlMethodUsed = false;   // set true after URL method attempted for first contact

  // ── Utilities ──────────────────────────────────────
  function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
  function rand(min, max) { return min + Math.random() * (max - min); }

  function isCancelled() { return cancelled || (state && state.cancelled); }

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

  // ── Cancel handling ───────────────────────────────
  function initCancelListener() {
    chrome.storage.onChanged.addListener((changes) => {
      if (changes[SK.cancel]) cancelled = true;
    });
    chrome.storage.local.get(SK.cancel, (d) => {
      if (d[SK.cancel]) cancelled = true;
    });
  }

  // ── Progress reporting ────────────────────────────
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

  // ────────────────────────────────────────────────────
  // chrome.storage-based pending operation state transfer
  // Used to survive the page reload caused by
  // window.location.replace() in tryUrlChatOpen().
  //
  // Flow:
  //   1. This script: save pendingOp → window.location.replace(url)
  //   2. Page reloads → this script is destroyed
  //   3. New script injected → handlePendingOp() → restore state → resume
  // ────────────────────────────────────────────────────
  function savePendingOp(data) {
    chrome.storage.local.set({ [SK.pendingOp]: data }).catch(e => LOGE('savePendingOp failed:', e));
  }

  function clearPendingOp() {
    chrome.storage.local.remove(SK.pendingOp).catch(() => {});
  }

  function getPendingOp() {
    return new Promise((resolve) => {
      chrome.storage.local.get(SK.pendingOp, (d) => {
        resolve(d[SK.pendingOp] || null);
      });
    });
  }

  // ────────────────────────────────────────────────────
  // Detect if we're on the WhatsApp Web main screen
  // ────────────────────────────────────────────────────
  function isMainScreen() {
    const sidebar = SEL.sidebar();
    const footer  = SEL.footer();
    const input   = SEL.msgInput();
    const hasSidebar = sidebar && sidebar.offsetParent !== null;
    const hasFooter  = footer  && footer.offsetParent  !== null;
    const hasInput   = input   && input.offsetParent   !== null;
    // Main screen: sidebar present, no footer/input
    if (hasSidebar && !hasFooter && !hasInput) return true;
    // Chat screen: footer/input present
    if (hasFooter || hasInput) return false;
    // Fallback: check if search input is present (main screen)
    const search = SEL.searchInput();
    if (search && search.offsetParent !== null) return true;
    return false;
  }

  // ────────────────────────────────────────────────────
  // Wait until back on main screen (after history.back())
  // ────────────────────────────────────────────────────
  function waitForMainScreen(timeoutMs) {
    timeoutMs = timeoutMs || 10000;
    return new Promise((resolve) => {
      const start = Date.now();
      const poll = setInterval(() => {
        if (isCancelled()) { clearInterval(poll); resolve(false); return; }
        if (isMainScreen()) { clearInterval(poll); LOG('Back to main screen'); resolve(true); return; }
        if (Date.now() - start > timeoutMs) {
          clearInterval(poll);
          LOG('waitForMainScreen timed out');
          resolve(false);
        }
      }, 250);
    });
  }

  // ────────────────────────────────────────────────────
  // Build WhatsApp Web URL for a phone number
  // Format: https://web.whatsapp.com/?phone=919876543210&text=Hello%20there
  // WhatsApp Web strips the + from phone param.
  // ────────────────────────────────────────────────────
  function buildChatUrl(phone, message) {
    const digits = String(phone || '')
      .replace(/[^+\d]/g, '')
      .replace(/^\+/, '');
    if (!digits || digits.length < 7) return null;
    const textParam = message ? '&text=' + encodeURIComponent(message).replace(/%20/g, '+') : '';
    return 'https://web.whatsapp.com/?phone=' + digits + textParam;
  }

  // ────────────────────────────────────────────────────
  // Try to open chat via URL navigation.
  //
  // 1. Save pending operation state to storage
  // 2. Navigate WhatsApp Web to ?phone=XXX&text=YYY
  // 3. This script is destroyed on page reload
  // 4. New script: detect pending op → click "Open chat" button → send
  //
  // Returns true if chat was opened (handled by new script instance).
  // Returns false if navigation didn't happen (rare edge case).
  // ────────────────────────────────────────────────────
  function tryUrlChatOpen(phone, message) {
    return new Promise((resolve) => {
      if (isCancelled()) { resolve(false); return; }

      const url = buildChatUrl(phone, message);
      if (!url) {
        LOGE('Invalid phone for URL:', phone);
        resolve(false);
        return;
      }

      LOG('📌 tryUrlChatOpen: navigating to', url);

      // Save pending operation for new script instance
      const pendingOp = {
        type:        'url_op',
        phone:       phone,
        message:     message || '',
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

      // Navigate — this destroys this script instance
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

      // If we reach here, navigation didn't occur (rare)
      LOG('Navigation did not trigger — resolving false');
      resolve(false);
    });
  }

  // ────────────────────────────────────────────────────
  // Wait for either chat to open OR "Open chat" button to appear.
  // Called by the NEW script instance after page reload.
  // ────────────────────────────────────────────────────
  function waitForChatOrOpenButton(timeoutMs) {
    timeoutMs = timeoutMs || 15000;
    return new Promise((resolve, reject) => {
      const start = Date.now();
      const poll = setInterval(() => {
        if (isCancelled()) { clearInterval(poll); reject(new Error('cancelled')); return; }

        // Check: chat already open?
        const input   = SEL.msgInput();
        const hasInput = input && input.offsetParent !== null;
        const footer  = SEL.footer();
        const hasFooter = footer && footer.offsetParent !== null;
        const sidebar = SEL.sidebar();
        const hasSidebar = sidebar && sidebar.offsetParent !== null;

        if (hasInput && hasFooter && !hasSidebar) {
          clearInterval(poll);
          LOG('Chat is open (input + footer, no sidebar)');
          resolve('chat_open');
          return;
        }

        // Check: "Open chat" button visible?
        const btn = SEL.openChatButton();
        if (btn && btn.offsetParent !== null) {
          const txt = (btn.innerText || '').trim().toLowerCase();
          if (txt.length > 0) {
            clearInterval(poll);
            LOG('Open chat button found:', txt);
            resolve('open_button');
            return;
          }
        }

        if (Date.now() - start > timeoutMs) {
          clearInterval(poll);
          LOG('waitForChatOrOpenButton timed out');
          reject(new Error('Timeout'));
        }
      }, 200);
    });
  }

  // ────────────────────────────────────────────────────
  // Click the "Open chat" button with multiple strategies
  // ────────────────────────────────────────────────────
  function clickOpenChatButton() {
    return new Promise((resolve) => {
      const btn = SEL.openChatButton();
      if (!btn) {
        LOGE('No open chat button found');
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
      } catch (e) { LOGW('btn.click() failed:', e); }

      // Strategy 2: dispatch click event
      try {
        btn.dispatchEvent(new MouseEvent('click', {
          bubbles: true, cancelable: true, view: window,
          button: 0, detail: 1,
        }));
        LOG('Clicked via dispatchEvent');
        resolve(true);
        return;
      } catch (e) { LOGW('dispatchEvent failed:', e); }

      // Strategy 3: full pointer sequence
      try {
        const rect = btn.getBoundingClientRect();
        const cx = rect.left + rect.width  / 2;
        const cy = rect.top  + rect.height / 2;

        const mkEv = (type) => new MouseEvent(type, {
          bubbles: true, cancelable: true, view: window,
          clientX: cx, clientY: cy, button: 0, detail: 1,
        });

        btn.dispatchEvent(mkEv('mousedown'));
        sleep(30).then(() => {
          btn.dispatchEvent(mkEv('mouseup'));
          sleep(30).then(() => {
            btn.dispatchEvent(mkEv('click'));
            LOG('Clicked via pointer sequence');
            resolve(true);
          }).catch(() => resolve(false));
        }).catch(() => resolve(false));
        return;
      } catch (e) { LOGE('Pointer sequence failed:', e); }

      resolve(false);
    });
  }

  // ────────────────────────────────────────────────────
  // Handle pending operation (called by new script instance
  // after page reload from URL navigation).
  // ────────────────────────────────────────────────────
  async function handlePendingOp() {
    const pending = await getPendingOp();
    if (!pending) return false;

    LOG('📌 handlePendingOp: found pending operation, resuming...');
    LOG('   index:', pending.index, '/', pending.total,
        'success:', pending.successCount, 'failed:', pending.failedCount);

    // Restore state (but don't start sendLoop yet)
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

    // Set flag so sendLoop knows URL method was already tried
    urlMethodUsed = true;

    // Clear pending op
    clearPendingOp();
    LOG('Cleared pending op, state restored. Waiting for "Open chat" button...');

    // ── CRITICAL: Wait for the "Open chat" button to appear ──
    // After page reload from window.location.replace(), WhatsApp Web
    // needs time to process the ?phone= param and render the button.
    // We poll here for up to 15 seconds.
    let buttonFound = false;
    try {
      await waitFor(
        () => {
          const btn = SEL.openChatButton();
          return btn !== null && btn.offsetParent !== null;
        },
        300,   // poll every 300ms
        15000  // wait up to 15 seconds
      );
      buttonFound = true;
      LOG('✅ "Open chat" button detected after page reload');
    } catch (e) {
      LOGW('"Open chat" button did not appear within 15s:', e.message);
    }

    if (buttonFound) {
      // Click the button
      const btn = SEL.openChatButton();
      if (btn && btn.offsetParent !== null) {
        LOG('Clicking "Open chat" button, text:', (btn.innerText || '').trim());
        const clicked = await clickOpenChatButton();
        if (clicked) {
          LOG('Button clicked, waiting for chat to open...');
          // Wait for chat panel to open after clicking
          try {
            await waitForChatOpen(15000);
            LOG('Chat opened successfully after button click');
          } catch (e) {
            LOGW('waitForChatOpen failed after click:', e.message);
          }
        } else {
          LOGE('Failed to click open chat button');
        }
      }
    } else {
      LOGW('Button not found — sendLoop will attempt sidebar search fallback');
    }

    // Now start the send loop (from index 0, since button click
    // is handled above for the first contact)
    // Reset currentIndex to 0 so sendLoop starts from beginning
    state.currentIndex = 0;
    state.successCount = 0;
    state.failedCount  = 0;
    state.skippedCount = 0;
    state.logEntries   = [];

    // Send initial progress
    reportProgress(
      0, state.contacts.length, false,
      'Resuming after URL navigation…',
      0, 0, 0,
      null, []
    );

    // Resume send loop
    sendLoop();
    return true;
  }

  // ────────────────────────────────────────────────────
  // Open sidebar search box
  // ────────────────────────────────────────────────────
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

        // Try clicking search icon
        const searchIcon = document.querySelector(
          '[data-testid="search"] + div button,' +
          '[data-testid="search-icon"],' +
          '[data-testid="sidebar"] button[aria-label*="search" i]'
        );
        if (searchIcon && !input) { try { searchIcon.click(); } catch (e) {} }

        // Try clicking sidebar search placeholder
        const sidebarSearch = document.querySelector(
          '[data-testid="sidebar"] [contenteditable], ' +
          '[data-testid="sidebar"] ._3jG6Q'
        );
        if (sidebarSearch && !input) { try { sidebarSearch.click(); } catch (e) {} }

        // Try keyboard shortcut (Cmd+K / Ctrl+K for search)
        if (!input) {
          try {
            document.dispatchEvent(new KeyboardEvent('keydown', {
              key: 'k', ctrlKey: true, bubbles: true,
            }));
          } catch (e) {}
        }

        if (Date.now() > timeout) {
          clearInterval(poll);
          reject(new Error('Could not open search box'));
        }
      }, 200);
    });
  }

  // ────────────────────────────────────────────────────
  // Sidebar search for a contact
  // ────────────────────────────────────────────────────
  function searchContact(phone) {
    return new Promise(async (resolve) => {
      if (isCancelled()) { resolve(false); return; }
      LOG('Searching sidebar for:', phone);

      try {
        const input = await openSearchBox();
        if (!input || isCancelled()) { resolve(false); return; }

        // Clear and type phone number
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

        await new Promise(r => {
          const check = setInterval(() => {
            if (idx >= chars.length || isCancelled()) { clearInterval(check); r(); }
          }, 20);
        });

        if (isCancelled()) { resolve(false); return; }

        LOG('Typed phone, waiting for results...');
        await sleep(rand(300, 600));

        // Press Enter
        const ev = new KeyboardEvent('keydown', {
          key: 'Enter', code: 'Enter', keyCode: 13, which: 13,
          bubbles: true, cancelable: true,
        });
        input.dispatchEvent(ev);
        await sleep(rand(200, 400));

        // Try clicking first search result
        const firstResult = document.querySelector(
          '[data-testid="search"] + div div[role="option"],' +
          'div[role="listbox"] div[role="option"],' +
          '._3xXR7 div[role="option"]'
        );
        if (firstResult && firstResult.offsetParent && !isCancelled()) {
          LOG('Clicking first search result');
          try { firstResult.click(); } catch (e) {}
          await sleep(rand(200, 500));
        }

        const chatOpen = await waitForChatOpen(rand(8000, 12000));
        LOG('searchContact result:', chatOpen);
        resolve(chatOpen);
      } catch (e) {
        LOGE('searchContact error:', e);
        resolve(false);
      }
    });
  }

  // ────────────────────────────────────────────────────
  // Wait for chat panel to be open
  // ────────────────────────────────────────────────────
  function waitForChatOpen(timeoutMs) {
    timeoutMs = timeoutMs || 10000;
    return new Promise((resolve) => {
      const start = Date.now();
      const poll = setInterval(() => {
        if (isCancelled()) { clearInterval(poll); resolve(false); return; }

        const input   = SEL.msgInput();
        const hasInput = input && input.offsetParent !== null;
        const footer  = SEL.footer();
        const hasFooter = footer && footer.offsetParent !== null;
        const sidebar = SEL.sidebar();
        const hasSidebar = sidebar && sidebar.offsetParent !== null;

        if (hasInput && (hasFooter || !hasSidebar)) {
          clearInterval(poll);
          resolve(true);
          return;
        }

        // Search input gone = chat might be open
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
      }, 250);
    });
  }

  // ────────────────────────────────────────────────────
  // Type into a contenteditable using execCommand
  // ────────────────────────────────────────────────────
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
        if (isCancelled() || idx >= chars.length) { resolve(idx >= chars.length); return; }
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

  // ────────────────────────────────────────────────────
  // Safe click
  // ────────────────────────────────────────────────────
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

  // ────────────────────────────────────────────────────
  // Send text message in open chat
  // ────────────────────────────────────────────────────
  function sendTextMessage(message) {
    return new Promise(async (resolve) => {
      if (isCancelled()) { resolve(false); return; }

      const input = SEL.msgInput();
      if (!input) {
        LOGE('msgInput not found');
        resolve(false);
        return;
      }

      LOG('Typing message, len:', message.length);
      await sleep(rand(200, 400));
      if (isCancelled()) { resolve(false); return; }

      const typed = await typeText(input, message);
      if (!typed || isCancelled()) { resolve(false); return; }

      await sleep(rand(200, 400));
      if (isCancelled()) { resolve(false); return; }

      const btn = SEL.sendButton();
      if (!btn) {
        LOGE('Send button not found');
        resolve(false);
        return;
      }

      const clicked = await safeClick(btn);
      if (clicked) await sleep(rand(100, 250));
      resolve(clicked);
    });
  }

  // ────────────────────────────────────────────────────
  // Attach image + send message
  // ────────────────────────────────────────────────────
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
          LOGW('Attach button not found, sending text-only');
          resolve(await sendTextMessage(message));
          return;
        }
        await safeClick(attachBtn);
        await sleep(rand(300, 600));
        if (isCancelled()) { resolve(false); return; }

        // Step 2: Open media/gallery
        const mediaOpt = SEL.mediaOption();
        if (mediaOpt) {
          await safeClick(mediaOpt);
          await sleep(rand(400, 700));
        } else {
          const items = document.querySelectorAll('[data-testid="menu-item"]');
          for (const item of items) {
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
        await sleep(rand(200, 300));
        resolve(clicked);
      } catch (e) {
        LOGE('attachAndSendImage error, fallback to text:', e);
        resolve(await sendTextMessage(message));
      }
    });
  }

  // ────────────────────────────────────────────────────
  // Data URL → Blob
  // ────────────────────────────────────────────────────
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

  // ────────────────────────────────────────────────────
  // Template resolution
  // ────────────────────────────────────────────────────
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

  // ────────────────────────────────────────────────────
  // ── MAIN SEND LOOP ──────────────────────────────────
  // ────────────────────────────────────────────────────
  async function sendLoop() {
    if (!state) return;

    const total = state.contacts.length;
    if (total === 0) {
      reportProgress(0, 0, true, 'No contacts to send to.', 0, 0, 0, null, []);
      return;
    }

    LOG('sendLoop: total contacts:', total, 'starting from index:', state.currentIndex, 'urlMethodUsed:', urlMethodUsed);

    // Check if chat is already open (e.g. from handlePendingOp button click)
    const chatAlreadyOpen = !isMainScreen() &&
      (SEL.msgInput() && SEL.msgInput().offsetParent !== null) &&
      (SEL.footer() && SEL.footer().offsetParent !== null);

    if (chatAlreadyOpen && state.currentIndex === 0) {
      LOG('Chat already open from handlePendingOp — skipping chat open for contact 0');
      // Don't reset state, let sendLoop proceed to send for contact 0
    }

    reportProgress(
      state.currentIndex, total, false,
      state.currentIndex > 0 ? 'Resuming…' : (chatAlreadyOpen ? 'Chat open, sending…' : 'Starting…'),
      state.successCount, state.failedCount, state.skippedCount,
      null, state.logEntries
    );

    for (let i = state.currentIndex; i < total; i++) {
      if (isCancelled()) {
        LOG('Cancelled at contact', i + 1);
        reportProgress(i, total, false,
          '⛔  Cancelled.', state.successCount, state.failedCount, state.skippedCount,
          null, state.logEntries);
        return;
      }

      const contact = state.contacts[i];
      state.currentIndex = i + 1;

      const hasCustom = contact.custom && contact.custom.trim().length > 0;
      const msg = hasCustom
        ? contact.custom.trim()
        : resolveForContact(state.template, contact, state.vars);

      LOG('Contact', i + 1, '/', total, ':', contact.phone,
          '| custom:', hasCustom, '| msg_len:', msg.length);

      reportProgress(i + 1, total, false,
        `${i+1}/${total}: ${contact.phone}${contact.name ? ' (' + contact.name + ')' : ''}`,
        state.successCount, state.failedCount, state.skippedCount,
        { phone: contact.phone, name: contact.name || '' },
        state.logEntries);

      // ── Step A: Open chat ──────────────────────────
      let chatOpen = false;

      // Check if chat is already open (from handlePendingOp button click)
      const chatAlreadyOpen = !isMainScreen() &&
        (SEL.msgInput() && SEL.msgInput().offsetParent !== null) &&
        (SEL.footer() && SEL.footer().offsetParent !== null);

      if (chatAlreadyOpen) {
        LOG('Chat already open (handlePendingOp handled it) — skip chat open for contact', i + 1);
        chatOpen = true;
      } else {
        // Determine current screen state
        const onMain = isMainScreen();
        const openBtnNow = SEL.openChatButton();
        const hasBtn = openBtnNow && openBtnNow.offsetParent !== null;

        LOG('Screen state: onMain=', onMain, 'hasOpenBtn=', hasBtn, 'urlMethodUsed=', urlMethodUsed);

        // ── Use URL method for first contact if on main screen ──
        if (!urlMethodUsed && onMain && i === 0) {
          LOG('Trying URL method for first contact');
          chatOpen = await tryUrlChatOpen(contact.phone, msg);
          urlMethodUsed = true;

          // If tryUrlChatOpen returned (didn't navigate), try to handle button
          if (!chatOpen) {
            const btnAfter = SEL.openChatButton();
            if (btnAfter && btnAfter.offsetParent !== null) {
              LOG('After URL nav, button found — clicking');
              const clicked = await clickOpenChatButton();
              if (clicked) {
                await sleep(rand(500, 1000));
                chatOpen = await waitForChatOpen(rand(10000, 15000));
              }
            }
          }
        }

        // ── If still no chat, handle based on current screen ──
        if (!chatOpen && !isCancelled()) {
          // Are we on the "Open chat" intermediate screen?
          if (hasBtn) {
            LOG('On intermediate screen, clicking open button');
            const clicked = await clickOpenChatButton();
            if (clicked) {
              await sleep(rand(500, 1000));
              chatOpen = await waitForChatOpen(rand(10000, 15000));
            }
          }

        // Fallback: sidebar search (need to be on main screen)
        if (!chatOpen && !isCancelled()) {
          if (!onMain) {
            LOG('Not on main screen, navigating back...');
            try { window.history.back(); } catch (e) {}
            await sleep(rand(600, 1200));
            const backOk = await waitForMainScreen(rand(8000, 10000));
            if (!backOk) {
              LOG('history.back failed, reloading...');
              try { window.location.reload(); } catch (e) {}
              await sleep(rand(2000, 4000));
            }
          }

          if (!isCancelled() && isMainScreen()) {
            LOG('Sidebar search fallback for:', contact.phone);
            const searchOk = await searchContact(contact.phone);
            chatOpen = searchOk;
          }
        }
      }

      // ── Handle failure ─────────────────────────────
      if (!chatOpen || isCancelled()) {
        if (!isCancelled()) {
          state.failedCount++;
          const reason = hasBtn ? 'Open button not clickable' : 'Could not open chat';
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

      // ── Step B: Send message ───────────────────────
      reportProgress(i + 1, total, false,
        '✓  Sending to ' + contact.phone,
        state.successCount, state.failedCount, state.skippedCount,
        null, state.logEntries);

      const sendMsg = hasCustom
        ? contact.custom.trim()
        : resolveForContact(state.template, contact, state.vars);

      const sendOk = await attachAndSendImage(state.mediaBase64, sendMsg);

      // ── Step C: Delay with jitter ──────────────────
      if (!isCancelled()) {
        const jitter = Math.round(state.delayMs * (0.8 + Math.random() * 0.4));
        LOG('Jitter delay:', jitter, 'ms');
        await sleep(jitter);
      }

      // ── Record result ──────────────────────────────
      if (sendOk && !isCancelled()) {
        state.successCount++;
        state.logEntries.push({
          phone:   contact.phone,
          name:    contact.name || '',
          message: sendMsg.length > 80 ? sendMsg.slice(0, 80) + '…' : sendMsg,
          status:  'sent',
          reason:  hasCustom ? 'custom' : 'template',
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
          reason:  'Send failed',
        });
        reportProgress(i + 1, total, false,
          '✗  Failed to send to ' + contact.phone,
          state.successCount, state.failedCount, state.skippedCount,
          null, state.logEntries);
      }
    }

    // ── Done ─────────────────────────────────────────
    cancelled = false;
    clearPendingOp();
    LOG('sendLoop DONE: ✅', state.successCount, '✗', state.failedCount, '⇢', state.skippedCount);

    reportProgress(
      state.successCount, total, true,
      state.successCount === total
        ? `✅  All ${state.successCount} messages sent!`
        : `✅  Done — ${state.successCount} sent, ${state.failedCount} failed, ${state.skippedCount} skipped`,
      state.successCount, state.failedCount, state.skippedCount,
      null, state.logEntries
    );

    state = null;
  }

  // ────────────────────────────────────────────────────
  // ── MESSAGE HANDLING ───────────────────────────────
  // ────────────────────────────────────────────────────
  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (!msg || msg.type !== 'wbs_start') return;

    // Load send state from storage (set by popup)
    chrome.storage.local.get(SK.sendState, (sendStateData) => {
      const ss = sendStateData[SK.sendState];
      if (!ss || !ss.contacts || !ss.contacts.length) {
        sendResponse({ type: 'wbs_error', error: 'No contacts provided.' });
        return;
      }
      if (!ss.template || !ss.template.trim()) {
        sendResponse({ type: 'wbs_error', error: 'No message template.' });
        return;
      }

      LOG('wbs_start received. Contacts:', ss.contacts.length, 'Template:', ss.template.slice(0, 40));

      initCancelListener();

      state = {
        contacts:    ss.contacts,
        template:    ss.template,
        vars:        ss.vars        || [],
        mediaBase64: ss.mediaBase64  || null,
        delayMs:     ss.delayMs     || 3000,
        currentIndex: 0,
        successCount: 0,
        failedCount:  0,
        skippedCount: 0,
        logEntries:   [],
        cancelled:   false,
      };

      LOG('State initialized, starting send loop...');
      sendResponse({ type: 'wbs_ok' });

      // Brief delay for popup to update UI
      setTimeout(() => { sendLoop(); }, 200);
    });
  });

  // ────────────────────────────────────────────────────
  // ── INIT ───────────────────────────────────────────
  // ────────────────────────────────────────────────────
  (async () => {
    LOG('Content script v3 initialized on', window.location.href);

    // Check for pending operation from previous script instance
    // (after URL navigation page reload)
    const pendingHandled = await handlePendingOp();
    if (pendingHandled) {
      LOG('Pending operation handled, send loop running');
    } else {
      LOG('No pending operation. Waiting for wbs_start message.');
    }

    // Check media
    chrome.storage.local.get(SK.media, (d) => {
      if (d[SK.media]) LOG('Media found in storage, size:', d[SK.media].length);
    });
  })();

})();
