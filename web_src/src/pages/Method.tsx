import { Page } from "../components/ui";
import { useStats, pick } from "../lib/stats";

export default function Method() {
  const s = useStats();
  const u = pick(s.urgency, "results", {});
  const dep = pick(u, "deployable", {});
  const all = pick(u, "full_all", {});
  const ap = pick(s.appeal, "results", {});
  const ver = pick(s.appeal, "verification", {});
  const bot = s.bot ?? {};

  const rows: [string, any, number][] = [
    ["Urgency — long-stay AUC (rescuer-grouped 5-fold)", dep.auc_long_stay_ge3m ?? dep.auc_long_stay, 0.698],
    ["Urgency — no-adoption-after-100-days AUC", dep.auc_no_adoption_after_100d ?? dep.auc_100d, 0.759],
    ["Urgency — long-stay Brier score", dep.brier_long_stay, 0.220],
    ["Urgency — long-stay ECE (calibration)", dep.ece_long_stay, 0.017],
    ["Urgency — quadratic weighted kappa (5-class)", dep.qwk_argmax ?? dep.qwk, 0.340],
    ["Urgency — full-feature ablation (non-deployable)", all.auc_long_stay_ge3m ?? all.auc_long_stay, 0.707],
    ["Appeal — PawScore RMSE (EfficientNet-B0, 5-fold OOF)", ap.cnn_efficientnet_b0, 19.264],
    ["Appeal — Pearson correlation with Pawpularity", ap.cnn_oof_pearson, 0.383],
    ["Appeal — Spearman correlation with Pawpularity", ap.cnn_oof_spearman, 0.331],
    ["Appeal — ONNX fp32 vs PyTorch max abs diff", ver.fp32_vs_torch_max_abs, 0.00004],
    ["Bot filter — overall AUC (synthetic, 5-fold OOF)", bot.auc_gbm, 0.967],
    ["Bot filter — stealth bot vs human AUC", pick(bot, "segment_vs_human_auc.stealth_bot.auc", null), 0.824],
  ];

  const fmtNum = (v: any, fb: number) => {
    const num = typeof v === "number" && Number.isFinite(v) ? v : fb;
    if (num > 0 && num < 0.001) return num.toExponential(1);
    return num >= 10 ? num.toFixed(2) : num.toFixed(3);
  };

  return (
    <Page
      kicker="Methodology"
      title="What is inside, and what it can't do"
      lead="Three compact models trained on the Kaggle starter data and exported to run locally in your browser. Below are the validation metrics, architecture specs, and honest limits."
    >
      <div className="cols2">
        <div className="card">
          <h3>Urgency (long-stay risk)</h3>
          <dl className="spec-list">
            <div><dt>Target</dt><dd>5-class AdoptionSpeed from 14,993 labelled 2019 profiles; outputs P(long stay: class 3+4, i.e. 31+ days or unadopted at day 100), P(unadopted at 100 days), and expected care-days.</dd></div>
            <div><dt>Validation</dt><dd>StratifiedGroupKFold(5) grouped by RescuerID so no rescuer appears in both train and validation, matching the zero-overlap test split.</dd></div>
            <div><dt>Features</dt><dd>71 browser-reproducible features: listing fields, description lexicon, and 19 canvas image statistics (Google Vision used only in an ablation).</dd></div>
            <div><dt>Model</dt><dd>LightGBM exported to 610.6 KB of JSON trees; maximum probability difference from Python in the saved parity check is 0.0006.</dd></div>
          </dl>
        </div>

        <div className="card">
          <h3>Appeal (PawScore + photo coach)</h3>
          <dl className="spec-list">
            <div><dt>Target</dt><dd>Dual-head EfficientNet-B0 on 9,912 Pawpularity photos: Head 1 predicts 0–100 score; Head 2 predicts 12 composition flags for photo coaching.</dd></div>
            <div><dt>Validation</dt><dd>5-fold cross-validation at 224 px (7 epochs per fold), benchmarked against mean, ridge-on-flags, and 46-feature classical GBM baselines.</dd></div>
            <div><dt>Runtime</dt><dd>Exported to ONNX fp32 (15.3 MB, 4.0e-5 PyTorch parity, 10.8 ms CPU) in onnxruntime-web WASM; static QDQ int8 degraded depthwise convs and ran 4× slower, so fp32 is deployed.</dd></div>
          </dl>
        </div>

        <div className="card">
          <h3>Engagement verifier (bot filter)</h3>
          <dl className="spec-list">
            <div><dt>Signals</dt><dd>22 behavioural features: dwell, click/mouse entropy, inter-click variance, scroll depth, automation flags, and session-fingerprint reuse (IP checks would need a server).</dd></div>
            <div><dt>Training data</dt><dd>Synthetic generator (60% humans, 40% bots including 35% stealth bots) with 3% label noise, 5-fold CV.</dd></div>
            <div><dt>Defense stack</dt><dd>Cheap deterministic rules (honeypot, dwell &lt; 3 s, webdriver, rate limits) run in front of the ~128 KB LightGBM JSON model.</dd></div>
          </dl>
        </div>

        <div className="card">
          <h3>Unit economics</h3>
          <dl className="spec-list">
            <div><dt>Monte Carlo</dt><dd>20,000 draws per scenario across conversion, log-normal gift size, share rate, and bot block rate with RM 0.50 match / RM 150 cap.</dd></div>
            <div><dt>Backtest</dt><dd>RM 50,000 sponsor budget evaluated across all 14,993 historical pets using out-of-fold risk rankings vs heuristic and random order.</dd></div>
            <div><dt>Costs</dt><dd>On-device inference has no per-call cost. The demo runs on GitHub Pages (terms do not allow an online business); a live version uses Cloudflare Pages + Workers Paid (US$5/month minimum) + R2. Budget RM 90 / 220 / 600 per month at 1,000 visitors (low / base / high), plus admin. Payment fee: Stripe Malaysia 3% + RM 1.00 per card; Connect adds RM 6 per active connected account + 0.25% + RM 1.50 per payout. Base conversion of 4.2% is 2.6x the 1.6% M+R anchor, so treat the base case as optimistic.</dd></div>
          </dl>
        </div>
      </div>

      <div className="card sec-tight">
        <h3>Validation numbers</h3>
        <div className="table-wrap">
          <table className="tbl">
            <thead><tr><th>metric</th><th>value</th></tr></thead>
            <tbody>
              {rows.map(([k, v, fb]) => (
                <tr key={k}><td>{k}</td><td><b>{fmtNum(v, fb)}</b></td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="tiny muted">Metrics reflect out-of-fold cross-validation from the reproducible Kaggle notebook.</p>
      </div>

      <div className="cols2 sec-tight">
        <div className="card">
          <h3>Limits we are honest about</h3>
          <ul className="rules">
            <li><b>Domain shift</b><span>2019 Malaysian shelter data and 2021 popularity scores may shift across newer shelters and seasons.</span></li>
            <li><b>Expected days are noisy</b><span>MAE is 45.32 days vs 49.84 days for the prevalence baseline; the app relies on risk ranking (AUC ~0.70), not exact day predictions.</span></li>
            <li><b>Bot data is synthetic</b><span>AUC 0.967 is an upper bound; recalibrate on real moderation logs before production deployment.</span></li>
            <li><b>Economics is a simulation</b><span>Conversion and gift assumptions are not yet observed for PawCircle; a 2–3 shelter pilot is the next step.</span></li>
            <li><b>Demo privacy</b><span>No accounts, no server, and no tracking; the demo ledger stays in your browser's localStorage.</span></li>
          </ul>
        </div>
        <div className="card">
          <h3>Licences and data</h3>
          <p className="small">Code is MIT; write-up is CC BY 4.0 per competition rules. Models are trained strictly on the competition's non-commercial starter datasets; no live PetFinder.my pages were scraped and no competition photos are redistributed in this demo. Showcase portraits are custom editorial visuals, and all pets, shelters, sponsors, and payments shown are fictional.</p>
          <p className="small"><b>Built by Scarttish.</b></p>
          <p className="small muted">
            Repo: <a href="https://github.com/Scottishr/pawcircle" target="_blank" rel="noreferrer">github.com/Scottishr/pawcircle</a>{" / "}
            Notebook: <a href="https://www.kaggle.com/code/scarttish/pawcircle-petfinder-my-ai-fur-good-engine" target="_blank" rel="noreferrer">Kaggle: PawCircle engine</a>
          </p>
        </div>
      </div>
    </Page>
  );
}
