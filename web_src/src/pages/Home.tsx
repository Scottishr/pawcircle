import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Chip, rm } from "../components/ui";
import { BoneButton, CatToyButton, PetPlayBar } from "../components/PetToys";
import { useStats, pick } from "../lib/stats";
import { DEMO_PETS } from "../data/pets";
import { ensureDemoPet } from "../lib/scoring";
import { loadBotModel } from "../lib/models";
import { evaluateTrust } from "../ml/bot";
import { useSession } from "../lib/useSession";
import { addVerifiedAction, matchTotal } from "../lib/store";

/** Pick a fresh pet on every page refresh so scrolling always reveals someone new */
function nextRefreshPetIndex(): number {
  try {
    const key = "pawcircle_home_pet_idx";
    const prev = parseInt(localStorage.getItem(key) ?? "-1", 10);
    const next = Number.isFinite(prev) && prev >= 0 ? (prev + 1) % DEMO_PETS.length : Math.floor(Math.random() * DEMO_PETS.length);
    localStorage.setItem(key, String(next));
    return next;
  } catch {
    return 0;
  }
}

/** Smooth scroll-reveal pop-out wrapper */
function Reveal({ children, className = "", delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") { setShown(true); return; }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.14, rootMargin: "0px 0px -40px 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} className={"reveal " + (shown ? "shown " : "") + className} style={delay ? { transitionDelay: `${delay}ms` } : undefined}>
      {children}
    </div>
  );
}

const CARE_PACKS = [
  { name: "Warm Bowl", price: "RM 10", sub: "3 days of shelter meals", bg: "pack-peach", icon: "bowl" },
  { name: "Full Week", price: "RM 25", sub: "Food, bedding & care", bg: "pack-mint", icon: "heart" },
  { name: "Vet Check", price: "RM 50", sub: "Vaccines & health check", bg: "pack-sun", icon: "cross" },
  { name: "Portrait Print", price: "RM 15", sub: "Collector card · 10% share", bg: "pack-sky", icon: "frame" },
];

function PackIcon({ kind }: { kind: string }) {
  const p = { width: 28, height: 28, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.9, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
  if (kind === "bowl") return <svg {...p}><path d="M4 13h16l-1.5 6h-13L4 13z" /><path d="M8 9c0-1.5 1-2.5 2-2.5M12 8.5c0-1.5 1-2.5 2-2.5" /></svg>;
  if (kind === "heart") return <svg {...p}><path d="M12 20s-7-4.4-9-8.8C1.5 8 4 5 7.4 5c2 0 3.5 1.1 4.6 2.6C13.1 6.1 14.6 5 16.6 5 20 5 22.5 8 21 11.2 19 15.6 12 20 12 20z" /></svg>;
  if (kind === "cross") return <svg {...p}><rect x="4" y="4" width="16" height="16" rx="4" /><path d="M12 8v8M8 12h8" /></svg>;
  return <svg {...p}><rect x="3" y="4" width="18" height="16" rx="3" /><circle cx="9" cy="10" r="1.6" /><path d="M21 16l-5-5-6 6" /></svg>;
}

export default function Home() {
  const s = useStats();
  const tracker = useSession();
  const [idx, setIdx] = useState<number>(() => nextRefreshPetIndex());
  const [cheerMsg, setCheerMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  const auc = pick(s.urgency, "results.deployable.auc_long_stay", 0.6979);
  const netP50 = pick(s.econ, "base.net_p50", 1278);

  const pet = DEMO_PETS[idx];
  const matched = matchTotal(pet.id);
  const ageYears = pet.input.ageMonths >= 12 ? `${Math.round(pet.input.ageMonths / 12)} yrs` : `${pet.input.ageMonths} mos`;

  const sendCheer = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await ensureDemoPet(pet.id);
      const model = await loadBotModel();
      const trust = evaluateTrust(tracker.now(), model, { verifiedActionsLastMinute: 0 });
      addVerifiedAction(pet.id, pet.name, trust.verified, "Spotlight verified cheer");
      if (trust.verified) {
        setCheerMsg({ text: "+RM 0.50 sponsor match unlocked", ok: true });
      } else {
        setCheerMsg({ text: "Blocked · " + (trust.reasons[0] || "session flagged"), ok: false });
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {/* 1. Full-Bleed Cinematic Hero */}
      <section className="hero-cinema">
        <img src="./brand/hero_bg.jpg" alt="Happy rescue dogs in warm golden-hour sunlight" className="hero-bg-img" />
        <div className="hero-scrim" aria-hidden="true" />
        <div className="wrap hero-cinema-in">
          <div className="hero-copy anim-in">
            <div className="hero-pill">
              <span className="hero-pill-dot" />
              <span>Built by Scarttish · On-device rescue AI · $0 inference</span>
            </div>
            <h1>Sponsor the wait.<br /><span>Verify the love.</span></h1>
            <p className="hero-lead">Spot long-stay shelter pets, coach better photos, and turn real shares into meals.</p>
            <div className="hero-ctas">
              <BoneButton to="/pets">Meet waiting pets <span className="arr">→</span></BoneButton>
              <CatToyButton to="/studio">Score a listing</CatToyButton>
              <Link to="/sponsors" className="btn glass">Bot raid <span className="arr">→</span></Link>
            </div>
          </div>

          <div className="hero-badges anim-in anim-d1">
            <div className="hero-glass-stat">
              <span>Long-stay funded</span>
              <b className="coral-t">92%</b>
            </div>
            <div className="hero-glass-stat">
              <span>AI cost / 1k users</span>
              <b>$0</b>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Playable Pet-Toy Bar */}
      <section className="wrap" style={{ marginTop: 24 }}>
        <PetPlayBar />
      </section>

      {/* 3. Full-Screen Refresh-Rotating Pet Showcase (Dog takes almost the whole screen!) */}
      <section className="wrap showcase-sec">
        <Reveal>
          <div className="pet-stage-full">
            <img key={pet.id} src={pet.img} alt={pet.name} className="pet-stage-img" />
            <div className="pet-stage-scrim" aria-hidden="true" />

            <div className="pet-stage-top">
              <span className="stage-tag">Fresh pet every refresh · {idx + 1} / {DEMO_PETS.length}</span>
              <button
                type="button"
                className="stage-next-btn"
                onClick={() => { setCheerMsg(null); setIdx((i) => (i + 1) % DEMO_PETS.length); }}
              >
                Next pet <span className="arr">→</span>
              </button>
            </div>

            <div className="pet-stage-card">
              <div className="pet-stage-meta">
                <Chip tone="coral">{pet.breed}</Chip>
                <Chip tone="teal">{ageYears}</Chip>
                <span className="stage-shelter">{pet.shelter}</span>
              </div>
              <h2>Meet {pet.name}.</h2>
              <p className="stage-one-liner">{pet.story.split(".")[0]}.</p>
              {cheerMsg && <div className={"spot-status" + (cheerMsg.ok ? "" : " bad")}>{cheerMsg.text}</div>}
              <div className="pet-stage-actions">
                <BoneButton onClick={sendCheer} className="sm-bone">
                  {busy ? "Verifying…" : `Cheer for ${pet.name} (+RM 0.50)`}
                </BoneButton>
                <Link to={"/pet/" + pet.id} className="btn glass">Sponsor {pet.name} <span className="arr">→</span></Link>
                {matched > 0 && <span className="stage-matched">{rm(matched)} matched</span>}
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* 4. Colourful Pet-Store Care Packs (Minimal, Tactile Pop-Out Grid) */}
      <section className="wrap store-sec">
        <Reveal>
          <div className="row-between" style={{ marginBottom: 24 }}>
            <div>
              <div className="kicker">Pet-store care packs</div>
              <h2 style={{ margin: 0 }}>Pick a pack. Fund the wait.</h2>
            </div>
            <Link to="/pets" className="btn sm">Browse all 12 pets <span className="arr">→</span></Link>
          </div>
        </Reveal>
        <div className="store-grid">
          {CARE_PACKS.map((pk, i) => (
            <Reveal key={pk.name} delay={i * 120}>
              <Link to={"/pet/" + pet.id} className={"pack-tile " + pk.bg}>
                <div className="pack-ic"><PackIcon kind={pk.icon} /></div>
                <div className="pack-price">{pk.price}</div>
                <div className="pack-name">{pk.name}</div>
                <div className="pack-sub">{pk.sub}</div>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* 5. Punchy Colourful Impact Band (Zero Paragraphs!) */}
      <section className="wrap impact-sec">
        <Reveal>
          <div className="impact-ribbon">
            <div className="imp-item">
              <b className="imp-coral">14,993</b>
              <span>shelter profiles trained</span>
            </div>
            <div className="imp-item">
              <b className="imp-teal">{auc.toFixed(3)}</b>
              <span>rescuer-grouped AUC</span>
            </div>
            <div className="imp-item">
              <b className="imp-sun">{rm(netP50)}</b>
              <span>median net / 1k visitors</span>
            </div>
            <div className="imp-item">
              <b className="imp-ink">$0</b>
              <span>on-device AI inference</span>
            </div>
          </div>
          <div className="impact-links">
            <Link to="/studio" className="btn ghost sm">Rescue photo coach</Link>
            <Link to="/sponsors" className="btn ghost sm">Live bot-raid shield</Link>
            <Link to="/economics" className="btn ghost sm">Unit economics</Link>
            <Link to="/method" className="btn ghost sm">Model methodology</Link>
          </div>
        </Reveal>
        <div className="tiny" style={{ marginTop: 22, textAlign: "center" }}>
          Simulated demo showcase · Models trained on PetFinder.my Kaggle datasets · Built by Scarttish.
        </div>
      </section>
    </>
  );
}
