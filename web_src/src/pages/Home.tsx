import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { rm } from "../components/ui";
import { BoneButton } from "../components/PetToys";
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
  { name: "Warm Bowl", price: "RM 10", sub: "Three days of shelter meals", bg: "pack-peach", icon: "bowl" },
  { name: "Full Week", price: "RM 25", sub: "Food, clean bedding and daily care", bg: "pack-mint", icon: "heart" },
  { name: "Vet Check", price: "RM 50", sub: "Vaccines and a routine health visit", bg: "pack-sun", icon: "cross" },
  { name: "Portrait Print", price: "RM 15", sub: "Collector card with 10% shared", bg: "pack-sky", icon: "frame" },
];

function PackIcon({ kind }: { kind: string }) {
  const p = { width: 26, height: 26, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.85, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
  if (kind === "bowl") return <svg {...p}><path d="M4 13h16l-1.5 6h-13L4 13z" /><path d="M8 9c0-1.5 1-2.5 2-2.5M12 8.5c0-1.5 1-2.5 2-2.5" /></svg>;
  if (kind === "heart") return <svg {...p}><path d="M12 20s-7-4.4-9-8.8C1.5 8 4 5 7.4 5c2 0 3.5 1.1 4.6 2.6C13.1 6.1 14.6 5 16.6 5 20 5 22.5 8 21 11.2 19 15.6 12 20 12 20z" /></svg>;
  if (kind === "cross") return <svg {...p}><rect x="4" y="4" width="16" height="16" rx="4" /><path d="M12 8v8M8 12h8" /></svg>;
  return <svg {...p}><rect x="3" y="4" width="18" height="16" rx="3" /><circle cx="9" cy="10" r="1.6" /><path d="M21 16l-5-5-6 6" /></svg>;
}

/** Organic interactive toy integrated right inside the pet showcase */
function InlinePetToy({ species, name, onPlay }: { species: "dog" | "cat"; name: string; onPlay: () => void }) {
  const [pos, setPos] = useState({ x: 0, rot: 0 });
  const [plays, setPlays] = useState(0);

  const onMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width - 0.5;
    setPos({ x: -nx * 14, rot: pos.rot + (nx >= 0 ? -24 : 24) });
  };

  const trigger = () => {
    setPlays((n) => n + 1);
    onPlay();
  };

  return (
    <button
      type="button"
      className="stage-toy-btn"
      onMouseMove={onMove}
      onMouseLeave={() => setPos((p) => ({ x: 0, rot: p.rot }))}
      onClick={trigger}
    >
      <span className="stage-toy-ic" style={{ transform: `translate3d(${pos.x}px, 0, 0) rotate(${pos.rot}deg)` }}>
        {species === "cat" ? (
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
            <circle cx="12" cy="12" r="9.5" fill="#F59E0B" />
            <path d="M4.5 9.5c4.5-1.6 10.5-1.6 15 0M5 14.5c4.5 1.6 10.5 1.6 14 0M9 3.5c-1.5 5-1.5 12 0 17" stroke="#FFFBEB" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        ) : (
          <svg viewBox="0 0 28 16" width="22" height="13" fill="none" aria-hidden="true">
            <path d="M5.5 1.5a3.5 3.5 0 0 0-3.5 3.5c0 1.2.6 2.2 1.5 2.8-.9.6-1.5 1.6-1.5 2.8a3.5 3.5 0 0 0 6.5 1.8h11a3.5 3.5 0 1 0 5-4.6 3.5 3.5 0 1 0-5-4.6h-11A3.5 3.5 0 0 0 5.5 1.5z" fill="#FDE68A" />
          </svg>
        )}
      </span>
      <span>{plays > 0 ? `${name} loved that (${plays})` : species === "cat" ? `Bat yarn with ${name}` : `Toss a bone for ${name}`}</span>
    </button>
  );
}

export default function Home() {
  const tracker = useSession();
  const [idx, setIdx] = useState<number>(() => nextRefreshPetIndex());
  const [cheerMsg, setCheerMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  const pet = DEMO_PETS[idx];
  const matched = matchTotal(pet.id);
  const ageYears = pet.input.ageMonths >= 12 ? `${Math.round(pet.input.ageMonths / 12)} years old` : `${pet.input.ageMonths} months old`;

  const sendCheer = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await ensureDemoPet(pet.id);
      const model = await loadBotModel();
      const trust = evaluateTrust(tracker.now(), model, { verifiedActionsLastMinute: 0 });
      addVerifiedAction(pet.id, pet.name, trust.verified, "Spotlight verified cheer");
      if (trust.verified) {
        setCheerMsg({ text: "Sponsor match unlocked (+RM 0.50)", ok: true });
      } else {
        setCheerMsg({ text: "Blocked by bot filter (" + (trust.reasons[0] || "session flagged") + ")", ok: false });
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {/* 1. Full-Bleed Cinematic Hero — crisp human copy, unified CTA, bright golden-hour dogs */}
      <section className="hero-cinema">
        <img src="./brand/hero_bg.jpg" alt="Two rescue dogs resting in warm morning sunlight" className="hero-bg-img" />
        <div className="hero-scrim" aria-hidden="true" />
        <div className="wrap hero-cinema-in">
          <div className="hero-copy anim-in">
            <div className="hero-eyebrow">Built by Scarttish for Malaysian shelters</div>
            <h1>Keep the long-wait pets fed while they find home.</h1>
            <p className="hero-lead">PawCircle spots which shelter animals are most likely to wait months, helps rescuers take clearer photos, and turns verified shares into meals.</p>
            <div className="hero-action-stack">
              <BoneButton to="/pets">Meet waiting pets</BoneButton>
              <div className="hero-sublinks">
                <Link to="/studio">Score a shelter photo</Link>
                <span className="sep" aria-hidden="true">/</span>
                <Link to="/sponsors">See how sponsor matching works</Link>
              </div>
            </div>
          </div>

          <div className="hero-proof anim-in anim-d1">
            <div className="proof-card">
              <b>92%</b>
              <span>of backtest budget reaches long-stay pets</span>
            </div>
            <div className="proof-card">
              <b>14,993</b>
              <span>shelter profiles trained on-device</span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Massive Full-Screen Refresh-Rotating Pet Showcase (Dog/Cat fills almost the whole screen) */}
      <section className="wrap showcase-sec">
        <Reveal>
          <div className="pet-stage-full">
            <img key={pet.id} src={pet.img} alt={pet.name} className="pet-stage-img" />
            <div className="pet-stage-scrim" aria-hidden="true" />

            <div className="pet-stage-top">
              <span className="stage-counter">Pet {idx + 1} of {DEMO_PETS.length} — refreshes each visit</span>
              <button
                type="button"
                className="stage-next-btn"
                onClick={() => { setCheerMsg(null); setIdx((i) => (i + 1) % DEMO_PETS.length); }}
              >
                Show another pet
              </button>
            </div>

            <div className="pet-stage-card">
              <div className="pet-stage-meta">
                <span>{pet.breed}</span>
                <span className="meta-slash">/</span>
                <span>{ageYears}</span>
                <span className="meta-slash">/</span>
                <span>{pet.shelter}</span>
              </div>
              <h2>Meet {pet.name}</h2>
              <p className="stage-one-liner">{pet.story.split(".")[0]}.</p>
              {cheerMsg && <div className={"spot-status" + (cheerMsg.ok ? "" : " bad")}>{cheerMsg.text}</div>}
              <div className="pet-stage-actions">
                <BoneButton onClick={sendCheer} className="sm-bone">
                  {busy ? "Verifying…" : `Cheer for ${pet.name} (+RM 0.50)`}
                </BoneButton>
                <InlinePetToy species={pet.species} name={pet.name} onPlay={sendCheer} />
                <Link to={"/pet/" + pet.id} className="stage-sponsor-link">Sponsor {pet.name}</Link>
                {matched > 0 && <span className="stage-matched">{rm(matched)} matched</span>}
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* 3. Colourful Pet-Store Care Packs */}
      <section className="wrap store-sec">
        <Reveal>
          <div className="row-between" style={{ marginBottom: 28 }}>
            <div>
              <div className="kicker">Shelter care packs</div>
              <h2 style={{ margin: 0 }}>Send a care pack to a waiting shelter</h2>
            </div>
            <Link to="/pets" className="text-cta">Browse all 12 pets</Link>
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

      {/* 4. Warm Human Closing Band (Zero enterprise KPI clutter) */}
      <section className="wrap closing-sec">
        <Reveal>
          <div className="closing-band">
            <div className="closing-copy">
              <h2>Every model runs inside your browser, so shelter money stays with the pets.</h2>
              <p>Zero server inference cost, transparent Stripe fee receipts, and behavioral bot protection before any sponsor ringgit is unlocked.</p>
            </div>
            <div className="closing-links">
              <Link to="/studio" className="closing-link">Try the photo coach</Link>
              <Link to="/economics" className="closing-link">Inspect the cost model</Link>
              <Link to="/method" className="closing-link">Read the ML validation</Link>
            </div>
          </div>
        </Reveal>
      </section>
    </>
  );
}
