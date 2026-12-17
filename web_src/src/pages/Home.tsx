import { useState } from "react";
import { Link } from "react-router-dom";
import { Stat, rm } from "../components/ui";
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
        setCheerMsg({ text: "VERIFIED · +RM 0.50 SPONSOR MATCH LOGGED", ok: true });
      } else {
        setCheerMsg({ text: "BLOCKED · " + (trust.reasons[0] || "session flagged"), ok: false });
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <section className="hero-spread">
        <div className="wrap">
          <div className="hero-top anim-in">
            <h1>
              Sponsor the wait.
              <span>Verify the love.</span>
            </h1>
            <div className="hero-meta">
              <p className="lead">Three on-device AI models identify which Malaysian shelter pets will wait longest, coach rescuers on better photos, and turn verified shares into sponsor funding at $0 inference cost.</p>
              <div className="row">
                <Link to="/pets" className="btn coral">Meet waiting pets →</Link>
                <Link to="/studio" className="btn ghost">Score a listing</Link>
                <Link to="/sponsors" className="btn ghost">Bot-raid shield</Link>
              </div>
              <div className="tiny muted">PETFINDER.MY · AI FUR GOOD · BUILT BY SCARTTISH · STRIPE TEST MODE</div>
            </div>
          </div>

          <div className="hero-dossier anim-in anim-d1">
            <div className="dossier-main">
              <figure className="dossier-frame" style={{ margin: 0 }}>
                <img src="./pets/cat_fold_1.jpg" alt="Demo shelter cat" />
                <figcaption className="dossier-cap">
                  <span>FIG 01 · PAWSCORE PHOTO APPEAL</span>
                  <b>78 / 100</b>
                </figcaption>
              </figure>
              <figure className="dossier-frame" style={{ margin: 0 }}>
                <img src="./pets/dog_mix_2.jpg" alt="Demo shelter dog" />
                <figcaption className="dossier-cap">
                  <span>FIG 02 · LONG-STAY RISK (≥90D)</span>
                  <b className="hi">64% · GOAL RM 240</b>
                </figcaption>
              </figure>
            </div>

            <div className="dossier-spot">
              <div>
                <div className="spot-head">
                  <span>DAILY WAIT-LIST SPOTLIGHT</span>
                  <span>{String(idx + 1).padStart(2, "0")} / {String(SPOTLIGHT.length).padStart(2, "0")}</span>
                </div>
                <div className="spot-mini" style={{ marginTop: 14 }}>
                  <img src={pet.img} alt={pet.name} />
                  <div>
                    <h3 style={{ margin: "0 0 4px" }}>{pet.name}</h3>
                    <div className="tiny muted">{pet.shelter}</div>
                    <div className="tiny" style={{ marginTop: 4, color: "var(--forest)", fontWeight: 700 }}>{rm(matched)} MATCHED SO FAR</div>
                  </div>
                </div>
                <p className="small muted" style={{ marginTop: 12 }}>{pet.story}</p>
                {cheerMsg && <div className={"spot-status" + (cheerMsg.ok ? "" : " bad")}>{cheerMsg.text}</div>}
              </div>
              <div style={{ display: "grid", gap: 8 }}>
                <button className="btn coral" onClick={sendCheer} disabled={busy}>
                  {busy ? "Scoring session…" : "Send verified cheer (+RM 0.50)"}
                </button>
                <div className="row" style={{ justifyContent: "space-between" }}>
                  <Link to={"/pet/" + pet.id} className="small" style={{ fontWeight: 700 }}>Sponsor {pet.name}'s meals →</Link>
                  <button className="btn ghost sm" onClick={() => { setCheerMsg(null); setIdx((i) => (i + 1) % SPOTLIGHT.length); }}>Next pet →</button>
                </div>
              </div>
            </div>
          </div>
          <div className="tiny muted" style={{ marginTop: 10 }}>Photos: Oxford-IIIT Pet (CC BY-SA 4.0). Profiles, sponsors and payments shown are simulated.</div>
        </div>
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
        <h2 style={{ maxWidth: "24ch", marginBottom: 24 }}>Every week a pet waits, the shelter pays — and the listing gets harder to notice.</h2>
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

      <section className="wrap sec">
        <div className="row-between" style={{ marginBottom: 18 }}>
          <h2 style={{ margin: 0 }}>Four steps, three models, one ledger</h2>
          <div className="row">
            <Link to="/pets" className="btn sm">Explore 12 demo pets →</Link>
            <Link to="/trust" className="btn ghost sm">Inspect bot filter</Link>
          </div>
        </div>
        <ol className="steps">
          <li><b>01 · Score the listing</b><p>A long-stay risk model (LightGBM JSON trees) and a PawScore photo model (int8 EfficientNet-B0) run locally. The rescuer gets risk, expected wait, photo tips and a care-days goal.</p></li>
          <li><b>02 · Fund the wait</b><p>The goal is sized from predicted wait days × daily care cost. Donors pick a Care Pack (RM 10–100) in Stripe test mode; the fee math is shown on every receipt.</p></li>
          <li><b>03 · Verify the love</b><p>Sharing a collectible pet card earns a sponsor match (RM 0.50 per verified share, RM 150 cap per pet). The behaviour model plus rules decide what counts.</p></li>
          <li><b>04 · Pay the shelter</b><p>Mock sponsor brands commit a pool; matched funds are settled as simulated Stripe transfers. The ledger keeps donations, matches and blocked actions separate.</p></li>
        </ol>
      </section>

      <section className="wrap sec">
        <h2 style={{ maxWidth: "26ch", marginBottom: 24 }}>Built to survive rescuer splits, bot raids, and real unit economics.</h2>
        <div className="cols3">
          <div className="ed-col">
            <span className="ed-num ink">MODEL A</span>
            <h3>Rescuer-grouped urgency</h3>
            <p>Grouped 5-fold CV by RescuerID (no rescuer in both train and validation), calibrated probabilities, leakage ablation, and a funding backtest: RM 50,000 funds 92% long-stay pets vs 52% random.</p>
            <p><Link to="/economics">See the backtest →</Link></p>
          </div>
          <div className="ed-col">
            <span className="ed-num ink">MODEL B</span>
            <h3>PawScore + Portrait Studio</h3>
            <p>The CNN predicts the 0–100 Pawpularity score and 12 composition flags. The app turns flags into actionable tips and powers a 4-theme collectible Portrait Studio (RM 15, 10% to PetFinder.my).</p>
            <p><Link to="/method">Validation details →</Link></p>
          </div>
          <div className="ed-col">
            <span className="ed-num ink">MODEL C</span>
            <h3>Verified engagement</h3>
            <p>A LightGBM behaviour classifier (human vs obvious vs stealthy bots, 3% label noise) sits behind deterministic rules. Fire a 40-session bot raid and watch the telemetry matrix live.</p>
            <p><Link to="/sponsors">Launch bot raid →</Link></p>
          </div>
        </div>
      </section>

      <section className="wrap sec">
        <div className="band">
          <div>
            <div className="kicker light">UNIT ECONOMICS · 20,000-DRAW MONTE CARLO</div>
            <h2 className="light">Per 1,000 visitors: {rm(netP10)} to {rm(netP90)} net raised (P10–P90), median {rm(netP50)}.</h2>
            <p className="light muted-l">Explicit assumptions (1.2–3.5% visit-to-gift conversion, RM 15–45 median gift, 3–10% share rate). Inference cost is $0; the only marginal cost is the payment fee (3% + RM 1.00 domestic card, Stripe Malaysia). Transparent simulation, not observed revenue.</p>
          </div>
          <div className="band-r">
            <div className="big-usd">$0<span>inference / 1,000 users</span></div>
            <div className="tiny muted-l" style={{ marginTop: 8 }}>API alternative: ~$2 per 1,000 photo calls. Break-even: one RM 25 donation.</div>
            <Link to="/economics" className="btn light">Open the calculator →</Link>
          </div>
        </div>
      </section>
    </>
  );
}
