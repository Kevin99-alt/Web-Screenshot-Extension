// popup.js — handles the popup's capture button

const btn = document.getElementById("captureBtn");
const statusEl = document.getElementById("status");

btn.addEventListener("click", async () => {
  setStatus("Capturing...", "");
  btn.disabled = true;

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    // Delegate the actual capture/save work to the background service worker
    // so the logic lives in exactly one place.
    const response = await chrome.runtime.sendMessage({
      type: "PAGE_SNAP_CAPTURE_FROM_POPUP",
      tabId: tab.id
    });

    if (response && response.ok) {
      setStatus("Saved ✓", "success");
    } else {
      setStatus(response?.error || "Failed to capture", "error");
    }
  } catch (err) {
    setStatus(err.message || "Something went wrong", "error");
  } finally {
    btn.disabled = false;
  }
});

function setStatus(text, cls) {
  statusEl.textContent = text;
  statusEl.className = "status" + (cls ? " " + cls : "");
}
