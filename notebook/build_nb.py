"""Build the public Kaggle notebook (jupytext percent format -> ipynb) from the project scripts."""
import re, os, json

SRC = "/home/ubuntu/petfinder/code"
NB = "/home/ubuntu/petfinder/code/kaggle_nb/engine.py"

def rd(p): return open(os.path.join(SRC, p)).read()

def strip_main(code):
    i = code.find("\nif __name__")
    return code[:i] if i > 0 else code

def pathfix(code):
    code = code.replace('OUT = "/home/ubuntu/petfinder/outputs"', 'OUT = "/kaggle/working/out"')
    code = code.replace('f"/home/ubuntu/petfinder/outputs/{split}_imgstats.parquet"', 'f"{OUT}/{split}_imgstats.parquet"')
    code = code.replace('"/home/ubuntu/petfinder/outputs/', '"/kaggle/working/out/')
    return code

def no_local_imports(code):
    code = re.sub(r"\nsys_path_hack = None\n?try:\n    from lexicon import lexicon_feats, LEX_COLS\nexcept Exception:\n    import sys\n    sys.path.insert\(0, os\.path\.dirname\(__file__\)\)\n    from lexicon import lexicon_feats, LEX_COLS\n", "\n", code)
    code = re.sub(r"\nsys\.path\.insert\(0, os\.path\.dirname\(__file__\)\)\nfrom pf_features import feature_columns\n", "\n", code)
    return code

def md(t): return "# %% [markdown]\n" + "\n".join("# " + l if l else "#" for l in t.strip("\n").split("\n")) + "\n"

cells = []
def add_md(t): cells.append(md(t))
def add_code(t): cells.append("# %%\n" + t.strip() + "\n")

add_md("""
# PetFinder.my - AI Fur Good | PawCircle: sponsor the wait, verify the love

This notebook is the **reproducible data-science engine behind PawCircle**, our entry in
[PetFinder.my - AI Fur Good](https://www.kaggle.com/competitions/petfinder-ai-fur-good).
It runs end-to-end on the two starter datasets (Adoption Prediction and Pawpularity) and produces the
models that the public demo (static site, on-device inference) loads.

**What the models do in the product**

| Model | Product job | Validation in this notebook |
|---|---|---|
| Urgency (long-stay risk + care-days) | Decides which pets to feature first, sizes the care-days goal | Rescuer-grouped 5-fold CV, baselines, ablations, calibration, budget backtest |
| Appeal (PawScore + photo coach) | Scores the photo, gives the rescuer photo tips, powers the premium portrait card | 5-fold CV, mean/flags/classical baselines, calibration, ONNX + int8 parity and latency |
| Engagement verifier | Decides whether a share/pledge counts toward a sponsor match (bot/abuse filter) | Synthetic generator (humans vs obvious/stealth bots), grouped CV, operating point |
| Unit-economics simulation | Estimates funds raised per 1,000 visitors vs $0 inference cost | Monte Carlo + RM 50k sponsor-budget backtest on 14,993 historical pets |

All inference runs in the browser (ONNX Runtime Web + a 300 KB JSON tree model), so the
**inference and hosting cost per 1,000 users is $0**; the only cost that scales with donations is the
payment processor fee. This notebook is the evidence behind those claims.
""")

add_code("""
# ============ 0. Setup ============
import sys, os, subprocess, json, time, glob, random, re
def pipi(*pk):
    subprocess.run([sys.executable, "-m", "pip", "install", "-q", *pk], check=False)
for pkg in ["lightgbm", "onnxscript", "onnx", "onnxruntime", "timm"]:
    try:
        __import__(pkg)
    except Exception:
        pipi(pkg)
import numpy as np, pandas as pd, matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import lightgbm as lgb
from sklearn.model_selection import StratifiedGroupKFold, StratifiedKFold
from sklearn.metrics import roc_auc_score, average_precision_score, cohen_kappa_score, brier_score_loss, log_loss

SEED = 42
random.seed(SEED); np.random.seed(SEED)
OUT = "/kaggle/working/out"; os.makedirs(OUT, exist_ok=True)
ROOT = None
for c in ["/kaggle/input/competitions/petfinder-ai-fur-good", "/kaggle/input/petfinder-ai-fur-good"]:
    if os.path.isdir(os.path.join(c, "petfinder-adoption-prediction")): ROOT = c; break
assert ROOT, "Attach the petfinder-ai-fur-good competition data"
AD = os.path.join(ROOT, "petfinder-adoption-prediction"); PAW = os.path.join(ROOT, "petfinder-pawpularity-score")
print("data root:", ROOT, "| lightgbm", lgb.__version__, "| cpu", os.cpu_count(), flush=True)
""")

add_md("""
## 1. Exploratory data analysis

Two starter datasets: **14,993 labelled pet profiles** (2019 Adoption Prediction) with adoption speed
(0 same-day ... 4 no adoption after 100 days) and **9,912 pet photos** with a 1-100 Pawpularity score
(page-view popularity) and 12 composition flags. Key facts that shape the design:

* 28.0% of profiles are class 4 (>100 days, open-ended) and 49.7% wait 3+ months: the long-stay event is
  the *fundraising* target (which pet needs care funding the most), not the adoption ranking per se.
* 5,595 unique rescuers; the test set (3,972 profiles) has **zero rescuer overlap** with train, so any
  validation that lets a rescuer appear in both train and validation folds overstates performance.
* Descriptions are written by rescuers (length median 238 chars); photos range 0-30 per profile.
""")
add_code("""
tr = pd.read_csv(os.path.join(AD, "train/train.csv")); te = pd.read_csv(os.path.join(AD, "test/test.csv"))
paw = pd.read_csv(os.path.join(PAW, "train.csv")).rename(columns={"Subject Focus": "Focus"})
print("adoption train/test:", tr.shape, te.shape, "| rescuer overlap:", len(set(tr.RescuerID) & set(te.RescuerID)))
print("AdoptionSpeed share:", (tr.AdoptionSpeed.value_counts(normalize=True).sort_index().round(3)).to_dict())
print("long-stay >=3 months:", round((tr.AdoptionSpeed >= 3).mean(), 4), "| no adoption after 100d:", round((tr.AdoptionSpeed == 4).mean(), 4))
print("pawpularity:", paw.shape, "| mean", round(paw.Pawpularity.mean(), 2), "std", round(paw.Pawpularity.std(), 2), "| score==100:", round((paw.Pawpularity == 100).mean(), 4))
FLAGS = ["Focus","Eyes","Face","Near","Action","Accessory","Group","Collage","Human","Occlusion","Info","Blur"]
fg = pd.Series({f: float(np.corrcoef(paw[f], paw.Pawpularity)[0, 1]) for f in FLAGS}).sort_values()
print("flag correlation with score:", fg.round(3).to_dict())
fig, ax = plt.subplots(1, 3, figsize=(18, 4.2))
tr.AdoptionSpeed.value_counts().sort_index().plot.bar(ax=ax[0], color="#0f766e"); ax[0].set_title("AdoptionSpeed classes (train)"); ax[0].set_xlabel("0 same-day ... 4 >100 days")
ax[1].hist(paw.Pawpularity, bins=40, color="#e8503a"); ax[1].set_title("Pawpularity distribution"); ax[1].set_xlabel("score")
ax[2].barh(fg.index, fg.values, color="#334155"); ax[2].set_title("Photo flag correlation with Pawpularity")
plt.tight_layout(); plt.savefig(f"{OUT}/eda_plots.png", dpi=110); plt.close()
""")

add_md("""
## 2. Client-computable features (no paid APIs at inference time)

The urgency model must run **in the browser**, so it only uses inputs a rescuer can provide or the app can
compute on-device: tabular listing fields, description statistics, a small positive/negative/urgent-word
lexicon, and 19 image statistics computed on a 128x128 canvas (brightness, saturation, sharpness, contrast,
colourfulness, ...). Google Vision label features exist in the starter data and are tested as an
*ablation only*: they add ~+0.011 AUC but would require a paid API for every new listing, so the deployed
model does not use them.
""")
add_code(rd("lexicon.py"))
add_code(strip_main(no_local_imports(pathfix(rd("pf_features.py")))))
add_code(pathfix(rd("img_stats.py")).replace('if __name__ == "__main__":', 'if True:').replace('run("train", root); run("test", root)', 'run("train", AD); run("test", AD)').replace("Pool(6)", "Pool(min(6, os.cpu_count() or 2))"))
add_code("""
train_feats, vocab = build("train", AD)
json.dump(vocab, open(f"{OUT}/label_vocab.json", "w"))
test_feats, _ = build("test", AD, vocab)
train_feats.to_parquet(f"{OUT}/train_feats.parquet"); test_feats.to_parquet(f"{OUT}/test_feats.parquet")
print("features:", train_feats.shape, test_feats.shape)
""")

add_md("""
## 3. Urgency model: who needs care funding the most, and for how long?

* Target: 5-class AdoptionSpeed. From it we derive **P(long stay >= 3 months)** (classes 3+4), **P(no adoption
  after 100 days)** (class 4) and an **expected care-days** estimate (class midpoints; class 4 is open-ended
  and modelled as 150 days, with a 250-day sensitivity reported).
* Validation: **StratifiedGroupKFold(5) grouped by RescuerID** (no rescuer appears in train and validation).
  The notebook also fits a random-KFold model on the same features to show how much rescuer leakage inflates AUC.
* Baselines: prevalence; a simple heuristic (fewer photos + older = harder); multinomial logistic regression on
  one-hot tabular data. Then ablations of the LightGBM feature sets, calibration by decile, segment errors and a
  **budget-constrained funding backtest** (if you can feature the top K% of pets, how many long-stay pets do you reach?).
""")
add_code(strip_main(no_local_imports(pathfix(rd("urgency_model.py")))))

add_md("""
## 4. Appeal model: PawScore (0-100) and a photo coach

An **EfficientNet-B0** (ImageNet pre-trained, fine-tuned on 9,912 Pawpularity photos) predicts the 0-100 score
(BCE on score/100) and, as an auxiliary task, the 12 composition flags (eyes, face, near, blur, ...) which the
app turns into actionable photo tips. 5-fold stratified CV; baselines: mean predictor, ridge on the 12 flags, and a
gradient-boosted model on 46 classical image features (colour histograms, sharpness, brightness, edges).
Error analysis: calibration by predicted decile, RMSE on blurred vs clear photos, on high-score photos, and the
flag-head AUC. Export: ONNX fp32 and **static QDQ int8** (calibrated on 200 images), with parity and CPU latency
checks. The fp16 variant was not used (fp16 kernels are not available in the browser WASM backend).
""")
add_code(rd("appeal_train.py").replace("def main():", "def main():"))
add_code("""
import sys as _sys
_sys.argv = ["app", "--epochs", "7", "--folds", "5", "--out", f"{OUT}/appeal"]
main()
""")

add_md("""
## 5. Engagement verifier (bot / abuse filter)

Sponsor-match budgets are the first thing a bot farm would drain. We generate **synthetic sessions** (documented
in the code; no real user data): 60% motivated humans and 40% bots (65% obvious scripts, 35% *stealthy* bots that
mimic human dwell time and mouse statistics but keep subtle tells such as repeated fingerprints and low
inter-click variance). A LightGBM classifier scores a session; the product combines it with honeypot, dwell-time,
automation-fingerprint and rate-limit rules. The operating point is chosen to keep >=95% of human sessions
verified, and we report the bot block rate separately for obvious and stealthy bots.
""")
add_code(pathfix(rd("botfilter.py")))

add_md("""
## 6. Unit economics and the sponsor-budget backtest

Donation assumptions are explicit (M+R Benchmarks 2026: 1.6% of nonprofit *website* visitors donate, $1.33 per
visitor; donation pages convert at 11% desktop / 8% mobile; average gifts $88-168 in US charities). For Malaysia we
assume much smaller gifts (RM 15-45 median, log-normal) and a 1.2-3.5% visit-to-gift conversion, with an intent
multiplier for pet pages; all inputs are shown in the table and the Monte Carlo returns P10/P50/P90. The
**backtest** uses the real Adoption data: with a fixed sponsor budget, we fund pets in the model's risk order and
count care-days covered vs random ordering and the heuristic. Cost: static hosting + on-device inference = $0;
Stripe Malaysia card fee 3% + RM 1.00 per donation (published fee guides) is the only marginal cost.
""")
add_code(pathfix(rd("economics.py")))

add_md("""
## 7. Deployment summary and honest limitations

* **Hosting/inference cost:** $0 per 1,000 users (static site; ~300 KB JSON tree model for urgency/bot; ~5 MB
  int8 ONNX for appeal). Optional API alternative: ~$2 per 1,000 vision calls; break-even is one donation of RM 25.
* **Limitations:** training data is from 2019 Malaysian shelters and 2021 page-view popularity; domain shift is
  likely. The expected-care-days output is weakly informative (MAE ~45 days vs 45.8 for the prevalence baseline);
  the app uses the *ranking* (AUC ~0.70) to prioritise, not the absolute days. No real donor data was used;
  the economics is a transparent assumption-driven simulation, not observed revenue. The bot filter is trained
  on synthetic data and should be recalibrated on real moderation logs before production.
* Every model is small enough to run on a phone; the notebook and the web app share the same preprocessing code.
""")
add_code("""
summary = {"urgency": json.load(open(f"{OUT}/urgency_metrics.json"))["results"], "appeal": json.load(open(f"{OUT}/appeal/appeal_metrics.json"))["results"],
           "bot": json.load(open(f"{OUT}/botfilter_metrics.json")) | {"examples": None}}
summary["economics"] = json.load(open(f"{OUT}/economics.json"))
json.dump(summary, open(f"{OUT}/summary.json", "w"), indent=1, default=float)
print("outputs:"); [print(" ", p, os.path.getsize(p)) for p in sorted(glob.glob(f"{OUT}/*")) if os.path.isfile(p)]
""")

os.makedirs(os.path.dirname(NB), exist_ok=True)
open(NB, "w").write("\n".join(cells) + "\n")
print("wrote", NB, len(cells), "cells", os.path.getsize(NB), "bytes")

# ---- write ipynb ----
import nbformat as nbf
nb = nbf.v4.new_notebook(); nb.metadata = {"kernelspec": {"display_name": "Python 3", "language": "python", "name": "python3"},
    "language_info": {"name": "python"}}
src = open(NB).read()
for chunk in re.split(r"(?m)^# %%", src)[1:]:
    first, _, body = chunk.partition("\n")
    if first.strip().startswith("[markdown]"):
        txt = "\n".join(l[2:] if l.startswith("# ") else ("" if l.strip() == "#" else l) for l in body.split("\n")).strip()
        nb.cells.append(nbf.v4.new_markdown_cell(txt))
    else:
        nb.cells.append(nbf.v4.new_code_cell(body.strip()))
nbf.write(nb, "/home/ubuntu/petfinder/code/kaggle_nb/pawcircle-engine.ipynb")
print("ipynb cells", len(nb.cells))
