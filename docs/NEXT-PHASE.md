# Next phase: prove the simulator's contribution

The first slice proves workstation behavior, not foresight. Do not call the complete master brief finished: its live MiroFish simulation proof and evidence-grounded generative Deep Future remain open.

## Proposed bounded MiroFish trial

Use the pinned upstream commit `7657031ac01184afe2cb220f5ee3545573b5e843`, Python 3.11/3.12 in its own environment, a separately approved OpenAI-compatible model endpoint and a dedicated Zep project. Do not reuse unrelated credentials or private platform databases. Public documentation only; no customer or private 88BUTTERFLY material.

Proposed seed: Playwright, Stagehand and a small browser-integration market, with source documents captured at known times. Three short Reddit-platform rounds first, no graph-memory writes during the first proof, no forced reruns. Upstream preparation can itself make many model calls: a round cap alone is not a spend cap. Establish provider-side limits, a request/token budget, wall-clock timeout and cancellation behavior before starting. A cost estimate remains unavailable until the selected model and actual prompt/profile volumes are measured.

Verified contract:

1. `POST /api/graph/ontology/generate` with multipart files and simulation_requirement; returns project_id. Calls a model.
2. `POST /api/graph/build` to construct the Zep graph; poll `/api/graph/task/<task_id>`.
3. `POST /api/simulation/create` with project_id and platform flags.
4. `POST /api/simulation/prepare` with simulation_id; poll **POST** `/api/simulation/prepare/status` (the route decorator, rather than a contradictory docstring, is authoritative).
5. `POST /api/simulation/start` with simulation_id, platform, max_rounds, force=false and graph-memory update disabled.
6. `GET /api/simulation/<simulation_id>/run-status`; retrieve actions/report with the upstream services after completion.

The delivered adapter covers steps 3–6. It deliberately does not create accounts, upload documents, start services or connect to a model automatically. Graph project creation, live report normalization and validated publication into the world remain implementation work.

## Decision criteria

Compare the agent simulation against the same explicit-rule baseline. Examine whether it reveals useful additional hypotheses, preserves entity identity, cites the supplied evidence accurately and handles conflicting evidence. Human review must distinguish plausible narration from supported inference. Log every model/provider/version, request count, tokens, cost, latency, peak memory and failure.

The requested evaluation weights are coherence 30%, evidence/uncertainty 25%, interactive usefulness 20%, responsiveness 15%, resource efficiency 10%. Do not publish an aggregate quality score until a rubric, independent raters and representative tasks exist. Passing consistency tests does not establish prediction accuracy.

Before claiming accuracy, run a retrospective evaluation with evidence frozen at historical cutoffs, held-out outcomes, leakage checks, appropriate baselines and predeclared scoring. Model training-data leakage makes retrospective results insufficient by themselves; prospectively record forecasts as well.

## Priorities after the trial

1. Add authorized retrieval with bounded network access, immutable source snapshots and independent source verification.
2. Normalize real MiroFish output into structured claim proposals, validate references, retain disagreements and require review before publication.
3. Add richer company/product/event identities and dependency edges once the narrow domain demonstrates value.
4. Improve decision usefulness through interviews with intended users and their actual Bring Back plans.

Defer spatial worlds, distributed model hosting, autonomous computers, mobile applications, broad internet coverage and public deployment. Revisit Astryx if the interface outgrows native controls. Keep model routers deterministic until measurements show that Laya/Jev improves routing decisions.
