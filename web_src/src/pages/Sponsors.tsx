import { useEffect, useState } from "react";
import { Page, Bar, Chip, rm, pct } from "../components/ui";
import { SPONSORS, TOTAL_POOL } from "../data/sponsors";
import { DEMO_PETS } from "../data/pets";
import { ensureDemoPet } from "../lib/scoring";
import { loadBotModel } from "../lib/models";
import { evaluateTrust } from "../ml/bot";
import { humanSession, obviousBotSession, stealthBotSession } from "../lib/synth";
import { addLedger, addVerifiedAction, clearLedger, getLedger, matchTotal, settleMatches } from "../lib/store";

export default function Sponsors() {
  const [tick, setTick] = useState(0);
  const [busy, setBusy] = useState(false);
  const [raid, setRaid] = useState<null | { humans: number; hVerified: number; bots: number; bBlocked: number; earned: number; ms: number }>(null);
  const ledger = getLedger();
  const matches = ledger.filter((e) => e.kind === "match").reduce((s, e) => s + e.amountRm, 0);
  const donations = ledger.filter((e) => e.kind === "donation").reduce((s, e) => s + e.amountRm, 0);
  const blocked = ledger.filter((e) => e.kind === "blocked").length;
  const payouts = ledger.filter((e) => e.kind === "payout").reduce((s, e) => s + e.amountRm, 0);
  useEffect(() => { DEMO_PETS.slice(0, 4).forEach((p) => ensureDemoPet(p.id)); }, []);

  const botRaid = async () => {
    setBusy(true);
    const model = await loadBotModel();
    const t0 = performance.now();
    const ids = DEMO_PETS.map((p) => p.id);
    const pick = () => { const d = DEMO_PETS[Math.floor(Math.random() * ids.length)]; return { id: d.id, name: d.name }; };
    let hVerified = 0, bBlocked = 0, earned = 0;
    for (let i = 0; i < 10; i++) {
      const t = evaluateTrust(humanSession(), model, { verifiedActionsLastMinute: 0 }); const p = pick();
      if (t.verified) { await ensureDemoPet(p.id); addVerifiedAction(p.id, p.name, true, "Verified share (simulated human)"); hVerified++; earned += 0.5; } else { addLedger({ kind: "blocked", petId: p.id, petName: p.name, amountRm: 0, from: "Simulated human (false positive)", verified: false, note: "Behaviour model flagged a human session" }); }
    }
    for (let i = 0; i < 30; i++) {
      const t = evaluateTrust(i % 3 === 0 ? stealthBotSession() : obviousBotSession(), model, { verifiedActionsLastMinute: 0 }); const p = pick();
      if (t.verified) { await ensureDemoPet(p.id); addVerifiedAction(p.id, p.name, true, "Verified share (MISSED bot)"); } else { addLedger({ kind: "blocked", petId: p.id, petName: p.name, amountRm: 0, from: "Bot farm", verified: false, note: "Blocked by the bot filter (simulated)" }); bBlocked++; }
    }
    setRaid({ humans: 10, hVerified, bots: 30, bBlocked, earned, ms: performance.now() - t0 }); setBusy(false); setTick((t) => t + 1);
  };

  return (
    <Page kicker="Sponsors" title="A sponsor dashboard that can't be farmed" lead={<>Mock sponsor brands put real matching rules behind engagement: RM 0.50 per <b>verified</b> share, RM 150 cap per pet, and a hard budget per sponsor. Try the bot raid: 30 scripted shares are thrown at the pool alongside 10 human sessions.</>}>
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
          <h3>Bot raid test</h3>
          <p className="small muted">Each session is scored by the behaviour model (LightGBM, 22 features) plus rules: honeypot, dwell &lt; 3 s, automation fingerprint, 3 verified actions per minute per pet. Humans who pass earn a match; anything flagged earns none.</p>
          <div className="row"><button className="btn" onClick={botRaid} disabled={busy}>{busy ? "Running 40 sessions…" : "Launch bot raid (40 sessions)"}</button><button className="btn ghost" onClick={() => { settleMatches(); setTick((t) => t + 1); }}>Settle matched funds</button><button className="btn ghost" onClick={() => { clearLedger(); setRaid(null); setTick((t) => t + 1); }}>Reset demo</button></div>
          {raid && (
            <div className="raid">
              <div className="kv"><span>Humans verified</span><b>{raid.hVerified} / {raid.humans} ({pct(raid.hVerified / raid.humans)})</b></div>
              <div className="kv"><span>Bots blocked</span><b>{raid.bBlocked} / {raid.bots} ({pct(raid.bBlocked / raid.bots)})</b></div>
              <div className="kv"><span>Sponsor money drained by bots</span><b>{rm(0.5 * (raid.bots - raid.bBlocked))}</b></div>
              <div className="kv"><span>Matched to real humans</span><b>{rm(raid.earned)}</b></div>
              <div className="tiny muted">Ran in {Math.round(raid.ms)} ms, on this device.</div>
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
