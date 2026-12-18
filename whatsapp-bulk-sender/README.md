# WhatsApp Bulk Sender Pro v3.1

Personal-use Manifest V3 browser extension for `web.whatsapp.com` that sends bulk messages with variable templates, media attachments, and contact management.

## Architecture (v3.1)

- **Popup** (`popup.html`/`.js`/`.css`): 4-tab dark-theme UI — Contacts, Message, Media, Send
- **Content script** (`content.js`): injected into WhatsApp Web, owns the DOM, drives the send loop
- **Service worker** (`background.js`): MV3 background relay for cross-context messaging + keepalive

### Content script design (lesson-grounded, battle-tested)

1. **Chat open strategy — `whatsapp://` link first (no page reload)**
   - `openChatByWhatsappLink(phone)` injects a hidden `<a href="whatsapp://send?phone=XXX">`, clicks it with a full pointer/mouse event sequence, and polls for `OPENED` / `MODAL` / `FAILED`.
   - Avoids a page reload entirely; WhatsApp Web handles the link internally.

2. **URL-nav fallback — `tryUrlChatOpen(phone, message)`**
   - If the `whatsapp://` link produced no effect, the content script saves a pending op into `chrome.storage.local` **before** `window.location.replace(...)`.
   - After the reload, the content script's `keepupLoop` picks up the pending op and runs `handlePendingOp`.

3. **`handlePendingOp()` — polls + clicks Open chat button**
   - Polls for up to 15 s for the "Open chat" button, clicks it with the full pointer event sequence, waits for the chat to open, resets state, then calls `sendLoop`.

4. **`sendLoop` — sends all messages**
   - Detects `chatAlreadyOpen` (message input + footer visible on the main screen) so the first contact skips the chat-open step.
   - For each contact: open chat if needed → type message → send → wait for confirmation → delay with jitter → check for warnings.

5. **Full pointer/mouse event click sequence (`clickEl`)**
   - `pointerdown` → `mousedown` → `pointerup` → `mouseup` → `click`, with coordinates from `getBoundingClientRect`. This is React-proof.

6. **Modal classification (text regexes)**
   - `INVALID_RE`, `WARNING_RE`, `CONTINUE_RE`, `CONFLICT_RE` classify any WhatsApp popup that appears during sending, and `handleModal` takes the appropriate action (click Continue, OK, Cancel, close, etc.).

7. **QR-code detection + auto-pause**
   - `checkQrCode()` scans for a QR canvas; if found the send loop pauses and the popup is notified.

8. **Warning/ban detection on page body — auto-stop**
   - `checkPageWarning()` scans the body text for ban/restriction wording and stops the send loop if detected.

9. **Human-like typing option**
   - `typeHuman(el, text)` tokenises the message and types it with random 30–180 ms delays between tokens, showing "typing…" to the recipient. A fast `typeText` path uses `execCommand('insertText')`.

10. **Reload survival via `chrome.storage.local` pending op**
    - The pending op (job + contacts + template + media + config) is stored before any URL navigation so that the content script can be resumed after reload.

### Popup ↔ content communication

- Popup sends `prepare`/`cancel` messages to the content script via `chrome.tabs.sendMessage`.
- Content script writes progress/log to `chrome.storage.local`; popup polls it every 700 ms during sending and renders the progress bar, per-contact name, and completion log.

## What changed from v3.0 → v3.1

| Area | v3.0 | v3.1 |
|------|------|------|
| Chat open | URL nav only (reload) | `whatsapp://` link primary + URL nav fallback |
| Open-chat button | Not handled | `handlePendingOp` polls + clicks + waits |
| Click reliability | Simple `.click()` | Full pointer/mouse event sequence |
| Typing | execCommand only | execCommand fast + optional human-like token typing |
| Modal handling | Basic | Regex classification for all popup types |
| QR / warning | Not detected | Auto-pause (QR) and auto-stop (warning) |
| Reload survival | `chrome.storage` op | Same, plus `keepupLoop` to resume after reload |
| Send-loop guard | — | `chatAlreadyOpen` detection skips first contact open |

## Standing requirements (all implemented)

- Contact input: row-by-row table **and** CSV paste/drag-drop (both)
- Variables: `{name}`, `{greetings}`, `{company}`, `{phone}`, `{custom}` — both `{…}` and `[…]` bracket styles
- Per-contact custom message override
- Image media attachment (PNG/JPG/WebP/GIF, ≤5 MB) via DOM injection
- Duplicate phone detection with Undo
- Test/Preview mode with send limit
- Jitter ±20% per message
- Send summary stats, progress bar with per-contact name, completion log with copy
- Tab watchdog (detects if WhatsApp Web tab closed)
- Greeting presets, variable reference panel
- URL-based chat opening — no saved WhatsApp contact needed; auto-click "Open chat" button; sidebar search fallback
- `chrome.storage`-based pending op state transfer for URL nav reload recovery
- `handlePendingOp` polls + clicks Open chat button before `sendLoop`
- `sendLoop` detects already-open chat

## Usage

1. Load the extension in Chrome (`chrome://extensions` → Load unpacked → select `whatsapp-bulk-sender`).
2. Open `web.whatsapp.com` in a tab and scan the QR code if needed.
3. Pin the WhatsApp Web tab (the popup warns if the tab is not open).
4. Add contacts (row-by-row or paste CSV), write a message template with `{…}` / `[…]` variables, optionally attach an image.
5. Switch to the **Send** tab, choose **Send All** or **Test / Preview**, set the delay, and click **Start Sending**.

## File layout

```
whatsapp-bulk-sender/
  manifest.json        # MV3 manifest v3.1.0
  popup.html           # 4-tab dark-theme popup UI
  popup.css            # dark theme styles
  popup.js             # popup controller (≈1100 lines)
  content.js           # injected content script (≈1100 lines)
  background.js        # MV3 service worker
  whatsapp-bulk-sender.zip   # packaged extension
```

## Limitations & notes

- WhatsApp automation may violate the WhatsApp Terms of Service; use responsibly for personal, consensual messaging only.
- The extension is fully offline, requires no API keys, and makes no network calls of its own.
- Media is stored as base64 in `chrome.storage.local`; very large images may hit the storage quota.
- The `whatsapp://` link approach works on most desktop browsers; if it fails the URL-nav fallback handles it.
