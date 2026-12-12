# Verification note

Checked on 12 Nov 2026, Windows 11, after the corridor-flight revision.

## How it was checked

`node seam-prototype/verify.mjs` drives the prototype in Chromium (Playwright 1.65, headless, 1440×900) at real speed and captures frames by pausing the animation clock for each shot. The last full run passed 56 of 56 checks. Results are in `evidence/results.json`. Start with `evidence/storyboard-light.png` and `evidence/storyboard-dark.png`.

Frame timing was measured separately in headless Chromium rendering on this machine's GPU (NVIDIA RTX 5060 Ti, Direct3D 11), at 1440×900, 1920×1080 and 1440×900 at 2× pixel density.

I have still not watched it play live. The Claude app's browser pane ran at 62 frames a second when it was on screen, but it was hidden again by the time the new flight was ready, and a hidden pane does not animate.

## Verified in a browser

| Area | What passed |
| --- | --- |
| Entry | Switch reads on at once. Lands in about 2.6 s. Uses the page snapshot. Future page opens at the same scroll position. Original page is inert and hidden while covered. Dock shows "Simulation" and a date exactly two calendar years ahead. |
| Frame rate | 60 frames a second through entry and return at all three sizes. A crossing after the first has no frame over 22 ms. A first crossing in a brand-new browser profile has one slow frame of about 80 ms just before the line appears, and one 33 ms frame mid-flight. |
| Rest | Lines parked at the edges, snapshot released, leftover energy back to zero after three seconds. Checked on light and dark pages. |
| Return | Original page usable about 1.1 s after Escape. Typed text, scroll position and focus all restored. Seam, plate and dock gone afterwards. A second round trip works. |
| Escape | Closes the "About" sheet first. Returns from the future. Cancels before we leave. Turns the flight around mid-corridor. Pressed again during the return, finishes it at once. |
| Motion off | Arrives with no crossing and no running animation. Edge lines are still and dimmer. Escape returns at once. Switching motion off mid-crossing skips to the future page. |
| Reduced motion | With the real `prefers-reduced-motion: reduce` media setting emulated: no crossing, the control reads "Motion off", Escape returns at once. |
| The wait | With a slow projection we stay put: the plate names the stage and elapsed seconds, the date still reads the present year, the flight starts when the projection is ready, and "Stay in the present" cancels. |
| Future page | The example run completes. Selecting a step shows its file and opens it in the file list. History view, the scenario switch and the sheet work. |
| Other | Alt+Shift+F toggles. With the snapshot forced to fail, the flight still runs with plain walls, lands and returns. Pressing the toggle during the half-second idle warm-up after page load works. At 420 px wide nothing scrolls sideways and the dock fits. No console errors in any run. |

## Still approximations, or not checked

- **Nobody has watched it play yet.** The pacing of the flight was tuned from paused frames and measured timings. Whether it feels like being transported is yours to judge.
- **The snapshot is a re-render, not a capture.** The prototype rasterises its own page through SVG. The extension would use `captureVisibleTab`. Text can soften very slightly at the hand-off from live page to snapshot.
- **The present page is a rebuild from captured text**, not a pixel capture. The GitHub mark and avatars are neutral placeholders, icons are hand-drawn, and the README stops after "Test isolation".
- **The scrollbar gutter** beside the canvas is covered by a plain strip during the flight. The extension's capture includes the scrollbar, so this is a prototype-only seam.
- **The wait is scripted** (5.2 s, three stages). No local model was involved.
- **Run output is scripted.** Five of the six step paths were confirmed to exist on github.com. `packages/playwright-core/src/client/locator.ts` was not, because GitHub rate-limited the check.
- **Frame rate was measured on one GPU.** Nothing slower was tried. The crossing runs a 16-sample shader over the whole viewport; at rest it draws only two 48 px strips at 30 frames a second.
- **Not run:** `START-SEAM-PROTOTYPE.cmd` (it opens a browser window on your desktop), opening `index.html` straight from disk, any browser other than Chromium, a leap-day date, and a screen reader. The live-region announcements exist but were not listened to.
- **Outside this folder** I added `.claude/launch.json` so the app's preview can start the server. Nothing under `extension/` changed.
