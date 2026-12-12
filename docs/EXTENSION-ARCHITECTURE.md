# Chrome extension vertical slice

Decision: 2026-11-11. The product is browser-first. Desktop shells and application-wide transformation are out of scope.

## Flow

The toolbar action uses activeTab and scripting to inject an idempotent content script only when invoked. That script places a modal dialog in a closed shadow root and loads the packaged extension application in an iframe. The original page is inert while the modal is open. Closing removes the host and restores focus without navigating or rewriting the original document.

The frame reuses the existing workstation source files through `build-extension.mjs`. Future navigation changes only the simulation's state and address field. No remote HTML or JavaScript is executed inside the frame. External evidence links open explicitly as real research destinations.

The service worker mediates a fixed allowlist of local JSON API routes. It accepts application requests only from its own packaged frame in a tab with an active Future Mode session. It never accepts arbitrary remote fetch URLs. Pairing settings are available only from the extension options page, and storage is restricted to trusted extension contexts.

## Pairing boundary

The backend creates a persistent random token next to its database. The local setup page supplies it to the user for manual pairing. Extension API calls send it as a bearer credential. The server checks explicit extension Origin headers and cross-context Fetch Metadata, because Chromium extension GET requests can omit Origin. Unpaired extension requests and website-origin requests are rejected. Same-origin workstation requests continue working.

The server remains loopback-only, has no permissive CORS policy, and does not allow arbitrary website origins even if a token is supplied. Pairing does not defend against another process running as the same OS user, which can already access the local data files.

## Context and data minimization

On activation, retain hostname/path and title; extract the search term only on Google. Discard arbitrary URL query strings and fragments. Supported pages also provide theme, font, bounded geometry, up to eight visible Google results or fourteen GitHub file entries and fourteen README text blocks. Raw HTML is not collected. With motion enabled, a screenshot of the visible tab is captured immediately before the overlay opens. It is held in worker memory, consumed once by the packaged frame and rendered through Paper Shaders Lens Distortion. It never enters the local backend or model. GSAP coordinates the distortion, date and reveal. The frame disposes the GPU texture on completion, cancellation or failure. Unconsumed captures expire after fifteen seconds. Reduced motion skips capture. Tab context is kept in extension session storage and removed on exit/tab close. Secrets stay in trusted extension storage and are not sent to content scripts or embedded in ZIP files.

A bounded excerpt is sent to the paired loopback backend and local Ollama model. Raw captures remain in memory during generation. Generated hypotheses and retrieved public evidence are persisted in the local world database. Public GitHub repository identifiers determine fixed GitHub API requests; Google queries currently select from the limited supported topic evidence adapters. No browser cookies, credentials or raw snapshots are sent to those public evidence endpoints.

## Evidence-to-experience generation

`hypothesis.py` runs durable queued jobs separately from the illustrative world updater. It retrieves current public repository metadata, README, platform design-direction articles and supported topic documentation. At least two readable sources are required. The local model generates schema-constrained JSON, then reviews the draft against the evidence. The server validates structure and source references before atomically persisting the hypothesis, its claim and cited evidence. This review is not independent fact verification or forecast calibration.

The model selects overview, roadmap or comparison and generates the interface heading, choices and preview tasks. The extension renders these with escaped text and packaged components; no generated scripts or raw HTML run. Jobs are reused by page/query/scenario revision/day. Failed or interrupted jobs expose retry. Generation that finishes against a changed scenario revision does not publish. Generated claims support existing save/Bring Back flows, but manual research-note reconciliation remains available only for the original illustrative claims.

## Transition and motion

The first entrance cycles through dates over approximately one second. Re-entry shortens the transition. The target is the same local calendar date two years ahead, with leap-day clamping; the persistent live clock is backed by the existing DST-aware server logic. The visual date journey is not represented as a job progress estimate. If service work takes longer, the target date holds with a preparation message.

A single ripple runs during entry; a low-amplitude edge glow remains. Text, controls and page layout do not oscillate. The user can turn ambient motion off, and prefers-reduced-motion removes the motion. Errors keep Return to present reachable; a host-level recovery screen handles frame startup failure.

## Limits

Live local-model generation is verified on public GitHub and Playwright search topics. Most other category pages still share the small illustrative claim dataset. Broad topic retrieval, arbitrary-site redesign, actual MiroFish agent runs and calibrated forecasts remain pending. The original page may update itself while covered. Tests use isolated Chromium; reloading an installed extension in personal Chrome is a user step.

References: Chrome's official activeTab and cross-origin network request documentation; Playwright's official Chrome extension testing guide. See the research links in the conversation and project verification report.
