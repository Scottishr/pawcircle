# PetFinder.my — submission verification

Last checked: **19 December 2026**. This checklist records verified status; it does not promise a judging result or uninterrupted hosting.

## Official requirements and status

| Requirement | Current evidence / status |
|---|---|
| One published Kaggle Writeup, up to 1,500 words | **Submitted and verified.** Kaggle showed “Submitted!” after the v5 body update; its editor counter reported 1,414 words. Local [`WRITEUP.md`](WRITEUP.md) is 1,421 whitespace-counted words. |
| Media Gallery: cover, product screenshots, YouTube walkthrough | Existing cover and screenshots remain attached. Scott supplied replacement video URL `https://youtu.be/AMErF2__FeY`; the Writeup body/reference has been updated. **The separate Kaggle Media Gallery player still shows the old video (`0hdQ_04FuBs`)**; it has not been replaced. The new video's runtime/content have not been independently checked. |
| Public Kaggle Notebook, reproducible and runs end to end | **v5 completed successfully.** The attached Project Files card still shows the notebook as **Private**. Kaggle says an attached private notebook becomes public once the competition ends. Privacy was not changed. This remains a timing/disclosure risk until Kaggle automatically publishes it; do not change visibility without Scott’s clear authorization. |
| Live working project link plus public repository | **v5 is live and verified.** Model update `e030a96` and final UI-copy correction `997788c` are deployed on GitHub Pages. Cache-busted page and asset checks matched the local build; the 610,601-byte urgency model and v5 metrics/economics JSON returned HTTP 200. Home shows 91%; Method shows v5 validation values; Economics shows the corrected backtest and says visitor break-even is not estimated. Deployed Rescue Studio and a Pet detail page both scored successfully. No host can guarantee availability through judging. |
| Who pays, money flow, simulated hooks, validation, hosting/inference costs vs funds | Covered in [`WRITEUP.md`](WRITEUP.md). Donations, sponsor pool, pets and payouts are simulated; the demo does not collect real money. “Zero” applies only to per-call on-device inference, not hosting or operating costs. Visitor break-even is not estimated. |
| Purely digital fundraising; no live-site scraping | The public demo uses fictional pets, shelters, sponsors and digital-only flows; no live PetFinder.my pages were scraped. |
| No credentials in public materials | Keep API keys, passwords and private credentials out of the public write-up, notebook and repository. |
| Open-source licensing | Repository code uses MIT; the write-up states CC BY 4.0. Competition rules require a license permitting commercial use, subject to their data/model exceptions. |

## Deliverables

- Kaggle Writeup source: [`WRITEUP.md`](WRITEUP.md)
- Public project repository: https://github.com/Scottishr/pawcircle (final verified commit: `997788c`)
- Live demo: https://scottishr.github.io/pawcircle/
- Kaggle notebook: https://www.kaggle.com/code/scarttish/pawcircle-petfinder-my-ai-fur-good-engine
- Replacement YouTube video: https://youtu.be/AMErF2__FeY
- Cover, screenshots and video preparation files: `media/`

## Remaining risks

1. GitHub Pages uptime through the expected judging period is not guaranteed. Keep the repository public and Pages enabled, and periodically recheck the live demo and inference assets.
2. The Kaggle Media Gallery player still shows the previous video (`0hdQ_04FuBs`) even though the Writeup body links to `AMErF2__FeY`. Replace the gallery item manually in Kaggle; then verify the new video is under 3 minutes and no longer includes the withdrawn break-even claim. The new video's runtime/content have not been verified.
3. The attached notebook remains private until Kaggle’s automatic post-deadline publication. Preserve privacy unless Scott clearly authorizes a change; confirm the automatic publication after the deadline.
4. The existing dependency audit reported one moderate and one high React Router advisory. The final copy-only correction did not change dependencies; review/upgrade before expanding beyond this static demo, with compatibility testing.

Official pages: https://www.kaggle.com/competitions/petfinder-ai-fur-good and https://www.kaggle.com/competitions/petfinder-ai-fur-good/rules
