# Design note: the Seam

## The one idea

The band of light is a seam in the page, and the seam is a passage. Pressing the toggle opens it and we fly through. Future Mode holds it open around us. Returning flies us back out and it shuts.

- **Entry (about 2.6 s).** A hairline of light draws itself down the page you are on, and the page creases back along it. Then the two halves swing away to become the walls of a corridor, their text stretching into streaks. The seam opens far ahead as an almond of light with the future page inside it. We accelerate, pass through a gate marked 2027, brake, and the 2028 page rushes up to fill the frame.
- **At rest.** The frame we flew to stays around us as two thin living lines, 2 px in from the left and right edges. The date plate drops into a small dock at the bottom.
- **Return (about 1.1 s).** The same corridor, backwards. The future page falls away, 2027 passes, the walls fold flat, and the original page is there.

## What I'd like you to notice

1. **First.** The line arrives before anything moves and the page stays readable. The crease that follows is shallow: the page bends, with a sliver of dark at the top and bottom of the seam.
2. **The fold.** This is the "opening bend" taken all the way. It is your page that becomes the corridor, so for a beat you can read it on the walls.
3. **Speed ramp.** Slow push in, peak speed exactly at the 2027 gate, then hard braking into 2028. The field of view widens as we accelerate and narrows as we arrive, which is what sells the stop.
4. **Two years as two events.** We pass *through* 2027: the gate and the numeral rush past and the plate clicks. We *arrive* at 2028: the plate clicks again as the page lands.
5. **Landing.** The camera overshoots by a hair and settles. The frame's glow takes about three seconds to calm down. The plate becomes the dock.
6. **Reach for Return.** Hover or focus "Return to present" and the two lines lean inward.

Cinematic devices, all in the one shader: motion blur along the direction of travel with a slight colour spread, a horizontal lens flare through the far light as the gate passes, a vignette, fine grain, and a dark floor and ceiling with faint rays streaming from the vanishing point.

## The wait

We do not leave until the destination is ready. If the projection is slow, the page stays creased, the seam breathes, and the date still reads today. The plate shows the current stage and real elapsed seconds, with a "Stay in the present" button. Choose **Prototype options → Projection → Slow** to see it. The stages here are scripted. In the extension they map onto the job states `hypothesis.py` already records (`queued`, `retrieving`, `generating`, `complete`, `failed`).

## Hypothesis behind the future page

By late 2028 a repository page is somewhere you run a project before you read it.

- **Try it here.** The README's first example runs in place. Press "Run the example".
- **Steps point at code.** When the run finishes, select any step. The page shows the file that performed it and opens that path under `packages` in the file list.
- **The file list says what things are for.** Purpose lines replace last-commit messages. "History" switches back to the commits captured today, labelled as captured.

Everything carried over from today (names, counts, About, README text) is unchanged, and the simulation does not forecast numbers. Scenario, assumptions, the countercase and three present-day signals sit behind "About this future" in the dock.

## Atmosphere on light and dark

The corridor's floor and ceiling are dark on both themes; the walls are whatever your page is. At rest, on a dark page the light adds; on a white page added light is invisible, so the shader switches to a saturated tint with a thin core. Resting motion stays within about 20 px of the left and right edges. Nothing moves over the top or bottom, where headers and the dock sit.

## What I borrowed

- **The slit-scan "Stargate" corridor from *2001: A Space Odyssey*** (Douglas Trumbull) is the reference for flying between two walls of streaking light toward a vertical seam. Reference only, no code.
- **GSAP 3.15.1** for sequencing, copied from this project's `node_modules` into `vendor/`. Same version the extension bundles. Licence: https://gsap.com/standard-license
- **`extension/edge-energy.js`.** The wandering filaments and glints on the resting lines are that file's strand maths moved into the fragment shader.
- **SVG `foreignObject` rasterising**, the technique libraries such as html-to-image use, hand-written in `js/seam.js` as a stand-in for `chrome.tabs.captureVisibleTab`.
- Page content is visible text captured from github.com/microsoft/playwright on 11 Nov 2026. Icons are hand-drawn, not Octicons. Paper Shaders is not used; the shader is about 150 lines of GLSL in `js/seam.js`.

## Integrating later

Everything runs locally and fits the extension's current policy (`script-src 'self'`, no remote code, no new permissions).

| Piece | In the extension |
| --- | --- |
| Snapshot | Use the PNG from `fm:entrance-image` and pass it to `seam.setTexture()`. Delete `FM.snapshot`. |
| Shader | `js/seam.js` replaces the Paper lens surface and `edge-energy.js`. |
| Choreography | `js/crossing.js` replaces the portal timeline in `frame.js`. The canvas sits above `.workstation`. |
| Future page | It is live DOM seen through a hole in the canvas. During the flight `.workstation` gets a CSS `scale()` that `crossing.js` keeps in step with the camera. |
| Date | The plate replaces `.portal-content`. `dockPlate()` only needs a target rectangle, so it can land on the header clock instead of a bottom dock. |
| Wait and failure | Drive the plate's status from the hypothesis job state. The failure state (Retry, Open setup) is not built here. |

Two things need a decision:

1. **The return has no fresh snapshot.** The overlay covers the page, so it cannot be captured again. Either keep the entrance bitmap in memory for the session (today it is released after entry) or fly back with plain walls, which is the fallback already built for when capture is refused. I would keep the bitmap.
2. **"Usable the instant the seam shuts"** needs `content.js` to close the modal dialog at that moment and keep a non-modal, click-through host for the half-second afterglow. Today the dialog stays up until the frame asks to exit.
