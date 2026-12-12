# Adopt Future Mode

Future Mode is a Chrome extension that shows how the website you are on is likely to look and read two years from now. It has two parts, both MIT-licensed:

| Part | What it does | Where |
| --- | --- | --- |
| **Future Predictor** | Once a month, forecasts 42 yes/no facts (20 content, 22 design) for about 200 tracked websites, and publishes the forecast and its trend rates. | the `future-predictor` repo |
| **Future Mode** | The Chrome extension. Shows the 2028 forecast for the current page: the published one for tracked sites, a live reading plus the trend for any other public page. | this repo |

## Track record

The predictor is scored by backtest: predict November 2026 from November 2024, then compare with the real 2026 pages (178 pages, 7,476 predictions). Error is the Brier score; "removed" is how much of the error of assuming nothing changes the method removed.

| Method | Removed |
| --- | --- |
| Trend + Gemma 4 26B (tracked sites) | 27% |
| Trend alone (any other page) | 20% |

Each forecast is fingerprinted (SHA-256) in a public ledger the day it is made, so it can be marked in 2028 without dispute.

## Run your own copy

What you need: a GitHub account. Optional: an OpenRouter (or other OpenAI-compatible) API key for the model blend, about $0.10 a month at current prices. Without a key the forecast runs on the trend alone, for free.

1. **Fork both repos** (`future-predictor` and `future-mode`).
2. **Set up the predictor's monthly job.** Follow "Run it yourself" in the predictor's README: add your model key, and publish the forecasts to a public repo of yours with a deploy key. The job runs on the 1st of each month; run it once by hand to check.
3. **Load the extension.** Chrome → `chrome://extensions` → Developer mode → Load unpacked → choose the `extension` folder. Details: [Install the Chrome extension](INSTALL-EXTENSION.md).
4. **Point it at your forecasts.** Open the extension's settings and set "Forecast repository" to your public forecasts repo (`owner/name`). Save and test.
5. **Use it.** On any public page, click the Future Mode icon or press Alt+Shift+F.

The 2028 forecast needs nothing else. The research workstation (scenarios, evidence inspector, Bring Back plans) also needs the local service: `python server.py`, then pair the extension in its settings. See the [README](README.md).

## Change what it tracks

- **Sites:** edit `pages.json` in the predictor, run `python -m predictor collect` (downloads archived snapshots; slow, the Internet Archive limits speed), then `python -m predictor backtest` to re-score.
- **Facts:** the 42 rules live in `predictor/features.py` and, for live reading, `extension/features.js`. Change both, then run `node tests/features-parity.mjs <path to predictor>` to confirm they still read every snapshot identically.
- **Model:** set `PREDICTOR_MODEL` in the predictor repo. A new model is backtested before use and only blended in if it beats the trend.

## Limits

- Forecasts are base rates: the trend is what usually happens to similar facts across the tracked sites. It knows nothing about a particular company's plans.
- Live readings only see stylesheets the browser lets the extension read; missing ones are reported and their facts left out. Content facts need English pages.
- The extension is not on the Chrome Web Store; it is loaded unpacked.
