import { Link } from "react-router-dom";
import { Stat, Chip, pct, rm } from "../components/ui";
import { useStats, pick } from "../lib/stats";

export default function Home() {
  const s = useStats();
  const auc = pick(s.urgency, "results.deployable.auc_long_stay", 0.6979);
  const rmse = pick(s.appeal, "results.cnn_efficientnet_b0", 17.6);
  const netP50 = pick(s.econ, "base.net_p50", 700);
  const netP10 = pick(s.econ, "base.net_p10", 300);
  const netP90 = pick(s.econ, "base.net_p90", 1500);

  return (
    <>
      <section className="hero wrap">
        <div className="hero-l">
          <div className="kicker">PetFinder.my - AI Fur Good · Kaggle hackathon</div>
          <h1>Sponsor the wait.<br /><em>Verify the love.</em></h1>
          <p className="lead">PawCircle is an AI fundraising studio for Malaysian shelters. It predicts which pets will wait longest, scores their photos, turns each pet into a care-days funding goal, and converts <b>verified</b> shares into sponsor money — with every model running in your browser at zero inference cost.</p>
          <div className="row">
            <Link to="/studio" className="btn">Score a pet →</Link>
            <Link to="/pets" className="btn ghost">Browse demo pets</Link>
          </div>
          <div className="row small muted">
            <Chip tone="teal">Stripe test mode · simulated payments</Chip>
            <Chip tone="sun">AI-assisted build, disclosed</Chip>
          </div>
        </div>
        <div className="hero-r">
          <div className="collage">
            <div className="c1"><img src="./pets/cat_fold_1.jpg" alt="demo cat" /><span className="float t1">PawScore <b>78</b></span></div>
            <div className="c2"><img src="./pets/dog_mix_2.jpg" alt="demo dog" /><span className="float t2">Long-stay risk <b>64%</b></span></div>
            <div className="c3"><img src="./pets/dog_mix_1.jpg" alt="demo dog" /><span className="float t3">Goal <b>RM 240</b></span></div>
          </div>
          <div className="tiny muted">Photos: Oxford-IIIT Pet (CC BY-SA 4.0). Pets shown are fictional demo profiles.</div>
        </div>
      </section>

      <section className="strip">
        <div className="wrap strip-in">
          <Stat label="profiles the urgency model was trained and validated on" value="14,993" hint="2019 Adoption Prediction data" />
          <Stat tone="coral" label="long-stay AUC (rescuer-grouped 5-fold, browser features only)" value={auc.toFixed(3)} hint="random rescuer splits inflate this; we don't use them" />
          <Stat tone="sun" label="PawScore photo-appeal RMSE (0–100 scale, 5-fold)" value={rmse.toFixed(1)} hint="EfficientNet-B0, int8 ONNX in browser" />
          <Stat label="inference + hosting cost per 1,000 users" value="$0" hint="static site, on-device models" />
        </div>
      </section>

      <section className="wrap sec">
        <div className="kicker">The problem we are solving</div>
        <h2>Every week a pet waits, the shelter pays — and the listing gets harder to notice.</h2>
        <div className="cols3">
          <div className="card"><h3>Long-stay pets are invisible</h3><p>28% of the 14,993 profiles in the starter data were never adopted within 100 days, and almost half waited 3+ months. Shelters pay for that wait with donations that are hard to ask for.</p></div>
          <div className="card"><h3>Bad photos, good pets</h3><p>Photo quality drives clicks, but rescuers are not photographers. An on-device photo coach turns "retake it, the face is not visible" into a plain-language checklist.</p></div>
          <div className="card"><h3>Bot farms drain match budgets</h3><p>Any "share = sponsor match" mechanic is a target for scripted clicks. PawCircle scores each session's behaviour before it can earn a match, and caps matches per pet.</p></div>
        </div>
      </section>

      <section className="wrap sec">
        <div className="kicker">How it works</div>
        <h2>Four steps, three tiny models, one honest ledger</h2>
        <ol className="steps">
          <li><b>1 · Score the listing</b><p>A long-stay risk model (LightGBM, ~300 KB of JSON trees) and a PawScore photo model (int8 EfficientNet-B0, ~5 MB) run locally. The rescuer gets risk, expected wait, photo tips and a care-days goal.</p></li>
          <li><b>2 · Fund the wait</b><p>The goal is sized from predicted wait days × daily care cost. Donors give RM 10–100 in Stripe test mode; the fee math is shown on every receipt.</p></li>
          <li><b>3 · Verify the love</b><p>Sharing the pet card earns a sponsor match (RM 0.50 per verified share, RM 150 cap per pet). The behaviour model plus honeypot, fingerprint and rate-limit rules decide what counts.</p></li>
          <li><b>4 · Pay the shelter</b><p>Mock sponsor brands commit a pool; matched funds are settled as simulated Stripe transfers. The ledger keeps donations, matches and blocked actions separate so you can audit them.</p></li>
        </ol>
        <div className="row"><Link to="/pets" className="btn">Try it with 12 demo pets →</Link><Link to="/trust" className="btn ghost">See the bot filter</Link></div>
      </section>

      <section className="wrap sec">
        <div className="kicker">What is different</div>
        <h2>Three real models, a bot-proof match mechanic and a public unit-economics model</h2>
        <div className="cols3">
          <div className="card accent-teal"><h3>Urgency that survives rescuer splits</h3><p>Grouped 5-fold CV by RescuerID (no rescuer in both train and validation), calibrated probabilities, leakage ablation, and a funding backtest: with a fixed RM 50,000 sponsor budget, how many care-days does the ranking cover vs. random?</p><Link to="/economics">See the backtest →</Link></div>
          <div className="card accent-coral"><h3>PawScore + a photo coach</h3><p>The CNN predicts the 0–100 Pawpularity score and 12 composition flags. The app converts the flags into actionable tips ("show the eyes", "get closer") and powers an optional premium portrait card (RM 15, 10% to PetFinder.my).</p><Link to="/method">Validation details →</Link></div>
          <div className="card accent-sun"><h3>Verified engagement, not vanity shares</h3><p>A LightGBM behaviour classifier (human vs obvious vs stealthy bots, synthetic generator, 3% label noise) sits behind rules. The demo lets you fire human, obvious-bot and stealthy-bot sessions and watch the score and reasons.</p><Link to="/trust">Open the trust lab →</Link></div>
        </div>
      </section>

      <section className="wrap sec">
        <div className="band">
          <div>
            <div className="kicker light">Unit economics at a glance</div>
            <h2 className="light">Per 1,000 visitors: {rm(netP10)} to {rm(netP90)} net raised (P10–P90), median {rm(netP50)}.</h2>
            <p className="light muted-l">Monte Carlo with explicit assumptions (1.2–3.5% visit-to-gift conversion, RM 15–45 median gift, 3–10% share rate). Inference cost is $0; the only marginal cost is the payment fee (3% + RM 1.00 domestic card, Stripe Malaysia). A transparent simulation, not observed revenue.</p>
          </div>
          <div className="band-r">
            <div className="big-usd">$0<span>/ 1,000 users</span></div>
            <div className="tiny muted-l">API alternative: ~$2 per 1,000 photo calls. Break-even: one RM 25 donation.</div>
            <Link to="/economics" className="btn light">Open the calculator</Link>
          </div>
        </div>
      </section>
    </>
  );
}
