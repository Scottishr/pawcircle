import { predictBinary, type LgbmModel } from "./trees";

export interface SessionEvents {
  dwell_s: number; n_clicks: number; n_mouse: number; n_keys: number; scroll_depth: number; actions_per_min: number;
  pages_per_session: number; time_since_first_s: number; honeypot: number; headless_ua: number; webdriver: number;
  ua_old: number; referrer_missing: number; is_mobile: number; ip_reuse: number; fp_reuse: number; interclick_cv: number;
  mouse_entropy: number; hour_sin: number; hour_cos: number; session_len_s: number; js_ok: number;
}

export interface TrustResult {
  botProb: number; verified: boolean; reasons: string[];
}
export function evaluateTrust(s: SessionEvents, model: LgbmModel, ctx: { verifiedActionsLastMinute: number }): TrustResult {
  const x = model.features.map((f) => (Number.isFinite((s as any)[f]) ? (s as any)[f] : -999));
  const botProb = predictBinary(model, x);
  const reasons: string[] = [];
  if (s.honeypot) reasons.push("Honeypot field filled (invisible to people)");
  if (s.dwell_s < 3) reasons.push("Too fast: under 3 seconds on page");
  if (s.headless_ua || s.webdriver) reasons.push("Automation fingerprint detected (headless / webdriver)");
  if (ctx.verifiedActionsLastMinute >= 3) reasons.push("Rate limit: max 3 verified actions per minute per pet");
  if (botProb >= 0.5) reasons.push(`Behaviour model score ${(botProb * 100).toFixed(0)}% bot-like`);
  return { botProb, verified: reasons.length === 0, reasons };
}
