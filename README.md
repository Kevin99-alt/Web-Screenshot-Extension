# Page Snap — High-Quality Screenshot Saver

A Chrome extension that captures the **visible area** of any webpage in full
resolution (PNG, no compression) and saves it automatically — no save dialog.

## Features

- **Three ways to trigger a capture:**
  1. Click the toolbar icon → popup → "Capture this page"
  2. Keyboard shortcut: `Ctrl+Shift+S` (`Cmd+Shift+S` on Mac)
  3. Right-click anywhere on the page → "Capture screenshot (Page Snap)"
- Captures at the browser's native resolution (including device pixel ratio
  on Retina/HiDPI screens) as lossless PNG.
- Auto-names files as `PageTitle_YYYY-MM-DD_HH-MM-SS.png`.
- Saves silently — no "Save As" dialog.
- Desktop notification confirms each save (or explains a failure).

## ⚠️ Important: about the "Pictures folder" requirement

Chrome extensions can **only write inside the browser's configured Downloads
folder** (or a subfolder of it) — they cannot write to arbitrary OS folders
like `C:\Users\You\Pictures` or `~/Pictures` directly. This is a deliberate
Chrome security restriction with no workaround at the extension API level.

This extension saves everything into:

```
<Your Downloads folder>/Pictures-Screenshots/
```

**To make that effectively your Pictures folder**, you have two options:

- **Easiest:** In Chrome, go to `chrome://settings/downloads` and set your
  "Location" to your actual Pictures folder. Every screenshot will then land
  in `Pictures/Pictures-Screenshots/`.
- **Alternative:** Leave Downloads as-is, and just treat
  `Downloads/Pictures-Screenshots/` as where your screenshots live — you can
  drag that folder into your Pictures library or create a shortcut to it.

## ⚠️ Required Chrome setting for silent (no-prompt) saving

For files to save automatically without a "Save As" dialog popping up every
time, go to `chrome://settings/downloads` and make sure **"Ask where to save
each file before downloading"** is turned **OFF**. If it's on, Chrome will
still prompt you despite `saveAs: false` in the code — this is a Chrome-level
setting the extension can't override.

## Installation (Developer Mode)

1. Download/unzip this folder somewhere permanent (don't delete it after
   installing — Chrome loads the extension live from this folder).
2. Open Chrome and go to `chrome://extensions`.
3. Toggle **Developer mode** on (top-right corner).
4. Click **Load unpacked**.
5. Select this folder (`screenshot-extension`).
6. The Page Snap camera icon should appear in your toolbar. Pin it for easy
   access (click the puzzle-piece icon → pin).
7. Apply the two settings above (Downloads location + disable save prompt).

## Usage

- Navigate to any normal webpage (not `chrome://` pages or the Web Store —
  Chrome blocks extensions from capturing those for security reasons).
- Trigger a capture using any of the three methods above.
- Check the notification, then find your file in
  `Downloads/Pictures-Screenshots/` (or wherever you redirected Downloads).

## Limitations

- Captures only the **visible viewport**, not the full scrollable page (by
  design, per your requirements). If you later want full-page capture, that
  requires a different approach — scrolling + stitching multiple captures —
  and I'm happy to add it as a second mode.
- Won't work on `chrome://`, the Chrome Web Store, or other browser-internal
  pages — this is a Chrome platform restriction, not a bug.
- `captureVisibleTab` is rate-limited by Chrome to a couple of calls per
  second; rapid-fire repeated captures may briefly fail. Normal manual use is
  unaffected.

## File structure

```
screenshot-extension/
├── manifest.json     # Extension config (MV3)
├── background.js     # Core capture/save logic, shortcut + context menu handlers
├── popup.html         # Toolbar popup UI
├── popup.js           # Popup button logic
└── icons/             # Extension icons (16/32/48/128px)
```
