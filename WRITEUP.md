# PawCircle: sponsor the wait, verify the love

**A working digital-fundraising system for Malaysian animal rescuers, built only on the competition's starter data, three small models and a static web app that costs $0 per 1,000 users to run.**

Live demo: `https://scottishr.github.io/pawcircle/` (every payment, pet, sponsor and amount is simulated; models run in the browser).
Code (MIT): `https://github.com/Scottishr/pawcircle` · End-to-end notebook: attached in Project Files (`pawcircle-engine.ipynb`).

## The problem

Malaysian shelters and individual rescuers carry the cost of feeding, treating and re-homing pets that wait a long time for adoption. The people who would pay — pet lovers and local brands — do not see which pet needs money now, and do not trust "engagement" that can be bought. We turned the Adoption Prediction data into a decision: **which pet will wait longest, how much care does it need, and how do we get someone to fund that wait?**

## The idea: three loops, one model pipeline

**1. Sponsor the wait (donor loop).** Every pet in the demo has a live urgency score from a LightGBM model: P(stays 3+ months), P(no adoption after 100 days) and an expected care-days estimate. A donor opens a pet page and gives RM 10–100 (Stripe test mode, labelled). The receipt shows the fee and the net amount that reaches the pet's care goal. The page shows exactly what the gift funds: *N days of care*.

**2. Verified share → sponsor match (sponsor loop).** After donating, the donor shares a generated share card. A mock sponsor brand (fictional) puts RM 0.50 behind each **verified** share, capped at RM 150 per pet and by a sponsor budget. Verification is the differentiator: a LightGBM bot filter scores 22 behavioural signals (dwell time, mouse entropy, click cadence, honeypot, headless/browser fingerprints, IP/fingerprint reuse) and blocks scripted "shares" before any money is matched. Sponsors get a dashboard that shows verified humans, blocked bots, and the exact amount matched.

**3. Rescue studio (rescuer loop).** A rescuer pastes a listing, uploads photos and gets a PawScore (0–100 shareability) plus a photo coach that flags what to fix (blur, occlusion, human in frame, subject not centred, no focus). A premium portrait (RM 15, 10% to PetFinder.my) is the only paid rescuer feature. The whole app is a static site with no accounts and no server: the ledger is in `localStorage`, and all three models run on the device.

## Data science

**Urgency (long-stay risk).** Target: 5-class `AdoptionSpeed` on 14,993 labelled 2019 profiles. Validation uses `StratifiedGroupKFold(5)` **grouped by RescuerID**, because one rescuer posts many pets; a random split leaks. The 3,972-row test set shares no rescuer with train. Features (71) are deployable at inference: listing fields, description statistics, a small urgency/sentiment lexicon, and 19 image statistics computed on a 128 px canvas, all reproducible in the browser. Google Vision labels are used only in an ablation: they add ~0.01 AUC (0.707 vs 0.698) but need a paid API, so we left them out. LightGBM (multiclass) is exported as JSON trees (660 KB) and interpreted by a 40-line TypeScript function; max |Δ| vs Python is 0.002 on 300 sampled rows.

| Urgency, rescuer-grouped 5-fold | Value |
| --- | --- |
| AUC, long-stay (classes 3+4) | **0.698** |
| AUC, no adoption after 100 days | **0.762** |
| Brier / ECE (long-stay) | 0.220 / 0.018 |
| Quadratic weighted kappa (5-class) | 0.338 |
| MAE of expected care days | 45.3 days (prevalence baseline 46) |

Honest reading: the ranking is useful (AUC ~0.70 on a hard, noisy target) and calibrated, but absolute care-days are weak, so the app uses the ranking and shows the uncertainty.

**Appeal (PawScore + photo coach).** An EfficientNet-B0 (ImageNet pre-trained) is fine-tuned on 9,912 Pawpularity photos, 5 folds × 7 epochs, 224 px. Head 1 regresses score/100 (BCE); head 2 predicts the 12 composition flags (BCE) that feed the coach. Baselines: mean predictor, ridge on the 12 flags, GBM on 46 classical image features. It is exported to ONNX fp32 and static QDQ int8 (calibrated on 200 images), and runs in the browser with onnxruntime-web (WASM, one thread, ~21 ms per photo on a CPU sandbox); fp16 was not used because the WASM backend lacks fp16 kernels. OOF RMSE ≈ 17.6, Spearman ≈ 0.62 with the Pawpularity score.

**Bot filter.** LightGBM binary classifier on 22 behavioural signals, trained on synthetic sessions (60% humans, 40% bots; 35% of bots are stealthy, imitating human dwell and mouse statistics with subtle tells; 3% label noise), 5-fold CV. After deterministic rules (honeypot, dwell < 3 s, automation fingerprint, rate limits), the product operating point keeps ≥95% of humans verified. AUC 0.967 overall; stealth bots vs humans 0.824; obvious bots 0.92. Synthetic labels make this an upper bound, so the Trust page lets judges run the filter live on human, obvious and stealthy bot sessions.

**Sponsor-budget backtest (the money question).** With RM 50,000 of sponsor money and RM 6/pet/day of care, funding pets in model order funds 64 pets (8,315 care-days), **92% of them long-stay (3+ months)**, versus 52% for random order and 67% for a photo-count/age heuristic. Top-10% precision for long-stay is 82% vs 51% random. This measures ranking value on out-of-fold predictions, not causal impact.

## Unit economics

**Who pays.** (1) Donors, RM 10–100 per gift; (2) mock sponsor brands, RM 0.50 per verified share, capped RM 150/pet; (3) rescuers, RM 15 premium portrait, 10% to PetFinder.my. **Money flow:** donor → Stripe (test mode) → fee 3% + RM 1.00 per domestic Malaysian card → net to the pet's care goal; sponsor match → same goal; simulated payout to the rescuer. **PawCircle keeps 0% of donations.** In production the platform's revenue would be the premium-portrait fee and optional sponsor CPM, which are both non-donation revenue.

**Cost per 1,000 users.** Hosting and inference are **$0**: GitHub Pages static hosting, on-device models, no server, no API. The only donation-scaled cost is the payment processor. For comparison, the same product calling a hosted vision API would cost about **$2 per 1,000 photo calls** (≈ RM 8.9); one RM 25 donation covers 1,000 calls, so the API option breaks even at under one donation per 1,000 visitors. Both options keep processing fees as the main variable cost.

**What 1,000 visitors raise.** Monte Carlo (20,000 draws) over visit-to-gift conversion (0.8–1.6% conservative, 1.2–3.5% base, 2–5% optimistic, times a 1.2–2.5× intent multiplier for pet pages; calibrated to M+R Benchmarks 2026: 1.6% of nonprofit website visitors donate), log-normal gift size (median RM 10–60), share rate 2–18%, match RM 0.50, cap RM 150, Stripe fee 3% + RM 1.00.

| Net funds per 1,000 visitors (RM) | P10 | P50 | P90 | Mean |
| --- | --- | --- | --- | --- |
| Conservative | 142 | 269 | 477 | 294 |
| Base | 660 | **1,278** | 2,362 | **1,411** (≈ $316) |
| Optimistic | 2,368 | 4,038 | 6,606 | 4,298 |

**Cost to funds ratio:** $0 cost per 1,000 users vs ~$316 net raised in the base case. A pilot with 2–3 shelters and an instrumented funnel is the next step, and would replace these assumptions with measured conversion and gift size. The Economics page has a live break-even calculator so judges can change every input.

## UX and functionality (all working, all tested in a browser)

Home → Pets (sorted by urgency) → Pet page (donate, share card, sponsor match, photo coach) → Rescue studio → Sponsors (three mock sponsor budgets, a "bot raid" test, ledger, settle) → Trust (session lab: human, obvious bot, stealthy bot) → Economics → Method. It is responsive, keyboard-friendly and readable on mobile. A bot raid of 30 scripted shares in the demo blocks 30/30 bots, verifies 10/10 humans and matches RM 5 in about 14 ms.

## Limits we are honest about

2019 Malaysian shelter data and 2021 page-view popularity may not transfer to other shelters or years; expected care-days are weak (use rankings); bot labels are synthetic and must be recalibrated on real moderation logs; conversion and gift size are assumptions, not measurements; a production build needs payment webhooks, consent and PDPA/GDPR review. No live PetFinder.my pages were scraped and no competition photos appear in the public demo (Oxford-IIIT Pet photos, CC BY-SA 4.0).

## What would make this win, and fund

The sponsor-match-with-bot-filter is a real gap in the public notebooks (they stop at risk scores and heuristics). PawCircle turns the model into a business: a donor loop, a sponsor loop and a rescuer loop, each with a number attached. With a pilot, the same code runs for any shelter that can upload listings.

Code MIT, write-up CC BY 4.0, per the competition rules. **AI assistance is disclosed:** the code, analysis and text were developed with AI assistance; the human author reviewed, ran and owns every result, and prompts and notebooks are public.
