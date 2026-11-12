# Design note: the Seam

## The one idea

The band of light is a seam in the page. Pressing the toggle opens it, Future Mode holds it open, and returning closes it.

- **Entry.** A hairline of light draws itself down the page you are on. The page bends toward it. The year clicks from 2026 to 2027 to 2028, and on the second click the seam opens like an eye onto the future page.
- **At rest.** The seam's two lips park at the left and right edges of the viewport. That is the living light: two thin lines with slow filaments, 2 px in from each edge. The date plate that rode the seam drops into a small dock at the bottom.
- **Return.** The lips sweep back to the centre and the original page is there. A stitch of light runs out along the line and it is gone.

## What I'd like you to notice

1. **First.** The line arrives before anything moves, and the page is still fully readable around it. That is the "I can still recognize where I am" moment.
2. **Acceleration.** The two year-clicks are not evenly spaced. The first takes about 0.75 s, the second about 0.3 s. Each click sends a pulse along the seam, so two years reads as two beats.
3. **The page itself changes.** The canvas shows your page's pixels outside the lips and nothing inside them. What you see through the opening is the live future page, registered to the same header and tabs, so the differences below read as changes to this page.
4. **Landing.** The lips overshoot the edges by a hair and tuck back, the leftover glow settles over about three seconds, and the plate docks. The plate becoming the dock is the "you have arrived" signal.
5. **Reach for Return.** Hover or focus "Return to present" and the two lines lean inward.
6. **Return is shorter and different.** About one second, no anticipation, and the page is usable the instant the lips meet. The plate says "Present · page restored" and fades on its own.

## The wait

If the projection is not ready when the date reaches 2028, the seam stays shut and breathes. The page stays visible on both sides. The plate shows the current stage and real elapsed seconds, with a "Stay in the present" button. Choose **Prototype options → Projection → Slow** to see it. The stages in the prototype are scripted. In the extension they map onto the job states `hypothesis.py` already records (`queued`, `retrieving`, `generating`, `complete`, `failed`).

## Hypothesis behind the future page

By late 2028 a repository page is somewhere you run a project before you read it.

- **Try it here.** The README's first example runs in place. Press "Run the example".
- **Steps point at code.** When the run finishes, select any step. The page shows the file that performed it and opens that path under `packages` in the file list.
- **The file list says what things are for.** Purpose lines replace last-commit messages. "History" switches back to the commits captured today, labelled as captured.

Everything carried over from today (names, counts, About, README text) is unchanged, and the simulation does not forecast numbers. Scenario, assumptions, the countercase and three present-day signals sit behind "About this future" in the dock.

## Atmosphere on light and dark

On a dark page the light adds. On a white page added light is invisible, so the shader switches to a saturated tint with a thin core. Both were checked (Prototype options → Page theme). Resting motion stays within about 20 px of the left and right edges. Nothing moves over the top or bottom, where headers and the dock sit.

## What I borrowed

- **GSAP 3.15.1** for sequencing, copied from this project's `node_modules` into `vendor/`. Same version the extension bundles. Licence: https://gsap.com/standard-license
- **`extension/edge-energy.js`.** The wandering filaments and glints on the resting lips are that file's strand maths moved into the fragment shader.
- **Slit-scan photography** as the reference for smearing pixels toward the seam, and a lens bending light around a mass for how the page curves around the opening. References only, no code.
- **SVG `foreignObject` rasterising**, the technique libraries such as html-to-image use, hand-written in `js/seam.js` as a stand-in for `chrome.tabs.captureVisibleTab`.
- Page content is visible text captured from github.com/microsoft/playwright on 11 Nov 2026. Icons are hand-drawn, not Octicons. Paper Shaders is not used; the shader is about 110 lines of plain WebGL 1.

## Integrating later

Everything runs locally and fits the extension's current policy (`script-src 'self'`, no remote code, no new permissions).

| Piece | In the extension |
| --- | --- |
| Snapshot | Use the PNG from `fm:entrance-image` and pass it to `seam.setTexture()`. Delete `FM.snapshot`. |
| Shader | `js/seam.js` replaces the Paper lens surface and `edge-energy.js`. It could also run through Paper's `ShaderMount` if you prefer one mount. |
| Choreography | `js/crossing.js` replaces the portal timeline in `frame.js`. The canvas sits above `.workstation`. |
| Date | The plate replaces `.portal-content`. `dockPlate()` only needs a target rectangle, so it can land on the header clock instead of a bottom dock. |
| Wait and failure | Drive the plate's status from the hypothesis job state. The failure state (Retry, Open setup) is not built here. |

Two things need a decision:

1. **The return has no fresh snapshot.** The overlay covers the page, so it cannot be captured again. Either keep the entrance bitmap in memory for the session (today it is released after entry) or use the clip reveal already in `clipFuture()`, which shows the real page through a transparent frame and loses only the bend. I would keep the bitmap and fall back to the clip.
2. **"Usable the instant the lips meet"** needs `content.js` to close the modal dialog at that moment and keep a non-modal, click-through host for the half-second afterglow. Today the dialog stays up until the frame asks to exit.
