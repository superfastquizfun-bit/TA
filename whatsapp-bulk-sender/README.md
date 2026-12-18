# WhatsApp Bulk Sender v3

A modern browser extension for `web.whatsapp.com` that sends bulk messages with variable templates, media attachments, CSV import, and contact management. Fully offline.

**Version:** 3.0.0  
**Manifest:** V3 (Chrome/Edge/Brave/Chromium)

---

## ⚠️ Disclaimer

Automating WhatsApp Web may violate WhatsApp's Terms of Service. Use only for personal, consensual messaging. The developer assumes no responsibility for account restrictions or bans.

---

## What's New in v3

- **Complete UI redesign** — clean dark theme, 4-tab interface (Contacts · Message · Media · Send)
- **Fixed URL navigation state bug** — v2 had a critical bug where `window.location.replace()` destroyed the content script with no state recovery. v3 uses `chrome.storage`-based state transfer so the send loop resumes correctly after page reload
- **Robust "Open chat" button detection** — three detection strategies + three click strategies
- **Proper fallback chain** — URL method → "Open chat" button click → sidebar search fallback → history.back() to reset state
- **Improved sidebar search** — more selector fallbacks, more robust type-in logic
- **Better error handling and console logging** — every step is logged with `[WBS]` prefix

---

## Files

```
whatsapp-bulk-sender/
├── manifest.json      ← MV3 manifest (correct permissions)
├── popup.html         ← 4-tab modern dark-theme UI
├── popup.css          ← 285-line clean stylesheet
├── popup.js           ← 990-line popup controller
├── content.js         ← 1155-line content script + URL nav state fix
└── README.md          ← this file
```

---

## Installation

### Chrome / Edge / Brave

1. Open `chrome://extensions/`
2. Enable **Developer mode** (top-right)
3. Click **Load unpacked** → select the `whatsapp-bulk-sender/` folder
4. Pin the extension to the toolbar

### Firefox

Change `manifest_version` to `2` in `manifest.json` and replace `action` with `browser_action`.

---

## Usage

### Step 1 — Open WhatsApp Web

Go to `https://web.whatsapp.com`, scan the QR code, and **keep the tab open and pinned**. The status badge in the extension header shows green when WhatsApp Web is detected.

### Step 2 — Open the Popup

Click the extension icon. Four tabs:

```
┌─────────────────────────────────────┐
│ 💚 Bulk Sender       ● WhatsApp Web │
├─────────────────────────────────────┤
│ [Contacts] [Message] [Media] [Send] │
└─────────────────────────────────────┘
```

### Tab 1 — Contacts

**Add contacts 3 ways:**

**A. Add Row** — click "Add Row" button. Double-click any cell (Name, Greetings, Company, Custom Msg) to edit inline.

**B. CSV paste** — paste CSV text into the text area:
```
phone,name,greetings,company,custom
+919876543210,Amir,Good morning,Acme Corp,Welcome!
+919876543211,Sara,Hi,TechInc,Your trial starts today.
```
First row auto-detected as header. Click "Import CSV" or press `Ctrl+Enter`.

**C. CSV file** — click "Upload CSV" or drag-and-drop a `.csv` file onto the CSV area.

**Phone format:** Use international format with `+` and country code. E.g. `+919876543210`, `+12025551234`, `+447911123456`. Spaces and dashes are auto-normalised.

**Deduplication:** Phone numbers are normalised and duplicates are detected. Duplicate rows are dimmed in red. A notice bar shows the count with an "Undo" button.

### Tab 2 — Message

**Template with variables:**

```
Hi {name}! {greetings} from {company}.

Your phone: {phone}

{custom}

— The Team
```

**Available variables:**

| Variable | Source | Example |
|---|---|---|
| `{name}` or `[name]` | Name column | Amir |
| `{phone}` or `[phone]` | Phone column | +919876543210 |
| `{greetings}` or `[greetings]` | Greetings column | Good morning |
| `{company}` or `[company]` | Company column | Acme Corp |
| `{custom}` or `[custom]` | Custom column | Welcome! |

**Per-contact custom override:** If a contact has text in the `Custom Msg` column, that text is sent instead of the template. The `{custom}` variable in the template is filled from the custom column only if no override exists.

**Features:**
- **Live preview** panel shows the resolved message for the first contact with variables highlighted in green
- **Variable chips** below the editor show all detected variables
- **Greeting presets** — 8 buttons to append greetings to the template
- **Variable reference** panel lists all variables with descriptions

### Tab 3 — Media

- Click "Choose Image" or drag-and-drop a PNG/JPG/WebP/GIF file
- Max 5 MB (WhatsApp compresses larger images)
- Image stored locally as base64 — sent with every message via WhatsApp Web's attach dialog
- Click "Remove" to clear

### Tab 4 — Send

**Send Mode:**
- **Send All** — sends to all valid contacts
- **Test / Preview** — shows resolved messages for first N contacts without sending

**Test mode:**
- Set limit (default 3) using the number input
- Preview list shows phone, name, resolved message with variables highlighted, and whether template or custom override is used

**Delay:**
- Slider from 1 to 15 seconds
- ±20% random jitter added per message for natural pattern

**Start Sending:**
1. Ensure WhatsApp Web tab is open (green dot in header)
2. Review contacts, message, media
3. Click **Start Sending**
4. Real-time progress bar updates
5. Current contact being processed is shown

**Cancel:**
- Click **Cancel** at any time
- Works via `chrome.storage` — effective even if popup is closed

**Completion Log:**
- Shows after sending: Total / Sent ✓ / Failed ✗ / Skipped ⇢
- Per-contact entries with phone, name, message snippet, status
- Click **Copy Log** to copy to clipboard

---

## How the URL Method Works (v3 fix)

### The Problem (v2)

When the content script called `window.location.replace('https://web.whatsapp.com/?phone=...')`, the WhatsApp Web page reloaded and the content script was **destroyed**. The new script instance had no knowledge of the pending send operation. The Promise from the URL method call hung forever. The extension appeared to freeze.

### The Fix (v3)

Before navigating, the content script saves the full pending operation to `chrome.storage.local` as `wbs_pending_op`:

```javascript
// Before navigation
savePendingOp({
  type: 'url_op',
  phone: phone,
  message: message,
  index: currentIndex,
  contacts: contacts,
  template: template,
  // ... full state
});
window.location.replace(url);
// Script destroyed here
```

After the page reloads, the new content script instance checks `chrome.storage` for `wbs_pending_op` on init:

```javascript
// New script instance (after reload)
const pending = await getPendingOp();
if (pending) {
  state = restoreState(pending);
  urlMethodUsed = true;  // Don't try URL method again
  sendLoop();             // Resume from currentIndex
}
```

The new script instance detects the "Open chat" button (already visible from the URL load), clicks it, and sends the message.

### Fallback Chain

```
For each contact:
  1. If first contact and on main screen → try URL method
     → page reloads → new script detects pending op
     → new script detects "Open chat" button → clicks it → sends message
  2. If URL method didn't work (or we're on the intermediate screen):
     → detect and click "Open chat" button
  3. If still no chat:
     → if not on main screen: history.back() → waitForMainScreen()
     → sidebar search fallback
  4. If sidebar search fails: contact marked as failed
```

---

## Troubleshooting

| Problem | Solution |
|---|---|
| Popup doesn't open | Check `chrome://extensions/` — is the extension enabled? Any errors shown? |
| "Cannot connect to WhatsApp Web" | Make sure `web.whatsapp.com` tab is open and authenticated. Check the status dot in the header (green = connected). |
| URL method shows "Open chat" button but doesn't click | Check browser console for `[WBS]` log messages. The button detection may have missed it — check if WhatsApp Web changed its DOM. |
| Messages sent but chat not opening | Contacts may not be saved as WhatsApp contacts. The sidebar search fallback requires saved contacts. |
| Images not attaching | Check file size (≤5 MB) and format (PNG/JPG/WebP/GIF). Try without media to isolate. |
| Extension loads but UI is blank | Check browser console for JavaScript errors. May be a CSS issue or JS error blocking rendering. |
| Duplicate contacts | Deduplication is automatic. Duplicates are dimmed in red with an "Undo" button. |
| Variables not resolving | Check variable names: `{name}` (lowercase). Both `{}` and `[]` styles work. |

---

## Debugging

Open the browser console (`F12` → Console) while the extension is running. Look for `[WBS]` log messages from the content script.

Key log messages:
- `[WBS] Content script v3 initialized on https://web.whatsapp.com/...` — content script loaded
- `[WBS] wbs_start received. Contacts: N, Template: ...` — send started
- `[WBS] 🔍 tryUrlChatOpen: navigating to https://web.whatsapp.com/?phone=...` — URL method triggered
- `[WBS] 📌 handlePendingOp: found pending operation, resuming...` — new script detected pending op after reload
- `[WBS] Open chat button found: ...` — button detected
- `[WBS] sendLoop DONE: ✅ N ✗ M ⇢ K` — send completed

---

## Tips

1. **Delay:** 3–5s base delay recommended. With jitter, actual gaps vary.
2. **Phone format:** Always use international format with `+`. E.g. `+12025551234`, `+919876543210`, `+447911123456`.
3. **URL method:** Works for any valid phone number, even if not saved as a WhatsApp contact. WhatsApp Web shows an "Open chat" button for unsaved numbers.
4. **Sidebar search fallback:** Requires the number to be saved as a WhatsApp contact.
5. **Message length:** 4096 characters max per WhatsApp message.
6. **Image size:** Under 3 MB for fastest upload.
7. **Pin the tab:** Keep WhatsApp Web tab visible during sending.
8. **Test first:** Always use Test mode with limit 1–3 contacts before a full send.

---

## License

Personal use only. No warranty. Use at your own risk.
