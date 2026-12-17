import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Bar, Chip, Gauge, Modal, rm, pct } from "../components/ui";
import { Celebration } from "../components/Celebration";
import { DEMO_PETS, breedName } from "../data/pets";
import { ensureDemoPet } from "../lib/scoring";
import { loadBotModel } from "../lib/models";
import { useSession } from "../lib/useSession";
import { evaluateTrust, type TrustResult } from "../ml/bot";
import { photoTips } from "../ml/appeal";
import { urgencyTier } from "../ml/urgency";
import { addVerifiedAction, completeCheckout, getLedger, getPet, matchTotal, stripeFee, type StoredPet } from "../lib/store";
import { CARD_THEMES, renderCard, downloadCanvas, loadImage, type CardTheme } from "../lib/sharecard";

type Mode = null | "donate" | "share" | "premium";

const CARE_PACKS = [
  { amt: 10, title: "Bowl of Kibble", days: "~2 days of meals" },
  { amt: 25, title: "Week of Meals", days: "~4 days · most popular" },
  { amt: 50, title: "Vet Checkup", days: "~8 days of care" },
  { amt: 100, title: "Full Care Month", days: "~17 days of care" },
];

export default function PetPage() {
  const { id } = useParams();
  const demo = DEMO_PETS.find((d) => d.id === id);
  const [pet, setPet] = useState<StoredPet | undefined>(() => (id ? getPet(id) : undefined));
  const [err, setErr] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>(null);
  const [burst, setBurst] = useState(0);
  const [, setTick] = useState(0);
  const refresh = (celebrate = false) => {
    if (id) setPet(getPet(id));
    setTick((t) => t + 1);
    if (celebrate) setBurst((b) => b + 1);
  };

  useEffect(() => {
    if (!id) return; let live = true;
    ensureDemoPet(id).then((p) => live && setPet(p)).catch((e) => live && setErr(String(e)));
    return () => { live = false; };
  }, [id]);

  if (!pet) return <div className="wrap page"><div className="loading">{err ? "Model unavailable: " + err : "Loading models and scoring this pet in your browser…"}</div></div>;

  const v = demo ?? { img: pet.photo ?? "", species: pet.species, input: pet.input, credit: "Uploaded photo (demo)", rescuer: pet.rescuer };
  const s = pet.score; const tier = urgencyTier(s.longStayProb);
  const match = matchTotal(pet.id); const tips = s.flags ? photoTips(s.flags, s.appeal ?? 60) : [];
  const raised = pet.raisedRm; const goal = pet.goalRm;

  return (
    <div className="wrap page petpage">
      <Celebration trigger={burst} />
      <div className="crumb"><Link to="/pets">← All pets</Link><span className="muted">/</span><span>{pet.shelter}</span><Chip tone="sun">demo pet</Chip></div>
      <div className="pp">
        <div className="pp-l">
          <div className="pp-img"><img src={v.img} alt={pet.name} />{pet.premium && <span className="pbadge">Collector Portrait Unlocked</span>}</div>
          <div className="card story">
            <h2>{pet.name}</h2>
            <div className="muted small">{breedName(v.species, v.input.breed1)} · {v.input.ageMonths < 24 ? v.input.ageMonths + " months" : Math.round(v.input.ageMonths / 12) + " years"} · {v.input.gender === 1 ? "male" : "female"} · {v.rescuer}</div>
            <p>{pet.story || pet.input.description}</p>
            <p className="muted">{pet.input.description}</p>
            <div className="tiny muted">Photo: {v.credit}. Fictional profile for demo purposes.</div>
          </div>
          <div className="card">
            <div className="row-between"><h3>Photo coach</h3>{s.appeal != null && <Chip tone="teal">PawScore {Math.round(s.appeal)} / 100</Chip>}</div>
            <p className="muted small">Tips are produced by the flag head of the appeal CNN (eyes, face, near, blur…), running on this photo in your browser.</p>
            {!s.flags ? <p className="muted small">Photo model is loading or unavailable in this browser (WebAssembly/ONNX). The urgency score above does not depend on it.</p> : tips.length === 0 ? <p>This photo looks strong on all measured dimensions.</p> : (
              <ul className="tips">{tips.map((t) => <li key={t.title}><b>{t.title}</b><span>{t.body}</span></li>)}</ul>
            )}
            {s.flags && <div className="flags">{["Focus", "Eyes", "Face", "Near", "Action", "Blur", "Group", "Human"].map((f) => { const idx = ["Focus", "Eyes", "Face", "Near", "Action", "Blur", "Group", "Human"].indexOf(f); return <div key={f}><span>{f}</span><Bar frac={s.flags![idx]} tone={f === "Blur" || f === "Human" ? "coral" : "teal"} /></div>; })}</div>}
          </div>
        </div>

        <aside className="pp-r">
          <div className="card scorecard">
            <div className={"tier " + tier.tone}>{tier.label}</div>
            <div className="gauges">
              <Gauge value={s.longStayProb} tone={s.longStayProb >= 0.6 ? "coral" : s.longStayProb >= 0.45 ? "sun" : "teal"} sub="risk" label="Long stay ≥ 3 months" />
              <Gauge value={s.p100} tone="sun" sub="risk" label="No adoption after 100 days" />
              <Gauge value={s.appeal == null ? null : s.appeal / 100} tone="teal" sub="score" label="Photo appeal" />
            </div>
            <div className="kv"><span>Estimated wait if adopted at all</span><b>{Math.round(s.expWaitDays)} days</b></div>
            <div className="kv"><span>Funding priority</span><b>{pct(s.priority)}</b></div>
            <div className="kv"><span>Inference on this device</span><b>{s.inferenceMs ? Math.round(s.inferenceMs) + " ms photo" : "trees only"}</b></div>
            <p className="tiny muted">Model output is a ranking signal, not a prediction of an individual outcome. Trained on 2019 Malaysian shelter data.</p>
          </div>

          <div className="card">
            <h3>Care goal</h3>
            <div className="goal-num">{rm(raised)}<span className="muted"> of {rm(goal)}</span></div>
            <Bar frac={raised / Math.max(goal, 1)} />
            <div className="row-between small muted"><span>{pct(raised / Math.max(goal, 1))} funded</span><span>{pet.donors} donors · {pet.shares} shares</span></div>
            <div className="kv"><span>Sponsor match earned</span><b>{rm(match)}</b><span className="tiny muted">(RM 0.50 per verified share, cap RM 150)</span></div>
            <div className="row wrap-row" style={{ marginTop: 14 }}>
              <button className="btn" onClick={() => setMode("donate")}>Donate</button>
              <button className="btn ghost" onClick={() => setMode("share")}>Verify & share</button>
              {!pet.premium && <button className="btn berry sm" onClick={() => setMode("premium")}>Portrait · RM 15</button>}
            </div>
            <p className="tiny muted">Stripe test mode. No real money is charged.</p>
          </div>

          <div className="card">
            <h3>Recent activity</h3>
            <ul className="ledger">
              {getLedger().filter((e) => e.petId === pet.id).slice(0, 7).map((e) => (
                <li key={e.id} className={e.kind}><b>{e.kind}</b><span>{e.from}</span><span>{e.amountRm ? rm(e.amountRm) : ""}</span><span className="muted small">{new Date(e.ts).toLocaleTimeString()}</span></li>
              ))}
              {getLedger().filter((e) => e.petId === pet.id).length === 0 && <li className="muted small">No activity yet. Be the first sponsor.</li>}
            </ul>
          </div>
        </aside>
      </div>
      {mode === "donate" && <DonateModal pet={pet} onClose={() => setMode(null)} onDone={() => refresh(true)} />}
      {mode === "share" && <ShareModal pet={pet} onClose={() => setMode(null)} onDone={(ok) => refresh(ok)} />}
      {mode === "premium" && <PremiumModal pet={pet} onClose={() => setMode(null)} onDone={() => refresh(true)} />}
    </div>
  );
}

function useTrust() {
  const tracker = useSession();
  const check = async (petId: string) => {
    const model = await loadBotModel();
    const now = Date.now();
    const last = getLedger().filter((e) => (e.kind === "match" || e.kind === "blocked") && e.petId === petId && now - e.ts < 60e3).length;
    return evaluateTrust(tracker.now(), model, { verifiedActionsLastMinute: last }) as TrustResult;
  };
  return { tracker, check };
}

function TrustLine({ t }: { t: TrustResult | null }) {
  if (!t) return null;
  return (
    <div className={"trust " + (t.verified ? "ok" : "bad")}>
      <b>{t.verified ? "Session verified by the bot filter" : "Not verified — no sponsor match"}</b>
      <span className="small">Behaviour score {pct(t.botProb, 1)} bot-like{t.reasons.length ? " · " + t.reasons.join(" · ") : " · no rules triggered"}</span>
    </div>
  );
}

function DonateModal({ pet, onClose, onDone }: { pet: StoredPet; onClose: () => void; onDone: () => void }) {
  const [amt, setAmt] = useState(25); const [custom, setCustom] = useState(""); const [name, setName] = useState(""); const [email, setEmail] = useState("");
  const [card, setCard] = useState("4242 4242 4242 4242"); const [hp, setHp] = useState("");
  const [t, setT] = useState<TrustResult | null>(null); const [busy, setBusy] = useState(false); const [done, setDone] = useState(false);
  const { tracker, check } = useTrust();
  const value = custom ? Math.max(1, Math.round(Number(custom) || 0)) : amt;
  const daysFunded = Math.max(1, Math.round((value - stripeFee(value)) / 6));
  const submit = async () => {
    if (busy) return; setBusy(true);
    if (hp) tracker.honeypot = true;
    await new Promise((r) => setTimeout(r, 350));
    const trust = await check(pet.id);
    setT(trust);
    completeCheckout({ kind: "donation", petId: pet.id, petName: pet.name, amountRm: value, name: name || "Anonymous", email, verified: trust.verified, honeypot: !!hp });
    setBusy(false); setDone(true); onDone();
  };
  const fee = stripeFee(value);
  return (
    <Modal open onClose={onClose}>
      <h2>Sponsor {pet.name}'s wait</h2>
      {!done ? (
        <>
          <div className="packs">
            {CARE_PACKS.map((p) => (
              <button key={p.amt} type="button" className={"pack" + (amt === p.amt && !custom ? " on" : "")} onClick={() => { setAmt(p.amt); setCustom(""); }}>
                <div className="pack-top"><b>{p.title}</b><span>RM {p.amt}</span></div>
                <small>{p.days}</small>
              </button>
            ))}
          </div>
          <div className="amt-row">
            <span className="small muted">Or custom amount:</span>
            <input className="in" style={{ width: 120 }} placeholder="Other" inputMode="numeric" value={custom} onChange={(e) => setCustom(e.target.value.replace(/\D/g, ""))} />
            <Chip tone="teal">≈ {daysFunded} care-days</Chip>
          </div>
          <label className="fld">Your name<input className="in" value={name} onChange={(e) => setName(e.target.value)} placeholder="Anonymous" /></label>
          <label className="fld">Email (for the simulated receipt)<input className="in" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" type="email" /></label>
          <label className="fld">Test card number<input className="in" value={card} onChange={(e) => setCard(e.target.value)} /></label>
          <input className="hp" tabIndex={-1} autoComplete="off" aria-hidden value={hp} onChange={(e) => setHp(e.target.value)} placeholder="website" name="website" />
          <div className="receipt small"><div><span>Care gift</span><b>{rm(value)}</b></div><div><span>Processing fee (3% + RM 1.00)</span><b>− {rm(fee)}</b></div><div className="tot"><span>Net to shelter ({daysFunded} care-days)</span><b>{rm(value - fee)}</b></div></div>
          <div className="row"><button className="btn" disabled={busy} onClick={submit}>{busy ? "Running bot filter & paying…" : "Pay " + rm(value) + " (test)"}</button><span className="tiny muted">Stripe TEST MODE · card 4242… never leaves your browser</span></div>
        </>
      ) : (
        <>
          <h3>Thanks{name ? ", " + name : ""}! You funded ~{daysFunded} care-days.</h3>
          <TrustLine t={t} />
          <p className="small muted">This was a simulated Stripe test-mode payment. No money moved, no card data was sent anywhere. A donation is recorded in the local demo ledger with its processing fee.</p>
          <div className="row"><button className="btn" onClick={onClose}>Done</button></div>
        </>
      )}
    </Modal>
  );
}

function ShareModal({ pet, onClose, onDone }: { pet: StoredPet; onClose: () => void; onDone: (ok: boolean) => void }) {
  const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null);
  const [theme, setTheme] = useState<CardTheme>("editorial");
  const [note, setNote] = useState("");
  const [t, setT] = useState<TrustResult | null>(null);
  const [busy, setBusy] = useState(false);
  const { check } = useTrust();
  const tips = pet.score.flags ? photoTips(pet.score.flags, pet.score.appeal ?? 60).map((x) => x.title) : [];

  useEffect(() => {
    (async () => {
      let photo: HTMLImageElement | null = null;
      try { if (pet.photo) photo = await loadImage(pet.photo); } catch { /* no photo */ }
      const c = renderCard({ name: pet.name, species: pet.species, score: pet.score.appeal, longStay: pet.score.longStayProb, goal: pet.goalRm, raised: pet.raisedRm, tips, url: location.origin + location.pathname + "#/pet/" + pet.id, photo, premium: pet.premium, theme, note }, { w: 1080, h: 1350 });
      setCanvas(c);
    })();
  }, [pet.id, pet.premium, pet.raisedRm, theme, note]);

  const share = async () => {
    if (busy) return; setBusy(true);
    await new Promise((r) => setTimeout(r, 350));
    const trust = await check(pet.id); setT(trust);
    addVerifiedAction(pet.id, pet.name, trust.verified, "Verified share of the share card");
    setBusy(false); onDone(trust.verified);
  };
  const copy = async () => { try { await navigator.clipboard.writeText(location.origin + location.pathname + "#/pet/" + pet.id); setCopied(true); } catch { /* ignore */ } };
  const [copied, setCopied] = useState(false);
  return (
    <Modal open onClose={onClose} wide>
      <h2>Portrait Studio & verified share · {pet.name}</h2>
      <p className="muted small">Pick a collectible card theme, add a dedication, and share. Every <b>verified</b> share earns a RM 0.50 sponsor match (cap RM 150 per pet).</p>
      <div className="share-grid">
        <div className="share-canvas">{canvas ? <SharePreview c={canvas} /> : <div className="loading">Rendering card…</div>}</div>
        <div>
          <div className="small"><b>Card theme</b></div>
          <div className="themes">
            {CARD_THEMES.map((th) => (
              <button key={th.id} type="button" className={"theme-pill" + (theme === th.id ? " on" : "")} onClick={() => setTheme(th.id)}>
                <span className="swatch" style={{ background: th.swatch }} />{th.label}
              </button>
            ))}
          </div>
          <label className="fld">Dedication note (optional)<input className="in" value={note} onChange={(e) => setNote(e.target.value)} placeholder={"Rooting for you, " + pet.name + "!"} maxLength={48} /></label>
          <div className="row" style={{ marginTop: 14 }}>
            <button className="btn" onClick={share} disabled={busy}>{busy ? "Checking…" : "Verify & share (+RM 0.50)"}</button>
            <button className="btn ghost" onClick={() => canvas && downloadCanvas(canvas, "pawcircle-" + pet.name.toLowerCase() + "-" + theme + ".png")}>Download PNG</button>
          </div>
          <button className="btn ghost sm" style={{ marginTop: 10 }} onClick={copy}>{copied ? "Link copied" : "Copy pet link"}</button>
          <TrustLine t={t} />
          {!pet.premium && <p className="tiny muted">Premium portrait (RM 15) removes the demo watermark and adds the Collector Edition badge. 10% goes to PetFinder.my.</p>}
          {pet.shares > 0 && <p className="small muted">{pet.verifiedShares} verified of {pet.shares} shares.</p>}
        </div>
      </div>
    </Modal>
  );
}
function SharePreview({ c }: { c: HTMLCanvasElement }) {
  const url = useMemo(() => c.toDataURL("image/png"), [c]);
  return <img src={url} alt="share card" className="share-img" />;
}

function PremiumModal({ pet, onClose, onDone }: { pet: StoredPet; onClose: () => void; onDone: () => void }) {
  const [t, setT] = useState<TrustResult | null>(null); const [busy, setBusy] = useState(false); const [done, setDone] = useState(false);
  const { check } = useTrust();
  const submit = async () => {
    if (busy) return; setBusy(true); await new Promise((r) => setTimeout(r, 350));
    const trust = await check(pet.id); setT(trust);
    completeCheckout({ kind: "premium", petId: pet.id, petName: pet.name, amountRm: 15, name: "Premium buyer", email: "", verified: trust.verified, honeypot: false });
    setBusy(false); setDone(true); onDone();
  };
  return (
    <Modal open onClose={onClose}>
      <h2>Collector Portrait Studio · RM 15</h2>
      <p className="small muted">Unlock watermark-free, full-resolution 1080×1350 collectible cards across all 4 themes with your custom dedication for {pet.name}. 10% of the fee (RM 1.50) goes to PetFinder.my (simulated). Test mode.</p>
      {!done ? <div className="row"><button className="btn berry" onClick={submit} disabled={busy}>{busy ? "Processing…" : "Unlock Collector Portrait · RM 15 (test)"}</button></div>
        : <><TrustLine t={t} /><p>Unlocked! Open <b>Verify & share</b> to download your watermark-free Collector Edition card in any theme.</p><div className="row"><button className="btn" onClick={onClose}>Done</button></div></>}
    </Modal>
  );
}
