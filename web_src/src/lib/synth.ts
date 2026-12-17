import type { SessionEvents } from "../ml/bot";

const r = Math.random;
const ln = (mu: number, sd: number) => Math.exp(mu + sd * Math.sqrt(-2 * Math.log(r() || 1e-9)) * Math.cos(2 * Math.PI * r()));
const pois = (l: number) => { let k = 0, p = 1, e = Math.exp(-l); do { k++; p *= r(); } while (p > e); return k - 1; };
const unif = (a: number, b: number) => a + (b - a) * r();
const norm = (m: number, s: number) => m + s * Math.sqrt(-2 * Math.log(r() || 1e-9)) * Math.cos(2 * Math.PI * r());
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const hour = () => { const h = Math.floor(r() * 24) * 2 * Math.PI / 24; return { hour_sin: Math.sin(h), hour_cos: Math.cos(h) }; };

export function humanSession(): SessionEvents {
  let dwell = clamp(ln(Math.log(28), 0.85), 2, 600); const fast = r() < 0.08; if (fast) dwell = clamp(ln(Math.log(5), 0.6), 1, 60);
  const dur = dwell + -Math.log(r() || 1e-9) * 25; const actions = pois(2.2) + 1;
  return { ...hour(), dwell_s: dwell, n_clicks: pois(3.2), n_mouse: fast ? pois(6) : Math.floor(clamp(ln(Math.log(70), 0.7), 0, 900)), n_keys: pois(0.8),
    scroll_depth: unif(0, 1) ** 1.6, actions_per_min: actions / (dur / 60), pages_per_session: [1, 1, 2, 2, 3, 4][Math.floor(r() * 6)],
    time_since_first_s: clamp(ln(Math.log(21600), 1.3), 0, 5e7), honeypot: r() < 0.015 ? 1 : 0, headless_ua: r() < 0.015 ? 1 : 0, webdriver: r() < 0.02 ? 1 : 0,
    ua_old: r() < 0.08 ? 1 : 0, referrer_missing: r() < 0.25 ? 1 : 0, is_mobile: r() < 0.55 ? 1 : 0, ip_reuse: pois(1.6), fp_reuse: pois(1.2),
    interclick_cv: clamp(norm(1.0, 0.28), 0.25, 3.5), mouse_entropy: clamp(norm(0.72, 0.1), 0.2, 1), session_len_s: dur, js_ok: 1 };
}
export function obviousBotSession(): SessionEvents {
  const dwell = clamp(ln(Math.log(2), 0.8), 0.05, 30); const dur = dwell + ln(Math.log(1.5), 0.6);
  return { ...hour(), dwell_s: dwell, n_clicks: pois(1.1), n_mouse: 0, n_keys: 0, scroll_depth: unif(0, 0.25), actions_per_min: unif(20, 90),
    pages_per_session: 3 + Math.floor(r() * 22), time_since_first_s: unif(0, 60), honeypot: r() < 0.3 ? 1 : 0, headless_ua: r() < 0.65 ? 1 : 0, webdriver: r() < 0.6 ? 1 : 0,
    ua_old: r() < 0.35 ? 1 : 0, referrer_missing: r() < 0.7 ? 1 : 0, is_mobile: r() < 0.5 ? 1 : 0, ip_reuse: pois(9), fp_reuse: pois(8),
    interclick_cv: clamp(norm(0.12, 0.06), 0.01, 0.5), mouse_entropy: unif(0, 0.25), session_len_s: dur, js_ok: r() < 0.8 ? 1 : 0 };
}
export function stealthBotSession(): SessionEvents {
  const dwell = clamp(ln(Math.log(25), 0.9), 2, 600); const dur = dwell + -Math.log(r() || 1e-9) * 22; const actions = pois(2.6) + 1;
  return { ...hour(), dwell_s: dwell, n_clicks: pois(2.6), n_mouse: Math.floor(clamp(ln(Math.log(55), 0.8), 0, 900)), n_keys: pois(0.6),
    scroll_depth: unif(0, 1) ** 1.4, actions_per_min: clamp(actions / (dur / 60) * unif(1.3, 2.4), 0, 200), pages_per_session: [1, 1, 2, 3, 4][Math.floor(r() * 5)],
    time_since_first_s: clamp(ln(Math.log(60), 1.0), 0, 1e7), honeypot: r() < 0.04 ? 1 : 0, headless_ua: r() < 0.05 ? 1 : 0, webdriver: r() < 0.04 ? 1 : 0,
    ua_old: r() < 0.05 ? 1 : 0, referrer_missing: r() < 0.45 ? 1 : 0, is_mobile: r() < 0.5 ? 1 : 0, ip_reuse: pois(3.2), fp_reuse: pois(3.0),
    interclick_cv: clamp(norm(0.55, 0.18), 0.05, 1.5), mouse_entropy: unif(0.35, 0.65), session_len_s: dur, js_ok: 1 };
}
