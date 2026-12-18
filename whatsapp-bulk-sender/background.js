/* ============================================================
   WhatsApp Bulk Sender Pro — Service Worker (v3.1)
   ============================================================
   Minimal service worker:
   - Relay messages between popup and content script.
   - Pass-through for chrome.storage pending op (content can
     read it after reload; no popup involvement needed).
   - Keepalive ping to ensure content script stays injected
     across navigation events until the job is done.
   ============================================================ */

const S = "wabs_status";
const P = "wabs_pending";

/* ---------- relay ---------- */
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.targetTab) {
    chrome.tabs.sendMessage(msg.targetTab, msg, () => {
      if (chrome.runtime.lastError) {
        sendResponse({ error: chrome.runtime.lastError.message });
      } else {
        sendResponse({ ok: true });
      }
    });
    return true; // async
  }
  sendResponse({ ok: true });
  return false;
});

/* ---------- tab updates (relay if needed) ---------- */
chrome.tabs.onUpdated.addListener((tabId, info, tab) => {
  // If a WhatsApp tab navigates and a pending op exists, the
  // content script's keepupLoop will pick it up. Nothing else needed.
});

/* ---------- cleanup on uninstall ---------- */
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === "install" || details.reason === "update") {
    // Reset any stale pending op from previous install
    chrome.storage.local.remove([S, P], () => {});
  }
});

/* ---------- keepalive for content script on WhatsApp tab ---------- */
// After a tab update, re-inject content script if needed (manifest
// handles `matches` injection, but ensure it's always present).
chrome.tabs.onUpdated.addListener((tabId, info) => {
  if (info.status === "complete" && tabId) {
    chrome.tabs.sendMessage(tabId, { action: "ping" }, (resp) => {
      if (chrome.runtime.lastError) {
        // Content not available — inject if it's a whatsapp tab
        if (tabId && /\bweb\.whatsapp\.com\b/.test(tab.url || "")) {
          chrome.scripting.executeScript({
            target: { tabId },
            files: ["content.js"],
          }).catch(() => {});
        }
      }
    });
  }
});
