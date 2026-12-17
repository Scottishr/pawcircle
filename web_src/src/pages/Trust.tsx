import { useEffect, useState } from "react";
import { Page, Bar, pct, Gauge } from "../components/ui";
import { loadBotModel } from "../lib/models";
import { useStats, pick } from "../lib/stats";
import { useSession } from "../lib/useSession";
import { evaluateTrust, type TrustResult, type SessionEvents } from "../ml/bot";
import type { LgbmModel } from "../ml/trees";
import { humanSession, obviousBotSession, stealthBotSession } from "../lib/synth";

const LABELS: [string, string][] = [
  ["dwell_s", "dwell time (s)"], ["n_clicks", "clicks"], ["n_mouse", "mouse events"], ["n_keys", "key presses"], ["scroll_depth", "scroll depth"],
  ["actions_per_min", "actions / min"], ["pages_per_session", "pages / session"], ["time_since_first_s", "since first visit (s)"], ["honeypot", "honeypot filled"],
  ["headless_ua", "headless UA"], ["webdriver", "webdriver"], ["ua_old", "old browser"], ["referrer_missing", "no referrer"], ["is_mobile", "mobile"],
  ["ip_reuse", "repeat-session reuse"], ["fp_reuse", "device fingerprint reuse"], ["interclick_cv", "inter-click variance"], ["mouse_entropy", "mouse entropy"],
  ["session_len_s", "session length (s)"], ["js_ok", "JS ok"]];

export default function Trust() {
  const s = useStats();
  const [model, setModel] = useState<LgbmModel | null>(null);
  const [kind, setKind] = useState<string>("");
  const [res, setRes] = useState<TrustResult | null>(null);
  const [sess, setSess] = useState<SessionEvents | null>(null);
  const tracker = useSession();
  useEffect(() => { loadBotModel().then(setModel).catch((e) => console.error(e)); }, []);
  const run = (name: string, se: SessionEvents) => { if (!model) return; setKind(name); setSess(se); setRes(evaluateTrust(se, model, { verifiedActionsLastMinute: 0 })); };

  const auc = pick(s.bot, "auc_gbm", 0.967);
  const op = pick(s.bot, "operating_point", { human_verify_rate: 0.95, bot_block_rate: 0.997, stealth_bot_block_rate: 0.72, obvious_bot_block_rate: 0.99 });
  const seg = pick(s.bot, "segment_vs_human_auc", {});
  const stealthAuc = pick(seg, "stealth_bot.auc", 0.824);
  const obviousAuc = pick(seg, "obvious_bot.auc", 0.920);
  const imp = pick(s.bot, "importance", {});

  return (
    <Page
      kicker="Bot defense"
      title="Verified engagement, not vanity shares"
      lead="PawCircle pays sponsors only for engagement it can trust. Every share is scored by a behaviour model combined with deterministic rules. Generate a human, obvious bot, and stealthy bot session below to watch the score change."
    >
      <div className="cols3 kpi-row">
        <div className="stat kpi-ink">
          <div className="stat-v">{auc.toFixed(3)}</div>
          <div className="stat-l">bot vs human AUC (5-fold OOF)</div>
          <div className="stat-h">3% label noise, 22 features</div>
        </div>
        <div className="stat coral">
          <div className="stat-v">{pct(op.human_verify_rate)}</div>
          <div className="stat-l">human sessions verified</div>
          <div className="stat-h">bots blocked at threshold: {pct(op.bot_block_rate, 1)}</div>
        </div>
        <div className="stat kpi-ink">
          <div className="stat-v">{Number(stealthAuc).toFixed(3)}</div>
          <div className="stat-l">stealth bot vs human AUC</div>
          <div className="stat-h">obvious bot AUC: {Number(obviousAuc).toFixed(3)}</div>
        </div>
      </div>

      <div className="cols2 sec-tight">
        <div className="card">
          <h3>Session lab</h3>
          <p className="small muted">Pick a session. The model (LightGBM JSON trees) runs in your browser; deterministic rules run before any match is paid.</p>
          <div className="row wrap-row">
            <button className="btn sm" onClick={() => run("Human session", humanSession())}>Human session</button>
            <button className="btn sm coral" onClick={() => run("Obvious bot", obviousBotSession())}>Obvious bot</button>
            <button className="btn sm ghost" onClick={() => run("Stealthy bot", stealthBotSession())}>Stealthy bot</button>
            <button className="btn sm ghost" onClick={() => run("Your session (this browser)", tracker.now())}>Score my session</button>
          </div>
          {res && sess && (
            <>
              <div className={"trust big " + (res.verified ? "ok" : "bad")}>
                <b>{kind}</b>
                <span>Behaviour score: {pct(res.botProb, 1)} bot-like</span>
                <span>{res.verified ? "Verified" : "Blocked"}{res.reasons.length ? " — " + res.reasons.join(", ") : " — no rules triggered"}</span>
              </div>
              <Gauge value={res.botProb} tone={res.botProb >= 0.5 ? "coral" : "teal"} sub="bot-like" label="Behaviour model output" />
              <div className="table-wrap"><table className="tbl feat"><thead><tr><th>signal</th><th>value</th></tr></thead><tbody>
                {LABELS.map(([k, l]) => <tr key={k}><td>{l}</td><td>{fmt(k, (sess as any)[k])}</td></tr>)}
              </tbody></table></div>
            </>
          )}
        </div>
        <div className="card">
          <h3>Rules that sit in front of the model</h3>
          <ul className="rules">
            <li><b>Honeypot</b><span>A hidden field humans never see; any value flags an autofill bot.</span></li>
            <li><b>Dwell time</b><span>Under 3 seconds on a pet page is not a real read.</span></li>
            <li><b>Automation fingerprint</b><span>Headless browser or webdriver flag set.</span></li>
            <li><b>Session fingerprint reuse</b><span>Many actions from the same device hash in a short window. Real IP checks need a server; the demo cannot see IPs.</span></li>
            <li><b>Rate limit</b><span>Max 3 verified actions per minute per pet; match cap RM 150 per pet.</span></li>
            <li><b>Behaviour model</b><span>LightGBM on dwell, mouse and keyboard rhythm, inter-click variance, entropy, and scroll depth.</span></li>
          </ul>
          <h4>Top model signals (gain)</h4>
          {Object.entries(imp).slice(0, 8).map(([k, v]: any) => { const mx = Math.max(...Object.values(imp).map(Number)); return <div key={k} className="imp"><span>{LABELS.find((l) => l[0] === k)?.[1] ?? k}</span><Bar frac={Number(v) / mx} /></div>; })}
        </div>
      </div>
      <div className="card sec-tight">
        <h3>Honest limits</h3>
        <p className="small muted">The classifier is trained on a <b>synthetic generator</b> (humans, obvious scripts, and stealthy bots that mimic human dwell and mouse statistics with subtle tells; 3% label noise). Before production, recalibrate on real moderation logs, add server-side ASN reputation and device attestation, and monitor human false-positive rates. An AUC of {auc.toFixed(3)} on synthetic data is an upper bound.</p>
      </div>
    </Page>
  );
}

function fmt(k: string, v: number) { if (v == null) return "—"; if (["honeypot", "headless_ua", "webdriver", "ua_old", "referrer_missing", "is_mobile", "js_ok"].includes(k)) return v ? "yes" : "no"; if (["ip_reuse", "fp_reuse", "n_clicks", "n_keys", "n_mouse", "pages_per_session"].includes(k)) return String(Math.round(v)); return Number(v).toFixed(v > 1000 ? 0 : 2); }
