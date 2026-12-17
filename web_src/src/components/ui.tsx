import { Link, useLocation } from "react-router-dom";
import { useEffect, useRef, useState, type ReactNode } from "react";

export const PRIMARY_NAV = [
  { to: "/", label: "Home" },
  { to: "/pets", label: "Pets" },
  { to: "/studio", label: "Rescue studio" },
  { to: "/sponsors", label: "Sponsors" },
];

export const ABOUT_NAV = [
  { to: "/trust", label: "Bot defense", desc: "How we verify real human shares" },
  { to: "/economics", label: "Economics", desc: "Cost model and shelter backtest" },
  { to: "/method", label: "Methodology", desc: "Three on-device models and validation" },
];

export function Nav() {
  const loc = useLocation();
  const [open, setOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const dropRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setOpen(false);
    setAboutOpen(false);
  }, [loc.pathname]);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (dropRef.current && !dropRef.current.contains(e.target as Node)) {
        setAboutOpen(false);
      }
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const aboutActive = ABOUT_NAV.some((a) => loc.pathname.startsWith(a.to));

  return (
    <header className="nav">
      <div className="wrap nav-in">
        <Link to="/" className="brand">
          <img src="./brand/pawcircle_logo.png" alt="PawCircle" className="brand-logo" />
          <span className="brand-word">PawCircle</span>
        </Link>

        <nav className={"nav-links" + (open ? " open" : "")} aria-label="Main navigation">
          {PRIMARY_NAV.map((n) => {
            const active = loc.pathname === n.to || (n.to !== "/" && loc.pathname.startsWith(n.to));
            return (
              <Link key={n.to} to={n.to} className={"nav-link" + (active ? " on" : "")}>
                {n.label}
              </Link>
            );
          })}

          <div ref={dropRef} className="nav-drop">
            <button
              type="button"
              className={"nav-link nav-drop-btn" + (aboutActive || aboutOpen ? " on" : "")}
              onClick={() => setAboutOpen((v) => !v)}
              aria-expanded={aboutOpen}
            >
              <span>About</span>
              <svg className={"chev" + (aboutOpen ? " rot" : "")} width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                <path d="M2.5 4.5L6 8l3.5-3.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            {aboutOpen && (
              <div className="nav-menu" role="menu">
                {ABOUT_NAV.map((item) => (
                  <Link key={item.to} to={item.to} className="nav-menu-item" role="menuitem">
                    <b>{item.label}</b>
                    <span>{item.desc}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </nav>

        <div className="nav-right">
          <Link to="/pets" className="nav-cta">Sponsor a pet</Link>
          <button className="burger" aria-label="menu" onClick={() => setOpen(!open)}>☰</button>
        </div>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="foot">
      <div className="wrap foot-in">
        <div>
          <div className="brand" style={{ marginBottom: 10 }}>
            <img src="./brand/pawcircle_logo.png" alt="PawCircle" className="brand-logo sm" />
            <span className="brand-word">PawCircle</span>
          </div>
          <p className="muted small">Created by Scarttish for the Kaggle <a href="https://www.kaggle.com/competitions/petfinder-ai-fur-good" target="_blank" rel="noreferrer">PetFinder.my AI Fur Good</a> research hackathon.</p>
          <div className="foot-links">
            <Link to="/trust">Bot defense</Link>
            <Link to="/economics">Economics</Link>
            <Link to="/method">Methodology</Link>
          </div>
        </div>
        <div className="foot-col">
          <b>Simulated demo</b>
          <p className="muted small">Payments use Stripe test mode and mock transfers. Sponsors, pets, shelters and donors shown here are fictional. All three models run locally in your browser.</p>
        </div>
        <div className="foot-col">
          <b>Data and licences</b>
          <p className="muted small">Models trained on PetFinder.my Adoption Prediction and Pawpularity starter datasets for competition use. Demo portraits are custom editorial visuals. Code released under MIT.</p>
        </div>
      </div>
    </footer>
  );
}

export function Stat({ label, value, hint, tone }: { label: string; value: ReactNode; hint?: string; tone?: "teal" | "coral" | "sun" }) {
  return (
    <div className={"stat " + (tone ?? "teal")}>
      <div className="stat-v">{value}</div>
      <div className="stat-l">{label}</div>
      {hint && <div className="stat-h">{hint}</div>}
    </div>
  );
}

export function Gauge({ value, label, sub, tone }: { value: number | null; label: string; sub?: string; tone: "teal" | "coral" | "sun" }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, [value]);
  const v = value == null ? 0 : Math.max(0, Math.min(1, value));
  const r = 50, c = 2 * Math.PI * r;
  return (
    <div className="gauge">
      <svg viewBox="0 0 120 120" width="124" height="124">
        <circle cx="60" cy="60" r={r} fill="none" stroke="#ebebf0" strokeWidth="10" />
        <circle
          className="arc"
          cx="60" cy="60" r={r} fill="none" stroke={`var(--${tone})`} strokeWidth="10" strokeLinecap="round"
          strokeDasharray={`${mounted ? c * v : 0} ${c}`} transform="rotate(-90 60 60)"
        />
      </svg>
      <div className="gauge-c"><b>{value == null ? "—" : Math.round(v * 100) + "%"}</b><span>{value == null ? "loading" : sub}</span></div>
      <div className="gauge-l">{label}</div>
    </div>
  );
}

export function Bar({ frac, tone = "teal" }: { frac: number; tone?: "teal" | "coral" | "sun" }) {
  return <div className="bar"><div className={"bar-fill " + tone} style={{ width: `${Math.max(0, Math.min(1, frac)) * 100}%` }} /></div>;
}

export function Chip({ children, tone = "grey" }: { children: ReactNode; tone?: "grey" | "teal" | "coral" | "sun" | "berry" }) {
  return <span className={"chip " + tone}>{children}</span>;
}

export function Modal({ open, onClose, children, wide }: { open: boolean; onClose: () => void; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const f = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="modal-bg" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={"modal" + (wide ? " wide" : "")}>
        <button className="modal-x" onClick={onClose} aria-label="close">×</button>
        {children}
      </div>
    </div>
  );
}

export function Page({ title, kicker, lead, children }: { title: string; kicker?: string; lead?: ReactNode; children: ReactNode }) {
  return (
    <div className="page wrap">
      <header className="ph">
        {kicker && <div className="kicker">{kicker}</div>}
        <h1>{title}</h1>
        {lead && <p className="lead">{lead}</p>}
      </header>
      {children}
    </div>
  );
}

export const rm = (n: number) => "RM " + (Math.abs(n) < 100 && Math.abs(n % 1) > 0.001 ? n.toFixed(2) : Math.round(n).toLocaleString("en-MY"));
export const pct = (n: number, d = 0) => (n * 100).toFixed(d) + "%";
