# PetFinder.my — AI Fur Good: submission verification

Last checked: **18 December 2026**. This file records verified status, not a claim that every requirement is already closed.

## Official requirements and status

| Requirement | Current evidence / status |
|---|---|
| One published Kaggle Writeup, up to 1,500 words | Published writeup is updated; current source is [`WRITEUP.md`](WRITEUP.md). Recheck Kaggle's counter after any edit. |
| Media Gallery: cover, product screenshots, YouTube walkthrough ≤3 minutes | Cover, screenshots and replacement video are included in the submission. The linked video is public. It still contains an outdated ~21,000-visitors/month break-even line; the writeup explicitly withdraws that line. Do not treat the video's break-even claim as current. |
| Public Kaggle Notebook, reproducible and runs end to end | **Pending final verification.** V4 completed successfully; v5 is a private full run in progress. Kaggle requires a public notebook and states that an attached private notebook becomes public after the deadline. Confirm v5 succeeds and is attached to Project Files. Do not change its privacy before the deadline without Scott's clear authorization. |
| Live working project link, kept online through judging, plus public repository | Pages currently responds successfully and its app/model assets are reachable. The repo is public. GitHub Pages has no guaranteed uptime through judging; keep the repo public and Pages enabled, and recheck availability through the anticipated judging period. |
| Who pays, money flow, simulated hooks, validation, hosting/inference costs vs funds | Explained in [`WRITEUP.md`](WRITEUP.md). Donations, sponsor pool and payouts are simulated; the live demo does not collect real money. The live Economics page no longer estimates visitor break-even. |
| Purely digital fundraising; no live-site scraping | Demo uses digital-only flows and fictional pets/shelters/sponsors; no live PetFinder.my pages were scraped. |
| No credentials in writeup or attached notebook | Avoid putting any API keys, passwords or private credentials in public materials. Re-scan before final submission. |
| Open-source licensing | Repository code uses MIT; writeup states CC BY 4.0. Competition rules require a license that permits commercial use, subject to the rules' data/model exceptions. |

## Deliverables

- Kaggle Writeup source: [`WRITEUP.md`](WRITEUP.md)
- Public project repository: https://github.com/Scottishr/pawcircle
- Live demo: https://scottishr.github.io/pawcircle/
- Kaggle notebook: https://www.kaggle.com/code/scarttish/pawcircle-petfinder-my-ai-fur-good-engine
- Replacement YouTube video: https://youtu.be/0hdQ_04FuBs
- Cover, screenshots and video preparation files: `media/`

## Remaining checks before calling it fully green

1. Verify v5 completes successfully, inspect its outputs, and confirm the correct notebook is attached to the Kaggle Writeup. Preserve its current private setting until explicit authorization or the competition's automatic publication at the deadline.
2. Recheck the public demo and its ML/runtime assets periodically; it must remain reachable through judging. No host can guarantee future uptime.
3. Confirm Kaggle still reports the writeup as published and under 1,500 words after any changes.
4. The video still has the withdrawn visitor break-even line; the written submission clearly retracts it. If a corrected replacement video becomes practical, update the gallery and writeup link together.

Official pages: https://www.kaggle.com/competitions/petfinder-ai-fur-good and https://www.kaggle.com/competitions/petfinder-ai-fur-good/rules
