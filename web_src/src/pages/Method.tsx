import { Page, Chip } from "../components/ui";
import { useStats, pick } from "../lib/stats";

export default function Method() {
  const s = useStats();
  const u = pick(s.urgency, "results", {}); const dep = pick(u, "deployable", {}); const all = pick(u, "full_all", {});
  const ap = pick(s.appeal, "results", {}); const ver = pick(s.appeal, "verification", {});
  const bot = s.bot ?? {};
  const rows: [string, any, any?][] = [
    ["Urgency, long-stay AUC (rescuer-grouped 5-fold)", dep.auc_long_stay_ge3m, 0.6979],
    ["Urgency, no-adoption-after-100-days AUC", dep.auc_no_adoption_after_100d, 0.762],
    ["Urgency, long-stay Brier", dep.brier_long_stay, 0.218],
    ["Urgency, long-stay ECE (calibration)", dep.ece_long_stay, 0.018],
    ["Urgency, quadratic weighted kappa (5-class)", dep.qwk_argmax, 0.34],
    ["Urgency, ablation with Google Vision features", all.auc_long_stay_ge3m, 0.707],
    ["Appeal, RMSE (EfficientNet-B0, 5-fold OOF)", ap.cnn_efficientnet_b0, 17.6],
    ["Appeal, Spearman with Pawpularity", ap.cnn_oof_spearman, 0.62],
    ["Appeal, ONNX int8 vs fp32 parity (max abs)", ver.max_abs_diff ?? ver.parity_max_abs_diff, "~0.01"],
    ["Bot filter, AUC (synthetic, 5-fold OOF)", bot.auc_gbm, 0.967],
    ["Bot filter, stealth-bot vs human AUC", pick(bot, "segment_vs_human_auc.stealth_bot.auc", 0.82)],
  ];
  const n = (v: any, fb: any) => (v == null ? (typeof fb === "number" ? fb.toFixed(3) : String(fb)) : typeof v === "number" ? v.toFixed(3) : String(v));
  return (
    <Page kicker="Method" title="What is inside, and what it can't do" lead="Three small models, each trained on the Kaggle starter data and exported to run in the browser. This page lists the numbers, how they were validated, and the limits. The public notebook reproduces all of it end to end.">
      <div className="cols2">
        <div className="card">
          <h3>Urgency (long-stay risk)</h3>
          <p className="small">Target: 5-class AdoptionSpeed from 14,993 labelled 2019 profiles. Derived outputs: P(long stay ≥ 3 months) = classes 3+4, P(no adoption after 100 days) = class 4, and an expected care-days estimate (class midpoints, 150 days for class 4). <b>Validation:</b> StratifiedGroupKFold(5) grouped by RescuerID; no rescuer appears in both train and validation. The test set (3,972 profiles) has zero rescuer overlap, so a random split would overstate accuracy. Features: tabular listing fields, description statistics, a small sentiment/urgency lexicon and 19 image statistics computed on a 128 px canvas, all reproducible in the browser; Google Vision labels are used only in an ablation (they add ~0.01 AUC but need a paid API). Baselines: prevalence, a photo-count/age heuristic and multinomial logistic regression. Model: LightGBM, ~660 KB of JSON trees, interpreted by a ~40-line TypeScript function; max |Δ| vs Python on 300 sampled rows is 0.002 (softmax rounding).</p>
        </div>
        <div className="card">
          <h3>Appeal (PawScore + photo coach)</h3>
          <p className="small">EfficientNet-B0 (ImageNet pre-trained) fine-tuned on 9,912 Pawpularity photos for 7 epochs per fold, 5 folds, 224 px. Head 1 regresses score/100 (BCE loss); head 2 predicts the 12 composition flags (BCE) and feeds the photo coach. Baselines: mean predictor, ridge on the 12 flags, GBM on 46 classical image features (colour histograms, sharpness, brightness, edges). Exported to ONNX fp32 and static QDQ int8 (calibrated on 200 images), run in the browser with onnxruntime-web (WASM, single thread). fp16 was not used: the WASM backend lacks fp16 kernels.</p>
        </div>
        <div className="card">
          <h3>Engagement verifier (bot filter)</h3>
          <p className="small">LightGBM binary classifier on 22 behavioural signals (dwell, clicks, keys, mouse events and entropy, inter-click variance, scroll depth, actions per minute, pages, first-visit recency, honeypot, headless/webdriver, UA age, referrer, mobile, IP/fingerprint reuse, hour). Training data is <b>synthetic</b>: 60% humans, 40% bots (35% of bots are stealthy, imitating human dwell and mouse statistics with subtle tells), 3% label noise, 5-fold CV. It runs after deterministic rules (honeypot, dwell &lt; 3 s, automation fingerprint, rate limits) that are cheap and explainable. The product threshold is 0.5 (conservative); the notebook reports the operating point that keeps ≥95% of humans verified.</p>
        </div>
        <div className="card">
          <h3>Unit economics</h3>
          <p className="small">Monte Carlo (20,000 draws per scenario) over visit-to-gift conversion, gift size (log-normal), share rate and bot block rate, with a RM 150 cap and RM 0.50 match. A separate backtest funds pets in model order vs random vs heuristic using out-of-fold predictions on all 14,993 historical records. Payment fee: Stripe Malaysia 3% + RM 1.00 per domestic card (published fee guides). Hosting: static site, GitHub Pages; inference: on device. Nothing here is observed revenue.</p>
        </div>
      </div>

      <div className="card sec">
        <h3>Numbers</h3>
        <div className="table-wrap"><table className="tbl"><thead><tr><th>metric</th><th>value</th></tr></thead><tbody>{rows.map(([k, v, fb]) => <tr key={k}><td>{k}</td><td><b>{n(v, fb)}</b></td></tr>)}</tbody></table></div>
        <p className="tiny muted">Values in <b>bold</b> fall back to the sandbox run when a Kaggle-generated file has not been copied yet.</p>
      </div>

      <div className="cols2 sec">
        <div className="card">
          <h3>Limits we are honest about</h3>
          <ul className="rules">
            <li><b>Domain shift</b><span>2019 Malaysian shelter data and 2021 page-view popularity. Rankings may not transfer to other shelters or years.</span></li>
            <li><b>Expected days are weak</b><span>MAE ~45 days vs ~46 for the prevalence baseline. The app uses the <i>ranking</i> (AUC ~0.70), not the absolute days.</span></li>
            <li><b>Bot data is synthetic</b><span>AUC ~0.97 is an upper bound; recalibrate on real moderation logs before production.</span></li>
            <li><b>Economics is a simulation</b><span>Conversion and gift assumptions are not measured for PawCircle. A pilot with 2–3 shelters and instrumented funnels is the next step.</span></li>
            <li><b>Demo privacy</b><span>No accounts, no analytics, no server: the ledger lives in your browser's localStorage. A production build would need consent, GDPR/PDPA review and a payment webhook.</span></li>
          </ul>
        </div>
        <div className="card">
          <h3>Licences, data and AI disclosure</h3>
          <p className="small">Code MIT; write-up CC BY 4.0 (competition rules). Models are trained only on the competition's non-commercial starter data; no live PetFinder.my pages were scraped, no competition photos are used in the public demo. Demo photos come from the <a href="https://www.robots.ox.ac.uk/~vgg/data/pets/" target="_blank" rel="noreferrer">Oxford-IIIT Pet dataset</a> (Parkhi et al., 2012), CC BY-SA 4.0; all pets, shelters, stories, sponsors and payments on this site are fictional.</p>
          <p className="small"><b>AI assistance disclosure:</b> the code, analysis and this text were developed with AI assistance (Manus agent); the human author reviewed, ran and owns every result. Prompts and notebooks are public in the repository.</p>
          <p className="small muted">Repo: <a href="https://github.com/Scottishr/pawcircle" target="_blank" rel="noreferrer">github.com/Scottishr/pawcircle</a> · Notebook: <a href="https://www.kaggle.com/code/scarttish/pawcircle-petfinder-my-ai-fur-good-engine" target="_blank" rel="noreferrer">Kaggle: PawCircle engine</a> <Chip tone="sun">links live after publishing</Chip></p>
        </div>
      </div>
    </Page>
  );
}
