import { useEffect, useState } from "react";
import { Page, Bar, Chip, rm, pct } from "../components/ui";
import { Celebration } from "../components/Celebration";
import { SPONSORS, TOTAL_POOL } from "../data/sponsors";
import { DEMO_PETS } from "../data/pets";
import { ensureDemoPet } from "../lib/scoring";
import { loadBotModel } from "../lib/models";
import { evaluateTrust } from "../ml/bot";
import { humanSession, obviousBotSession, stealthBotSession } from "../lib/synth";
import { addLedger, addVerifiedAction, clearLedger, getLedger, settleMatches } from "../lib/store";

type Tile = { id: number; kind: "human" | "bot" | "stealth" | "miss"; label: string };

export default function Sponsors() {
  const [tick, setTick] = useState(0);
  const [busy, setBusy] = useState(false);
  const [burst, setBurst] = useState(0);
  const [tiles, setTiles] = useState<Tile[]>([]);
  const [raid, setRaid] = useState<null | { humans: number; hVerified: number; bots: number; bBlocked: number; earned: number; ms: number }>(null);
  const ledger = getLedger();
  const matches = ledger.filter((e) => e.kind === "match").reduce((s, e) => s + e.amountRm, 0);
  const donations = ledger.filter((e) => e.kind === "donation").reduce((s, e) => s + e.amountRm, 0);
  const blocked = ledger.filter((e) => e.kind === "blocked").length;
  const payouts = ledger.filter((e) => e.kind === "payout").reduce((s, e) => s + e.amountRm, 0);
  useEffect(() => { DEMO_PETS.slice(0, 4).forEach((p) => ensureDemoPet(p.id)); }, []);

  const botRaid = async () => {
    setBusy(true);
    setTiles([]);
    const model = await loadBotModel();
    const t0 = performance.now();
    const ids = DEMO_PETS.map((p) => p.id);
    const pick = () => { const d = DEMO_PETS[Math.floor(Math.random() * ids.length)]; return { id: d.id, name: d.name }; };

    // Interleave 10 humans + 30 bots (10 stealth, 20 obvious) for a realistic live stream
    const plan: ("human" | "stealth" | "obvious")[] = [];
    for (let i = 0; i < 40; i++) {
      if (i % 4 === 0) plan.push("human");
      else if (i % 4 === 2) plan.push("stealth");
      else plan.push("obvious");
    }

    let hVerified = 0, bBlocked = 0, earned = 0;
    const built: Tile[] = [];
    for (let i = 0; i < plan.length; i++) {
      const kind = plan[i];
      const sess = kind === "human" ? humanSession() : kind === "stealth" ? stealthBotSession() : obviousBotSession();
      const t = evaluateTrust(sess, model, { verifiedActionsLastMinute: 0 });
      const p = pick();
      if (kind === "human") {
        if (t.verified) {
          await ensureDemoPet(p.id);
          addVerifiedAction(p.id, p.name, true, "Verified share (simulated human)");
          hVerified++; earned += 0.5;
          built.push({ id: i, kind: "human", label: "✓" });
        } else {
          addLedger({ kind: "blocked", petId: p.id, petName: p.name, amountRm: 0, from: "Simulated human (false positive)", verified: false, note: "Behaviour model flagged a human session" });
          built.push({ id: i, kind: "miss", label: "!" });
        }
      } else {
        if (t.verified) {
          await ensureDemoPet(p.id);
          addVerifiedAction(p.id, p.name, true, "Verified share (MISSED bot)");
          built.push({ id: i, kind: "miss", label: "?" });
        } else {
          addLedger({ kind: "blocked", petId: p.id, petName: p.name, amountRm: 0, from: kind === "stealth" ? "Stealth bot" : "Bot farm", verified: false, note: "Blocked by the bot filter (simulated)" });
          bBlocked++;
          built.push({ id: i, kind: kind === "stealth" ? "stealth" : "bot", label: "✕" });
        }
      }
      if (i % 4 === 3 || i === plan.length - 1) {
        setTiles([...built]);
        await new Promise((r) => setTimeout(r, 75));
      }
    }
    const ms = performance.now() - t0;
    setRaid({ humans: 10, hVerified, bots: 30, bBlocked, earned, ms });
    setBusy(false);
    setTick((x) => x + 1);
    if (bBlocked === 30) setBurst((b) => b + 1);
  };

  return (
    <Page kicker="Sponsors" title="A sponsor dashboard that can't be farmed" lead={<>Mock sponsor brands put real matching rules behind engagement: RM 0.50 per <b>verified</b> share, RM 150 cap per pet, and a hard budget per sponsor. Launch the live bot raid: 30 scripted & stealth bots attack the pool alongside 10 human sessions.</>}>
      <Celebration trigger={burst} />
      <div className="cols3">
        <div className="stat"><div className="stat-v">{rm(TOTAL_POOL - payouts)}</div><div className="stat-l">sponsor pool left (mock)</div><div className="stat-h">{rm(payouts)} settled so far</div></div>
        <div className="stat coral"><div className="stat-v">{rm(matches)}</div><div className="stat-l">sponsor money unlocked by verified shares</div><div className="stat-h">{blocked} actions blocked</div></div>
        <div className="stat sun"><div className="stat-v">{rm(donations)}</div><div className="stat-l">donations in this browser (simulated)</div><div className="stat-h">Stripe test mode</div></div>
      </div>

      <div className="cols2 sec">
        <div className="card">
          <h3>Sponsor brands (fictional)</h3>
          {SPONSORS.map((s) => (
            <div key={s.id} className="sponsor">
              <div className="row-between"><b>{s.name}</b><Chip tone={s.tone as any}>{s.kind}</Chip></div>
              <p className="small muted">{s.blurb}</p>
              <div className="small">Budget {rm(s.poolRm)} · match RM {s.matchRm.toFixed(2)} / verified share · cap {rm(s.capRm)} per pet</div>
              <Bar frac={Math.min(1, matches / Math.max(s.poolRm, 1))} tone={s.tone as any} />
            </div>
          ))}
          <p className="tiny muted">Fictional brands for demo purposes. A production build would onboard real sponsors with contracts and a Stripe Connect account.</p>
        </div>
        <div className="card">
          <h3>Live bot-raid defense shield</h3>
          <p className="small muted">Each session is scored on-device by LightGBM (22 behavioural features) + rules (honeypot, dwell &lt; 3 s, webdriver, rate limit). Real humans unlock RM 0.50; bots get zero.</p>
          <div className="row">
            <button className="btn coral" onClick={botRaid} disabled={busy}>{busy ? "Defending 40 sessions…" : "Launch bot raid (40 sessions)"}</button>
            <button className="btn ghost" onClick={() => { settleMatches(); setTick((t) => t + 1); }}>Settle matched funds</button>
            <button className="btn ghost" onClick={() => { clearLedger(); setRaid(null); setTiles([]); setTick((t) => t + 1); }}>Reset demo</button>
          </div>
          {tiles.length > 0 && (
            <>
              <div className="raid-grid" aria-label="40 session defense grid">
                {tiles.map((t) => <div key={t.id} className={"raid-tile " + t.kind} title={t.kind}>{t.label}</div>)}
              </div>
              <div className="raid-legend">
                <span><i style={{ background: "#10b981" }} /> Human verified (+RM 0.50)</span>
                <span><i style={{ background: "#f43f5e" }} /> Obvious bot blocked</span>
                <span><i style={{ background: "#f59e0b" }} /> Stealth bot caught</span>
              </div>
            </>
          )}
          {raid && (
            <div className="raid">
              <div className="kv"><span>Humans verified</span><b>{raid.hVerified} / {raid.humans} ({pct(raid.hVerified / raid.humans)})</b></div>
              <div className="kv"><span>Bots blocked</span><b>{raid.bBlocked} / {raid.bots} ({pct(raid.bBlocked / raid.bots)})</b></div>
              <div className="kv"><span>Sponsor money drained by bots</span><b>{rm(0.5 * (raid.bots - raid.bBlocked))}</b></div>
              <div className="kv"><span>Matched to real humans</span><b>{rm(raid.earned)}</b></div>
              <div className="tiny muted">Scored on this device in real time.</div>
            </div>
          )}
          <p className="tiny muted">Synthetic sessions are generated in your browser with the same distributions as the notebook's generator; no real user data.</p>
        </div>
      </div>

      <div className="card sec" key={tick}>
        <h3>Ledger (this browser only)</h3>
        <div className="table-wrap">
          <table className="tbl">
            <thead><tr><th>time</th><th>kind</th><th>pet</th><th>from</th><th>RM</th><th>verified</th><th>note</th></tr></thead>
            <tbody>
              {ledger.slice(0, 40).map((e) => <tr key={e.id} className={e.kind}><td>{new Date(e.ts).toLocaleTimeString()}</td><td><b>{e.kind}</b></td><td>{e.petName}</td><td>{e.from}</td><td>{e.amountRm ? rm(e.amountRm) : "—"}</td><td>{e.verified ? "yes" : "no"}</td><td className="small">{e.note}</td></tr>)}
              {ledger.length === 0 && <tr><td colSpan={7} className="muted">Empty. Donate to a pet or launch the bot raid.</td></tr>}
            </tbody>
          </table>
        </div>
        <p className="tiny muted">Stored in localStorage of this browser. No server, no accounts, no personal data. Simulated only.</p>
      </div>
    </Page>
  );
}
