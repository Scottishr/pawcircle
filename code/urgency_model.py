"""
PetFinder.my - AI Fur Good | Urgency (long-stay risk + expected care days) model
Validation: StratifiedGroupKFold(5) grouped by RescuerID (no rescuer leaks train->valid)
Targets: 5-class AdoptionSpeed; P(long stay >=3 months = class>=3); expected wait days.
Deployable model = tabular + text stats + lexicon + browser-computable image stats (no paid APIs).
Outputs: outputs/urgency_metrics.json, outputs/urgency_model.json, outputs/urgency_plots.png
"""
import json, time, sys, os
import numpy as np
import pandas as pd
import lightgbm as lgb
from sklearn.model_selection import StratifiedGroupKFold, StratifiedKFold
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.decomposition import TruncatedSVD
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import roc_auc_score, average_precision_score, cohen_kappa_score, brier_score_loss, log_loss

sys.path.insert(0, os.path.dirname(__file__))
from pf_features import feature_columns

SEED = 42
OUT = "/home/ubuntu/petfinder/outputs"
# AdoptionSpeed definitions (PetFinder 2019 data description)
# 0: same day | 1: 1-7d | 2: 8-30d | 3: 31-90d | 4: >100 days (open-ended)
WAIT_MID = np.array([0.5, 4.0, 19.0, 60.0, 150.0])
WAIT_ALT = np.array([0.5, 4.0, 19.0, 60.0, 250.0])
CLS_MEAN = np.array([0, 1, 2, 3, 4], dtype=float)

tr = pd.read_parquet(f"{OUT}/train_feats.parquet")
vocab = json.load(open(f"{OUT}/label_vocab.json"))
ALL = feature_columns(tr, vocab)
META = [c for c in ALL if c.startswith(("lbl_", "n_labels", "max_label_score", "n_colors", "sat_", "bright_",
                                       "color_score", "top_color", "crop_conf", "has_face", "has_text"))
        and not c.startswith(("sat_m", "bright_m"))]
SENT = [c for c in ALL if c.startswith("s_")]
TXT = ["has_name", "name_len", "is_mixed", "desc_len", "desc_words", "desc_uniq_ratio", "desc_sentences",
       "desc_exclaim", "desc_question", "desc_caps_ratio", "desc_digit_ratio", "missing_desc"]
LEX = [c for c in ALL if c.startswith("lex_")]
IMG = [c for c in ALL if c.startswith("img_")]
BASE = [c for c in ALL if c not in META + SENT + TXT + LEX + IMG]
SETS = {
    "tabular_only": BASE,
    "tabular+textstats": BASE + TXT,
    "deployable": BASE + TXT + LEX + IMG,
    "+google_sentiment": BASE + TXT + LEX + IMG + SENT,
    "+vision_metadata": BASE + TXT + LEX + IMG + META,
    "full_all": BASE + TXT + LEX + IMG + SENT + META,
}
y5 = tr["AdoptionSpeed"].values.astype(int)
groups = tr["RescuerID"].values
N = len(tr)

# ---------- text: TF-IDF + SVD (unsupervised) for the ablation ----------
desc = tr["Description"].fillna("").astype(str)
tfidf = TfidfVectorizer(min_df=3, max_features=6000, ngram_range=(1, 2), sublinear_tf=True, strip_accents="unicode")
X_tfidf = tfidf.fit_transform(desc)
svd = TruncatedSVD(n_components=32, random_state=SEED)
X_svd = svd.fit_transform(X_tfidf).astype(np.float32)
svd_cols = [f"txt_svd_{i}" for i in range(X_svd.shape[1])]
tr = pd.concat([tr, pd.DataFrame(X_svd, columns=svd_cols, index=tr.index)], axis=1)
SETS["full_all+tfidf_svd"] = SETS["full_all"] + svd_cols
print("tfidf", X_tfidf.shape, "explained var", round(float(svd.explained_variance_ratio_.sum()), 3), flush=True)

# ---------- folds ----------
sgkf = StratifiedGroupKFold(n_splits=5, shuffle=True, random_state=SEED)
folds = list(sgkf.split(tr, y5, groups=groups))
for a, b in folds:
    assert len(set(groups[a]) & set(groups[b])) == 0
tr["fold"] = -1
for k, (_, b) in enumerate(folds):
    tr.loc[b, "fold"] = k
print("fold sizes", tr.fold.value_counts().sort_index().tolist(), "rescuers/fold",
      [len(set(groups[(tr.fold == k).values])) for k in range(5)], flush=True)

def ece(prob, y, bins=10):
    edges = np.quantile(prob, np.linspace(0, 1, bins + 1)); edges[-1] += 1e-9
    idx = np.digitize(prob, edges) - 1
    e = 0.0
    for b in range(bins):
        m = idx == b
        if m.sum():
            e += m.mean() * abs(prob[m].mean() - y[m].mean())
    return float(e)

def eval_oof(probs, name):
    p4 = probs[:, 4]; pl = probs[:, 3] + probs[:, 4]; ev = probs @ WAIT_MID
    yl = (y5 >= 3).astype(int)
    qwk_arg = [cohen_kappa_score(y5[(tr.fold == k).values], np.argmax(probs, 1)[(tr.fold == k).values], weights="quadratic") for k in range(5)]
    ec = probs @ CLS_MEAN
    qwk_exp = []
    for k in range(5):
        va = (tr.fold == k).values
        qs = np.quantile(y5[~va], np.cumsum(np.bincount(y5[~va], minlength=5) / (~va).sum())[:-1])
        qwk_exp.append(cohen_kappa_score(y5[va], np.digitize(ec[va], qs), weights="quadratic"))
    return {
        "name": name,
        "auc_long_stay_ge3m": float(roc_auc_score(yl, pl)),
        "pr_auc_long_stay_ge3m": float(average_precision_score(yl, pl)),
        "auc_no_adoption_after_100d": float(roc_auc_score((y5 == 4).astype(int), p4)),
        "pr_auc_no_adoption_after_100d": float(average_precision_score((y5 == 4).astype(int), p4)),
        "brier_long_stay": float(brier_score_loss(yl, pl)),
        "ece_long_stay": ece(pl, yl),
        "logloss_5class": float(log_loss(y5, probs)),
        "qwk_argmax": float(np.mean(qwk_arg)),
        "qwk_expected_thresholds": float(np.mean(qwk_exp)),
        "qwk_exp_sd": float(np.std(qwk_exp)),
        "expected_wait_mae_days": float(np.mean(np.abs(ev - WAIT_MID[y5]))),
        "expected_wait_mae_days_alt": float(np.mean(np.abs((probs @ WAIT_ALT) - WAIT_ALT[y5]))),
    }

LGB_PARAMS = dict(objective="multiclass", num_class=5, learning_rate=0.04, num_leaves=31, min_child_samples=40,
                  feature_fraction=0.7, bagging_fraction=0.8, bagging_freq=1, lambda_l2=1.0, n_estimators=3000,
                  verbose=-1, n_jobs=6, seed=SEED, deterministic=True, force_col_wise=True)

results = {}; oof_store = {}; importance = {}
t0 = time.time()
for sname, cols in SETS.items():
    X = tr[cols].astype(np.float32).fillna(-999)
    probs = np.zeros((N, 5)); iters = []; imp = np.zeros(len(cols))
    for k, (a, b) in enumerate(folds):
        m = lgb.LGBMClassifier(**LGB_PARAMS)
        m.fit(X.iloc[a], y5[a], eval_set=[(X.iloc[b], y5[b])], eval_metric="multi_logloss",
              callbacks=[lgb.early_stopping(100, verbose=False)])
        probs[b] = m.predict_proba(X.iloc[b])
        iters.append(m.best_iteration_ or m.n_estimators_)
        imp += m.booster_.feature_importance("gain")
    r = eval_oof(probs, sname); r["best_iters"] = iters; r["n_features"] = len(cols)
    results[sname] = r; oof_store[sname] = probs
    importance[sname] = sorted(zip(cols, (imp / imp.sum()).tolist()), key=lambda z: -z[1])
    print(sname, json.dumps({k: (round(v, 4) if isinstance(v, float) else v) for k, v in r.items() if k != "name"}), f"{time.time()-t0:.0f}s", flush=True)

# ---------- baselines ----------
yl = (y5 >= 3).astype(int)
prev = np.tile(np.bincount(yl, minlength=2) / N, (N, 1)); prev5 = np.tile(np.bincount(y5, minlength=5) / N, (N, 1))
results["baseline_prevalence"] = {
    "auc_long_stay_ge3m": float(roc_auc_score(yl, prev[:, 1])), "pr_auc_long_stay_ge3m": float(average_precision_score(yl, prev[:, 1])),
    "auc_no_adoption_after_100d": 0.5, "pr_auc_no_adoption_after_100d": float((y5 == 4).mean()),
    "brier_long_stay": float(brier_score_loss(yl, prev[:, 1])), "ece_long_stay": ece(prev[:, 1], yl),
    "logloss_5class": float(log_loss(y5, prev5)), "qwk_argmax": 0.0, "qwk_expected_thresholds": 0.0, "qwk_exp_sd": 0.0,
    "expected_wait_mae_days": float(np.mean(np.abs((prev5 @ WAIT_MID) - WAIT_MID[y5]))),
    "expected_wait_mae_days_alt": float(np.mean(np.abs((prev5 @ WAIT_ALT) - WAIT_ALT[y5])))}
heur = -tr["PhotoAmt"].values + tr["Age"].values / 12
results["baseline_heuristic_rule"] = {
    "auc_long_stay_ge3m": float(roc_auc_score(yl, heur)), "pr_auc_long_stay_ge3m": float(average_precision_score(yl, heur)),
    "auc_no_adoption_after_100d": float(roc_auc_score((y5 == 4).astype(int), heur)),
    "pr_auc_no_adoption_after_100d": float(average_precision_score((y5 == 4).astype(int), heur))}
oh_cols = ["Type", "Breed1", "Breed2", "Gender", "Color1", "Color2", "Color3", "MaturitySize", "FurLength",
           "Vaccinated", "Dewormed", "Sterilized", "Health", "State"]
num_cols = [c for c in SETS["tabular+textstats"] if c not in oh_cols]
lr_X = pd.get_dummies(tr[oh_cols].astype(str), columns=oh_cols).astype(np.float32)
lr_X = pd.concat([lr_X, pd.DataFrame(StandardScaler().fit_transform(tr[num_cols].fillna(-999).astype(float)), columns=num_cols, index=tr.index)], axis=1)
lr_probs = np.zeros((N, 5))
for k, (a, b) in enumerate(folds):
    lr = LogisticRegression(max_iter=2000, C=0.5)
    lr.fit(lr_X.iloc[a], y5[a]); lr_probs[b] = lr.predict_proba(lr_X.iloc[b])
results["baseline_logreg_tabular"] = eval_oof(lr_probs, "logreg"); oof_store["logreg"] = lr_probs
print("logreg done", f"{time.time()-t0:.0f}s", flush=True)

# ---------- random-KFold (leaky) vs grouped ----------
Xf = tr[SETS["deployable"]].astype(np.float32).fillna(-999)
skf = StratifiedKFold(5, shuffle=True, random_state=SEED)
leak_probs = np.zeros((N, 5))
for a, b in skf.split(Xf, y5):
    m = lgb.LGBMClassifier(**{**LGB_PARAMS, "n_estimators": 600})
    m.fit(Xf.iloc[a], y5[a]); leak_probs[b] = m.predict_proba(Xf.iloc[b])
results["leakage_check_random_kfold_deployable"] = eval_oof(leak_probs, "random_kfold")
print("random KFold AUC", round(results["leakage_check_random_kfold_deployable"]["auc_long_stay_ge3m"], 4),
      "vs grouped", round(results["deployable"]["auc_long_stay_ge3m"], 4), flush=True)

# ---------- funding backtest: budget-constrained ranking ----------
best = oof_store["deployable"]; pl = best[:, 3] + best[:, 4]
order = np.argsort(-pl); bt = {}
for frac in [0.05, 0.10, 0.20, 0.30]:
    K = int(N * frac)
    horder = np.argsort(-heur)
    rng = np.random.default_rng(SEED); rand_sel = rng.choice(N, K, replace=False)
    bt[str(frac)] = {
        "model_precision_long_stay": float((y5[order[:K]] >= 3).mean()),
        "heuristic_precision_long_stay": float((y5[horder[:K]] >= 3).mean()),
        "random_precision_long_stay": float((y5[rand_sel] >= 3).mean()),
        "model_recall_long_stay": float((y5[order[:K]] >= 3).sum() / (y5 >= 3).sum()),
        "random_recall_long_stay": float((y5[rand_sel] >= 3).sum() / (y5 >= 3).sum()),
        "model_precision_100d": float((y5[order[:K]] == 4).mean()),
        "random_precision_100d": float((y5[rand_sel] == 4).mean())}
seg = {}
for name, mask in [("dog", tr.Type == 1), ("cat", tr.Type == 2), ("age_lt_3m", tr.Age < 3), ("age_ge_24m", tr.Age >= 24),
                   ("free_fee", tr.Fee == 0), ("fee_gt_0", tr.Fee > 0), ("healthy", tr.Health == 1), ("injured", tr.Health > 1)]:
    m = mask.values
    seg[name] = {"n": int(m.sum()), "auc_long_stay": float(roc_auc_score((y5[m] >= 3).astype(int), pl[m])),
                 "brier": float(brier_score_loss((y5[m] >= 3).astype(int), pl[m])),
                 "mean_pred": float(pl[m].mean()), "actual_rate": float((y5[m] >= 3).mean())}
cal = []
qs = np.quantile(pl, np.linspace(0, 1, 11))
for i in range(10):
    m = (pl >= qs[i]) & (pl < qs[i + 1] + (1e-9 if i == 9 else 0))
    if m.sum():
        cal.append({"decile": i, "mean_pred": float(pl[m].mean()), "actual_rate": float((y5[m] >= 3).mean()), "n": int(m.sum())})

# ---------- final model (all data) + JSON export ----------
cols = SETS["deployable"]
Xf = tr[cols].astype(np.float32).fillna(-999)
final_iters = int(np.median(results["deployable"]["best_iters"]))
print("final iters", final_iters, flush=True)
final = lgb.LGBMClassifier(**{**LGB_PARAMS, "n_estimators": final_iters})
final.fit(Xf, y5)
imp = pd.Series(final.booster_.feature_importance("gain"), index=cols).sort_values(ascending=False)

def simplify(node):
    if "split_index" not in node:
        return float(node["leaf_value"])
    return [int(node["split_feature"]), float(node["threshold"]), simplify(node["left_child"]), simplify(node["right_child"])]

dump = final.booster_.dump_model()
trees = [simplify(t["tree_structure"]) for t in dump["tree_info"]]
model = {"format": "lgbm-multiclass-json-v1", "features": cols, "num_class": 5, "num_trees": len(trees), "trees": trees,
         "wait_midpoints_days": WAIT_MID.tolist(),
         "note": "LightGBM multiclass softmax; tree j predicts class j % 5. Numeric features only (missing -> -999)."}
os.makedirs(OUT, exist_ok=True)
json.dump(model, open(f"{OUT}/urgency_model.json", "w"), separators=(",", ":"))
print("model json MB", os.path.getsize(f"{OUT}/urgency_model.json") / 1e6, flush=True)

def predict_tree(tree, x):
    if not isinstance(tree, list):
        return tree
    f, thr, L, R = tree
    return predict_tree(L if x[f] <= thr else R, x)

rng = np.random.default_rng(0); idx = rng.choice(N, 300, replace=False); Xs = Xf.values[idx]
py = final.predict_proba(Xf.iloc[idx]); js = np.zeros_like(py)
for i, x in enumerate(Xs):
    acc = np.zeros(5)
    for j, t in enumerate(trees):
        acc[j % 5] += predict_tree(t, x)
    e = np.exp(acc - acc.max()); js[i] = e / e.sum()
maxdiff = float(np.abs(py - js).max()); print("JSON-parity max abs diff", maxdiff, flush=True)

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
fig, ax = plt.subplots(1, 3, figsize=(18, 4.6))
ax[0].plot([0, 1], [0, 1], "k--", lw=1)
ax[0].scatter([c["mean_pred"] for c in cal], [c["actual_rate"] for c in cal], color="#0f766e")
ax[0].plot([c["mean_pred"] for c in cal], [c["actual_rate"] for c in cal], color="#0f766e")
ax[0].set_xlabel("Predicted P(long stay >=3 months)"); ax[0].set_ylabel("Observed rate"); ax[0].set_title("Calibration (OOF, grouped by rescuer)")
ks = ["baseline_heuristic_rule", "baseline_logreg_tabular", "tabular_only", "tabular+textstats", "deployable", "+google_sentiment", "+vision_metadata", "full_all", "full_all+tfidf_svd"]
vals = [results[k]["auc_long_stay_ge3m"] for k in ks]
ax[1].barh(ks, vals, color=["#94a3b8"] * 2 + ["#0f766e"] * 3 + ["#e11d48"] * 4); ax[1].set_xlim(0.5, max(vals) + 0.03)
ax[1].set_title("ROC-AUC: long stay >=3 months (grouped 5-fold)"); ax[1].invert_yaxis()
for i, v in enumerate(vals):
    ax[1].text(v + 0.002, i, f"{v:.3f}", va="center", fontsize=9)
top = imp.head(15)[::-1]
ax[2].barh(top.index, top.values / top.sum(), color="#334155"); ax[2].set_title("Top-15 gain features (final model)")
plt.tight_layout(); plt.savefig(f"{OUT}/urgency_plots.png", dpi=120); plt.close()

out = {"results": results, "backtest": bt, "segments": seg, "calibration": cal,
       "final_model": {"features": cols, "iters": final_iters, "n_trees": len(trees),
                       "size_bytes": os.path.getsize(f"{OUT}/urgency_model.json"), "parity_max_abs_diff": maxdiff},
       "top_features": imp.head(30).to_dict(), "rescuer_groups": len(set(groups)),
       "wait_midpoints_days": WAIT_MID.tolist()}
json.dump(out, open(f"{OUT}/urgency_metrics.json", "w"), default=float, indent=1)
pd.DataFrame({"pl": pl, "y5": y5, "fold": tr.fold, "heuristic": heur, "p4": best[:, 4]}).to_parquet(f"{OUT}/urgency_oof.parquet")
print("DONE", f"{time.time()-t0:.0f}s", flush=True)
