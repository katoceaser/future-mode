# Future Mode: listing draft for Last Company on Earth

## One line

See any website two years from now: a Chrome extension backed by a forecasting engine with a measured track record.

## The idea

Every team redesigning a site is guessing what "current" will look like by the time they ship. Future Mode replaces the guess with a forecast. Open it on any website and it shows what that page is likely to add or drop by November 2028, in design and in content, each with a probability.

The forecasts come from the Future Predictor, which tracks 191 well-known websites through the Internet Archive and learns how they actually changed between 2020 and 2026. It was tested the honest way: it predicted November 2026 from November 2024, and the predictions were compared with the real 2026 pages.

- **27% less error** than assuming nothing changes, on 7,476 predictions across 178 sites (trend plus an open-weight language model).
- **20% less error** with the trend alone, which is what powers live forecasts for any other site.
- **Every forecast is fingerprinted** in a public ledger the day it is made, so it can be checked in 2028 without dispute.

## What the web looks like in November 2028

Share of the 191 tracked sites expected to have each feature, now and in two years:

| Feature | Nov 2026 | Nov 2028 (expected) |
| --- | --- | --- |
| Styles adapt to the visitor's dark-mode setting | 35% | 60% |
| Modern image formats (AVIF, WebP) | 40% | 64% |
| Scroll-driven animation or view transitions | 14% | 32% |
| Cascade layers in CSS | 24% | 40% |
| Variable fonts | 42% | 58% |
| Mentions a copilot, assistant or chatbot | 18% | 32% |
| Wide-gamut colour (oklch, color-mix, display-p3) | 36% | 49% |
| Container queries | 44% | 57% |
| Embedded video | 28% | 42% |
| Email sign-up field | 15% | 30% |

Already near saturation and barely moving: CSS grid (83%), design tokens (77%), large rounded corners (85%), heavy use of gradients (76%).

The pattern: the next two years are less about new visual styles and more about techniques that respect the visitor (dark mode, faster images) and motion tied to scrolling, plus AI assistants moving from niche to common.

## What you are adopting

- **Future Predictor** (Python, no dependencies): monthly forecast job on GitHub Actions, backtesting, model gating (a new model is only used if it beats the trend), public forecast publishing. Works with any OpenAI-compatible model, a local Ollama, or no model at all. About $0.10 a month with a cloud model.
- **Future Mode** (Chrome extension): the 2028 forecast panel on any public page, live reading of 42 facts that matches the predictor exactly (checked on 32,718 archived facts), plus a research workstation with scenarios, an evidence inspector and "Bring Back" research plans.
- MIT licence. Setup guide in `ADOPT.md`.

## Where it could go

- A paid tier with forecasts for a customer's own site and competitors, refreshed monthly.
- More tracked sites per industry, so forecasts compare a site with its peers.
- Chrome Web Store release; agency and design-team plans.

## Honest limits

- Forecasts are base rates: what usually happens to similar sites. They know nothing about one company's plans.
- The expected 2028 shares are averages of probabilities, so they are smoother than any single year will be.
- 42 facts is a deliberately narrow, checkable view of a website, not its whole design.
