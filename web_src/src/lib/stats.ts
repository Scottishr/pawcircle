import { useEffect, useState } from "react";
import { loadJson } from "./models";

export interface Stats {
  urgency: any | null; appeal: any | null; bot: any | null; econ: any | null; loading: boolean;
}
const FALLBACK = {
  urgency: { results: { deployable: { auc_long_stay: 0.698 } } },
  appeal: { results: { cnn_efficientnet_b0: 19.26, cnn_oof_spearman: 0.331 } },
  bot: { auc_gbm: 0.967 },
  econ: { unit_economics: { calibrated_funds_raised_rm_per_1000_visitors: 397, break_even_status: "Not estimated; platform revenue and costs at scale are unvalidated" } },
};
export function useStats(): Stats {
  const [s, setS] = useState<Stats>({ urgency: null, appeal: null, bot: null, econ: null, loading: true });
  useEffect(() => {
    let live = true;
    Promise.all([
      loadJson("./data/urgency_metrics.json").catch(() => null), loadJson("./data/appeal_metrics.json").catch(() => null),
      loadJson("./data/botfilter_metrics.json").catch(() => null), loadJson("./data/economics.json").catch(() => null),
    ]).then(([u, a, b, e]) => live && setS({ urgency: u, appeal: a, bot: b, econ: e, loading: false }));
    return () => { live = false; };
  }, []);
  return s;
}
/** Read a value with fallback when a metrics file is missing (pre-computed files are added by the notebook). */
export const pick = (obj: any, path: string, fb: any) => {
  const v = path.split(".").reduce((o, k) => (o == null ? undefined : o[k]), obj);
  return v === undefined || v === null ? fb : v;
};
