import { Link, useLocation } from "react-router-dom";
import { useEffect, useState, type ReactNode } from "react";

function NavIcon({ name }: { name: string }) {
  const p = { width: 14, height: 14, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
  switch (name) {
    case "home":
      return <svg {...p}><path d="M3 10.5L12 3l9 7.5" /><path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5" /></svg>;
    case "pets":
      return <svg {...p}><circle cx="12" cy="15" r="4" /><circle cx="7" cy="9.5" r="1.6" /><circle cx="12" cy="7.5" r="1.6" /><circle cx="17" cy="9.5" r="1.6" /></svg>;
    case "studio":
      return <svg {...p}><path d="M12 3l2.4 5.2L20 10.5l-5.6 2.3L12 18l-2.4-5.2L4 10.5l5.6-2.3L12 3z" /></svg>;
    case "sponsors":
      return <svg {...p}><path d="M12 21s-7-4.4-9-8.8C1.5 8.8 4 5.5 7.4 5.5c2 0 3.5 1.1 4.6 2.6 1.1-1.5 2.6-2.6 4.6-2.6 3.4 0 5.9 3.3 4.4 6.7-2 4.4-9 8.8-9 8.8z" /></svg>;
    case "trust":
      return <svg {...p}><path d="M12 3l7 3v6c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V6l7-3z" /><path d="M9 12l2 2 4-4" /></svg>;
    case "economics":
      return <svg {...p}><path d="M4 19h16" /><path d="M7 15v-4" /><path d="M12 15V7" /><path d="M17 15v-6" /></svg>;
    default:
      return <svg {...p}><path d="M4 6h16" /><path d="M4 12h10" /><path d="M4 18h14" /></svg>;
  }
}

export const NAV = [
  { to: "/", label: "Home", icon: "home" },
  { to: "/pets", label: "Pets", icon: "pets" },
  { to: "/studio", label: "Rescue studio", icon: "studio" },
  { to: "/sponsors", label: "Sponsors", icon: "sponsors" },
  { to: "/trust", label: "Trust", icon: "trust" },
  { to: "/economics", label: "Economics", icon: "economics" },
  { to: "/method", label: "Method", icon: "method" },
];

export function Nav() {
  const loc = useLocation();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [loc.pathname]);

  return (
    <header className="nav">
      <div className="wrap nav-in">
        <Link to="/" className="brand">
          <img src="./brand/pawcircle_logo.png" alt="PawCircle emblem" className="brand-logo" />
          <span className="brand-word">PawCircle</span>
        </Link>
        <nav className={"links" + (open ? " open" : "")} aria-label="Main navigation">
          {NAV.map((n) => {
            const active = loc.pathname === n.to || (n.to !== "/" && loc.pathname.startsWith(n.to));
            return (
              <Link key={n.to} to={n.to} className={"nav-btn" + (active ? " on" : "")}>
                <span className="nav-ic"><NavIcon name={n.icon} /></span>
                <span>{n.label}</span>
              </Link>
            );
          })}
        </nav>
        <button className="burger" aria-label="menu" onClick={() => setOpen(!open)}>☰</button>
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
            <img src="./brand/pawcircle_logo.png" alt="PawCircle emblem" className="brand-logo sm" />
            <span className="brand-word">PawCircle</span>
          </div>
          <p className="muted small">An entry for the Kaggle <a href="https://www.kaggle.com/competitions/petfinder-ai-fur-good" target="_blank" rel="noreferrer">PetFinder.my - AI Fur Good</a> research hackathon. Built by Scarttish.</p>
        </div>
        <div className="foot-col">
          <b>Simulated</b>
          <p className="muted small">Payments use Stripe test mode / mock flows. Sponsors, pets, shelters and donors are fictional. No real money moves. Models run entirely in your browser.</p>
        </div>
        <div className="foot-col">
          <b>Data & licences</b>
          <p className="muted small">Trained on PetFinder.my Adoption Prediction & Pawpularity starter data (competition use only). Showcase portraits are custom editorial demo visuals. Code MIT.</p>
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
