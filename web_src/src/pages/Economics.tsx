import { useMemo, useState } from "react";
import { Page, Chip, rm, pct } from "../components/ui";
import { useStats, pick } from "../lib/stats";

const FX = 4.47; // MYR per USD

const SCEN_FB: Record<string, { g10: number; g50: number; g90: number; n10: number; n50: number; n90: number }> = {
  conservative: { g10: 141, g50: 277, g90: 495, n10: 142, n50: 269, n90: 477 },
  base:         { g10: 684, g50: 1337, g90: 2465, n10: 660, n50: 1278, n90: 2362 },
  optimistic:   { g10: 2463, g50: 4213, g90: 6876, n10: 2368, n50: 4038, n90: 6606 },
};

const BB_FB = {
  budget_rm: 50000,
  daily_cost_rm: 6,
  model:     { care_days: 8315, pets_funded: 64,  long_stay_share_funded: 0.9219 },
  heuristic: { care_days: 8195, pets_funded: 98,  long_stay_share_funded: 0.6735 },
  random:    { care_days: 8301, pets_funded: 138, long_stay_share_funded: 0.5217 },
};

export default function Economics() {
  const s = useStats();
  const e = s.econ;

  const scen = (["conservative", "base", "optimistic"] as const).map((k) => {
    const fb = SCEN_FB[k];
    return {
      k,
      g10: pick(e, k + ".gross_p10", fb.g10),
      g:   pick(e, k + ".gross_p50", fb.g50),
      g90: pick(e, k + ".gross_p90", fb.g90),
      n10: pick(e, k + ".net_p10",   fb.n10),
      n50: pick(e, k + ".net_p50",   fb.n50),
      n90: pick(e, k + ".net_p90",   fb.n90),
    };
  });

  const ue = {
    net_mean_rm_per_1000_users: pick(e, "unit_economics.net_mean_rm_per_1000_users", 1411),
    net_mean_usd_per_1000_users: pick(e, "unit_economics.net_mean_usd_per_1000_users", 316),
  };

  const bb = {
    budget_rm: pick(e, "budget_backtest.budget_rm", BB_FB.budget_rm),
    daily_cost_rm: pick(e, "budget_backtest.daily_cost_rm", BB_FB.daily_cost_rm),
    model: {
      care_days: pick(e, "budget_backtest.model.care_days", BB_FB.model.care_days),
      pets_funded: pick(e, "budget_backtest.model.pets_funded", BB_FB.model.pets_funded),
      long_stay_share_funded: pick(e, "budget_backtest.model.long_stay_share_funded", BB_FB.model.long_stay_share_funded),
    },
    heuristic: {
      care_days: pick(e, "budget_backtest.heuristic.care_days", BB_FB.heuristic.care_days),
      pets_funded: pick(e, "budget_backtest.heuristic.pets_funded", BB_FB.heuristic.pets_funded),
      long_stay_share_funded: pick(e, "budget_backtest.heuristic.long_stay_share_funded", BB_FB.heuristic.long_stay_share_funded),
    },
    random: {
      care_days: pick(e, "budget_backtest.random.care_days", BB_FB.random.care_days),
      pets_funded: pick(e, "budget_backtest.random.pets_funded", BB_FB.random.pets_funded),
      long_stay_share_funded: pick(e, "budget_backtest.random.long_stay_share_funded", BB_FB.random.long_stay_share_funded),
    },
  };
  const precTop10 = pick(e, "ranking_backtest.urgency_model.precision_long_stay_top10pct", 0.815);

  const [visitors, setVisitors] = useState(1000);
  const [conv, setConv] = useState(2.0);
  const [gift, setGift] = useState(25);
  const [share, setShare] = useState(6);
  const [botBlock, setBotBlock] = useState(60);

  const calc = useMemo(() => {
    const donors = (visitors * conv) / 100;
    const gross = donors * gift;
    const fee = gross * 0.03 + donors * 1;
    const netGifts = Math.max(0, gross - fee);
    const matches = (visitors * share) / 100 * (1 - (0.35 * botBlock) / 100) * 0.5;
    const net = netGifts + matches;
    const costUsd = visitors * 0.002;
    const be = gift > 0 ? Math.max(1, Math.ceil((visitors * 0.002 * FX) / gift)) : 1;
    return { donors, gross, fee, netGifts, matches, net, costUsd, beDonations: be };
  }, [visitors, conv, gift, share, botBlock]);

  const bars = [
    { n: "model ranking",    v: bb.model.long_stay_share_funded,     c: "teal",  d: bb.model.care_days },
    { n: "simple heuristic", v: bb.heuristic.long_stay_share_funded, c: "coral", d: bb.heuristic.care_days },
    { n: "random order",     v: bb.random.long_stay_share_funded,    c: "grey",  d: bb.random.care_days },
  ];

  return (
    <Page
      kicker="Unit economics"
      title="What a thousand visitors raise, and what it costs"
      lead="Every figure below is an explicit simulation assumption, not observed revenue. The Monte Carlo models conversion, gift size, share rate, and sponsor matching; the backtest uses all 14,993 historical adoption records."
    >
      <div className="cols3 kpi-row">
        <div className="stat kpi-ink">
          <div className="stat-v">$0</div>
          <div className="stat-l">inference and hosting / 1,000 users</div>
          <div className="stat-h">static site, on-device models</div>
        </div>
        <div className="stat coral">
          <div className="stat-v">{rm(ue.net_mean_rm_per_1000_users)}</div>
          <div className="stat-l">mean net raised / 1,000 visitors</div>
          <div className="stat-h">≈ ${ue.net_mean_usd_per_1000_users.toFixed(0)} at RM {FX}/USD (base)</div>
        </div>
        <div className="stat kpi-ink">
          <div className="stat-v">1</div>
          <div className="stat-l">RM 25 gift covers API option</div>
          <div className="stat-h">API alternative: ~$2 / 1,000 photos</div>
        </div>
      </div>

      <div className="card sec-tight">
        <h3>Monte Carlo: net funds per 1,000 visitors (RM, 20,000 draws)</h3>
        <div className="table-wrap">
          <table className="tbl">
            <thead>
              <tr><th>scenario</th><th>gross P10</th><th>gross P50</th><th>gross P90</th><th>net P10</th><th>net P50</th><th>net P90</th></tr>
            </thead>
            <tbody>
              {scen.map((r) => (
                <tr key={r.k}>
                  <td><b>{r.k}</b></td>
                  <td>{rm(r.g10)}</td>
                  <td>{rm(r.g)}</td>
                  <td>{rm(r.g90)}</td>
                  <td>{rm(r.n10)}</td>
                  <td><b>{rm(r.n50)}</b></td>
                  <td>{rm(r.n90)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="small muted">Assumptions: visit-to-gift conversion 0.8–1.6% (conservative), 1.2–3.5% (base), 2–5% (optimistic); log-normal gift RM 10–60; share rate 2–18%; sponsor match RM 0.50 per verified share (cap RM 150 per pet); Stripe Malaysia fee 3% + RM 1.00 per donation. Anchor: M+R Benchmarks 2026 (1.6% nonprofit visitor conversion).</p>
      </div>

      <div className="cols2 sec-tight">
        <div className="card">
          <h3>Break-even calculator</h3>
          <div className="f2">
            <label className="fld">Visitors<input className="in" type="number" min={0} value={visitors} onChange={(ev) => setVisitors(Math.max(0, Number(ev.target.value) || 0))} /></label>
            <label className="fld">Visit-to-gift conversion (%)<input className="in" type="number" step="0.1" min={0} value={conv} onChange={(ev) => setConv(Math.max(0, Number(ev.target.value) || 0))} /></label>
            <label className="fld">Median gift (RM)<input className="in" type="number" min={1} value={gift} onChange={(ev) => setGift(Math.max(1, Number(ev.target.value) || 1))} /></label>
            <label className="fld">Share rate (%)<input className="in" type="number" step="0.5" min={0} value={share} onChange={(ev) => setShare(Math.max(0, Number(ev.target.value) || 0))} /></label>
            <label className="fld">Bots blocked (%)<input className="in" type="number" min={0} max={100} value={botBlock} onChange={(ev) => setBotBlock(Math.min(100, Math.max(0, Number(ev.target.value) || 0)))} /></label>
          </div>
          <div className="receipt">
            <div><span>Donations</span><b>{calc.donors.toFixed(1)}</b></div>
            <div><span>Gross</span><b>{rm(calc.gross)}</b></div>
            <div><span>Processing fees</span><b>− {rm(calc.fee)}</b></div>
            <div><span>Sponsor matches</span><b>+ {rm(calc.matches)}</b></div>
            <div className="tot"><span>Net raised</span><b>{rm(calc.net)}</b></div>
          </div>
          <div className="kv"><span>PawCircle cost (hosting + inference)</span><b>RM 0</b></div>
          <div className="kv"><span>API-alternative cost</span><b>${calc.costUsd.toFixed(2)} / {rm(calc.costUsd * FX)}</b></div>
          <p className="small muted">
            Break-even for the API option: {calc.beDonations} {calc.beDonations === 1 ? "donation" : "donations"} of RM {gift}. At $0 inference, PawCircle breaks even on the very first donation.
          </p>
        </div>

        <div className="card">
          <h3>Sponsor-budget backtest (14,993 historical pets)</h3>
          <p className="small muted">
            Give a sponsor RM {bb.budget_rm.toLocaleString()} and fund pets in each ordering until the budget runs out (RM {bb.daily_cost_rm}/pet/day of care).
            The urgency model directs funding to pets that wait longest: {bb.model.pets_funded} pets funded, <b>{pct(bb.model.long_stay_share_funded)}</b> long-stay (3+ months), versus {pct(bb.heuristic.long_stay_share_funded)} for a simple heuristic and {pct(bb.random.long_stay_share_funded)} for random order.
          </p>
          {bars.map((b) => (
            <div key={b.n} className="hb">
              <span>{b.n}</span>
              <div className="hbbar">
                <div className={"fill " + b.c} style={{ width: Math.max(0, Math.min(1, b.v)) * 100 + "%" }} />
                <em>{pct(b.v)} long-stay ({Math.round(b.d).toLocaleString()} care-days)</em>
              </div>
            </div>
          ))}
          <div className="kv"><span>Pets funded (model order)</span><b>{bb.model.pets_funded}</b></div>
          <div className="kv"><span>Long-stay share funded (3+ months)</span><b>{pct(bb.model.long_stay_share_funded)}</b></div>
          <div className="kv"><span>Top-10% risk precision (long-stay)</span><b>{pct(precTop10)}</b></div>
          <p className="tiny muted">Uses out-of-fold predictions and class-midpoint wait times (class 4 modelled as 150 days). Measures ranking value, not causal impact.</p>
        </div>
      </div>

      <div className="card sec-tight">
        <h3>Where the money goes</h3>
        <div className="cols3">
          <div><Chip tone="teal">Donor</Chip><p className="small">Pays RM 10–100 in Stripe test mode. Every receipt shows the exact payment fee and net amount.</p></div>
          <div><Chip tone="coral">Sponsor brand</Chip><p className="small">Matches RM 0.50 behind each verified share, capped at RM 150 per pet and a hard sponsor budget.</p></div>
          <div><Chip tone="sun">Shelter / rescuer</Chip><p className="small">Receives net donations plus matched funds. Collector portrait: RM 15 with 10% shared to PetFinder.my.</p></div>
        </div>
        <p className="tiny muted">Two deployment options: (A) static site with on-device models at $0 inference/hosting; (B) hosted vision API at ~$2 per 1,000 photo calls, breaking even after one RM 25 donation.</p>
      </div>
    </Page>
  );
}
