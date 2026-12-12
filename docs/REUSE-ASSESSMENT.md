# Repository reuse assessment

Checked 2026-11-11. Exact metadata, commits, README and root-license snapshots are retained in `research/`. This is targeted source/documentation inspection, not a security certification or full dependency audit. Candidate code was not bulk-installed.

Primitive was searched before implementation using its existing local catalog. Browser Harness, Cosmos and AnyScene were present; MiroFish, Playwright, Stagehand, Astryx, Hallmark, OpenBot, OpenDuet and Mesh LLM were absent. No existing Future Mode project appeared in the workspace/project inventory.

## 666ghj/MiroFish
[https://github.com/666ghj/MiroFish](https://github.com/666ghj/MiroFish)

- **Decision:** Partial reuse; full simulation gated
- **Commit:** `7657031ac01184afe2cb220f5ee3545573b5e843`
- **Root license:** AGPL-3.0
- **Maintenance evidence:** last pushed 2026-10-16T03:32:19Z; archived=False. Activity is not a quality guarantee.
- **Reuse/API fit:** Reuse unmodified evidence parser now; graph ingestion, persona/config generation, OASIS runner and report services are the main future reuse targets. Flask REST contract inspected and adapter contract-tested.
- **Requirements:** Python 3.11/3.12, model endpoint, Zep Cloud; OASIS/CAMEL dependencies. Full worker memory and inference consumption unmeasured.
- **Tests, cost and limitations:** High integration cost: translate social-run outputs into validated canonical claims; persistent horizon, dependencies and world revisions are new work. AGPL assessment required before hosting/distribution. No live agent run completed.
- **Owner:** Future Mode / System Foundry; individual maintainer not assigned.

## browser-use/browser-harness
[https://github.com/browser-use/browser-harness](https://github.com/browser-use/browser-harness)

- **Decision:** Deferred
- **Commit:** `c7bb3da435477494450aeb4b19a501fd04bb897d`
- **Root license:** MIT
- **Maintenance evidence:** last pushed 2026-11-11T04:09:46Z; archived=False. Activity is not a quality guarantee.
- **Reuse/API fit:** CLI/MCP browser harness could accelerate an agent using an existing Chrome session. No need for it in deterministic local application tests.
- **Requirements:** Chrome/CDP plus agent harness; authenticated browser access expands the trust boundary.
- **Tests, cost and limitations:** Overlaps with Playwright. Upstream documentation inspected; not installed or executed. Avoid sharing personal browser profiles with future evidence workers.
- **Owner:** Future Mode / System Foundry; individual maintainer not assigned.

## microsoft/playwright
[https://github.com/microsoft/playwright](https://github.com/microsoft/playwright)

- **Decision:** Adopted for tests
- **Commit:** `d3ca7ab3750151b3a636e878d6e3a7ba4c60db18`
- **Root license:** Apache-2.0
- **Maintenance evidence:** last pushed 2026-11-11T16:31:39Z; archived=False. Activity is not a quality guarantee.
- **Reuse/API fit:** Use Playwright Chromium for navigation, interaction assertions, downloads, screenshots and latency sampling. Installed exact @playwright/test 1.65.0; upstream main snapshot is separate and not the installed release.
- **Requirements:** Node 20+ per inspected upstream; local Chromium. No model or cloud account required.
- **Tests, cost and limitations:** Low integration cost. 11 end-to-end checks passed. Browser launches use a fresh isolated context. Chromium only tested; cross-browser coverage remains future work.
- **Owner:** Future Mode / System Foundry; individual maintainer not assigned.

## browserbase/stagehand
[https://github.com/browserbase/stagehand](https://github.com/browserbase/stagehand)

- **Decision:** Deferred
- **Commit:** `9bb60e2f126e4c6eff7dc8bb0293785194d15057`
- **Root license:** MIT
- **Maintenance evidence:** last pushed 2026-11-11T16:55:35Z; archived=False. Activity is not a quality guarantee.
- **Reuse/API fit:** AI browser SDK useful when deterministic selectors are inadequate; that need has not been demonstrated here.
- **Requirements:** Node/model-backed interaction; browser/session configuration and provider usage need separate evaluation.
- **Tests, cost and limitations:** Medium cost and model latency. Not installed or executed. Adds model-dependent behavior and overlaps with the selected Playwright baseline.
- **Owner:** Future Mode / System Foundry; individual maintainer not assigned.

## meta/astryx
[https://github.com/meta/astryx](https://github.com/meta/astryx)

- **Decision:** Deferred after evaluation
- **Commit:** `804842e605be492c0abe605e4aecc0a0d15ac3d7`
- **Root license:** MIT
- **Maintenance evidence:** last pushed 2026-11-11T18:21:03Z; archived=False. Activity is not a quality guarantee.
- **Reuse/API fit:** Accessible React components and theme tokens are relevant to a larger workstation. Current beta requires React 19+ and peer dependencies.
- **Requirements:** React 19+, core/theme packages and StyleX peer per README.
- **Tests, cost and limitations:** Medium migration cost for this native DOM prototype; no benefit proven for its small control set. Root MIT verified. Component accessibility and bundle size not independently tested.
- **Owner:** Future Mode / System Foundry; individual maintainer not assigned.

## Nutlope/hallmark
[https://github.com/Nutlope/hallmark](https://github.com/Nutlope/hallmark)

- **Decision:** Adopted for QA only
- **Commit:** `04977e15f3dfd6ee4b74c887dac3eb52665d6c92`
- **Root license:** MIT
- **Maintenance evidence:** last pushed 2026-11-11T11:56:16Z; archived=False. Activity is not a quality guarantee.
- **Reuse/API fit:** Pinned audit scripts used for static and rendered application checks, with actual screenshots. User workstation requirements take precedence over marketing-page conventions.
- **Requirements:** Node plus Chromium; its render script requires puppeteer-core, installed only in work/hallmark-qa as QA tooling.
- **Tests, cost and limitations:** Low integration cost. Final static/rendered audit has zero reported failures/reflex findings. This does not certify accessibility or visual quality. Playwright remains the product interaction-test framework.
- **Owner:** Future Mode / System Foundry; individual maintainer not assigned.

## CopilotKit/OpenBot
[https://github.com/CopilotKit/OpenBot](https://github.com/CopilotKit/OpenBot)

- **Decision:** Deferred
- **Commit:** `31892ef814d6bb42fd85498fbc46b0442371ce0f`
- **Root license:** MIT
- **Maintenance evidence:** last pushed 2026-11-11T17:53:41Z; archived=False. Activity is not a quality guarantee.
- **Reuse/API fit:** Self-hostable agent workspace with Docker-backed computers. Could serve future isolated research workers.
- **Requirements:** Docker/application services; model choices and network/secret isolation require review.
- **Tests, cost and limitations:** High integration and operational overlap with existing 88BUTTERFLY execution infrastructure. No platform API contract was supplied or verified, so no integration or execution added. Not installed/tested.
- **Owner:** Future Mode / System Foundry; individual maintainer not assigned.

## CopilotKit/OpenDuet
[https://github.com/CopilotKit/OpenDuet](https://github.com/CopilotKit/OpenDuet)

- **Decision:** Deferred
- **Commit:** `edb912666beb113ebeba65b2884faa4af26da8c6`
- **Root license:** MIT
- **Maintenance evidence:** last pushed 2026-11-10T17:02:16Z; archived=False. Activity is not a quality guarantee.
- **Reuse/API fit:** Proactive agent experience built on OpenBot; upstream says it is now also a UX skin in OpenBot.
- **Requirements:** OpenBot stack; README calls for a CopilotKit Intelligence project for threads/memory.
- **Tests, cost and limitations:** High overlap and account dependencies. Early-development label in README. Do not install alongside OpenBot merely to duplicate a worker environment. Not executed.
- **Owner:** Future Mode / System Foundry; individual maintainer not assigned.

## Mesh-LLM/mesh-llm
[https://github.com/Mesh-LLM/mesh-llm](https://github.com/Mesh-LLM/mesh-llm)

- **Decision:** Deferred
- **Commit:** `c13a72531713df0117f4ebcfeea7a4cb27468fe6`
- **Root license:** Apache-2.0
- **Maintenance evidence:** last pushed 2026-11-11T16:11:38Z; archived=False. Activity is not a quality guarantee.
- **Reuse/API fit:** OpenAI-compatible local inference routing across machines; endpoint documented at localhost:9337/v1.
- **Requirements:** Rust workspace with native Skippy/llama.cpp runtime, model weights and hardware/network benchmarking.
- **Tests, cost and limitations:** High setup cost before a measured throughput bottleneck. No hardware benchmark conducted; not made an MVP prerequisite. Root Apache-2.0 does not clear every model weight.
- **Owner:** Future Mode / System Foundry; individual maintainer not assigned.

## NVIDIA/cosmos-framework
[https://github.com/NVIDIA/cosmos-framework](https://github.com/NVIDIA/cosmos-framework)

- **Decision:** Research only
- **Commit:** `45fecab622f9962ccf005c993f9b28f6345cbe15`
- **Root license:** OpenMDW-1.1
- **Maintenance evidence:** last pushed 2026-11-11T05:23:16Z; archived=False. Activity is not a quality guarantee.
- **Reuse/API fit:** World-model research, potentially relevant to later physical/visual scenarios, not this text workstation.
- **Requirements:** Model-specific GPU, weights and runtime requirements require separate feasibility study.
- **Tests, cost and limitations:** High cost and no immediate MVP fit. Root license is OpenMDW-1.1 (GitHub NOASSERTION). No model downloaded; no runtime or security audit.
- **Owner:** Future Mode / System Foundry; individual maintainer not assigned.

## apekshik/anyscene
[https://github.com/apekshik/anyscene](https://github.com/apekshik/anyscene)

- **Decision:** Out of MVP scope
- **Commit:** `88c1daf0b47b122359c357eb502cfc1b960609a5`
- **Root license:** MIT
- **Maintenance evidence:** last pushed 2026-11-04T06:47:27Z; archived=False. Activity is not a quality guarantee.
- **Reuse/API fit:** Blender scene/previs workflow; future spatial exploration only.
- **Requirements:** README calls for Blender 5+, Node 20+, fal key, ffmpeg, uv and GPU rendering; generation can incur charges.
- **Tests, cost and limitations:** High integration cost with no need for 3D in first MVP. Root MIT; generated assets/provider terms need independent review. Not installed or executed.
- **Owner:** Future Mode / System Foundry; individual maintainer not assigned.

## Fast decision models

Laya identity verified from the existing local package (`laya` 0.3.4) and its primary model card: [convaiinnovations/laya](https://huggingface.co/convaiinnovations/laya). It is a typed decision/classification model, not a text-generating simulator. Local integration code loads that model ID; no new model was loaded here. The model card identifies Apache-2.0 and cautions about calibration and task limitations. Local cached weight revision was not pinned in this evaluation, so it is not adopted.

Jev is the distinct TypeSafe hosted decision model. [Official model documentation](https://docs.typesafe.ai/models) currently lists `jev-1.14.0` and `jev-1.13.0`, served by `POST /v1/systemone`; [official introduction](https://docs.typesafe.ai/introduction) describes typed Choice/Score/Noul/Box outputs. It is not a replacement for the generative LLM required by MiroFish. No provider connected, no performance claim adopted, no account terms reviewed. Pin a version and benchmark routing on representative requests before considering it.

The prototype needs neither model for cache hits: scenario revision and destination routing are deterministic. A future classifier must earn its cost by reducing expensive simulation calls without missing necessary reconciliations.