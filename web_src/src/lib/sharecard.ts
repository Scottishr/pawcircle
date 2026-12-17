export interface CardData { name: string; species: string; score: number | null; longStay: number; goal: number; raised: number; tips: string[]; url: string; premium: boolean; photo?: HTMLImageElement | null; }
const INK = "#191713", TEAL = "#0f766e", CORAL = "#e8503a", SUN = "#f2b23a", PAPER = "#fbf7ef";

function wrap(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lh: number, maxLines: number) {
  const words = text.split(" "); let line = "", n = 0;
  for (const w of words) {
    const test = line ? line + " " + w : w;
    if (ctx.measureText(test).width > maxW && line) { ctx.fillText(line, x, y + n * lh); n++; line = w; if (n >= maxLines) break; } else line = test;
  }
  if (n < maxLines && line) ctx.fillText(line, x, y + n * lh);
  return n + 1;
}

export function renderCard(d: CardData, size: { w: number; h: number } = { w: 1080, h: 1350 }): HTMLCanvasElement {
  const c = document.createElement("canvas"); c.width = size.w; c.height = size.h;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = PAPER; ctx.fillRect(0, 0, size.w, size.h);
  // header
  ctx.fillStyle = INK; ctx.font = "900 56px Fraunces, Georgia, serif"; ctx.fillText("PawCircle", 56, 92);
  ctx.fillStyle = TEAL; ctx.font = "700 26px 'DM Sans', sans-serif"; ctx.fillText("SPONSOR THE WAIT · VERIFY THE LOVE", 56, 134);
  // photo
  const py = 170, ph = 640;
  ctx.save(); ctx.beginPath(); roundRect(ctx, 56, py, size.w - 112, ph, 36); ctx.clip();
  if (d.photo) { const s = Math.max((size.w - 112) / d.photo.width, ph / d.photo.height); const dw = d.photo.width * s, dh = d.photo.height * s; ctx.drawImage(d.photo, 56 + (size.w - 112 - dw) / 2, py + (ph - dh) / 2, dw, dh); }
  else { ctx.fillStyle = "#e6ddc9"; ctx.fillRect(56, py, size.w - 112, ph); ctx.fillStyle = "#9c8f78"; ctx.font = "700 40px 'DM Sans'"; ctx.fillText("photo", 520, 500); }
  if (!d.premium) { ctx.fillStyle = "rgba(251,247,239,.72)"; ctx.font = "700 22px 'DM Sans'"; ctx.fillText("DEMO · unlock the watermark-free portrait for RM 15", 84, py + ph - 28); }
  ctx.restore();
  // name
  ctx.fillStyle = INK; ctx.font = "900 68px Fraunces, Georgia, serif"; ctx.fillText(d.name, 56, 890);
  ctx.fillStyle = "#6b6355"; ctx.font = "500 30px 'DM Sans'"; ctx.fillText(d.species + " · rescue fundraising page", 56, 930);
  // scores
  const y = 1000;
  ctx.fillStyle = "#fffdf8"; roundRect(ctx, 56, y, 460, 150, 28); ctx.fill(); roundRect(ctx, 540, y, 484, 150, 28); ctx.fill();
  ctx.fillStyle = "#6b6355"; ctx.font = "700 24px 'DM Sans'"; ctx.fillText("PAWSCORE (PHOTO APPEAL)", 84, y + 44); ctx.fillText("LONG-STAY RISK (3+ MONTHS)", 568, y + 44);
  ctx.fillStyle = TEAL; ctx.font = "900 76px Fraunces, Georgia, serif"; ctx.fillText(d.score == null ? "—" : Math.round(d.score) + "", 84, y + 124);
  ctx.fillStyle = d.longStay >= 0.6 ? CORAL : d.longStay >= 0.45 ? SUN : TEAL; ctx.fillText(Math.round(d.longStay * 100) + "%", 568, y + 124);
  // goal
  const gy = 1190; ctx.fillStyle = INK; ctx.font = "700 28px 'DM Sans'";
  ctx.fillText(`Care goal RM ${d.goal}  ·  raised RM ${Math.round(d.raised)}`, 56, gy);
  ctx.fillStyle = "#e9e0cf"; roundRect(ctx, 56, gy + 22, size.w - 112, 30, 15); ctx.fill();
  const frac = Math.max(0, Math.min(1, d.raised / Math.max(d.goal, 1)));
  ctx.fillStyle = TEAL; roundRect(ctx, 56, gy + 22, (size.w - 112) * frac, 30, 15); ctx.fill();
  ctx.fillStyle = "#6b6355"; ctx.font = "500 24px 'DM Sans'"; ctx.fillText(d.url, 56, gy + 106);
  ctx.fillText("Every verified share unlocks a sponsor match · 10% of premium unlocks support PetFinder.my", 56, gy + 140);
  return c;
}
function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

export function downloadCanvas(c: HTMLCanvasElement, name: string) { const a = document.createElement("a"); a.href = c.toDataURL("image/png"); a.download = name; a.click(); }

export function loadImage(src: string): Promise<HTMLImageElement> { return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; }); }
