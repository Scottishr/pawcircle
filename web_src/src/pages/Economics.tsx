import { useMemo, useState } from "react";
import { Page, Chip, rm, pct } from "../components/ui";
import { useStats, pick } from "../lib/stats";

const FX = 4.47; // MYR per USD
export default function Economics() {
  const s = useStats(); const e = s.econ;
  const scen = ["conservative", "base", "optimistic"].map((k) => ({ k, g: pick(e, k + ".gross_p50", k === "base" ? 720 : k === "conservative" ? 300 : 1500), g10: pick(e, k + ".gross_p10", 100), g90: pick(e, k + ".gross_p90", 1500), n10: pick(e, k + ".net_p10", 90), n50: pick(e, k + ".net_p50", 700), n90: pick(e, k + ".net_p90", 1400) }));
  const ue = pick(e, "unit_economics", { net_mean_rm_per_1000_users: 700, net_mean_usd_per_1000_users: 156, cost_usd_per_1000_users: 0, api_alternative_usd_per_1000_users: 2 });
  const bb = pick(e, "budget_backtest", { budget_rm: 50000, model: { care_days: 5000, pets_funded: 50, long_stay_share_funded: 0.7 }, random: { care_days: 3800 }, heuristic: { care_days: 4200 } });
  const rb = pick(e, "ranking_backtest", {});

  const [visitors, setVisitors] = useState(1000); const [conv, setConv] = useState(2.0); const [gift, setGift] = useState(25); const [share, setShare] = useState(6); const [botBlock, setBotBlock] = useState(60);
  const calc = useMemo(() => {
    const donors = visitors * conv / 100; const gross = donors * gift; const fee = gross * 0.03 + donors * 1;
    const netGifts = Math.max(0, gross - fee);
    const matches = visitors * share / 100 * (1 - 0.35 * botBlock / 100) * 0.5;
    const net = netGifts + matches;
    const costUsd = visitors * 0.002; const be = (gift > 0 ? (visitors * 0.002 * FX) / gift : Infinity);
    return { donors, gross, fee, netGifts, matches, net, costUsd, beVisitors: be };
  }, [visitors, conv, gift, share, botBlock]);

  const bars = [{ n: "model ranking", v: bb.model.long_stay_share_funded, c: "teal", d: bb.model.care_days }, { n: "simple heuristic", v: bb.heuristic.long_stay_share_funded, c: "coral", d: bb.heuristic.care_days }, { n: "random order", v: bb.random.long_stay_share_funded, c: "grey", d: bb.random.care_days }];

  return (
    <Page kicker="Unit economics" title="What a thousand visitors raise, and what it costs" lead="Every number here is an explicit assumption, not observed revenue. The Monte Carlo uses visit-to-gift conversion, gift size, share rate and sponsor match; the backtest uses the 14,993 historical adoption records. Change the inputs below.">
      <div className="cols3">
        <div className="stat"><div className="stat-v">$0</div><div className="stat-l">inference + hosting per 1,000 users</div><div className="stat-h">static site, on-device models</div></div>
        <div className="stat coral"><div className="stat-v">{rm(ue.net_mean_rm_per_1000_users)}</div><div className="stat-l">mean net raised per 1,000 visitors (base case)</div><div className="stat-h">≈ ${ue.net_mean_usd_per_1000_users.toFixed(0)} at RM {FX}/USD</div></div>
        <div className="stat sun"><div className="stat-v">1</div><div className="stat-l">donation of RM 25 covers the API alternative</div><div className="stat-h">API option: ~$2 per 1,000 photo calls</div></div>
      </div>

      <div className="card sec">
        <h3>Monte Carlo: net funds per 1,000 visitors (RM)</h3>
        <div className="table-wrap"><table className="tbl"><thead><tr><th>scenario</th><th>gross P10</th><th>gross P50</th><th>gross P90</th><th>net P10</th><th>net P50</th><th>net P90</th></tr></thead>
          <tbody>{scen.map((r) => <tr key={r.k}><td><b>{r.k}</b></td><td>{rm(r.g10)}</td><td>{rm(r.g)}</td><td>{rm(r.g90)}</td><td>{rm(r.n10)}</td><td><b>{rm(r.n50)}</b></td><td>{rm(r.n90)}</td></tr>)}</tbody></table></div>
        <p className="small muted">Assumptions: visit-to-gift conversion 0.8–1.6% (conservative), 1.2–3.5% (base), 2–5% (optimistic) times a 1.2–2.5× intent multiplier for pet pages; median gift RM 10–60 (log-normal); share rate 2–18%; match RM 0.50 per verified share, cap RM 150 per pet; Stripe fee 3% + RM 1.00 per donation. Calibration anchor: M+R Benchmarks 2026, 1.6% of nonprofit website visitors donate.</p>
      </div>

      <div className="cols2 sec">
        <div className="card">
          <h3>Break-even calculator</h3>
          <div className="f2">
            <label className="fld">Visitors<input className="in" type="number" min={0} value={visitors} onChange={(ev) => setVisitors(Math.max(0, Number(ev.target.value) || 0))} /></label>
            <label className="fld">Visit-to-gift conversion (%)<input className="in" type="number" step="0.1" min={0} value={conv} onChange={(ev) => setConv(Math.max(0, Number(ev.target.value) || 0))} /></label>
            <label className="fld">Median gift (RM)<input className="in" type="number" min={1} value={gift} onChange={(ev) => setGift(Math.max(1, Number(ev.target.value) || 1))} /></label>
            <label className="fld">Share rate (%)<input className="in" type="number" step="0.5" min={0} value={share} onChange={(ev) => setShare(Math.max(0, Number(ev.target.value) || 0))} /></label>
            <label className="fld">Bots blocked (%)<input className="in" type="number" min={0} max={100} value={botBlock} onChange={(ev) => setBotBlock(Math.min(100, Math.max(0, Number(ev.target.value) || 0)))} /></label>
          </div>
          <div className="receipt"><div><span>Donations</span><b>{calc.donors.toFixed(1)}</b></div><div><span>Gross</span><b>{rm(calc.gross)}</b></div><div><span>Processing fees</span><b>− {rm(calc.fee)}</b></div><div><span>Sponsor matches</span><b>+ {rm(calc.matches)}</b></div><div className="tot"><span>Net raised</span><b>{rm(calc.net)}</b></div></div>
          <div className="kv"><span>PawCircle cost (hosting + inference)</span><b>RM 0</b></div>
          <div className="kv"><span>API-alternative cost</span><b>${calc.costUsd.toFixed(2)} / {rm(calc.costUsd * FX)}</b></div>
          <p className="small muted">Break-even for the API option: {Math.ceil(calc.beVisitors)} visitors (one RM {gift} donation). At $0 inference, PawCircle is break-even at the first donation.</p>
        </div>
        <div className="card">
          <h3>Share of funded pets that are long-stay: sponsor-budget backtest (14,993 historical pets)</h3>
          <p className="small muted">Give a sponsor RM {bb.budget_rm.toLocaleString()} and fund pets in each ordering until the money runs out (RM {bb.daily_cost_rm}/pet/day of care). The urgency model ranks pets by predicted long-stay risk, so it spends the budget on the pets that will wait longest: {bb.model.pets_funded} pets, {pct(bb.model.long_stay_share_funded)} of them long-stay (3+ months), vs {pct(bb.random.long_stay_share_funded)} for random order.</p>
          {bars.map((b) => <div key={b.n} className="hb"><span>{b.n}</span><div className="hbbar"><div className={"fill " + b.c} style={{ width: b.v * 100 + "%" }} /><em>{pct(b.v)} long-stay · {Math.round(b.d).toLocaleString()} care-days</em></div></div>)}
          <div className="kv"><span>Pets funded (model order)</span><b>{bb.model.pets_funded}</b></div>
          <div className="kv"><span>Share of funded pets that are long-stay (3+ months)</span><b>{pct(bb.model.long_stay_share_funded)}</b></div>
          {rb.urgency_model && <div className="kv"><span>Precision, top 10% by risk (long-stay)</span><b>{pct(rb.urgency_model.precision_long_stay_top10pct)}</b></div>}
          <p className="tiny muted">Uses predicted labels from out-of-fold predictions and class-midpoint wait times; class 4 (no adoption after 100 days) is modelled as 150 days. This measures ranking value, not causal impact.</p>
        </div>
      </div>

      <div className="card sec">
        <h3>Where the money goes</h3>
        <div className="cols3">
          <div><Chip tone="teal">Donor</Chip><p className="small">Pays RM 10–100 with a card in Stripe test mode. Receipt shows the fee and the net amount.</p></div>
          <div><Chip tone="coral">Sponsor brand</Chip><p className="small">Puts RM 0.50 behind each verified share, capped per pet and per budget. Funds go to the same pet's care goal.</p></div>
          <div><Chip tone="sun">Shelter / rescuer</Chip><p className="small">Receives net donations + matched funds (simulated payouts). Premium portrait: RM 15, 10% to PetFinder.my.</p></div>
        </div>
        <p className="tiny muted">Two cost options the host asked for: (A) PawCircle as a static site with on-device models: $0 inference/hosting; (B) the same product calling a hosted vision API: ~$2 per 1,000 photo calls, break-even after one RM 25 donation. Both keep the payment processor as the only donation-scaled cost.</p>
      </div>
    </Page>
  );
}
