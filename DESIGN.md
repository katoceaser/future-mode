# Future Mode site transformation · November 2026

This direction supersedes the workstation layout below for Google and GitHub.

The job is to recognize the original page immediately and explore one possible evolution two calendar years ahead. Google retains its search field, result hierarchy and source column. GitHub retains its breadcrumb, file list and README. A compact date strip identifies the simulation. Scenario controls live in Research tools.

Google uses its familiar neutrals (#202124, #303134, #e8eaed, #bdc1c6) and link blue (#99c3ff) in dark mode, with corresponding light tokens. GitHub uses Primer-like surfaces (#0d1117, #151b23), border (#3d444d), text (#f0f6fc) and link blue (#79c0ff). Typography uses the captured computed font family, with Arial for search and Segoe UI for repository fallbacks. Monospace appears only in time and code. Type sizes follow the site hierarchy: 20px search titles, 14px snippets, 22px repository title, 28px README heading.

The authored hypothesis is that concise, inspectable context moves closer to the content being researched. Sources and captured repository text are labeled as present-day observations. Future outcomes retain their hypothesis label. The signature is the date transition, followed by a restrained peripheral glow.

Desktop search: compact mode strip, familiar search masthead, source column and outlook alongside it.
Repository: compact mode strip, breadcrumb and navigation, captured files and README, context alongside.
Mobile: natural document flow, working view selectors, wrapped mode controls.

The frontend-design skill guided the composition and screenshot review. Primer was used as a reference without adding a React dependency. Trend references are available in the in-product design rationale:
- https://primer.style/product/getting-started/
- https://github.blog/changelog/2026-07-09-ask-copilot-for-a-repository-overview/
- https://blog.google/products-and-platforms/products/search/explore-web-generative-ai-search/

Critique: capturing only dark mode produced a generic substitute. Bounded visible source content now feeds dedicated site renderers. Version 0.4 retrieves real public repository documentation and official design-direction sources at runtime. The local model generates a specific conditional hypothesis and selects a comparison, overview or roadmap composition. This is a constrained design generator, not arbitrary website synthesis.

The generated experience uses interface copy: a task heading, short instruction, selectable paths and preview steps. GitHub places this directly above its files in a native-looking repository section. Google places it before captured source results. Explanation, evidence excerpts, assumptions and the countercase open on demand. A compact simulated-experience label stays visible. Selecting a path changes the preview; it does not run agents or modify the real repository. Keyboard tab selection and narrow layouts follow the existing site tokens. Additional animation is deferred until this evidence-to-experience flow is useful.

---

# Future Mode workstation

Audience: researchers and founders exploring conditional technology scenarios. Job: browse a projection, inspect its basis, and bring a testable idea back to today.

Extension direction accepted in conversation: browser-only, same-tab layer. The entrance cycles through calendar dates toward the two-year horizon. A single faint ripple accompanies entry; a subtle edge glow remains, with optional slow opacity motion. Content itself stays still. These restrained atmospheric effects supersede the original blanket no-glow rule below. Reduced-motion and a user motion toggle are required. The return control and Simulation status remain visible at the top.

Palette: paper #f4f6f8, panel #ffffff, ink #182b3a, muted #506574, line #c9d4dc, future blue #265c79. Present mode uses neutral slate; future mode uses a muted blue field. No glow, gradients, stock imagery or fictional performance metrics.

Typography: Bahnschrift for the clock and restrained display headings, Segoe UI for reading and controls, Consolas only for time data. System fallbacks keep the prototype offline.

Layout: full-width application header, paired present/future time strip, one address bar, destination rail, browsing canvas, evidence inspector. A single mode control is always visible. The paired calendar clock is the signature: it represents the exact temporal tether rather than decorative futurism.

```
Future Mode                             Present / Enter future
Present clock -------- two calendar years -------- Future clock
Back   [ destination or topic                              ] Go
Destinations | projected page                    | Evidence
             | linked claims and experiments    | Assumptions
             |                                  | Bring Back
```

Critique before implementation: a dashboard of metrics would misrepresent uncertainty and hide the central browser action. Use a navigable document canvas with evidence directly adjacent instead. The interface itself is the product, not a marketing page or drawn imitation of a third-party browser. Native buttons, forms and dialogs supply accessibility without a component dependency. At narrow widths, the inspector flows beneath content; keyboard focus and reduced motion are required.
