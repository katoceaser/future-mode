# Future Mode — local vertical slice

Decision date: 2026-11-11. Isolated prototype; no production deployment or paid service connection.

## Decisions before implementation

The current workspace contains no Future Mode application. Primitive was found at `C:/Users/Owner/Documents/Codex/2026-11-08/files-pasted-by-the-user-primitive/outputs/primitive`. A read-only search of its catalog found Browser Harness, Cosmos and AnyScene; the other named candidates were not present. Catalog presence is not adoption approval. Upstream snapshots and exact commits are in `research/repositories.json`.

Use Python 3.11's HTTP server and SQLite for a single-user, loopback-only prototype; plain browser modules and CSS for the workstation; Playwright as the sole interaction-test framework. This avoids a second web runtime, a broker, a vector database, and a UI framework for a small workbench. Astryx is a credible React 19 option, but would introduce React and StyleX peers into this otherwise native interface. Reconsider when the control surface grows.

```
Workstation -> local JSON API -> persistent entity/claim registry (SQLite)
                                |-> cached projections by scenario + revision
                                |-> bounded background reconciliation worker
                                |-> MiroFish adapter (separate, opt-in service)
```

## Existing upstream versus new work

MiroFish at `7657031ac01184afe2cb220f5ee3545573b5e843` already implements document parsing, Zep graph construction, OASIS social simulation, agent profiles, run state and reports. It does not implement this workstation, a permanent two-year horizon, cross-site canonical claims, or the Bring Back workflow. Its simulation is social-agent interaction, not a validated model of economic causation.

Reuse its unmodified file parser for evidence chunking, with its license and provenance retained. An HTTP adapter will use verified graph/simulation routes. Do not describe the deterministic local scenario calculator as MiroFish simulation. Full upstream runs require a configured model and Zep account and remain unavailable until those services are approved/configured. No silent synthetic substitute for that engine.

## Data and continuity

SQLite stores entities, immutable evidence, scenarios, immutable claim revisions, current claim pointers, discoveries, Bring Back plans, cached pages, jobs and conflicts. Each claim has stable identity, entity, classification, evidence IDs, assumptions, uncertainty, dependencies, scenario, projected time, revision and change reason. Canonical claims are rendered across search, encyclopedia, company, repository and market views. Page renderers cannot mint facts.

The local demonstration uses a small explicit causal rule: adoption assumption changes an illustrative tooling-demand outcome and its dependent integration opportunity. It is an experiment, not an empirical forecast. User-supplied evidence is Unknown/unverified; it cannot become Observed merely because it was pasted. Contradictory notes are preserved for review rather than automatically overwriting an observation. A later model adapter must validate structured claims and citations before atomic publication.

Updates snapshot their input revision, run asynchronously, and publish in one transaction only if the input is still current. Failed/interrupted jobs preserve the last committed projection. Cache keys contain the scenario revision and projected local date. Clock movement does not reinitialize the world. Saved discoveries retain the exact historical claim snapshot.

## Time contract

Use IANA timezone calendar arithmetic: convert present instant to local wall time, add two calendar years, clamp February 29 to February 28 where needed. Ambiguous fall-back times choose the earlier instant; nonexistent spring-forward times move forward by the DST gap. Both exceptions are exposed in the clock response. There is no horizon parameter. Historical revisions retain their creation horizon; the live clock advances independently.

## Trust boundaries

Bind only to 127.0.0.1. Validate Host and Origin, require JSON for writes, cap request sizes, and serve a fixed static-file allowlist. No arbitrary server-side URL fetch, remote HTML execution, credentials, purchasing, trading, or OS actions. Present Mode opens actual HTTPS destinations explicitly in another tab and displays timestamped observed source snapshots. Future Mode renders its own branded templates, visibly marked Simulated, with Unknown for unsupported destinations.

Bring Back creates a local research plan containing all seven required fields. It does not submit a mission or execute it. Future 88BUTTERFLY integration must use the approved platform API with a separate authorization step.

## Acceptance and limits

Test calendar/DST edges, process-restart persistence, cross-site claim identity, evidence classification, revision propagation, conflicts, cache invalidation, saved snapshots, Bring Back, async failure/recovery, and browser keyboard flows. Measure actual warm HTTP latency and worker duration. Live MiroFish latency, model cost and predictive accuracy must be marked unmeasured until real runs and retrospective evaluations exist.
