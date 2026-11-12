# Verification note

Checked on 12 Nov 2026, Windows 11.

## How it was checked

`node seam-prototype/verify.mjs` drives the prototype in Chromium (Playwright 1.65, headless, 1440×900) at real speed and captures frames by pausing the animation clock for each shot. The last full run passed 55 of 55 checks. Results are in `evidence/results.json`. Start with `evidence/storyboard-light.png` and `evidence/storyboard-dark.png`.

I also loaded it in the Claude app's browser pane: the page renders, the seam draws, the snapshot matches the live page, and the console is clean. That pane was throttled to about 2 frames a second because the app window was not in view, so I did not watch the motion there at full frame rate.

## Verified in a browser

| Area | What passed |
| --- | --- |
| Entry | Switch reads on at once. Lands in about 2.6 s. Uses the page snapshot. Future page opens at the same scroll position. Original page is inert and hidden while covered. Dock shows "Simulation" and a date exactly two calendar years ahead. |
| Rest | Lips parked at the edges, snapshot released, leftover energy back to zero after three seconds. Checked on light and dark pages, with enlarged crops of both edges. |
| Return | Original page usable about 1.0 s after Escape. Typed text, scroll position and focus all restored. Seam, plate and dock gone afterwards. A second round trip works. |
| Escape | Closes the "About" sheet first. Returns from the future. Cancels before the seam opens. Turns the crossing around mid-opening. Pressed again during the return, finishes it at once. |
| Motion off | Arrives with no crossing and no running animation. Edge lines are still and dimmer. Escape returns at once. Switching motion off mid-crossing skips to the future page. |
| Reduced motion | With the real `prefers-reduced-motion: reduce` media setting emulated: no crossing, the control reads "Motion off", Escape returns at once. |
| The wait | With a slow projection the seam holds, the plate names the stage and elapsed seconds, the date holds at the target year, it opens when ready, and "Stay in the present" cancels. |
| Future page | The example run completes. Selecting a step shows its file and opens it in the file list. History view, the scenario switch and the sheet work. |
| Other | Alt+Shift+F toggles. With the snapshot forced to fail, the clip reveal takes over and still lands and returns. At 420 px wide nothing scrolls sideways and the dock fits. No console errors in any run. |

## Still approximations, or not checked

- **Nobody has watched it at full frame rate yet.** The rhythm of the two year-clicks and the feel of the landing are designed from paused frames. That judgement is yours.
- **Frame rate on your GPU was not measured.** The crossing runs a 16-sample shader over the whole viewport for about two seconds. At rest it draws only two 48 px strips at 30 frames a second.
- **The snapshot is a re-render, not a capture.** The prototype rasterises its own page through SVG. The extension would use `captureVisibleTab`. Text can soften very slightly at the hand-off from live page to snapshot.
- **The present page is a rebuild from captured text**, not a pixel capture. The GitHub mark and avatars are neutral placeholders, icons are hand-drawn, and the README stops after "Test isolation".
- **The wait is scripted** (5.2 s, three stages). No local model was involved.
- **Run output is scripted.** Five of the six step paths were confirmed to exist on github.com. `packages/playwright-core/src/client/locator.ts` was not, because GitHub rate-limited the check.
- **Not run:** `START-SEAM-PROTOTYPE.cmd` (it opens a browser window on your desktop), opening `index.html` straight from disk, any browser other than Chromium, a leap-day date, and a screen reader. The live-region announcements exist but were not listened to.
- **Outside this folder** I added `.claude/launch.json` so the app's preview can start the server. Nothing under `extension/` changed.
