# PawCircle: sponsor the wait, verify the love

**A working digital-fundraising system for Malaysian animal rescuers, built on the competition's starter data and a documented synthetic generator: three small models and a static web app with no per-call inference fee and a realistic hosting budget.**

Live demo: `https://scottishr.github.io/pawcircle/` (every payment, pet, sponsor and amount is simulated; models run in the browser).
Code (MIT): `https://github.com/Scottishr/pawcircle` · End-to-end notebook: Project Files (`pawcircle-engine.ipynb`).
Demo video: https://youtu.be/0hdQ_04FuBs

## The problem

Malaysian shelters and individual rescuers carry the cost of feeding, treating and re-homing pets that wait a long time for adoption. Pet lovers and local brands cannot see which pet needs money now, nor trust "engagement" that can be bought. We turned the Adoption Prediction data into a decision: **which pet will wait longest, how much care does it need, and how do we get someone to fund that wait?**

## Three loops, one pipeline

**1. Sponsor the wait (donor).** Every pet in the demo has a live urgency score from a LightGBM model: P(stays 3+ months), P(no adoption after 100 days) and an expected care-days estimate. A donor opens a pet page and gives RM 10–100 (Stripe test mode, labelled). The receipt shows the fee and the net amount that reaches the pet's care goal: *N days of care*.

**2. Verified share → sponsor match (sponsor).** After donating, the donor shares a generated share card. A fictional sponsor brand puts RM 0.50 behind each **verified** share, capped at RM 150 per pet and by a sponsor budget. Verification is the differentiator: a LightGBM bot filter scores 22 behavioural signals (dwell, mouse entropy, honeypot, browser fingerprints, IP/device reuse) and blocks scripted "shares" before any money is matched.

**3. Rescue studio (rescuer).** A rescuer pastes a listing, uploads photos and gets a PawScore (0–100 shareability) plus a photo coach that flags blur, occlusion, humans in frame, subject not centred and no focus. A premium digital portrait (RM 15, 10% to PetFinder.my, instant digital download, nothing printed or shipped) is the only paid rescuer feature. The fundraiser is purely digital: no merchandise, warehousing or delivery. The app is a static site with no backend server or accounts; the ledger is in `localStorage` and all models run on the device.

## Data science

**Urgency (long-stay risk).** Target: 5-class `AdoptionSpeed` on 14,993 labelled 2019 profiles. Validation uses `StratifiedGroupKFold(5)` **grouped by RescuerID**, because one rescuer posts many pets and a random split leaks; the 3,972-row test set shares no rescuer with train. Features (71) are deployable at inference: listing fields, description statistics, a small urgency lexicon, and 19 image statistics from a 128 px canvas, all reproducible in the browser. Google Vision labels (ablation only) add ~0.01 AUC (0.707 vs 0.698) but need a paid API, so we left them out. LightGBM (multiclass) is exported as JSON trees (644 KB) and interpreted by a 40-line TypeScript function; max |Δ| vs Python is 0.002 on 300 sampled rows.

| Urgency, rescuer-grouped 5-fold | Value |
| --- | --- |
| AUC, long-stay (classes 3+4) | **0.698** |
| AUC, no adoption after 100 days | **0.762** |
| Brier / ECE (long-stay) | 0.220 / 0.018 |
| Quadratic weighted kappa (5-class) | 0.338 |
| MAE of expected care days | 45.3 days (prevalence baseline 46) |

Ranking is useful and calibrated on a noisy target; absolute care-days are weak, so the app shows uncertainty.

**Appeal (PawScore + photo coach).** An EfficientNet-B0 (ImageNet pre-trained) is fine-tuned on 9,912 Pawpularity photos, 5 folds × 7 epochs, 224 px. Head 1 regresses score/100 (BCE); head 2 predicts the 12 composition flags (BCE) that feed the coach. OOF RMSE is **19.26** (Pearson **0.383**, Spearman **0.331**), beating mean (**20.59**), ridge-on-flags (**20.59**), and 46-feature classical GBM (**20.94**); composition-flag AUCs reach 0.948 (Human), 0.944 (Collage), 0.926 (Near), 0.923 (Occlusion), 0.850 (Face), and 0.828 (Eyes). We exported ONNX fp32 (15.3 MB) and static QDQ int8 (4.6 MB); int8 degraded depthwise convs and ran 4× slower on CPU (43.5 vs 10.8 ms), so the app deploys `appeal_fp32.onnx` (`4.0e-5` max |Δ| vs PyTorch) in onnxruntime-web WASM, at ~140 ms per photo in Chromium (10.8 ms on a server CPU).

**Bot filter.** LightGBM on 22 behavioural signals, trained on a documented synthetic session generator (60% humans, 40% bots, 35% stealthy, imitating human dwell and mouse statistics; 3% label noise), 5-fold CV. Deterministic rules (honeypot, dwell < 3 s, automation fingerprint, rate limits) run first. The product operating point keeps ≥95% of humans verified. AUC 0.967 overall; stealth bots vs humans 0.824; obvious bots 0.92. Synthetic labels are an upper bound; the Trust page runs the filter live.

**Sponsor-budget backtest.** With RM 50,000 of sponsor money and RM 6/pet/day of care, funding pets in model order funds 64 pets (8,315 care-days), **92% of them long-stay (3+ months)**, versus 52% for random order and 67% for a photo-count/age heuristic. Top-10% precision is 82% vs 51% random; this measures ranking value on out-of-fold predictions, not causal impact.

## Unit economics

**Who pays.** Donors give RM 10–100 per gift; fictional sponsor brands pay RM 0.50 per verified share (cap RM 150/pet); rescuers pay RM 15 for the premium digital portrait, 10% to PetFinder.my. **Money flow:** donor → Stripe (test mode) → fee 3% + RM 1.00 per domestic Malaysian card → net to the pet's care goal; sponsor match → same goal; simulated payout to the rescuer. **PawCircle keeps 0% of donations.** Platform revenue in production would be the premium-portrait fee and optional sponsor CPM, neither taken from donations.

**Simulated in the demo:** Stripe test-mode checkout, the sponsor matching pool, rescuer payouts and the localStorage ledger. Production adds Stripe Connect payouts, webhooks and consent; card fees (3% + RM 1.00) come out of the gift, and Connect payouts (≈0.25% + RM 1.50 each) are paid when money moves, not by the platform.

**Estimated monthly operating cost:** RM 220 hosting at 1,000 visitors, RM 300 at 10,000, and RM 500 at 50,000, plus a RM 200 admin allowance. These are planning estimates, excluding payment fees, tax and legal costs; browser inference has no per-call fee. Under the calibrated 1.6% conversion and RM 25 gift scenario, funds raised are RM 397 per 1,000 visitors. Assuming linear scaling, monthly operating costs are about 106% of funds at 1,000 visitors, 13% at 10,000 (RM 500 / RM 3,970) and 4% at 50,000 (RM 700 / RM 19,850). These are scenarios, not observed outcomes. The video’s ≈21,000-visitor break-even line is withdrawn because revenue and costs at scale are unvalidated.

**What 1,000 visitors raise.** Monte Carlo (20,000 draws) over visit-to-gift conversion (0.8–1.6% conservative, 1.2–3.5% base, 2–5% optimistic, times a 1.2–2.5× intent multiplier for pet pages; calibrated to M+R Benchmarks 2026: 1.6% of nonprofit website visitors donate), log-normal gift size (median RM 10–60), share rate 2–18%, match RM 0.50, cap RM 150, Stripe fee 3% + RM 1.00.

| Net funds per 1,000 visitors (RM) | P10 | P50 | P90 | Mean |
| --- | --- | --- | --- | --- |
| Conservative | 142 | 269 | 477 | 294 |
| Base | 660 | **1,278** | 2,362 | **1,411** (≈ $316) |
| Optimistic | 2,368 | 4,038 | 6,606 | 4,298 |

The notebook base case estimates RM 1,411 net funds per 1,000 visitors, but assumes 4.2% conversion, 2.6 times the calibrated benchmark. A 2–3 shelter pilot is the next step to measure conversion and gift size. The Economics page has a live calculator so judges can change the assumptions.

## UX and functionality (working, tested in a browser)

Pages: Home, Pets, pet page (donate, share card, sponsor match, photo coach), Rescue studio, Sponsors (budgets, bot raid, ledger), Trust (session lab), Economics, Method; responsive and keyboard-friendly. A bot raid of 30 scripted shares blocks 30/30 bots, verifies 10/10 humans and matches RM 5; each session is scored in ~15 ms, and the whole raid takes under a second.

## Limits

Open risks: domain shift from 2019 shelter data and 2021 page-view popularity; weak care-days; synthetic bot labels that need recalibration on real moderation logs; assumption-based conversion and gift size; and a production build that needs payment webhooks, consent and PDPA/GDPR review. All pets, shelters, sponsors and stories in the demo are fictional, and the competition's Data page explicitly allows synthetic member profiles and simulated payments. No live PetFinder.my pages were scraped and no competition photos appear in the public demo (showcase portraits are custom editorial visuals).

## What would make this win, and fund

The sponsor-match-with-bot-filter is a gap in the public notebooks, which stop at risk scores and heuristics. PawCircle turns the model into a business: a donor loop, a sponsor loop and a rescuer loop, each with a number attached. With a pilot, the same code runs for any shelter that can upload listings.

Code MIT, write-up CC BY 4.0, per the competition rules. **AI assistance is disclosed:** code, analysis and text were developed with AI assistance; the human author reviewed, ran and owns every result, and prompts and notebooks are public.
