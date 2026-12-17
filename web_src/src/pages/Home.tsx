import { useState } from "react";
import { Link } from "react-router-dom";
import { Stat, Chip, rm } from "../components/ui";
import { BoneButton, CatToyButton, PetPlayBar } from "../components/PetToys";
import { useStats, pick } from "../lib/stats";
import { DEMO_PETS } from "../data/pets";
import { ensureDemoPet } from "../lib/scoring";
import { loadBotModel } from "../lib/models";
import { evaluateTrust } from "../ml/bot";
import { useSession } from "../lib/useSession";
import { addVerifiedAction, matchTotal } from "../lib/store";

const SPOTLIGHT = DEMO_PETS.slice(0, 4);

export default function Home() {
  const s = useStats();
  const tracker = useSession();
  const [idx, setIdx] = useState(0);
  const [cheerMsg, setCheerMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  const auc = pick(s.urgency, "results.deployable.auc_long_stay", 0.6979);
  const rmse = pick(s.appeal, "results.cnn_efficientnet_b0", 17.6);
  const netP50 = pick(s.econ, "base.net_p50", 1278);
  const netP10 = pick(s.econ, "base.net_p10", 660);
  const netP90 = pick(s.econ, "base.net_p90", 2362);

  const pet = SPOTLIGHT[idx];
  const matched = matchTotal(pet.id);

  const sendCheer = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await ensureDemoPet(pet.id);
      const model = await loadBotModel();
      const trust = evaluateTrust(tracker.now(), model, { verifiedActionsLastMinute: 0 });
      addVerifiedAction(pet.id, pet.name, trust.verified, "Daily spotlight verified cheer");
      if (trust.verified) {
        setCheerMsg({ text: "+RM 0.50 sponsor match unlocked", ok: true });
      } else {
        setCheerMsg({ text: "Blocked by bot filter · " + (trust.reasons[0] || "session flagged"), ok: false });
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <section className="hero-cinema">
        <img src="./brand/hero_bg.jpg" alt="Happy rescue dogs in warm golden-hour sunlight" className="hero-bg-img" />
        <div className="hero-scrim" aria-hidden="true" />
        <div className="wrap hero-cinema-in">
          <div className="hero-copy anim-in">
            <div className="hero-pill">
              <span className="hero-pill-dot" />
              <span>On-device rescue AI · $0 inference · Built by Scarttish</span>
            </div>
            <h1>Sponsor the wait.<br /><span>Verify the love.</span></h1>
            <p className="hero-lead">Three on-device AI models spot which Malaysian shelter pets will wait longest, coach rescuers on better photos, and turn verified shares into real sponsor funding.</p>
            <div className="hero-ctas">
              <BoneButton to="/pets">Meet waiting pets <span className="arr">→</span></BoneButton>
              <CatToyButton to="/studio">Score a listing</CatToyButton>
              <Link to="/sponsors" className="btn glass">Watch bot raid <span className="arr">→</span></Link>
            </div>
          </div>

          <div className="hero-badges anim-in anim-d1">
            <div className="hero-glass-stat">
              <span>PawScore CNN</span>
              <b>78 / 100</b>
            </div>
            <div className="hero-glass-stat">
              <span>Long-stay priority</span>
              <b className="coral-t">92% funded</b>
            </div>
          </div>
        </div>
      </section>

      <section className="wrap" style={{ marginTop: 28 }}>
        <PetPlayBar />

        <div className="spot-band anim-in anim-d2" style={{ marginTop: 20 }}>
          <div className="spot-avatar">
            <img src={pet.img} alt={pet.name} />
          </div>
          <div>
            <div className="row" style={{ marginBottom: 6 }}>
              <Chip tone="coral">Daily spotlight · {idx + 1} of {SPOTLIGHT.length}</Chip>
              <Chip tone="teal">{rm(matched)} matched</Chip>
              <span className="tiny">{pet.shelter}</span>
            </div>
            <h3 style={{ marginBottom: 4 }}>Cheer for {pet.name} — unlock a RM 0.50 sponsor match</h3>
            <p className="small muted" style={{ margin: 0 }}>{pet.story}</p>
            {cheerMsg && <div className={"spot-status" + (cheerMsg.ok ? "" : " bad")}>{cheerMsg.text}</div>}
          </div>
          <div className="spot-actions">
            <BoneButton onClick={sendCheer} className="sm-bone">
              {busy ? "Verifying…" : "Cheer (+RM 0.50)"}
            </BoneButton>
            <div className="row">
              <Link to={"/pet/" + pet.id} className="small" style={{ fontWeight: 600 }}>Sponsor meals <span className="arr">→</span></Link>
              <button className="btn ghost sm" onClick={() => { setCheerMsg(null); setIdx((i) => (i + 1) % SPOTLIGHT.length); }}>Next pet</button>
            </div>
          </div>
        </div>
        <div className="tiny" style={{ marginTop: 14 }}>Showcase portraits, profiles, sponsors and payments shown are simulated. Models trained on PetFinder.my Kaggle datasets. Built by Scarttish.</div>
      </section>

      <section className="strip">
        <div className="wrap strip-in">
          <Stat label="profiles the urgency model was trained and validated on" value="14,993" hint="2019 Adoption Prediction data" />
          <Stat tone="coral" label="long-stay AUC (rescuer-grouped 5-fold, browser features only)" value={auc.toFixed(3)} hint="grouped by RescuerID; no leakage" />
          <Stat tone="sun" label="PawScore photo-appeal RMSE (0–100 scale, 5-fold)" value={rmse.toFixed(1)} hint="EfficientNet-B0, int8 ONNX in browser" />
          <Stat label="inference + hosting cost per 1,000 users" value="$0" hint="static site, on-device models" />
        </div>
      </section>

      <section className="wrap sec">
        <h2 style={{ maxWidth: "24ch", marginBottom: 32 }}>Every week a pet waits, the shelter pays — and the listing gets harder to notice.</h2>
        <div className="cols3">
          <div className="ed-col">
            <span className="ed-num">01</span>
            <h3>Long-stay pets are invisible</h3>
            <p>28% of the 14,993 profiles in the starter data were never adopted within 100 days, and almost half waited 3+ months. Shelters pay for that wait with donations that are hard to ask for.</p>
          </div>
          <div className="ed-col">
            <span className="ed-num">02</span>
            <h3>Bad photos, good pets</h3>
            <p>Photo quality drives clicks, but rescuers are not photographers. An on-device photo coach turns "retake it, the face is not visible" into a plain-language checklist.</p>
          </div>
          <div className="ed-col">
            <span className="ed-num">03</span>
            <h3>Bot farms drain match budgets</h3>
            <p>Any "share = sponsor match" mechanic is a target for scripted clicks. PawCircle scores each session's behaviour before it can earn a match, and caps matches per pet.</p>
          </div>
        </div>
      </section>

      <section className="soft-band">
        <div className="wrap">
          <div className="row-between">
            <h2 style={{ margin: 0 }}>Four steps, three models, one honest ledger</h2>
            <div className="row">
              <Link to="/pets" className="btn sm">Explore 12 demo pets <span className="arr">→</span></Link>
              <Link to="/trust" className="btn ghost sm">Inspect bot filter</Link>
            </div>
          </div>
          <ol className="steps">
            <li><b>1 · Score the listing</b><p>A long-stay risk model (LightGBM JSON trees) and a PawScore photo model (int8 EfficientNet-B0) run locally. The rescuer gets risk, expected wait, photo tips and a care-days goal.</p></li>
            <li><b>2 · Fund the wait</b><p>The goal is sized from predicted wait days × daily care cost. Donors pick a Care Pack (RM 10–100) in Stripe test mode; the fee math is shown on every receipt.</p></li>
            <li><b>3 · Verify the love</b><p>Sharing a collectible pet card earns a sponsor match (RM 0.50 per verified share, RM 150 cap per pet). The behaviour model plus rules decide what counts.</p></li>
            <li><b>4 · Pay the shelter</b><p>Mock sponsor brands commit a pool; matched funds are settled as simulated Stripe transfers. The ledger keeps donations, matches and blocked actions separate.</p></li>
          </ol>
        </div>
      </section>

      <section className="wrap sec">
        <h2 style={{ maxWidth: "26ch", marginBottom: 32 }}>Built to survive rescuer splits, bot raids, and real unit economics.</h2>
        <div className="cols3">
          <div className="ed-col">
            <span className="ed-num">MODEL A</span>
            <h3>Rescuer-grouped urgency</h3>
            <p>Grouped 5-fold CV by RescuerID (no rescuer in both train and validation), calibrated probabilities, leakage ablation, and a funding backtest: RM 50,000 funds 92% long-stay pets vs 52% random.</p>
            <Link to="/economics">See the backtest <span className="arr">→</span></Link>
          </div>
          <div className="ed-col">
            <span className="ed-num">MODEL B</span>
            <h3>PawScore + Portrait Studio</h3>
            <p>The CNN predicts the 0–100 Pawpularity score and 12 composition flags. The app turns flags into actionable tips and powers a 4-edition collectible Portrait Studio (RM 15, 10% to PetFinder.my).</p>
            <Link to="/method">Validation details <span className="arr">→</span></Link>
          </div>
          <div className="ed-col">
            <span className="ed-num">MODEL C</span>
            <h3>Verified engagement</h3>
            <p>A LightGBM behaviour classifier (human vs obvious vs stealthy bots, 3% label noise) sits behind deterministic rules. Fire a 40-session bot raid and watch the defense grid live.</p>
            <Link to="/sponsors">Launch bot raid <span className="arr">→</span></Link>
          </div>
        </div>
      </section>

      <section className="wrap sec">
        <div className="band">
          <div>
            <div className="kicker light">Unit economics · 20,000-draw Monte Carlo</div>
            <h2 className="light">Per 1,000 visitors: {rm(netP10)} to {rm(netP90)} net raised (P10–P90), median {rm(netP50)}.</h2>
            <p className="light muted-l">Explicit assumptions (1.2–3.5% visit-to-gift conversion, RM 15–45 median gift, 3–10% share rate). Inference cost is $0; the only marginal cost is the payment fee (3% + RM 1.00 domestic card, Stripe Malaysia). Transparent simulation, not observed revenue.</p>
          </div>
          <div className="band-r">
            <div className="big-usd">$0<span>inference / 1,000 users</span></div>
            <div className="tiny muted-l" style={{ marginTop: 8 }}>API alternative: ~$2 per 1,000 photo calls. Break-even: one RM 25 donation.</div>
            <Link to="/economics" className="btn light">Open the calculator <span className="arr">→</span></Link>
          </div>
        </div>
      </section>
    </>
  );
}
