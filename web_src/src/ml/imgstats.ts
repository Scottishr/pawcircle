// Browser replica of code/img_stats.py (per-photo 128x128 stats).
export interface ImgStats {
  img_n: number; img_bright_mean: number; img_bright_std: number; img_sat_mean: number; img_sat_std: number;
  img_sharp_mean: number; img_sharp_max: number; img_sharp_std: number; img_dark_frac: number; img_bright_frac: number;
  img_contrast: number; img_r_mean: number; img_g_mean: number; img_b_mean: number; img_edge_density: number;
  img_aspect: number; img_long_side_log: number; img_center_brightness_ratio: number; img_colorfulness: number;
  [k: string]: number;
}
export const IMG_COLS = ["img_n", "img_bright_mean", "img_bright_std", "img_sat_mean", "img_sat_std", "img_sharp_mean", "img_sharp_max", "img_sharp_std", "img_dark_frac", "img_bright_frac", "img_contrast", "img_r_mean", "img_g_mean", "img_b_mean", "img_edge_density", "img_aspect", "img_long_side_log", "img_center_brightness_ratio", "img_colorfulness"];

export const DEFAULT_IMG: ImgStats = Object.fromEntries(IMG_COLS.map((c) => [c, -999])) as ImgStats;

function mean(a: number[]) { return a.reduce((x, y) => x + y, 0) / a.length; }
function std(a: number[]) { const m = mean(a); return Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / a.length); }
function pct(a: number[], p: number) { const b = [...a].sort((x, y) => x - y); const i = Math.min(b.length - 1, Math.max(0, (b.length - 1) * p)); const lo = Math.floor(i), hi = Math.ceil(i); return b[lo] + (b[hi] - b[lo]) * (i - lo); }

export function computeImgStats(source: CanvasImageSource, origW: number, origH: number): ImgStats {
  const c = document.createElement("canvas");
  c.width = 128; c.height = 128;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, 0, 0, 128, 128);
  const d = ctx.getImageData(0, 0, 128, 128).data;
  const r: number[] = [], g: number[] = [], b: number[] = [], lum: number[] = [], sat: number[] = [], lap: number[] = [];
  const L = new Array(128 * 128).fill(0);
  for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
    const i = (y * 128 + x) * 4; const rr = d[i] / 255, gg = d[i + 1] / 255, bb = d[i + 2] / 255;
    r.push(rr); g.push(gg); b.push(bb);
    const mx = Math.max(rr, gg, bb), mn = Math.min(rr, gg, bb);
    sat.push(mx > 1e-5 ? (mx - mn) / (mx + 1e-5) : 0);
    L[y * 128 + x] = 0.299 * rr + 0.587 * gg + 0.114 * bb;
  }
  lum.push(...L);
  for (let y = 1; y < 127; y++) for (let x = 1; x < 127; x++) {
    const i = y * 128 + x; lap.push(L[i - 128] + L[i + 128] + L[i - 1] + L[i + 1] - 4 * L[i]);
  }
  let cenS = 0, cenN = 0, borS = 0, borN = 0;
  for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
    const v = L[y * 128 + x];
    if (y >= 32 && y < 96 && x >= 32 && x < 96) { cenS += v; cenN++; }
    if (y < 16 || y >= 112 || x < 16 || x >= 112) { borS += v; borN++; }
  }
  const cen = cenS / cenN, border = borS / borN;
  let gx = 0, gy = 0;
  for (let y = 0; y < 128; y++) for (let x = 0; x < 127; x++) gx += Math.abs(L[y * 128 + x + 1] - L[y * 128 + x]);
  for (let y = 0; y < 127; y++) for (let x = 0; x < 128; x++) gy += Math.abs(L[(y + 1) * 128 + x] - L[y * 128 + x]);
  gx /= 128 * 127; gy /= 127 * 128;
  const rg = r.map((v, i) => v - g[i]), yb = r.map((v, i) => 0.5 * (v + g[i]) - b[i]);
  const colorfulness = Math.sqrt(std(rg) ** 2 + std(yb) ** 2) + 0.3 * Math.sqrt(mean(rg) ** 2 + mean(yb) ** 2);
  const sharp = lap.reduce((s, v) => s + v * v, 0) / lap.length; // variance (mean of lap ~0 at this scale)
  return {
    img_n: 1,
    img_bright_mean: mean(lum), img_bright_std: std(lum), img_sat_mean: mean(sat), img_sat_std: std(sat),
    img_sharp_mean: sharp, img_sharp_max: Math.max(...lum) - Math.min(...lum), img_sharp_std: sharp,
    img_dark_frac: lum.filter((v) => v < 0.15).length / lum.length, img_bright_frac: lum.filter((v) => v > 0.85).length / lum.length,
    img_contrast: pct(lum, 0.95) - pct(lum, 0.05), img_r_mean: mean(r), img_g_mean: mean(g), img_b_mean: mean(b),
    img_edge_density: 0.5 * (gx + gy), img_aspect: origW / Math.max(origH, 1), img_long_side_log: Math.log1p(Math.max(origW, origH)),
    img_center_brightness_ratio: cen / (border + 1e-6), img_colorfulness: colorfulness,
  };
}
