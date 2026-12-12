# Install the Future Mode Chrome prototype

This local unpacked extension uses Ollama to generate page-specific two-year hypotheses from retrieved public evidence. It selects one of three supported page compositions and generates interactive direction modules. MiroFish's agent engine remains unconnected.

## 1. Start the local service

The development service is available at http://127.0.0.1:4388. After a computer restart, run `START-FUTURE-MODE.cmd` from this project, or run `python server.py` in the project directory. Keep that process running while using the extension. If port 4388 is already in use by Future Mode, use the existing instance rather than starting another.

## 2. Load the extension

1. Open Chrome's Extensions page (`chrome://extensions`).
2. Enable **Developer mode**.
3. Choose **Load unpacked** and select this folder:

```text
C:\Users\Owner\Documents\Codex\2026-11-11\files-pasted-by-the-user-codex\outputs\future-mode\extension
```

4. Pin **Future Mode — Temporal Browser** from Chrome's extensions menu.

The ZIP is an optional transport copy; Chrome's Load unpacked requires the extracted folder, not the ZIP.

## 3. Pair once

1. Open the extension's **Options** / **Extension options**.
2. Leave the local port at **4388**.
3. Select **Open local pairing page**, then **Copy pairing key**.
4. Paste it into the extension settings and select **Save and test connection**.

The key is stored in Chrome's extension-local storage, restricted to trusted extension contexts. It is not packaged in the extension or sent to a cloud service. Anyone who controls your local OS account can still read local files; pairing is a browser-origin boundary, not OS-user isolation.

## 4. Try the switch

Open a Google search for **Playwright**, or visit the public Playwright GitHub repository. Click the Future Mode toolbar icon. The shortcut is **Alt+Shift+F** when Chrome can assign it; inspect `chrome://extensions/shortcuts` if another application or extension uses it.

After activation on Google or GitHub, the extension reads the destination, title, search query, theme, typography and content geometry. It also captures up to eight visible search results, or fourteen repository file names and fourteen README sections. A bounded page excerpt goes to the local service and local Ollama model for generation. It is used in memory. Generated hypotheses and public evidence persist locally. The extension clears its capture on exit. Arbitrary query strings are discarded.

- With Motion on, a temporary local snapshot bends through Paper Shaders lens distortion while GSAP advances the date and reveals the future page. The image stays in extension memory and is released after the entrance. Capture or WebGL restrictions fall back to a simple reveal.
- Search and follow projected repository links inside the layer.
- Select a claim to inspect evidence, save it or create a Bring Back research plan.
- **Return to present**, the toolbar toggle, or **Escape** removes the layer. Escape first closes an open research dialog.
- **Motion on/off** controls the subtle edge animation. Your system's reduced-motion preference takes precedence.

For the fullest visual transformation, enter from a Google results page or directly from a GitHub repository. About this future explains the observed trends and authored design hypothesis. The original page URL and document remain underneath. Unsaved form values and focus are preserved in tests. A live site can continue updating beneath the layer; this does not freeze its application state. Chrome's real address bar continues to identify the original website. Future Mode has its own clearly labeled simulated destination bar.

## Coverage and recovery

The local world currently covers a small browser-tooling dataset: Playwright, Stagehand, MiroFish and a related integration-tooling hypothesis. Supported category destinations are Google search, Wikipedia, GitHub, technology.local and markets.local. Those are independent simulation views, not copies of authentic future websites.

Unsupported destinations show an Unknown fallback. Browser settings, Chrome Web Store pages and other restricted surfaces may reject injection. The icon tooltip explains this. If the local service is unavailable, the layer shows **Open setup**, **Retry**, and **Return to present**. If a page prevents the extension frame loading, a recovery screen appears after a short timeout; the toolbar toggle also closes it.

## Update or remove

After source changes, run `npm run build:extension`, then select **Reload** on the extension card and refresh the original webpage to replace any previously injected script. Remove the extension through Chrome's Extensions page. Local world data remains in this project's data folder.

## Verified scope

Tests load the actual unpacked Manifest V3 extension in Playwright's bundled Chromium, using an isolated profile and synthetic research pages. They exercise the same injection/message sequence as the toolbar handler. Personal Chrome installation, actual OS shortcut dispatch, live Google layout compatibility and Chrome Web Store review are **not** claimed as tested.

## Local generation

Keep Ollama running with an installed model. Future Mode uses FUTURE_MODE_MODEL when available, otherwise an installed local model. This machine was tested with qwen3.5:4b. A cold model can take about a minute to load. Warm evidence retrieval and two generation/review calls ran in roughly half a minute in testing.

Generation runs asynchronously, with daily reuse per page, query and scenario revision. You can continue exploring during generation. Failed retrieval or model calls expose Retry generation. The engine currently retrieves public GitHub repository metadata and README, official platform design sources, and Playwright-specific documentation for Playwright topics. Google topics without sufficient additional evidence remain unavailable.

The model chooses overview, roadmap or comparison and supplies the text and evidence references. No model-supplied scripts or HTML execute. Reference validation and a second local-model review reduce errors but do not establish forecast accuracy. Inspect the retrieved excerpts and assumptions before relying on a hypothesis.
