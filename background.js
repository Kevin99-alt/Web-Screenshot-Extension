// background.js — Service worker for Page Snap
// Handles: toolbar icon click, keyboard shortcut, right-click context menu.
// All three converge on the same captureAndSave() function.

const SAVE_SUBFOLDER = "Pictures-Screenshots"; // relative to Chrome's default Downloads folder
const CONTEXT_MENU_ID = "page-snap-capture";

// ---------- Setup ----------

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: CONTEXT_MENU_ID,
    title: "Capture screenshot (Page Snap)",
    contexts: ["page", "image", "selection", "link"]
  });
});

// ---------- Triggers ----------
// Note: the toolbar icon opens popup.html (set in manifest.json) rather than
// firing chrome.action.onClicked directly, so that trigger is handled via
// the message listener below instead.

// 1. Keyboard shortcut (Ctrl+Shift+S / Cmd+Shift+S)
chrome.commands.onCommand.addListener((command, tab) => {
  if (command === "take-screenshot") {
    captureAndSave(tab);
  }
});

// 2. Right-click context menu
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === CONTEXT_MENU_ID) {
    captureAndSave(tab);
  }
});

// 3. Toolbar popup button (popup.js sends this message on click)
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === "PAGE_SNAP_CAPTURE_FROM_POPUP") {
    (async () => {
      try {
        const tab = await chrome.tabs.get(message.tabId);
        await captureAndSave(tab);
        sendResponse({ ok: true });
      } catch (err) {
        sendResponse({ ok: false, error: humanizeError(err) });
      }
    })();
    return true; // keep the message channel open for the async response
  }
});

// ---------- Core capture logic ----------

async function captureAndSave(tab) {
  try {
    if (!tab || !tab.id) {
      tab = await getActiveTab();
    }

    if (!isCapturableUrl(tab.url)) {
      notify(
        "Can't capture this page",
        "Chrome blocks screenshots on internal pages (chrome://, the Web Store, etc). Try a normal website."
      );
      return;
    }

    // Capture the visible tab at maximum quality.
    // format: "png" avoids JPEG compression artifacts for max fidelity.
    const dataUrl = await chrome.tabs.captureVisibleTab(tab.windowId, {
      format: "png"
    });

    const filename = buildFilename(tab);

    const downloadId = await chrome.downloads.download({
      url: dataUrl,
      filename: `${SAVE_SUBFOLDER}/${filename}`,
      saveAs: false, // no prompt — requires "Ask where to save each file" to be OFF in Chrome settings
      conflictAction: "uniquify"
    });

    if (chrome.runtime.lastError || !downloadId) {
      throw new Error(chrome.runtime.lastError?.message || "Download failed to start");
    }

    notify("Screenshot saved", `Saved to Downloads/${SAVE_SUBFOLDER}/${filename}`);
  } catch (err) {
    console.error("Page Snap capture failed:", err);
    notify(
      "Screenshot failed",
      humanizeError(err)
    );
    throw err; // let callers (e.g. the popup) know it failed
  }
}

// ---------- Helpers ----------

function getActiveTab() {
  return new Promise((resolve, reject) => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs && tabs[0]) resolve(tabs[0]);
      else reject(new Error("No active tab found"));
    });
  });
}

function isCapturableUrl(url) {
  if (!url) return false;
  const blockedPrefixes = [
    "chrome://",
    "chrome-extension://",
    "edge://",
    "about:",
    "https://chrome.google.com/webstore",
    "https://chromewebstore.google.com"
  ];
  return !blockedPrefixes.some((prefix) => url.startsWith(prefix));
}

function buildFilename(tab) {
  const safeTitle = (tab.title || "screenshot")
    .replace(/[\\/:*?"<>|]+/g, "")
    .trim()
    .slice(0, 60) || "screenshot";

  const now = new Date();
  const stamp = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0")
  ].join("-") + "_" + [
    String(now.getHours()).padStart(2, "0"),
    String(now.getMinutes()).padStart(2, "0"),
    String(now.getSeconds()).padStart(2, "0")
  ].join("-");

  return `${safeTitle}_${stamp}.png`;
}

function notify(title, message) {
  chrome.notifications.create({
    type: "basic",
    iconUrl: "icons/icon128.png",
    title,
    message
  });
}

function humanizeError(err) {
  const msg = err?.message || String(err);
  if (msg.includes("Ask where to save")) {
    return "Turn off 'Ask where to save each file' in Chrome's download settings for silent saving.";
  }
  return msg;
}
