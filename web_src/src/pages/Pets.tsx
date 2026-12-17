import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Page, Chip, Bar, rm, pct } from "../components/ui";
import { DEMO_PETS, breedName } from "../data/pets";
import { scoreAllDemo } from "../lib/scoring";
import { careGoal } from "../ml/urgency";
import { getPet, matchTotal } from "../lib/store";
import type { ScoreBundle } from "../lib/store";

type Sort = "priority" | "risk" | "appeal" | "goal";
export default function Pets() {
  const [scores, setScores] = useState<Record<string, ScoreBundle>>({});
  const [filter, setFilter] = useState<"all" | "dog" | "cat">("all");
  const [sort, setSort] = useState<Sort>("priority");
  const [ready, setReady] = useState(false);
  const [, setTick] = useState(0);

  useEffect(() => {
    let live = true;
    scoreAllDemo((id, s) => live && setScores((o) => ({ ...o, [id]: s }))).then(() => live && setReady(true));
    return () => { live = false; };
  }, []);

  const list = DEMO_PETS.filter((p) => filter === "all" || p.species === filter)
    .filter((p) => scores[p.id])
    .sort((a, b) => {
      const sa = scores[a.id], sb = scores[b.id];
      if (sort === "priority") return sb.priority - sa.priority;
      if (sort === "risk") return sb.longStayProb - sa.longStayProb;
      if (sort === "appeal") return (sa.appeal ?? 0) - (sb.appeal ?? 0);
      const pa = getPet(a.id), pb = getPet(b.id);
      return (pa?.goalRm ?? 999) - (pb?.goalRm ?? 999);
    });

  const highRisk = Object.values(scores).filter((s) => s.longStayProb >= 0.6).length;

  return (
    <Page kicker="Live demo · 12 fictional pets" title="Pets waiting for a sponsor" lead={<>Each card is scored in your browser by the urgency model and the PawScore CNN (int8 ONNX). Ranked by <b>funding priority</b> = long-stay risk, photo appeal and chance of 100+ day stay. {ready ? <><Chip tone="coral">{highRisk} of 12 are high long-stay risk</Chip></> : <Chip tone="sun">scoring…</Chip>}</>}>
      <div className="row filters">
        {(["all", "dog", "cat"] as const).map((f) => <button key={f} className={"btn sm" + (filter === f ? "" : " ghost")} onClick={() => setFilter(f)}>{f === "all" ? "All" : f === "dog" ? "Dogs" : "Cats"}</button>)}
        <span className="spacer" />
        <label className="muted small">sort by{" "}
          <select value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
            <option value="priority">funding priority</option><option value="risk">long-stay risk</option><option value="appeal">weakest photo first</option><option value="goal">smallest goal</option>
          </select>
        </label>
      </div>

      <div className="grid">
        {(list.length > 0 ? list : DEMO_PETS.filter((p) => filter === "all" || p.species === filter)).map((d) => {
          const s = scores[d.id]; const p = getPet(d.id);
          const raised = p?.raisedRm ?? 0; const goal = p?.goalRm ?? careGoal(s?.expWaitDays ?? 60, d.input.quantity); const match = matchTotal(d.id);
          return (
            <Link key={d.id} to={"/pet/" + d.id} className="petcard" onClick={() => setTick((t) => t + 1)}>
              <div className="ph-img"><img src={d.img} alt={d.name} loading="lazy" />
                {s && <span className={"risk " + (s.longStayProb >= 0.6 ? "hi" : s.longStayProb >= 0.45 ? "mid" : "lo")}>{pct(s.longStayProb)} long-stay</span>}
                {!s && <span className="risk lo">scoring…</span>}
              </div>
              <div className="pc-body">
                <div className="pc-top"><b>{d.name}</b><span className="muted small">{breedName(d.species, d.input.breed1)}</span></div>
                <div className="pc-meta"><span>{d.input.ageMonths < 24 ? d.input.ageMonths + " months" : Math.round(d.input.ageMonths / 12) + " years"}</span><span>·</span><span>{d.shelter.split(",")[0]}</span></div>
                {s && (
                  <div className="pc-scores">
                    <div><small>PawScore</small><b>{s.appeal == null ? "—" : Math.round(s.appeal)}</b></div>
                    <div><small>Priority</small><b>{pct(s.priority)}</b></div>
                    <div><small>Wait (est.)</small><b>{Math.round(s.expWaitDays)}d</b></div>
                  </div>
                )}
                <Bar frac={raised / Math.max(goal, 1)} />
                <div className="pc-foot small muted"><span>{rm(raised)} of {rm(goal)}</span><span>{match > 0 ? "+ " + rm(match) + " matched" : "no matches yet"}</span></div>
              </div>
            </Link>
          );
        })}
      </div>
      <p className="muted small">Photos: Oxford-IIIT Pet dataset (CC BY-SA 4.0). All pets, shelters, stories and amounts are fictional and for illustration only.</p>
    </Page>
  );
}
