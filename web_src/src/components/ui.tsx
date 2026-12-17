import { Link, useLocation } from "react-router-dom";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";

export const NAV = [
  { to: "/", label: "Home" },
  { to: "/pets", label: "Pets" },
  { to: "/studio", label: "Rescue studio" },
  { to: "/sponsors", label: "Sponsors" },
  { to: "/trust", label: "Trust" },
  { to: "/economics", label: "Economics" },
  { to: "/method", label: "Method" },
];

export function Nav() {
  const loc = useLocation();
  const [open, setOpen] = useState(false);
  const navRef = useRef<HTMLElement | null>(null);
  const [pill, setPill] = useState<{ x: number; w: number; show: boolean }>({ x: 0, w: 0, show: false });

  useEffect(() => setOpen(false), [loc.pathname]);

  useLayoutEffect(() => {
    const update = () => {
      const root = navRef.current;
      if (!root) return;
      const active = root.querySelector("a.on") as HTMLElement | null;
      if (!active) { setPill((p) => ({ ...p, show: false })); return; }
      setPill({ x: active.offsetLeft, w: active.offsetWidth, show: true });
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [loc.pathname]);

  return (
    <header className="nav">
      <div className="wrap nav-in">
        <Link to="/" className="brand">
          <svg className="brand-mark" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            <circle cx="12" cy="14" r="5.5" fill="currentColor" />
            <circle cx="6.2" cy="8.2" r="2.3" fill="var(--accent)" />
            <circle cx="12" cy="5.5" r="2.3" fill="var(--accent)" />
            <circle cx="17.8" cy="8.2" r="2.3" fill="var(--accent)" />
          </svg>
          <span>PawCircle</span>
        </Link>
        <nav ref={navRef} className={"links" + (open ? " open" : "")}>
          <span
            className="nav-pill"
            aria-hidden="true"
            style={{
              opacity: pill.show ? 1 : 0,
              width: pill.w,
              transform: `translate3d(${pill.x}px, 0, 0)`,
            }}
          />
          {NAV.map((n) => (
            <Link key={n.to} to={n.to} className={loc.pathname === n.to || (n.to !== "/" && loc.pathname.startsWith(n.to)) ? "on" : ""}>{n.label}</Link>
          ))}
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
            <svg className="brand-mark" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              <circle cx="12" cy="14" r="5.5" fill="currentColor" />
              <circle cx="6.2" cy="8.2" r="2.3" fill="var(--accent)" />
              <circle cx="12" cy="5.5" r="2.3" fill="var(--accent)" />
              <circle cx="17.8" cy="8.2" r="2.3" fill="var(--accent)" />
            </svg>
            <span>PawCircle</span>
          </div>
          <p className="muted small">An entry for the Kaggle <a href="https://www.kaggle.com/competitions/petfinder-ai-fur-good" target="_blank" rel="noreferrer">PetFinder.my - AI Fur Good</a> research hackathon. Built by Scarttish.</p>
        </div>
        <div className="foot-col">
          <b>Simulated</b>
          <p className="muted small">Payments use Stripe test mode / mock flows. Sponsors, pets, shelters and donors are fictional. No real money moves. Models run entirely in your browser.</p>
        </div>
        <div className="foot-col">
          <b>Data & licences</b>
          <p className="muted small">Trained on PetFinder.my Adoption Prediction & Pawpularity starter data (competition use only). Demo photos: <a href="https://www.robots.ox.ac.uk/~vgg/data/pets/" target="_blank" rel="noreferrer">Oxford-IIIT Pet</a>, Parkhi et al. 2012, CC BY-SA 4.0. Code MIT.</p>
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
