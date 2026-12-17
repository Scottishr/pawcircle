"""
PetFinder.my - AI Fur Good | Engagement verification (bot / abuse filter)
Training data is SYNTHETIC (generator documented below); no real user data is used.
Label: 1 = bot-like session, 0 = human. Humans: motivated visitors on a share/pledge page.
Bots: obvious scripts and *stealthy* bots that mimic human dwell/mouse statistics but keep subtle tells
(repeated device fingerprints, low inter-click variance, high first-visit recency, autofilled honeypot).
3% of sessions are label-flipped (simulates mislabeled / compromised sessions) so the filter is not over-confident.
Outputs: outputs/botfilter.json (LightGBM trees, JS-interpretable), outputs/botfilter_metrics.json, plots.
"""
import json, os, sys, time
import numpy as np
import pandas as pd
import lightgbm as lgb
from sklearn.model_selection import StratifiedKFold
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import roc_auc_score, average_precision_score, brier_score_loss, log_loss

SEED = 42
OUT = "/home/ubuntu/petfinder/outputs"
rng = np.random.default_rng(SEED)
N = 30000
NH = int(N * 0.60)          # 18,000 humans
NB = N - NH                 # 12,000 bots

FEATS = ["dwell_s", "n_clicks", "n_mouse", "n_keys", "scroll_depth", "actions_per_min", "pages_per_session",
         "time_since_first_s", "honeypot", "headless_ua", "webdriver", "ua_old", "referrer_missing", "is_mobile",
         "ip_reuse", "fp_reuse", "interclick_cv", "mouse_entropy", "hour_sin", "hour_cos", "session_len_s", "js_ok"]


def hour(n):
    h = rng.integers(0, 24, n)
    return np.sin(2 * np.pi * h / 24), np.cos(2 * np.pi * h / 24)


def gen_humans(n):
    hs, hc = hour(n)
    dwell = rng.lognormal(np.log(28), 0.85, n).clip(2, 600)
    fast = rng.random(n) < 0.08                      # "fast" humans (check a pet and leave) overlap with obvious bots
    dwell = np.where(fast, rng.lognormal(np.log(5), 0.6, n).clip(1.0, 60), dwell)
    dur = dwell + rng.exponential(25, n)
    actions = rng.poisson(2.2, n) + 1
    n_mouse = rng.lognormal(np.log(70), 0.7, n).clip(0, 900).astype(int)
    n_mouse = np.where(fast, rng.poisson(6, n), n_mouse)
    return dict(
        dwell_s=dwell, n_clicks=rng.poisson(3.2, n), n_mouse=n_mouse,
        n_keys=rng.poisson(0.8, n), scroll_depth=rng.beta(2.6, 1.8, n), actions_per_min=actions / (dur / 60),
        pages_per_session=rng.choice([1, 2, 3, 4], n, p=[.45, .33, .15, .07]),
        time_since_first_s=rng.lognormal(np.log(3600 * 6), 1.3, n),
        honeypot=(rng.random(n) < 0.015).astype(int), headless_ua=(rng.random(n) < 0.015).astype(int),
        webdriver=(rng.random(n) < 0.02).astype(int), ua_old=(rng.random(n) < 0.08).astype(int),
        referrer_missing=(rng.random(n) < 0.25).astype(int), is_mobile=(rng.random(n) < 0.55).astype(int),
        ip_reuse=rng.poisson(1.6, n), fp_reuse=rng.poisson(1.2, n),
        interclick_cv=rng.normal(1.0, 0.28, n).clip(0.25, 3.5), mouse_entropy=rng.normal(0.72, 0.10, n).clip(0.2, 1.0),
        hour_sin=hs, hour_cos=hc, session_len_s=dur, js_ok=np.ones(n, int), bot=0)


def gen_obvious(n):
    hs, hc = hour(n)
    dwell = rng.lognormal(np.log(2.0), 0.8, n).clip(0.05, 30)
    dur = dwell + rng.lognormal(np.log(1.5), 0.6, n)
    return dict(
        dwell_s=dwell, n_clicks=rng.poisson(1.1, n), n_mouse=np.zeros(n, int), n_keys=np.zeros(n, int),
        scroll_depth=rng.uniform(0, 0.25, n), actions_per_min=rng.uniform(20, 90, n), pages_per_session=rng.integers(3, 25, n),
        time_since_first_s=rng.uniform(0, 60, n), honeypot=(rng.random(n) < 0.30).astype(int),
        headless_ua=(rng.random(n) < 0.65).astype(int), webdriver=(rng.random(n) < 0.60).astype(int),
        ua_old=(rng.random(n) < 0.35).astype(int), referrer_missing=(rng.random(n) < 0.70).astype(int),
        is_mobile=(rng.random(n) < 0.50).astype(int), ip_reuse=rng.poisson(9, n), fp_reuse=rng.poisson(8, n),
        interclick_cv=rng.normal(0.12, 0.06, n).clip(0.01, 0.5), mouse_entropy=rng.uniform(0, 0.25, n),
        hour_sin=hs, hour_cos=hc, session_len_s=dur, js_ok=(rng.random(n) < 0.8).astype(int), bot=1)


def gen_stealth(n):
    """Human-like distributions with a few subtle tells (rotating IPs, reused fingerprints, slightly faster actions)."""
    hs, hc = hour(n)
    dwell = rng.lognormal(np.log(25), 0.9, n).clip(2, 600)
    dur = dwell + rng.exponential(22, n)
    actions = rng.poisson(2.6, n) + 1
    return dict(
        dwell_s=dwell, n_clicks=rng.poisson(2.6, n), n_mouse=rng.lognormal(np.log(55), 0.8, n).clip(0, 900).astype(int),
        n_keys=rng.poisson(0.6, n), scroll_depth=rng.beta(2.2, 1.8, n),
        actions_per_min=np.clip(actions / (dur / 60) * rng.uniform(1.3, 2.4, n), 0, 200),
        pages_per_session=rng.choice([1, 2, 3, 4], n, p=[.35, .35, .2, .1]),
        time_since_first_s=rng.lognormal(np.log(60), 1.0, n),
        honeypot=(rng.random(n) < 0.04).astype(int), headless_ua=(rng.random(n) < 0.05).astype(int),
        webdriver=(rng.random(n) < 0.04).astype(int), ua_old=(rng.random(n) < 0.05).astype(int),
        referrer_missing=(rng.random(n) < 0.45).astype(int), is_mobile=(rng.random(n) < 0.5).astype(int),
        ip_reuse=rng.poisson(3.2, n), fp_reuse=rng.poisson(3.0, n),
        interclick_cv=rng.normal(0.55, 0.18, n).clip(0.05, 1.5), mouse_entropy=rng.uniform(0.35, 0.65, n),
        hour_sin=hs, hour_cos=hc, session_len_s=dur, js_ok=np.ones(n, int), bot=1)


def ece(prob, y, bins=10):
    edges = np.quantile(prob, np.linspace(0, 1, bins + 1)); edges[-1] += 1e-9
    idx = np.digitize(prob, edges) - 1; e = 0.0
    for b in range(bins):
        m = idx == b
        if m.sum(): e += m.mean() * abs(prob[m].mean() - y[m].mean())
    return float(e)


n_st = int(NB * 0.35); n_ob = NB - n_st
hum = pd.DataFrame(gen_humans(NH))
ob = pd.DataFrame(gen_obvious(n_ob)); st = pd.DataFrame(gen_stealth(n_st))
ob["segment"] = "obvious_bot"; st["segment"] = "stealth_bot"; hum["segment"] = "human"
data = pd.concat([hum, ob, st], ignore_index=True).sample(frac=1, random_state=SEED).reset_index(drop=True)
flip = rng.choice(N, int(N * 0.03), replace=False)                 # label noise (compromised / mislabeled sessions)
data.loc[flip, "bot"] = 1 - data.loc[flip, "bot"]
y = data["bot"].values.astype(int)
X = data[FEATS].astype(np.float32)
print("data", data.shape, "bot share", round(y.mean(), 3), data.segment.value_counts().to_dict(), flush=True)

P = dict(objective="binary", learning_rate=0.05, num_leaves=31, min_child_samples=50, feature_fraction=0.8, bagging_fraction=0.8,
         bagging_freq=1, n_estimators=3000, verbose=-1, n_jobs=6, seed=SEED)
skf = StratifiedKFold(5, shuffle=True, random_state=SEED)
oof = np.zeros(N); lr_oof = np.zeros(N); iters = []
Xl = StandardScaler().fit_transform(X)
for a, b in skf.split(X, y):
    m = lgb.LGBMClassifier(**P); m.fit(X.iloc[a], y[a], eval_set=[(X.iloc[b], y[b])], callbacks=[lgb.early_stopping(80, verbose=False)])
    oof[b] = m.predict_proba(X.iloc[b])[:, 1]; iters.append(m.best_iteration_)
    lr = LogisticRegression(max_iter=2000).fit(Xl[a], y[a]); lr_oof[b] = lr.predict_proba(Xl[b])[:, 1]
res = {"auc_gbm": float(roc_auc_score(y, oof)), "pr_auc_gbm": float(average_precision_score(y, oof)), "brier_gbm": float(brier_score_loss(y, oof)),
       "ece_gbm": ece(oof, y), "logloss_gbm": float(log_loss(y, oof)), "auc_logreg": float(roc_auc_score(y, lr_oof)),
       "iters": iters, "n_features": len(FEATS), "label_noise": 0.03, "bot_share": float(y.mean())}
# operating point: keep >=95% of human sessions verified; report what share of bots is blocked at that threshold
thr = float(np.quantile(oof[y == 0], 0.05))
blk = lambda m: float((oof[m] >= thr).mean())
segm = {s: (data.segment == s).values for s in ["obvious_bot", "stealth_bot", "human"]}
res["operating_point"] = {"threshold": thr, "human_verify_rate": 1 - 0.05, "bot_block_rate": blk(y == 1),
                          "obvious_bot_block_rate": blk(segm["obvious_bot"]), "stealth_bot_block_rate": blk(segm["stealth_bot"])}
res["segment_vs_human_auc"] = {s: {"n": int(segm[s].sum()), "auc": float(roc_auc_score(segm[s].astype(int), oof))} for s in ["obvious_bot", "stealth_bot"]}
full = lgb.LGBMClassifier(**{**P, "n_estimators": int(np.median(iters))}).fit(X, y)
imp = pd.Series(full.booster_.feature_importance("gain"), index=FEATS).sort_values(ascending=False); res["importance"] = imp.head(15).to_dict()


def simplify(node):
    if "split_index" not in node: return float(node["leaf_value"])
    return [int(node["split_feature"]), float(node["threshold"]), simplify(node["left_child"]), simplify(node["right_child"])]


dump = full.booster_.dump_model(); trees = [simplify(t["tree_structure"]) for t in dump["tree_info"]]


def pt(tree, x):
    if not isinstance(tree, list): return tree
    f, t, L, R = tree; return pt(L if x[f] <= t else R, x)


idx = rng.choice(N, 500, replace=False); py = full.predict_proba(X.iloc[idx])[:, 1]
js = np.array([1 / (1 + np.exp(-sum(pt(t, X.values[i]) for t in trees))) for i in idx])
res["parity_max_abs_diff"] = float(np.abs(py - js).max()); res["n_trees"] = len(trees)
json.dump({"format": "lgbm-binary-json-v1", "features": FEATS, "trees": trees,
           "note": "binary: sigmoid(sum of leaf values) = P(bot-like session); raw score in logit space."},
          open(f"{OUT}/botfilter.json", "w"), separators=(",", ":"))
res["size_bytes"] = os.path.getsize(f"{OUT}/botfilter.json")
ex = {"human": hum.iloc[0], "obvious_bot": ob.iloc[0], "stealth_bot": st.iloc[0]}
res["examples"] = {}
for k, row in ex.items():
    v = row[FEATS].astype(float).to_dict(); v["_score"] = float(1 / (1 + np.exp(-sum(pt(t, np.array([v[f] for f in FEATS])) for t in trees)))); res["examples"][k] = v
res["oof_auc_by_segment"] = res["segment_vs_human_auc"]
json.dump(res, open(f"{OUT}/botfilter_metrics.json", "w"), default=float, indent=1)
print(json.dumps({k: (round(v, 4) if isinstance(v, float) else v) for k, v in res.items() if k not in ("importance", "examples", "oof_auc_by_segment")}, indent=1), flush=True)
print("importance", imp.head(8).round(0).to_dict(), flush=True)

import matplotlib
matplotlib.use("Agg"); import matplotlib.pyplot as plt
from sklearn.metrics import roc_curve
fpr, tpr, _ = roc_curve(y, oof)
fig, ax = plt.subplots(1, 2, figsize=(12, 4.4))
ax[0].plot(fpr, tpr, color="#0f766e", label="all bots"); ax[0].plot([0, 1], [0, 1], "k--", lw=1)
for s, c in [("obvious_bot", "#e11d48"), ("stealth_bot", "#f59e0b")]:
    f2, t2, _ = roc_curve(segm[s].astype(int), oof); ax[0].plot(f2, t2, color=c, lw=1.2, label=s.replace("_", " "))
ax[0].set_xlabel("False positive rate (humans blocked)"); ax[0].set_ylabel("True positive rate (bots blocked)")
ax[0].set_title(f"Bot filter ROC (synthetic, 5-fold OOF) AUC={res['auc_gbm']:.3f}"); ax[0].legend()
ax[1].barh(imp.head(12)[::-1].index, imp.head(12)[::-1].values / imp.sum(), color="#334155"); ax[1].set_title("Top-12 gain features")
plt.tight_layout(); plt.savefig(f"{OUT}/botfilter_plots.png", dpi=120); plt.close()
print("DONE", flush=True)
