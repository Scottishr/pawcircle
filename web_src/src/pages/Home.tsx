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
          requestAnimationFrame(() => requestAnimationFrame(() => setShown(true)));
          io.disconnect();
        }
      },
      { threshold: 0.01, rootMargin: "0px 0px 90px 0px" }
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
  {
    name: "Warm Bowl",
    price: "RM 10",
    tag: "3 days of meals",
    desc: "Fresh kibble and wet food for a waiting dog or cat.",
    tone: "cp-coral",
    icon: "bowl",
  },
  {
    name: "Full Week",
    price: "RM 25",
    tag: "7 days full care",
    desc: "Meals, clean bedding and daily kennel upkeep.",
    tone: "cp-teal",
    icon: "bed",
  },
  {
    name: "Vet Check",
    price: "RM 50",
    tag: "Health & vaccines",
    desc: "Routine clinic exam, deworming and core shots.",
    tone: "cp-amber",
    icon: "vet",
  },
  {
    name: "Digital portrait",
    price: "RM 15",
    tag: "10% to PetFinder.my",
    desc: "Collectible high-res pet card, four studio themes, instant download.",
    tone: "cp-slate",
    icon: "frame",
  },
];

/** Bespoke multi-tone custom SVG boutique illustrations (zero generic icon packs) */
function CareArt({ kind }: { kind: string }) {
  if (kind === "bowl") {
    return (
      <svg className="care-art" viewBox="0 0 64 64" width="56" height="56" fill="none" aria-hidden="true">
        <rect width="64" height="64" rx="18" fill="#FFF0EC" />
        <path d="M16 35h32l-3.2 13.5a3 3 0 0 1-2.9 2.3H22.1a3 3 0 0 1-2.9-2.3L16 35z" fill="#E54D2E" />
        <path d="M14 35a2 2 0 0 1 2-2h32a2 2 0 0 1 2 2v1.5H14V35z" fill="#C93B1F" />
        <circle cx="24" cy="31" r="3.2" fill="#B45309" />
        <circle cx="31" cy="29.5" r="3.5" fill="#92400E" />
        <circle cx="38.5" cy="31" r="3.2" fill="#B45309" />
        <path className="art-steam" d="M26 22c0-2.5 2-3.5 2-6M34 21c0-2.5 2-3.5 2-6M41 23c0-2 1.8-3 1.8-5" stroke="#E54D2E" strokeWidth="2.2" strokeLinecap="round" opacity="0.65" />
      </svg>
    );
  }
  if (kind === "bed") {
    return (
      <svg className="care-art" viewBox="0 0 64 64" width="56" height="56" fill="none" aria-hidden="true">
        <rect width="64" height="64" rx="18" fill="#E6F6F4" />
        <rect x="11" y="29" width="42" height="20" rx="10" fill="#0F766E" />
        <rect x="17" y="33" width="30" height="12" rx="6" fill="#5EEAD4" />
        <path className="art-pulse" d="M32 41.5s-6.5-4-8.2-7.8c-1.1-2.5.6-5.2 3.3-5.2 1.5 0 2.9.8 3.7 2 .8-1.2 2.2-2 3.7-2 2.7 0 4.4 2.7 3.3 5.2-1.7 3.8-8.2 7.8-8.2 7.8z" fill="#FFFFFF" />
        <circle cx="48" cy="20" r="3" fill="#0F766E" opacity="0.25" />
        <circle cx="18" cy="21" r="2.2" fill="#0F766E" opacity="0.2" />
      </svg>
    );
  }
  if (kind === "vet") {
    return (
      <svg className="care-art" viewBox="0 0 64 64" width="56" height="56" fill="none" aria-hidden="true">
        <rect width="64" height="64" rx="18" fill="#FEF6E4" />
        <rect x="14" y="20" width="36" height="28" rx="7" fill="#D97706" />
        <path d="M25 20v-3a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v3" stroke="#92400E" strokeWidth="3" strokeLinecap="round" />
        <rect x="29.5" y="26.5" width="5" height="15" rx="2.5" fill="#FFFBEB" />
        <rect x="24.5" y="31.5" width="15" height="5" rx="2.5" fill="#FFFBEB" />
      </svg>
    );
  }
  return (
    <svg className="care-art" viewBox="0 0 64 64" width="56" height="56" fill="none" aria-hidden="true">
      <rect width="64" height="64" rx="18" fill="#EEF2F6" />
      <rect x="15" y="13" width="34" height="38" rx="6" fill="#1D1D1F" />
      <rect x="19" y="17" width="26" height="22" rx="3" fill="#FDE68A" />
      <circle cx="32" cy="29" r="5.5" fill="#E54D2E" />
      <circle cx="26.5" cy="23.5" r="2.2" fill="#1D1D1F" />
      <circle cx="32" cy="21.5" r="2.2" fill="#1D1D1F" />
      <circle cx="37.5" cy="23.5" r="2.2" fill="#1D1D1F" />
      <rect x="21" y="43" width="14" height="3" rx="1.5" fill="#FFFFFF" opacity="0.85" />
    </svg>
  );
}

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
      {/* 1. Full-Bleed Cinematic Hero */}
      <section className="hero-cinema">
        <img src="./brand/hero_bg.jpg" alt="Two rescue dogs resting in warm morning sunlight" className="hero-bg-img" />
        <div className="hero-scrim" aria-hidden="true" />
        <div className="wrap hero-cinema-in">
          <div className="hero-copy anim-in">
            <div className="hero-eyebrow">Built by Scarttish for Malaysian shelters</div>
            <h1>Keep the long-wait pets fed while they find a home</h1>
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
              <b>91%</b>
              <span>of backtest-funded pets are long-stay (31+ days)</span>
            </div>
            <div className="proof-card">
              <b>14,993</b>
              <span>profiles trained on-device</span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Massive Full-Screen Refresh-Rotating Pet Showcase */}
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
              <p className="stage-one-liner">{pet.story.split(".")[0].trim()}.</p>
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

      {/* 3. Redesigned Boutique Shelter Care Packs Showcase */}
      <section className="care-band">
        <div className="wrap">
          <Reveal>
            <div className="care-head">
              <div>
                <div className="kicker">Shelter care packs</div>
                <h2>Send a care pack to a waiting shelter</h2>
                <p className="muted">Choose a direct pack for {pet.name} or any waiting pet. Every receipt shows the exact payment fee before you confirm.</p>
              </div>
              <Link to="/pets" className="text-cta">Browse all 12 pets</Link>
            </div>
          </Reveal>

          <div className="care-grid">
            {CARE_PACKS.map((pk, i) => (
              <Reveal key={pk.name} delay={i * 120}>
                <Link to={"/pet/" + pet.id} className={"care-card " + pk.tone}>
                  <div className="care-card-top">
                    <CareArt kind={pk.icon} />
                    <span className="care-tag">{pk.tag}</span>
                  </div>
                  <div className="care-body">
                    <div className="care-title-row">
                      <h3>{pk.name}</h3>
                      <b className="care-price">{pk.price}</b>
                    </div>
                    <p>{pk.desc}</p>
                  </div>
                  <div className="care-foot">
                    <span>Sponsor for {pet.name}</span>
                    <svg className="care-go" width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                      <path d="M3.5 8h9M8.5 4l4 4-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Warm Human Closing Band */}
      <section className="wrap closing-sec">
        <Reveal>
          <div className="closing-band">
            <div className="closing-copy">
              <h2>Every model runs inside your browser, so shelter money stays with the pets.</h2>
              <p>On-device models keep inference free, every Stripe fee is shown on the receipt, and behavioural checks run before any sponsor ringgit is unlocked. A live version needs a small paid stack: about RM 220 a month at 1,000 visitors.</p>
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
