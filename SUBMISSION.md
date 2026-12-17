# Kaggle submission checklist (PetFinder.my - AI Fur Good)

Deadline: **Feb 28, 2027, 11:59 PM UTC**. The live demo must stay online through judging (~Apr 30, 2027). GitHub Pages is free for public repos within its fair-use limits (1 GB site, 100 GB/month bandwidth, 10 builds/hour), so nothing to pay for.

## What the rules require (verified against the official pages, 18 Dec 2026)

Source: https://www.kaggle.com/competitions/petfinder-ai-fur-good/overview and .../rules and .../data

| Requirement | Where we stand |
| --- | --- |
| One Kaggle Writeup, up to 1,500 words | `WRITEUP.md`, 1,471 words by `wc -w` (~1,440 after stripping markdown) |
| Media Gallery: cover image, product screenshots, YouTube walkthrough <= 3 min | `media/cover.jpg`, `media/gallery/*.jpg`, `media/pawcircle_pitch.mp4` (https://youtu.be/7wC3rHmQFjU (1:45, narrated)) |
| Public Kaggle Notebook under Project Files, runs end to end | `scarttish/pawcircle-petfinder-my-ai-fur-good-engine` is public (`isPrivate: False`), status COMPLETE, GPU run |
| Public Project Link: live system kept online through judging + public GitHub repo | https://scottishr.github.io/pawcircle/ and https://github.com/Scottishr/pawcircle |
| Writeup explains who pays, how money reaches PetFinder.my/shelters/rescuers, which payment/sponsor hooks are simulated, how the model was validated, monthly hosting + inference cost per 1,000 active users vs funds raised | Covered in WRITEUP.md (sections Three loops / Data science / Unit economics) |
| Purely digital fundraising (no physical merchandise, warehousing, delivery) | Care packs are digital care-funding bundles; the premium portrait is a digital download; no shipping |
| No scraping of live PetFinder.my; no live listing data copied | None used; models trained only on the Kaggle starter data |
| Synthetic member profiles and simulated payments allowed | Explicitly allowed on the Data page; the site labels every payment as Stripe test mode and every pet as fictional |
| No API keys, passwords or private credentials in the Writeup or attached notebook | Checked: repo and notebook contain no tokens |
| Code MIT / write-up CC BY 4.0 (winner licence) | `LICENSE` (MIT); write-up states CC BY 4.0 |

## Files

| Item | File |
| --- | --- |
| Write-up (paste as Kaggle Writeup) | `WRITEUP.md` |
| Cover image | `media/cover.jpg` |
| Screenshots | `media/gallery/01_home_hero.jpg` ... `06_economics.jpg` |
| Demo video | `media/pawcircle_pitch.mp4` (user's pitch, 1:45); alternative: `media/pawcircle_demo.mp4` (1:40, screen-recorded site) |
| YouTube kit (title, description, chapters) | `media/youtube_upload_kit.md` |
| Public notebook | https://www.kaggle.com/code/scarttish/pawcircle-petfinder-my-ai-fur-good-engine |
| Public GitHub repo | https://github.com/Scottishr/pawcircle |
| Live demo | https://scottishr.github.io/pawcircle/ |

## Steps

1. **Upload the video to YouTube** (Public or Unlisted). Use the title and description in `media/youtube_upload_kit.md` (it includes the "simulated demo" disclosure). Copy the URL and replace `https://youtu.be/7wC3rHmQFjU` in `WRITEUP.md`.
2. **Kaggle Writeup**: open the competition -> *Writeups* -> *Create a Writeup*. Title: *PawCircle: sponsor the wait, verify the love*. Paste `WRITEUP.md`. Confirm the word counter is <= 1,500.
3. **Project Files**: *Add* -> *Notebook* -> select `scarttish/pawcircle-petfinder-my-ai-fur-good-engine`. (It is already public.)
4. **Media Gallery**: upload `media/cover.jpg`, the six `media/gallery/*.jpg` screenshots and paste the YouTube link.
5. **Links**: make sure the live demo URL and the GitHub repo URL are in the writeup (they are).
6. **Submit**, then open the writeup in an incognito window and click the live demo and notebook links.

## Fact-check notes (verified 18 Dec 2026)

- Stripe Malaysia standard card fee 3% + RM 1.00 domestic (Stripe/FreshBooks fee table, WorldFirst, eWallz). Stripe Connect payouts ~0.25% + RM 1.50 per payout (Tradly Stripe MY guide); disclosed as a production cost.
- M+R Benchmarks 2026: 1.6% of nonprofit website visitors made a donation, $1.33 per visitor (mrbenchmarks.com/website-performance). Used as the base-case anchor.
- All model numbers match the Kaggle GPU run (`appeal_metrics.json`, `urgency_metrics.json`, `botfilter_metrics.json`) and the economics simulation (`economics.json`).
- The pitch video's on-screen numbers match the live site (Coco PawScore 34 / priority 74% / wait 108d, RM 150 cap, RM 1,411 mean, $0 hosting).
- "92% of funding" in the video means 92% of the pets funded are long-stay (92.2% of 64 pets in the RM 50,000 backtest); it is not a share of ringgit. Acceptable, but the writeup says "92% of them long-stay".
- Video says "about 100 ms" per photo; the site measures ~140 ms per photo in Chromium (first inference). Same order of magnitude; the writeup states 140 ms.
