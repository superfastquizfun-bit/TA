# WhatsApp Bulk Sender Pro

A feature-rich browser extension for `web.whatsapp.com` that sends custom messages with variables, media attachments, and contact management — fully offline, no WhatsApp contacts needed.

**Version:** 2.1.0  
**Manifest:** V3 (Chrome/Edge/Brave/Chromium)

---

## ⚠️ Disclaimer

Automating WhatsApp Web may violate WhatsApp's Terms of Service. Use only for personal, consensual messaging at a reasonable pace. The developer assumes no responsibility for account restrictions or bans.

---

## What's New in v2.1

**URL-based chat opening** — the extension now opens chats by navigating WhatsApp Web to `https://web.whatsapp.com/?phone=NUMBER&text=MESSAGE`. This works **without needing numbers saved as WhatsApp contacts**. The previous sidebar-search fallback is still there as a backup.

---

## Features

| Feature | Description |
|---|---|
| **URL-based chat open** | Opens any phone number's chat via `?phone=` URL — no saved contact needed |
| **"Open chat" button auto-click** | Detects and clicks WhatsApp Web's intermediate "Open" button programmatically |
| **Sidebar search fallback** | If URL method fails, falls back to sidebar search (needs saved contact) |
| **Contact table** | Add contacts manually row-by-row with inline editing (double-click to edit) |
| **CSV import** | Paste CSV text or drag-and-drop a `.csv` file — auto-detects headers |
| **Dual variable syntax** | Both `{name}` and `[name]` styles supported in templates |
| **5 variables** | `{name}`, `{phone}`, `{greetings}`, `{company}`, `{custom}` |
| **Per-contact override** | Each contact row has a `Custom Msg` column that overrides the template |
| **Image attachment** | Upload PNG/JPG/WebP/GIF — sent with every message via WhatsApp Web attach dialog |
| **Auto-dedup** | Normalizes phone numbers and removes duplicates; shows count in UI |
| **Test / Preview mode** | See all resolved messages before sending |
| **Send limit** | Send to first N contacts as a dry-run safety check |
| **Random jitter** | ±20% random delay added to base delay to appear human |
| **Live preview** | Template variables highlighted in green; updates as you type |
| **Variable chips** | Detected variables shown as chips below the template editor |
| **Greeting presets** | 8 quick-insert greeting buttons |
| **Send stats** | Success / failed / skipped counts + per-contact completion log |
| **Tab watchdog** | Header badge shows WhatsApp Web tab status (green dot = tab open) |
| **Cancel anytime** | Cancel button + storage-based cancel (works even if popup closed) |
| **Persistent state** | Contacts saved to `chrome.storage.local` — survive popup close |

---

## File Structure

```
whatsapp-bulk-sender-pro/
├── manifest.json      ← Extension config (MV3)
├── popup.html         ← 4-tab popup UI (Contacts · Message · Media · Send)
├── popup.css          ← Full dark-theme stylesheet (1,290 lines)
├── popup.js           ← Popup controller (1,223 lines)
├── content.js         ← DOM automation + URL-based chat opening (740 lines)
└── README.md          ← This file
```

---

## How the URL-Based Chat Opening Works

### The Problem It Solves

Before v2.1, the extension relied on WhatsApp Web's sidebar search to find contacts. This required each phone number to be **already saved as a WhatsApp contact** — a major limitation.

### The Solution: `?phone=` URL Redirect

The content script now navigates WhatsApp Web to:

```
https://web.whatsapp.com/?phone=919876543210&text=Hello%20there
```

WhatsApp Web reacts to this URL in one of two ways:

1. **Number is a WhatsApp contact** → chat opens directly (no intermediate screen)
2. **Number is NOT a WhatsApp contact** → WhatsApp Web shows an "Open chat" / "Start chat" button before opening the chat

The extension handles both cases:

```
popup (popup.js)
  │
  │  chrome.runtime.sendMessage({ type:'wbs_start', contacts, template, ... })
  ▼
content script (content.js)
  │
  │  For each contact:
  │    1. Resolve template → msg (per-contact message)
  │    2. Build URL: https://web.whatsapp.com/?phone=<digits>&text=<encoded_msg>
  │    3. window.location.replace(url)  ← navigates WhatsApp Web
  │    4. Wait 5–12s for either:
  │         a) Chat panel opens → proceed to send
  │         b) "Open chat" button appears → click it programmatically
  │    5. If (a) or (b) succeeds → send message
  │    6. If both fail → fallback to sidebar search (needs saved contact)
  │
  ▼
Popup receives progress updates in real time
```

### URL Format Details

| Parameter | Value | Notes |
|---|---|---|
| `phone` | `919876543210` (no `+`, just digits) | WhatsApp Web expects plain digits |
| `text` | `Hello%20there` (URL-encoded) | Pre-fills the message input |

**Example URLs the extension generates:**
```
https://web.whatsapp.com/?phone=919876543210&text=Hi%20Amir%21%20Good%20morning
https://web.whatsapp.com/?phone=12025551234&text=Your%20order%20has%20shipped
```

The `text` parameter is encoded with `encodeURIComponent()` and spaces are converted to `+` (WhatsApp Web's preferred format).

### "Open Chat" Button Auto-Click

When WhatsApp Web shows the intermediate "Open chat" / "Start chat" button for an unsaved number, the content script:

1. **Detects** the button by scanning all visible buttons for text containing "open", "start chat", "chat with", or "new chat"
2. **Clicks** it using one of three strategies (tried in order):
   - `element.click()`
   - `dispatchEvent(new MouseEvent('click'))`
   - Full `mousedown → mouseup → click` event sequence with precise coordinates
3. **Waits** for the chat to open after clicking
4. **Sends** the message

### Sidebar Search Fallback

If the URL method doesn't succeed (e.g., WhatsApp Web requires manual confirmation in your region/version), the extension falls back to the sidebar search method:

1. Opens the sidebar search box
2. Types the phone number
3. Presses Enter / clicks the first result
4. Waits for the chat to open

This requires the number to be saved as a WhatsApp contact.

---

## Installation

### Chrome / Edge / Brave / Chromium

1. Open `chrome://extensions/`
2. Enable **Developer mode** (top-right toggle)
3. Click **Load unpacked** → select the `whatsapp-bulk-sender-pro/` folder
4. Pin the extension to the toolbar

### Firefox

Change `manifest_version` to `2` in `manifest.json` and replace `action` with `browser_action`.

---

## Usage

### Step 1 — Open WhatsApp Web

Go to `https://web.whatsapp.com`, scan the QR code, and **keep that tab open**. The watchdog dot in the header shows green when WhatsApp Web is detected.

### Step 2 — Open the Popup

Click the extension icon. Four tabs: **Contacts · Message · Media · Send**.

### Tab 1 — Contacts

**Add contacts 3 ways:**

**A. Row-by-row:**
- Click **Add Row** → new row appears
- Double-click any cell to edit inline
- Phone column is required (with international format: `+919876543210`)

**B. CSV paste:**
```
phone,name,greetings,company,custom
+919876543210,Amir,Good morning,Acme Corp,Welcome to the beta!
+12025551234,Sarah,Hi there,TechInc,Your trial is extended.
```
- Click **Import CSV** or press `Ctrl+Enter`

**C. CSV file:**
- Click **Upload CSV** or drag a `.csv` file onto the CSV area

**Deduplication:**
- Numbers are normalized: `+91 98765 43210` → `+919876543210`
- Duplicates are detected, marked red, and removed from the send list
- A bar at the bottom shows duplicate count with an **Undo** button

> **URL method note:** Since v2.1, you do NOT need to save numbers as WhatsApp contacts. The URL method opens any valid phone number's chat.

### Tab 2 — Message

**Template with variables:**

```
Hi {name}! {greetings} from {company}.

Your phone: {phone}

{custom}

— The Team
```

**Available variables:**

| Variable | Source |
|---|---|
| `{name}` / `[name]` | Name column |
| `{phone}` / `[phone]` | Phone column |
| `{greetings}` / `[greetings]` | Greetings column |
| `{company}` / `[company]` | Company column |
| `{custom}` / `[custom]` | Custom column |

**Features:**
- **Live preview** panel shows the resolved message for the first contact
- Variables in preview are highlighted in green
- **Variable chips** below the editor show all detected variables
- **Greeting presets** (8 buttons) append greetings to the template
- **Per-contact custom override**: if a contact has text in the `Custom Msg` column, that replaces the template entirely

### Tab 3 — Media

- Click **Choose Image** or drag-and-drop a PNG/JPG/WebP/GIF file
- Max 5 MB (WhatsApp compresses larger images)
- Image stored locally as base64 — sent with every message via WhatsApp Web's attach dialog
- Click **Remove** to clear

### Tab 4 — Send

**Send Mode:**
- **Send All** — sends to all valid contacts
- **Test / Preview** — shows resolved messages for first N contacts, no sending

**Test mode:**
- Set limit (default 3)
- Preview list shows phone, name, resolved message, and whether template or custom override is used
- Review, then switch to Send All

**Delay:**
- Slider 1–15 seconds
- ±20% random jitter added per message

**Start Sending:**
1. Ensure WhatsApp Web tab is open (green dot in header)
2. Review contacts, message, media
3. Click **Start Sending**
4. Real-time progress bar updates
5. Current contact being processed is shown

**Cancel:**
- Click **Cancel** anytime
- Works via `chrome.storage` — effective even if popup is closed

**Completion Log:**
- Shows after sending: Total / Sent ✓ / Failed ✗ / Skipped ⇢
- Per-contact entries with phone, name, message snippet, status
- **Copy Log** button copies to clipboard

---

## Technical Details

### Content Script Architecture

```
sendLoop() per contact:
  │
  ├─ resolveForContact(template, contact)  → msg
  ├─ openChatViaUrl(contact.phone, msg)     → chatOpen?
  │   │
  │   ├─ window.location.replace(
  │   │     'https://web.whatsapp.com/?phone=919876543210&text=Hi%20there'
  │   │   )
  │   │
  │   ├─ waitForChatOrOpenButton(12000):
  │   │   ├─ chat_input visible? → return 'chat_open'
  │   │   └─ 'Open' button visible? → return 'open_button'
  │   │
  │   └─ if 'open_button' → clickOpenChatButton() → waitForChatOpen(10000)
  │
  ├─ if !chatOpen → searchContact(phone)  (sidebar fallback)
  │
  └─ attachAndSendImage(mediaBase64, msg)  or  sendTextMessage(msg)
```

### URL Method vs. Sidebar Search: Success Rates

| Scenario | URL Method | Sidebar Search |
|---|---|---|
| Number is a WhatsApp contact | ✅ Opens directly | ✅ Opens via search |
| Number is NOT a WhatsApp contact | ✅ Opens via "Open chat" button | ❌ Fails (not found) |
| WhatsApp Web regional variant blocks auto-open | ⚠️ May need manual confirm | ❌ Fails |
| Tab is not active during navigation | ⚠️ May be interrupted | ✅ Works if sidebar accessible |

**In practice, the URL method covers the most cases.** The sidebar fallback catches edge cases.

### Media Attachment Flow

```
Popup: FileReader → base64 → chrome.storage.local.set({wbs_media})
  chrome.runtime.sendMessage({ type:'wbs_start', mediaBase64, ... })

Content script:
  dataURLToBlob(dataUrl) → Blob
  new File([blob], 'image.png', {type})

  attachButton.click()
  mediaOption.click()        → Gallery selected
  fileInput.files = DataTransfer().add(file)
  fileInput.dispatchEvent('change')

  waitFor(attachPreview visible)
  msgInput.focus()
  typeText(msgInput, message)
  sendButton.click()
```

### Delay with Jitter

```javascript
baseDelay   = sliderValue × 1000   // e.g. 3 → 3000ms
jitter      = baseDelay × (0.8 + random() × 0.4)   // ±20%
actualDelay = jitter
// Example: base 3000ms → actual between 2400ms and 3600ms
```

---

## Troubleshooting

| Problem | Solution |
|---|---|
| "Could not open chat for +91..." | URL method failed; sidebar search also failed. Number may not be reachable on WhatsApp. |
| "Open chat" button not being clicked | WhatsApp Web may have changed its button text or DOM. Check console for errors. The fallback search is tried automatically. |
| Chat opens but message not sent | Chat opened but the message input wasn't detected in time. Increase delay or check WhatsApp Web version. |
| Images not attaching | File size >5 MB, unsupported format, or WhatsApp Web changed the file input selector. Try without media. |
| Extension greyed out / not active | WhatsApp Web tab is not open or not authenticated. Check watchdog dot. |
| Variables not resolving | Verify variable names: `{name}` (lowercase). `{Name}` won't work. Both `{}` and `[]` styles work. |
| Messages sent duplicate | If you see double messages, the URL `text` param AND the typeText both sent. This is a bug — check console logs. |
| Send stops after a few contacts | WhatsApp Web may have reloaded or navigated. Keep the tab pinned and visible. |

---

## Tips

1. **Delay**: 3–5s base delay recommended. With jitter, actual gaps vary between ±20%.
2. **Phone format**: Use full international format with `+`. E.g. `+12025551234`, `+919876543210`, `+447911123456`.
3. **With v2.1 URL method**: Numbers do NOT need to be saved as WhatsApp contacts. Any valid phone number works.
4. **Message length**: 4096 characters max per WhatsApp message.
5. **Image size**: Under 3 MB for fastest upload.
6. **Pin the tab**: Keep WhatsApp Web tab visible during sending.
7. **Test first**: Use Test mode with limit 1–3 contacts before a full send.
8. **Jitter helps**: The ±20% random delay makes the sending pattern look more human and reduces detection risk.

---

## License

Personal use only. No warranty. Use at your own risk.
