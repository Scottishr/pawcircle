import type { SessionEvents } from "./bot";

const FIRST = "pawcircle.first_visit";
const PAGES = "pawcircle.pages";
const FP = "pawcircle.fp_reuse";
const IP = "pawcircle.ip_reuse";
const SID = "pawcircle.session_id";

/** Collects real, anonymous behavioural signals on the current page (no cookies, no network). */
export class SessionTracker {
  start = Date.now();
  clicks: number[] = []; mouse = 0; keys = 0; maxScroll = 0; xs: number[] = [];
  honeypot = false; verifiedLog: number[] = [];
  private detach: (() => void)[] = [];
  constructor() {
    const onMove = (e: PointerEvent) => { this.mouse++; if (this.xs.length < 4000) this.xs.push(e.clientX); };
    const onDown = () => { this.clicks.push(Date.now()); };
    const onKey = () => { this.keys++; };
    const onScroll = () => { const h = document.documentElement.scrollHeight - window.innerHeight; this.maxScroll = Math.max(this.maxScroll, h > 0 ? window.scrollY / h : 1); };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, { passive: true });
    this.detach = [() => window.removeEventListener("pointermove", onMove), () => window.removeEventListener("pointerdown", onDown), () => window.removeEventListener("keydown", onKey), () => window.removeEventListener("scroll", onScroll)];
    // demo proxies for server-side signals (a production build would use an edge DB keyed by IP/device hash)
    try {
      const ls = localStorage;
      if (!ls.getItem(FIRST)) ls.setItem(FIRST, String(Date.now()));
      ls.setItem(PAGES, String(Math.min(12, Number(ls.getItem(PAGES) || 0) + 1)));
      if (!ls.getItem(SID)) { ls.setItem(SID, Math.random().toString(36).slice(2)); ls.setItem(FP, String(Number(ls.getItem(FP) || 0) + 1)); }
    } catch { /* storage disabled */ }
  }
  dispose() { this.detach.forEach((f) => f()); }
  private ls(k: string, d = 0) { try { return Number(localStorage.getItem(k) ?? d); } catch { return d; } }
  interclickCv(): number {
    const c = this.clicks; if (c.length < 3) return 1.0;
    const d = c.slice(1).map((t, i) => (t - c[i]) / 1000); const m = d.reduce((a, b) => a + b, 0) / d.length;
    return m > 0 ? Math.sqrt(d.reduce((s, v) => s + (v - m) ** 2, 0) / d.length) / m : 1;
  }
  entropy(): number {
    if (this.xs.length < 3) return 0.72;
    const bins = new Array(12).fill(0); this.xs.forEach((x) => { const b = Math.min(11, Math.floor((x / Math.max(innerWidth, 1)) * 12)); bins[b]++; });
    const n = this.xs.length; let H = 0; bins.forEach((v) => { if (v) { const p = v / n; H -= p * Math.log2(p); } });
    return Math.min(1, H / Math.log2(12));
  }
  now(): SessionEvents {
    const elapsed = (Date.now() - this.start) / 1000;
    const ua = navigator.userAgent;
    const hour = new Date().getHours();
    const headless = /HeadlessChrome/i.test(ua) ? 1 : 0;
    const webdriver = (navigator as any).webdriver ? 1 : 0;
    const uaOld = /(Chrome|Firefox|Safari|Edg)\//.test(ua) ? 0 : 1;
    const first = this.ls(FIRST, Date.now());
    const refMissing = document.referrer === "" ? 1 : 0;
    return {
      dwell_s: elapsed, n_clicks: this.clicks.length, n_mouse: this.mouse, n_keys: this.keys, scroll_depth: this.maxScroll,
      actions_per_min: (this.clicks.length + this.keys) / Math.max(elapsed / 60, 0.05), pages_per_session: this.ls(PAGES, 1),
      time_since_first_s: Math.max(0, (Date.now() - first) / 1000), honeypot: this.honeypot ? 1 : 0, headless_ua: headless, webdriver,
      ua_old: uaOld, referrer_missing: refMissing, is_mobile: /Mobi|Android/i.test(ua) ? 1 : 0,
      ip_reuse: this.ls(IP, 1), fp_reuse: this.ls(FP, 1), interclick_cv: this.interclickCv(), mouse_entropy: this.entropy(),
      hour_sin: Math.sin((2 * Math.PI * hour) / 24), hour_cos: Math.cos((2 * Math.PI * hour) / 24), session_len_s: elapsed, js_ok: 1,
    };
  }
  verifiedThisMinute(): number {
    const now = Date.now(); this.verifiedLog = this.verifiedLog.filter((t) => now - t < 60000);
    return this.verifiedLog.length;
  }
  logVerified() { this.verifiedLog.push(Date.now()); }
}
