# Future Mode · Seam prototype

A standalone, replayable motion prototype for Future Mode. It lives in this folder only. Nothing under `extension/` was changed, so the approved 0.10.0 build is still there to compare against.

## Run it

From the `future-mode` folder:

```bash
node seam-prototype/serve.mjs
```

Then open http://127.0.0.1:4391/ in Chrome. (Or double-click `START-SEAM-PROTOTYPE.cmd` in this folder, which does both.)

## First action

Press the **Future Mode** switch at the top right. Press it again, or press Escape, to come back. Alt+Shift+F also toggles, as in the extension.

Things to try:

- Type something in "Go to file" and scroll a little before you press the switch. It is all still there when you return.
- In the future, press **Run the example**, then select a step.
- Hover **Return to present** and watch the edges.
- **Prototype options** (top right) switches the page between light and dark, slows the projection so you can see the waiting state, and turns motion off.

## What is in here

| File | What it does |
| --- | --- |
| `index.html`, `css/harness.css` | Browser-toolbar stand-in, date plate, dock, "About this future" sheet |
| `js/page.js`, `js/page-data.js`, `js/page-css.js` | The repository page, drawn from text captured on github.com/microsoft/playwright |
| `js/future.js`, `css/future.css` | What exists only on the 2028 page |
| `js/seam.js` | The shader that draws the seam, and the page snapshot |
| `js/crossing.js` | Entry, wait, rest, return, Escape and motion preferences |
| `verify.mjs`, `evidence/` | Replay script and the frames and results it produced |
| `DESIGN-NOTE.md`, `VERIFICATION.md` | The two notes |

URL options for quick comparisons: `?theme=dark`, `?slow=1`, `?motion=off`.
