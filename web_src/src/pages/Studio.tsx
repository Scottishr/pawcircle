import { useMemo, useRef, useState } from "react";
import { Page, Chip, Gauge, rm, pct } from "../components/ui";
import labels from "../data/labels.json";
import type { PetInput } from "../ml/urgency";
import { careGoal, urgencyTier } from "../ml/urgency";
import { photoTips } from "../ml/appeal";
import { scorePet } from "../lib/scoring";
import { allowScore, savePet, type ScoreBundle } from "../lib/store";

const STATES: [number, string][] = (labels as any).states;
const COLORS = ["", "Black", "Brown", "Golden", "Yellow", "Cream", "Gray", "White"];

export default function Studio() {
  const [species, setSpecies] = useState<"dog" | "cat">("dog");
  const breeds: [number, string][] = (labels as any).breeds[species];
  const [name, setName] = useState(""); const [ageY, setAgeY] = useState(2); const [breed1, setBreed1] = useState(307); const [gender, setGender] = useState(1);
  const [size, setSize] = useState(2); const [fur, setFur] = useState(1); const [vacc, setVacc] = useState(1); const [worm, setWorm] = useState(1); const [ster, setSter] = useState(2);
  const [health, setHealth] = useState(1); const [fee, setFee] = useState(0); const [state, setState] = useState(41326); const [qty, setQty] = useState(1);
  const [color, setColor] = useState(2); const [desc, setDesc] = useState(""); const [shelter, setShelter] = useState("");
  const [photo, setPhoto] = useState<string | null>(null); const [photoN, setPhotoN] = useState(1);
  const [score, setScore] = useState<ScoreBundle | null>(null); const [busy, setBusy] = useState(false); const [err, setErr] = useState<string | null>(null);
  const [published, setPublished] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const input: PetInput = useMemo(() => ({
    species, name, ageMonths: Math.round(ageY * 12), breed1, breed2: 0, gender, color1: color, color2: 0, color3: 0,
    maturitySize: size, furLength: fur, vaccinated: vacc, dewormed: worm, sterilized: ster, health, quantity: qty, fee, state, videoAmt: 0,
    photoAmt: photo ? photoN : 0, description: desc,
  }), [species, name, ageY, breed1, gender, color, size, fur, vacc, worm, ster, health, qty, fee, state, photo, photoN, desc]);

  const onFile = (f?: File) => {
    if (!f) return;
    if (!f.type.startsWith("image/")) { setErr("Please choose an image file."); return; }
    if (f.size > 8e6) { setErr("Photo too large (max 8 MB)."); return; }
    setErr(null); setScore(null); setPublished(null); setPhoto(URL.createObjectURL(f));
  };
  const run = async () => {
    if (!allowScore()) { setErr("Demo rate limit reached (20 scored pets per hour per browser). Try again later."); return; }
    setBusy(true); setErr(null); setPublished(null);
    try { setScore(await scorePet(input, photo)); } catch (e) { setErr(String(e)); } finally { setBusy(false); }
  };
  const publish = () => {
    if (!score) return;
    const id = "u" + Math.random().toString(36).slice(2, 8);
    savePet({ id, input, name: name || "Unnamed pet", species, photo, score, goalRm: careGoal(score.expWaitDays, qty), raisedRm: 0, donors: 0, shares: 0, verifiedShares: 0, premium: false, createdAt: Date.now(), shelter: shelter || "My shelter (demo)", rescuer: "You", story: desc.slice(0, 140) + (desc.length > 140 ? "…" : ""), sponsor: "PawCircle sponsor pool" });
    setPublished(id);
  };
  const tips = score?.flags ? photoTips(score.flags, score.appeal ?? 60) : [];
  const tier = score ? urgencyTier(score.longStayProb) : null;

  return (
    <Page
      kicker="Rescue studio"
      title="Score a listing before you publish it"
      lead="Fill in the listing and run the on-device models for long-stay risk, expected wait, care-days goal, and photo coaching. Nothing is uploaded; everything stays in your browser."
    >
      <div className="studio">
        <div className="card">
          <div className="form-group-h">1. Basics</div>
          <div className="f2">
            <label className="fld">Species<select className="in" value={species} onChange={(e) => { setSpecies(e.target.value as any); setBreed1(e.target.value === "dog" ? 307 : 265); }}><option value="dog">Dog</option><option value="cat">Cat</option></select></label>
            <label className="fld">Name<input className="in" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Koko" /></label>
            <label className="fld">Age (years)<input className="in" type="number" min={0} max={25} step={0.5} value={ageY} onChange={(e) => setAgeY(Number(e.target.value) || 0)} /></label>
            <label className="fld">Breed<select className="in" value={breed1} onChange={(e) => setBreed1(Number(e.target.value))}>{breeds.map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
            <label className="fld">Gender<select className="in" value={gender} onChange={(e) => setGender(Number(e.target.value))}><option value={1}>Male</option><option value={2}>Female</option><option value={3}>Mixed / several</option></select></label>
            <label className="fld">Colour<select className="in" value={color} onChange={(e) => setColor(Number(e.target.value))}>{COLORS.map((c, i) => i ? <option key={i} value={i}>{c}</option> : null)}</select></label>
            <label className="fld">Size<select className="in" value={size} onChange={(e) => setSize(Number(e.target.value))}><option value={1}>Small</option><option value={2}>Medium</option><option value={3}>Large</option><option value={4}>Extra large</option></select></label>
            <label className="fld">Fur<select className="in" value={fur} onChange={(e) => setFur(Number(e.target.value))}><option value={1}>Short</option><option value={2}>Medium</option><option value={3}>Long</option></select></label>
          </div>

          <div className="form-group-h" style={{ marginTop: 24 }}>2. Care and health</div>
          <div className="f2">
            <label className="fld">Vaccinated<select className="in" value={vacc} onChange={(e) => setVacc(Number(e.target.value))}><option value={1}>Yes</option><option value={2}>No</option><option value={3}>Not sure</option></select></label>
            <label className="fld">Dewormed<select className="in" value={worm} onChange={(e) => setWorm(Number(e.target.value))}><option value={1}>Yes</option><option value={2}>No</option><option value={3}>Not sure</option></select></label>
            <label className="fld">Sterilised<select className="in" value={ster} onChange={(e) => setSter(Number(e.target.value))}><option value={1}>Yes</option><option value={2}>No</option><option value={3}>Not sure</option></select></label>
            <label className="fld">Health<select className="in" value={health} onChange={(e) => setHealth(Number(e.target.value))}><option value={1}>Healthy</option><option value={2}>Minor injury</option><option value={3}>Serious injury</option><option value={4}>Special needs</option></select></label>
          </div>

          <div className="form-group-h" style={{ marginTop: 24 }}>3. Details and story</div>
          <div className="f2">
            <label className="fld">State<select className="in" value={state} onChange={(e) => setState(Number(e.target.value))}>{STATES.map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
            <label className="fld">Adoption fee (RM)<input className="in" type="number" min={0} value={fee} onChange={(e) => setFee(Math.max(0, Number(e.target.value) || 0))} /></label>
            <label className="fld">Quantity<input className="in" type="number" min={1} max={20} value={qty} onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))} /></label>
            <label className="fld">Shelter name (optional)<input className="in" value={shelter} onChange={(e) => setShelter(e.target.value)} placeholder="e.g. Sunshine Paws Rescue" /></label>
          </div>
          <label className="fld">Description<textarea className="in" rows={4} value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Temperament, history, medical needs, what kind of home fits…" /></label>
        </div>

        <div className="card studio-sticky">
          <h3>Photo</h3>
          <div className={"drop" + (photo ? " has" : "")} onClick={() => fileRef.current?.click()} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); onFile(e.dataTransfer.files[0]); }}>
            {photo ? <img src={photo} alt="pet" /> : <><b>Click or drop a photo</b><span className="muted small">JPG, PNG, or WebP up to 8 MB. Processed locally on your device.</span></>}
          </div>
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => onFile(e.target.files?.[0])} />
          <label className="fld">Photos in listing<input className="in" type="number" min={0} max={30} value={photoN} onChange={(e) => setPhotoN(Math.max(0, Math.min(30, Number(e.target.value) || 0)))} /></label>
          <div className="row wrap-row" style={{ marginTop: 10 }}>
            <button className="btn" onClick={run} disabled={busy}>{busy ? "Scoring…" : "Score listing"}</button>
            {score && <button className="btn ghost" onClick={publish}>Save and open pet page</button>}
          </div>
          <p className="tiny muted" style={{ marginTop: 8 }}>Demo limit: up to 20 scored pets per hour per browser.</p>
          {published && <p className="small">Saved. <a href={"#/pet/" + published}>Open the pet page</a></p>}
          {err && <p className="small err">{err}</p>}
          {score && (
            <div className="result">
              <div className="row-between"><Chip tone={tier!.tone === "high" ? "coral" : tier!.tone === "mid" ? "sun" : "teal"}>{tier!.label}</Chip>{score.appeal != null && <Chip tone="teal">PawScore {Math.round(score.appeal)}</Chip>}</div>
              <div className="gauges">
                <Gauge value={score.longStayProb} tone={score.longStayProb >= 0.6 ? "coral" : score.longStayProb >= 0.45 ? "sun" : "teal"} sub="risk" label="Long stay (31+ days or unadopted at day 100)" />
                <Gauge value={score.p100} tone="sun" sub="risk" label="No adoption after 100 days" />
              </div>
              <div className="kv"><span>Estimated wait</span><b>{Math.round(score.expWaitDays)} days</b></div>
              <div className="kv"><span>Suggested care goal</span><b>{rm(careGoal(score.expWaitDays, qty))}</b></div>
              <div className="kv"><span>Funding priority</span><b>{pct(score.priority)}</b></div>
              {tips.length > 0 && <><h4>Photo coach</h4><ul className="tips">{tips.map((t) => <li key={t.title}><b>{t.title}</b><span>{t.body}</span></li>)}</ul></>}
              <p className="tiny muted">Ranking signal trained on 2019 Malaysian shelter listings. Use it to prioritise outreach.</p>
            </div>
          )}
        </div>
      </div>
    </Page>
  );
}
