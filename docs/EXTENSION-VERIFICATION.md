# Extension verification

Checked 2026-11-11. The actual Manifest V3 extension was loaded into an isolated persistent Playwright Chromium profile. No personal browser profile was modified.

## Passed

10 extension flows cover:

- Pairing with the running local service.
- Same-tab overlay without changing the original URL; unrelated URL query data is excluded.
- Projected navigation, evidence inspection and persisted discoveries.
- Bring Back inside the extension layer, with a saved research plan.
- Return preserves an unsaved input and restores its focus.
- Motion preference persists; Escape closes the layer.
- System reduced-motion preference disables animation; repeated toggles work.
- Real extension fetch without a key is rejected, as are untrusted website origins.
- Offline service displays an honest failure and a working return control.
- The extension frame loads on a synthetic page with a restrictive frame policy in the tested Chromium build.

The 16 existing Python tests and 11 standalone workstation browser flows also pass after the shared app/API changes. Machine-readable extension results: `../evidence/extension/results.json`.

## Issues found and corrected

Chromium extension GET requests can omit Origin. Checking Origin alone did not enforce pairing for those requests; the server now also checks Fetch Metadata, with a real extension-fetch regression check. An initial worker startup issue was removed by avoiding top-level await. A text-encoding conversion was corrected in the shared application source.

## Deliberate test limits

Activation tests invoke the toolbar's injection/message sequence from its own service worker. Actual mouse interaction with personal Chrome's toolbar and OS keyboard-shortcut dispatch remain manual checks. Pages are synthetic local fixtures, not proof of live Google/GitHub compatibility or arbitrary-site coverage. No Chrome Web Store review has occurred. The frame-blocked recovery path exists, but the restrictive-policy fixture did not block the frame in the tested build, so its six-second fallback is not counted as an independently verified flow.

Screenshots include the date transition, future overlay, Bring Back, and offline recovery. They use synthetic data. No pairing key is visible in the captures.

The original extension pass used local illustrative rules. The generation pass below adds real local-model hypotheses. Live MiroFish simulation and predictive validation remain incomplete.


## Site transformation pass

Twelve extension flows cover capture, sources, README, file links, view switching, query history and session cleanup, including 390px layouts. Supported-origin fixtures run from an isolated test copy with Google/GitHub host access to emulate toolbar activeTab authorization. The shipped manifest retains activeTab and loopback-only host permission. Live anonymous GitHub capture succeeded for microsoft/playwright with fourteen file entries and fourteen README sections. Google returned its automation challenge, so live Google capture remains unverified in this test environment. Desktop and mobile screenshots were inspected.

## Generated experiences · version 0.4.0

20 Python tests, 12 extension flows and 11 standalone browser flows passed. New backend checks cover supported routes, invalid citations/layouts, source retrieval failure without publication, persistent cache reuse, generated-claim inspection, saving and Bring Back with all module citations. Regression suites disable live generation; they do not stand in for a successful model call.

Separately, an actual qwen3.5:4b run retrieved current official sources and completed draft plus review. The real GitHub Playwright page was captured and transformed into a generated workflow selector. Clicking choices and using arrow keys updated the preview, source dialogs showed retrieved excerpts, Bring Back opened the generated claim, the 390px view did not overflow, and Return removed the layer. A dark Google fixture used real source retrieval and generation for Playwright; selection, Sources/All filters, mobile layout and return passed. The Google fixture is not evidence of live Google capture.

Screenshots: `../evidence/extension/github-generated-after.png`, `github-generated-mobile.png`, `generated-evidence.png`, `google-generated-dark.png`, `google-generated-mobile.png`. Reports: `live-results.json`, `generated-search.json` in the same folder. No pairing credentials are included.

The first small-model draft reversed a source trade-off. A second review call corrected that observed failure, but the review uses the same model and does not guarantee factual accuracy. Generated choices remain conditional previews. Website-wide autonomous redesign, unrestricted topic retrieval and MiroFish integration are not claimed.
