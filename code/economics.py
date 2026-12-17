"""
PetFinder.my - AI Fur Good | Unit economics + backtest (assumption-driven, fully labelled).
Outputs: economics.json, economics_plots.png
"""
import json, os
import numpy as np
import pandas as pd

OUT = "/home/ubuntu/petfinder/outputs"
rng = np.random.default_rng(7)
WAIT_MID = np.array([0.5, 4.0, 19.0, 60.0, 150.0])
FX_MYR_PER_USD = 4.47
DAILY_CARE_RM = 6.0
stripe_pct, stripe_fixed_rm = 0.03, 1.00

oof = pd.read_parquet(f"{OUT}/urgency_oof.parquet")
pl, y5 = oof["pl"].values, oof["y5"].values
apath = next((p for p in [f"{OUT}/appeal/appeal_metrics.json", f"{OUT}/appeal_metrics.json"] if os.path.exists(p)), None)
appeal = json.load(open(apath)) if apath else None

def sim(n_draws=20000, n_users=1000, conv=(0.012, 0.035), gift=(15, 45), share=(0.03, 0.10), intent=1.8,
        match=0.5, cap=150.0, bot_block=0.7):
    c = rng.uniform(*conv, n_draws); gm = np.exp(rng.uniform(np.log(gift[0]), np.log(gift[1]), n_draws)); sh = rng.uniform(*share, n_draws)
    nd = rng.binomial(n_users, np.clip(c * intent, 0, 0.5), n_draws)
    mx = int(nd.max()) if nd.max() > 0 else 1
    gifts = rng.lognormal(np.log(gm)[:, None], 0.7, (n_draws, min(max(mx, 1), 400))).clip(1, 1000)
    gross = np.array([gifts[i, :nd[i]].sum() for i in range(n_draws)])
    fees = np.where(nd > 0, stripe_pct * gross + stripe_fixed_rm * nd, 0)
    net_gifts = np.maximum(gross - fees, 0)
    shares = rng.binomial(n_users, sh, n_draws)
    verified = shares * (1 - 0.35 * bot_block)
    matches = np.minimum(verified * match, cap)
    net = net_gifts + matches
    return {"gross_donations": gross, "net": net, "nd": nd, "shares": shares}

econ = {}
S = {}
for nm, kw in [("conservative", dict(conv=(0.008, 0.016), gift=(10, 25), share=(0.02, 0.06), intent=1.2)),
               ("base", {}),
               ("optimistic", dict(conv=(0.02, 0.05), gift=(25, 60), share=(0.06, 0.18), intent=2.5))]:
    s = sim(**kw); S[nm] = s
    q = lambda a, p: float(np.percentile(a, p))
    econ[nm] = {"gross_p10": q(s["gross_donations"], 10), "gross_p50": q(s["gross_donations"], 50), "gross_p90": q(s["gross_donations"], 90),
                "net_p10": q(s["net"], 10), "net_p50": q(s["net"], 50), "net_p90": q(s["net"], 90),
                "gross_mean": float(s["gross_donations"].mean()), "net_mean": float(s["net"].mean()),
                "donations_mean": float(s["nd"].mean()), "shares_mean": float(s["shares"].mean())}
b = econ["base"]
cost = {"hosting_usd_per_month_static": 0.0, "inference_usd_per_1000_users": 0.0, "cdn_usd_per_1000_users": 0.0,
        "api_alternative_usd_per_1000_images": 2.0}
net_usd = b["net_mean"] / FX_MYR_PER_USD
econ["unit_economics"] = {"net_mean_rm_per_1000_users": b["net_mean"], "net_mean_usd_per_1000_users": net_usd,
                          "cost_usd_per_1000_users": 0.0, "cost_to_raised_ratio": 0.0,
                          "api_alternative_usd_per_1000_users": cost["api_alternative_usd_per_1000_images"],
                          "break_even_donations_api_option": cost["api_alternative_usd_per_1000_images"] / (25 / FX_MYR_PER_USD)}
econ["cost_assumptions"] = cost

budget_rm = 50000.0
care_days = WAIT_MID[y5]
def allocate(rank_scores, budget):
    order = np.argsort(-rank_scores); cost_per = care_days[order] * DAILY_CARE_RM
    k = max(1, int(np.searchsorted(np.cumsum(cost_per), budget, side="right")))
    return {"pets_funded": k, "care_days": float(care_days[order[:k]].sum()), "long_stay_share_funded": float((y5[order[:k]] >= 3).mean())}
heur = oof["heuristic"].values
econ["budget_backtest"] = {"budget_rm": budget_rm, "daily_cost_rm": DAILY_CARE_RM, "model": allocate(pl, budget_rm),
                           "random": allocate(rng.random(len(pl)), budget_rm), "heuristic": allocate(heur, budget_rm)}
rb = {}
for name, score in [("urgency_model", pl), ("heuristic_few_photos_older", heur), ("random", rng.random(len(pl)))]:
    o = np.argsort(-score); K = int(len(pl) * 0.10)
    rb[name] = {"precision_long_stay_top10pct": float((y5[o[:K]] >= 3).mean()), "care_days_per_pet_top10pct": float(care_days[o[:K]].mean())}
econ["ranking_backtest"] = rb
if appeal:
    econ["appeal_oof"] = {"rmse": appeal.get("oof_rmse"), "spearman": appeal["results"].get("cnn_oof_spearman"),
                          "flag_score_gap": appeal.get("flag_score_gap")}
econ["sensitivity_gross_rm_per_1000_users"] = {f"conv{c}_gift{g}": c * 1.8 * 1000 * g for c in [0.008, 0.012, 0.016, 0.025, 0.035] for g in [10, 15, 25, 35, 50]}
json.dump(econ, open(f"{OUT}/economics.json", "w"), default=float, indent=1)

import matplotlib
matplotlib.use("Agg"); import matplotlib.pyplot as plt
fig, ax = plt.subplots(1, 3, figsize=(18, 4.6))
for nm, col in [("conservative", "#94a3b8"), ("base", "#0f766e"), ("optimistic", "#e11d48")]:
    ax[0].hist(S[nm]["net"], bins=60, alpha=0.55, color=col, label=nm, density=True)
ax[0].set_title("Simulated net funds per 1,000 visitors (RM)"); ax[0].set_xlabel("RM"); ax[0].legend()
cats = ["model", "heuristic", "random"]; days = [econ["budget_backtest"][c]["care_days"] for c in cats]
ax[1].bar(cats, days, color=["#0f766e", "#e11d48", "#94a3b8"]); ax[1].set_title(f"Care days funded with RM{budget_rm:,.0f} (historical 14,993 pets)")
for i, v in enumerate(days): ax[1].text(i, v + max(days) * 0.01, f"{v:,.0f}", ha="center", fontsize=9)
sv = econ["sensitivity_gross_rm_per_1000_users"]; ks = sorted(sv, key=lambda k: sv[k])
ax[2].plot([sv[k] for k in ks], marker=".", color="#334155"); ax[2].set_title("Gross donations (RM / 1,000 visitors) by assumption"); ax[2].set_xlabel("assumption scenarios (ordered)")
plt.tight_layout(); plt.savefig(f"{OUT}/economics_plots.png", dpi=120); plt.close()
print(json.dumps({"unit_economics": econ["unit_economics"], "budget_backtest": econ["budget_backtest"], "ranking_backtest": rb}, indent=1, default=float))
