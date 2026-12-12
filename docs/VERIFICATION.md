# Verification and performance report

Measured 2026-11-11 on the current Windows workstation. Local single-user development run, not production load testing.

## Results

- 16 Python tests passed, including calendar arithmetic, DST gap/fold, leap day, persistent reopen, cross-site canonical identity, selective evidence propagation, contradiction retention, immutable saved snapshots, Bring Back persistence, cache invalidation, worker failure, interrupted-job recovery and stale-job conflict handling.
- The MiroFish adapter test verifies request contracts against a fake local server. It is explicitly **not** a live upstream integration test.
- 11 Playwright browser flows passed on Chromium with zero uncaught page errors. See `evidence/browser-results.json` and `evidence/unit-tests.txt`.
- Hallmark pinned audit: static and rendered application checks report 0 failures, 0 reflex findings and 0 warnings. Rendered at 1280, 1440, 1920 and narrow widths; five screenshots retained under `evidence/hallmark-shots/`. The automated Hallmark route capture is Present Mode. Separate Playwright screenshots cover Future Mode, evidence, Bring Back and a 390px layout.

## Actual measurements

| Measurement | Result | Scope |
|---|---:|---|
| Cached page retrieval p50 | 3.03 ms | 60 sequential loopback HTTP JSON requests |
| Cached page retrieval p95 | 4.49 ms | Warm local cache; excludes browser paint |
| Maximum sampled retrieval | 10.74 ms | No concurrent-user load |
| Local evidence reconciliation | 7.87 ms | One illustrative-rule job; not LLM simulation |
| Server resident working set | 25.95 MiB | One idle process snapshot after restart; excludes browser/test tools |
| Server peak working set | 25.97 MiB | Since this process started; not a load-test maximum |
| Model calls during prototype operation | 0 | No paid model or Zep service connected |
| Model usage charges incurred by prototype | $0 | No inference requests; not an estimate of future operating costs |
| Real MiroFish Deep Future latency/cost/memory | Unmeasured | Live run pending approved services |

The functional browser capture reported approximately ordinary-app response times, but navigation-to-paint was not instrumented as a formal percentile metric. Do not reuse the HTTP timing as an inference or rendering benchmark.

## Design review

The paired clock makes the horizon visible, the projected content is independently branded, and the inspector keeps assumptions and evidence attached to claims. Bring Back is now placed above the long evidence/history sections so it is reachable immediately after selecting a claim. Input contrast and disabled states were corrected following the audit. The UI has native labels, visible focus, a reduced-motion rule and dialog keyboard behavior; this is not a full accessibility certification or a user study.

The present prototype uses repeated document rows across its five categories. Richer category-specific pages, richer entities and better mobile controls remain product work. Mobile is outside the requested MVP, but narrow rendering and overflow were checked.

## Failures found and resolved

- A malformed scheme could be interpreted as a hostname with an invalid port. Destination validation now rejects it.
- A browser assertion read dialog content before an asynchronous comparison request completed. The test now waits for the comparison heading.
- Hallmark found an insufficient field-border contrast, a wrapping experiment button, disabled-state styling and inconsistent spacing. Corrections pass its final rendered audit.
- Race-condition coverage demonstrates that an older job cannot overwrite a newer committed revision; it becomes an explicit conflict.

## Limitations that remain

No MiroFish social-agent simulation has run. The parser is real upstream code; the local scenario rules are not the upstream engine. Current observed evidence verifies repository identity and root licensing only; it is insufficient support for a commercial forecast. User notes are not automatically fetched or authenticated. There is no semantic contradiction resolver, continuous external evidence ingestion, calibrated probability model or demonstrated predictive accuracy.

Bring Back plans are generic but actionable research templates tied to a claim snapshot, not evidence of market demand. The browser is a local navigable simulation renderer, not a general-purpose embedded browser. Persistent job records survive restart; interrupted jobs are marked for rerun rather than automatically resumed. SQLite is appropriate for this local scope, not a demonstrated multi-user deployment.

The requested weighted quality score is intentionally not fabricated. Coherence and uncertainty handling have engineering tests; usefulness requires users, predictive validity requires leakage-aware retrospective and prospective evaluations, and resource efficiency of real simulation remains unknown.

## Primitive feedback

Used Primitive's existing `saveSource` and `appendEvaluation` service functions after a local database backup. Preserved existing source fields and status history. Added 8 missing repositories and appended 11 evaluations: 94 source records before, 102 after. New records are researched, not globally approved for adoption. All evaluation inserts were read back and verified; see `evidence/primitive-feedback.json`. No Primitive application code or schema was changed.
