**A working digital-fundraising system for Malaysian animal rescuers, built on the competition's starter data and a documented synthetic generator: three small models and a static web app that needs no server, with an honest production cost model.**

Live demo: [scottishr.github.io/pawcircle](https://scottishr.github.io/pawcircle/) (every payment, pet, sponsor and amount is simulated; models run in the browser).
Code (MIT): [github.com/Scottishr/pawcircle](https://github.com/Scottishr/pawcircle) · End-to-end notebook: [Project Files: pawcircle-engine.ipynb](https://www.kaggle.com/code/scarttish/pawcircle-petfinder-my-ai-fur-good-engine).
Demo video: [youtu.be/0hdQ_04FuBs](https://youtu.be/0hdQ_04FuBs)

## The problem

Malaysian shelters and individual rescuers carry the cost of feeding, treating and re-homing pets that wait a long time for adoption. Pet lovers and local brands cannot see which pet needs money now, nor trust "engagement" that can be bought. We turned the Adoption Prediction data into a decision: **which pet will wait longest, how much care does it need, and how do we get someone to fund that wait?**

## Three loops, one pipeline

**1. Sponsor the wait (donor).** Every pet has a live urgency score from a LightGBM model: P(long stay: 31 days or more, or not adopted by day 100) and an expected care-days estimate. A donor gives RM 10–100 (Stripe test mode, labelled). The receipt shows the fee and the net amount that reaches the pet's care goal: *N days of care*.

**2. Share, then sponsor match (sponsor).** After donating, the donor shares a generated card. A fictional sponsor puts RM 0.50 behind each verified share, capped at RM 150 per pet. A LightGBM bot filter scores 22 behavioural signals (dwell, mouse entropy, honeypot, fingerprints, session flags) and blocks scripted shares before matching. The demo is client-side: the ledger is `localStorage` and the filter is an on-device approximation, so real verification needs server checks (Turnstile validation, OAuth identity).

**3. Rescue studio (rescuer).** A rescuer pastes a listing, uploads photos and gets a PawScore (0–100 shareability) plus a photo coach that flags blur, occlusion, humans in frame, subject not centred and no focus. A RM 15 digital portrait (10% to PetFinder.my, instant download) is the only paid rescuer feature. The fundraiser is purely digital: no merchandise, warehousing or delivery, and no accounts.

## Data science

**Urgency (long-stay risk).** Target: 5-class `AdoptionSpeed` on 14,993 labelled 2019 profiles. Validation uses `StratifiedGroupKFold(5)` **grouped by RescuerID**, because one rescuer posts many pets and a random split leaks. Features (71) are deployable at inference: listing fields, description statistics, an urgency lexicon and 19 image statistics from a 128 px canvas, all reproducible in the browser. Google Vision labels (ablation only) add ~0.011 AUC (0.709 vs 0.698) but need a paid API, so we left them out. LightGBM (multiclass) is exported as JSON trees (644 KB) and read by a 40-line TypeScript function; max |Δ| vs Python is 0.002 on 300 sampled rows.

| Urgency, rescuer-grouped 5-fold | Value |
| --- | --- |
| AUC, long stay (classes 3+4) | **0.698** |
| AUC, no adoption after 100 days | **0.762** |
| Brier / ECE (long stay) | 0.220 / 0.018 |
| Quadratic weighted kappa (5-class) | 0.338 |
| MAE of expected care days | 45.29 (prevalence baseline 49.84) |

The winning private QWK is 0.453, so 0.338 is useful but mid-field. Classes 3+4 are 31 days or more, not "3+ months". Ranking is the strong result; absolute care-days are weak, so the app shows uncertainty.

**Appeal (PawScore and photo coach).** An EfficientNet-B0 fine-tuned on 9,912 Pawpularity photos (5 folds, 224 px). One head regresses score/100, a second predicts 12 composition flags for the coach. The target is normalised profile page views, a measure of engagement, not adoption, and no study links it to adoption speed. OOF RMSE is **19.26** (Pearson 0.383) against 20.59 for the mean baseline; the winners reach 16.82. Composition-flag AUCs reach 0.948 (Human) and 0.923 (Occlusion). We deploy the fp32 ONNX (15.3 MB) in onnxruntime-web WASM; int8 (4.6 MB) ran 4x slower on CPU. With the 28 MB WASM runtime a cold visit moves about 47 MB, and ~140 ms per photo was measured on desktop Chromium only.

**Bot filter.** LightGBM on 22 behavioural signals, trained on a synthetic generator (60% humans, 40% bots, 3% label noise), 5-fold CV. AUC 0.967 is an upper bound from synthetic data; the UI threshold is 0.5, not the 0.0216 operating point behind the 95% and 99.7% figures. The Trust page runs it live.

**Sponsor-budget backtest.** RM 50,000 of sponsor money at RM 6 per pet per day (a basic-care rate; SPCA Selangor quotes RM 250 a month for a cat) funds 64 pets for 130 days each (4.3 months): 8,315 care-days, 92% of them in classes 3+4, versus 52% for random order and 67% for a photo-count/age heuristic. This measures ranking value on out-of-fold predictions, not causal impact.

## Unit economics

**Who pays.** Donors give RM 10–100 per gift; a fictional sponsor pays RM 0.50 per verified share (cap RM 150 per pet); rescuers pay RM 15 for the portrait, of which 10% (RM 1.50) goes to PetFinder.my. **Money flow:** donor, then Stripe (test mode), then a 3% + RM 1.00 fee, then the pet's care goal. Connect payouts in Malaysia add RM 6.00 per active connected account + 0.25% + RM 1.50 per payout, so a RM 10 gift nets RM 8.70 (13% in fees); FPX through Billplz (RM 1.25) is cheaper. PawCircle keeps 0% of donations; its revenue is the portrait fee and a sponsor CPM.

**Hosting is not $0.** The demo runs on GitHub Pages, whose terms do not allow an online business, and a static host cannot receive Stripe webhooks. The lean production stack is Cloudflare Pages + Workers Paid (US$5 a month minimum) + R2; a Supabase + Vercel stack costs US$45 a month. Our monthly budget is RM 90 / 220 / 600 at 1,000 visitors (low / base / high), including domain, email and monitoring; RM 120 / 300 / 850 at 10,000 and RM 180 / 500 / 1,500 at 50,000. On-device inference adds no per-call cost.

**Break-even.** At 1,000 visitors, 1.6% convert (the M+R 2026 all-site benchmark) with a RM 25 median gift: 16 gifts net RM 372 after fees, and 50 shares at RM 0.50 add RM 25, for RM 397 raised. Costs are RM 220 hosting + RM 200 admin = RM 420, about 106% of funds raised. Platform revenue is estimated at RM 16 per 1,000 visitors, against RM 420 in hosting and admin, leaving an RM 404 deficit at that scale. The video’s ≈21,000-visitor break-even line is withdrawn because revenue and costs at scale are unvalidated. If net funds scale at the calibrated benchmark of RM 397 per 1,000 visitors, operating costs are about 13% at 10,000 visitors (RM 500 / RM 3,970) and 4% at 50,000 (RM 700 / RM 19,850). These are scenarios, not observed results. The notebook base case assumes 4.2% conversion, 2.6x the benchmark, so RM 1,411 per 1,000 visitors is optimistic. Sponsor pricing also needs care: Facebook CPM in Malaysia is RM 5–20, so RM 0.50 per share assumes 25–100 impressions. SST (8% on taxable digital services above RM 500,000 turnover; RM 15 becomes RM 16.20), corporate tax (24%, or 15% and 17% bands for qualifying SMEs) and PDPA apply once real money moves.

## UX and functionality (tested in a browser)

Pages: Home, Pets, pet page (donate, share card, sponsor match, photo coach), Rescue studio, Sponsors (budgets, bot raid, ledger), Trust (session lab), Economics, Method. Responsive and keyboard-friendly. A bot raid of 30 scripted shares blocks 30/30 bots, verifies 10/10 humans and matches RM 5; each session is scored in ~15 ms.

## Limits

Open risks: domain shift from 2019 shelter data and 2021 page-view popularity; weak care-days; synthetic bot labels that need real moderation logs; assumption-based conversion, gift size and sponsor price; and a production build that needs Stripe written approval (its restricted-business list covers charitable fundraising and Malaysia is not among the countries where Stripe supports charitable-purpose fundraising), payment webhooks, consent, PDPA duties (breach notice within 72 hours; a data protection officer above 20,000 data subjects) and a legal review of payouts to rescuers. Donations to unapproved individuals are not tax-deductible under section 44(6). All pets, shelters, sponsors and stories are fictional, and the competition's Data page allows synthetic profiles and simulated payments. No live PetFinder.my pages were scraped and no competition photos appear in the public demo (showcase portraits are custom editorial visuals).

## What would make this win, and fund

The sponsor-match with bot filter is a gap in the public notebooks, which stop at risk scores and heuristics. PawCircle turns the model into a business: a donor loop, a sponsor loop and a rescuer loop, each with a number attached. A 2–3 shelter pilot is the next step to replace our assumptions with measured conversion and gift size.

Code MIT, write-up CC BY 4.0, per the competition rules. **AI assistance is disclosed:** code, analysis and text were developed with AI assistance; the human author reviewed, ran and owns every result, and prompts and notebooks are public.
