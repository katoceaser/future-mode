# Future Mode

Local temporal-workstation prototype for 88BUTTERFLY / System Foundry.

**Status: Chrome extension with evidence-backed local-model hypotheses. The full MiroFish-backed MVP is not complete.**

The Chrome extension opens a same-tab future layer with captured site content, projected navigation and a return control. It retrieves public evidence and uses an installed Ollama model to generate a page-specific hypothesis, proposed choices and preview steps. The model selects one of three supported compositions; the renderer retains Google/GitHub styling. Start with [Install the Chrome extension](INSTALL-EXTENSION.md). Verification runs in isolated Chromium. This is not published to the Web Store.

## Open or run

The development instance runs at http://127.0.0.1:4388.

From this directory:

```powershell
python -m pip install -r requirements.txt
python server.py
```

Python 3.11+ is required. `tzdata` supplies IANA timezone rules on Windows. Existing illustrative views work offline; generated hypotheses require public evidence retrieval and a running Ollama service with an installed model. This machine was verified with qwen3.5:4b, without cloud model calls. The app is bound to loopback only. Stop the foreground server with Ctrl+C. State lives in `data/world.sqlite3`; preserve that file for continuity. This directory is an isolated Git repository; it has no remote and is not published.

## Try generated page experiences

Reload the unpacked extension in Chrome, refresh the original page, then toggle Future Mode on a public GitHub repository or a Google search for Playwright. The captured page appears immediately; local generation continues in the background. Choose a proposed path, inspect its source excerpts and assumptions, or bring the hypothesis back as a research plan. Results are reused per page, query, scenario revision and day. Other Google topics currently need more evidence coverage and display an unavailable state. Model-selected compositions are bounded previews, not arbitrary generated website code.

## Try the complete local flow

1. Review Present Mode's real source links, then select **Enter future**.
2. Search for Playwright, inspect its evidence, and save the discovery.
3. Visit Research or Repositories: each view uses the same canonical claim.
4. Create an experiment with faster or slower adoption and compare with Baseline. The date stays fixed at present plus two calendar years.
5. Add a contradictory research note. It remains **Unknown**, and only affected claims/dependencies are revised; the conflict stays visible.
6. Choose **Bring Back to present** to save and download a seven-part research plan. No mission or external action is executed.
7. Restart the server and revisit saved discoveries: snapshots, plans and world revisions persist.

Unsupported destinations such as amazon.com receive an Unknown fallback. Future pages are independently branded templates, not authentic future websites. Present websites open in a separate tab; there is no embedded unrestricted web browser or live automatic crawl.

## What is real, and what remains

| Requirement | Current implementation |
|---|---|
| Two-year tether | Calendar arithmetic with leap-day, DST gap/fold tests; browser IANA timezone |
| Present/Future switch | Working; Present links open real websites |
| Persistent future | SQLite entities, claims, revisions, notes, scenarios and discoveries |
| Temporal Browser | Five category views of a small AI developer-tool ecosystem; domain navigation, search and back |
| Evidence inspector | Observed repository snapshots versus Unknown user notes; assumptions, dependencies, history |
| Instant Future | Revision/date-keyed persistent page cache |
| Asynchronous updates | Background local rule calculation with atomic publication, stale-input conflict and restart recovery |
| Bring Back | Persisted seven-part draft research plan and JSON download |
| MiroFish integration | Simulation HTTP adapter contract-tested against a fake server; no MiroFish source included (evidence chunking is our own `chunking.py`) |
| MiroFish agent proof | **Not run**: requires approved model endpoint and Zep project; fake-server tests are not live integration evidence |
| Generated experience | Live public evidence retrieval, local Ollama draft/review, citation validation, selectable paths in three supported compositions |
| Forecast quality | **Not validated**: model hypotheses and illustrative rules are conditional scenarios, not calibrated forecasts |
| Evidence reconciliation | Preserves notes and propagates uncertainty using fixed rules; no semantic fact verification |
| Deep Future | Real agent-driven retrieval/simulation/validation pipeline remains pending |
| 88BUTTERFLY | No connection, mission submission or execution |

## Verification and documentation

```powershell
python -m unittest discover -s tests -v
npm ci --ignore-scripts
npx playwright install chromium
npm run test:browser
```

Browser tests use a separate database under the workspace's `work/` directory and a temporary server on port 4390. No user world data is cleared. Exact npm package versions and integrity hashes are locked.

- [Architecture and boundaries](docs/ARCHITECTURE.md)
- [Chrome extension architecture](docs/EXTENSION-ARCHITECTURE.md)
- [Repository reuse assessment](docs/REUSE-ASSESSMENT.md)
- [Licensing assessment](docs/LICENSING.md)
- [Performance and verification](docs/VERIFICATION.md)
- [Next phase and MiroFish trial](docs/NEXT-PHASE.md)
- [Primitive research payload](docs/primitive-research-updates.json)
- [Browser screenshots and machine-readable results](evidence/)

No MiroFish (AGPL) source is included; the evidence parser it once supplied was replaced with original code. The project still has no release licence, and connecting a MiroFish service would need review. See the licensing assessment before adopting a release model.
