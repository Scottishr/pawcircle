# PawCircle — sponsor the wait, verify the love

Digital fundraising for Malaysian animal rescuers, built for the Kaggle **PetFinder.my - AI Fur Good** research hackathon. Live demo (static, free hosting, all payments simulated): **https://scottishr.github.io/pawcircle/**

Three small models run entirely in the browser, so monthly hosting and inference cost **$0 per 1,000 active users** (GitHub Pages for public repos, within its fair-use limits). A donor gifts RM 10–100 (Stripe test mode) to a pet with an estimated care-days need; a mock sponsor matches RM 0.50 behind each **verified** share; a bot filter protects sponsor budgets; rescuers get a PawScore and photo coach for their listings.

## What is here

| Path | Contents |
| --- | --- |
| `web_src/` | Vite + React + TypeScript app (all pages, on-device models via JSON trees and onnxruntime-web) |
| `docs/` | The built static site served by GitHub Pages (output of `npm run build` in `web_src/`) |
| `notebook/` | `pawcircle-engine.ipynb` (end-to-end Kaggle notebook), `build_nb.py` (generator), kernel metadata |
| `model/` | Trained model exports (`urgency_model.json`, `botfilter.json`, `appeal_fp32.onnx`), metrics, plots |
| `code/` | Python: feature engineering, urgency model, appeal model, bot filter, unit economics |
| `WRITEUP.md` | Competition write-up (≤1,500 words) |
| `docs/research-notes.md` | Research notes, rules, sources and assumptions |

## Reproduce

```bash
# 1. Models (Python 3.10+, needs the Kaggle starter datasets under data/)
pip install pandas numpy scikit-learn lightgbm torch torchvision onnx onnxruntime
python code/urgency_model.py      # LightGBM, rescuer-grouped 5-fold  -> outputs/urgency_model.json
python code/botfilter.py          # synthetic engagement data           -> outputs/botfilter.json
python code/economics.py          # Monte Carlo + sponsor-budget backtest -> outputs/economics.json
# The appeal model (EfficientNet-B0, exported to ONNX fp32) is trained by notebook/pawcircle-engine.ipynb on a GPU
# 2. Web app
cd web_src && npm install && npm run dev
npm run build                     # writes ../docs
```

Or open `notebook/pawcircle-engine.ipynb` on Kaggle (GPU T4, internet on) with the `petfinder-ai-fur-good` competition data attached; it reproduces every number, plot and export.

## Numbers at a glance

| Model | Headline (honest) |
| --- | --- |
| Urgency (long-stay risk) | LightGBM, rescuer-grouped 5-fold AUC 0.698 (long-stay), 0.762 (no adoption after 100 days), ECE 0.018, MAE 45 days (baseline 46) |
| Appeal (PawScore) | EfficientNet-B0 → ONNX fp32 (15.3 MB), runs in the browser (~140 ms/photo in Chromium WASM), OOF RMSE 19.26 (mean 20.59, classical GBM 20.94), Pearson 0.383, Spearman 0.331 |
| Bot filter | LightGBM on 22 behavioural signals, AUC 0.967 (synthetic), stealth bots 0.824; 95%+ of humans verified |
| Sponsor budget backtest | RM 50,000 funds 64 pets in model order, **92% long-stay** vs 52% random |

## Honest limits

Data is 2019 Malaysian shelter records and 2021 page-view popularity; rankings may not transfer across shelters or years. Expected care-days are weak, so the app uses rankings. Bot labels are synthetic and must be recalibrated on real moderation logs. Conversion and gift size are explicit assumptions (calibrated to M+R Benchmarks 2026), not measured revenue for PawCircle. A pilot with 2–3 shelters is the next step. No live PetFinder.my pages were scraped; no competition photos appear in the public demo.

## Licence and credits

Code **MIT** (see `LICENSE`). Write-up and docs **CC BY 4.0**. Demo photos: Oxford-IIIT Pet dataset (Parkhi et al., 2012), CC BY-SA 4.0; see `web_src/ATTRIBUTION.md`. The Kaggle starter data is for competition use only.

Built by Scarttish. Payments use Stripe test mode; sponsors, pets, shelters and donors are fictional.
