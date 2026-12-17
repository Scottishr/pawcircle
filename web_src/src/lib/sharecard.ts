export type CardTheme = "editorial" | "sunset" | "midnight" | "polaroid";

export interface CardData {
  name: string;
  species: string;
  score: number | null;
  longStay: number;
  goal: number;
  raised: number;
  tips: string[];
  url: string;
  premium: boolean;
  photo?: HTMLImageElement | null;
  theme?: CardTheme;
  note?: string;
}

export const CARD_THEMES: { id: CardTheme; label: string; swatch: string }[] = [
  { id: "editorial", label: "Archival Bone", swatch: "#F5F2EB" },
  { id: "sunset", label: "Vermilion Poster", swatch: "#D9381E" },
  { id: "midnight", label: "Carbon Black", swatch: "#111111" },
  { id: "polaroid", label: "Forest Proof", swatch: "#0D6B53" },
];

export function renderCard(d: CardData, size: { w: number; h: number } = { w: 1080, h: 1350 }): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = size.w;
  c.height = size.h;
  const ctx = c.getContext("2d")!;
  const theme = d.theme ?? "editorial";

  const pal = {
    editorial: {
      bg: "#F5F2EB", ink: "#111111", sub: "#5E5D57", rule: "#111111",
      accent: "#D9381E", ok: "#0D6B53", sun: "#B45309",
      panel: "#FFFFFF", track: "#DFDACB",
    },
    sunset: {
      bg: "#D9381E", ink: "#FFFFFF", sub: "#FFE3DC", rule: "#FFFFFF",
      accent: "#FFFFFF", ok: "#FFFFFF", sun: "#FFE09E",
      panel: "#111111", track: "rgba(255,255,255,0.28)",
    },
    midnight: {
      bg: "#111111", ink: "#FFFFFF", sub: "#A8A69E", rule: "#383834",
      accent: "#FF6B52", ok: "#34D399", sun: "#F4B942",
      panel: "#1B1B18", track: "#2F2F2A",
    },
    polaroid: {
      bg: "#0D6B53", ink: "#FFFFFF", sub: "#D2ECE3", rule: "#FFFFFF",
      accent: "#F4B942", ok: "#FFFFFF", sun: "#F4B942",
      panel: "#084838", track: "rgba(255,255,255,0.25)",
    },
  }[theme];

  // Flat archival ground — zero gradients
  ctx.fillStyle = pal.bg;
  ctx.fillRect(0, 0, size.w, size.h);

  // Top 1px rule & Swiss masthead
  ctx.fillStyle = pal.accent;
  ctx.fillRect(56, 52, 22, 22);
  ctx.fillStyle = pal.ink;
  ctx.font = "900 44px Archivo, Helvetica, sans-serif";
  ctx.fillText("PAWCIRCLE", 92, 78);

  ctx.fillStyle = pal.sub;
  ctx.font = "600 20px 'IBM Plex Mono', monospace";
  ctx.fillText("SPONSOR THE WAIT · VERIFY THE LOVE", 56, 114);

  if (d.premium) {
    ctx.fillStyle = pal.ink;
    ctx.fillRect(size.w - 310, 44, 254, 42);
    ctx.fillStyle = pal.bg;
    ctx.font = "700 20px 'IBM Plex Mono', monospace";
    ctx.fillText("COLLECTOR EDITION", size.w - 288, 72);
  }

  ctx.fillStyle = pal.rule;
  ctx.fillRect(56, 136, size.w - 112, 2);

  // Sharp rectangular photo frame — zero rounded corners
  const py = 160, ph = 620;
  ctx.save();
  ctx.beginPath();
  ctx.rect(56, py, size.w - 112, ph);
  ctx.clip();
  if (d.photo) {
    const s = Math.max((size.w - 112) / d.photo.width, ph / d.photo.height);
    const dw = d.photo.width * s, dh = d.photo.height * s;
    ctx.drawImage(d.photo, 56 + (size.w - 112 - dw) / 2, py + (ph - dh) * 0.22, dw, dh);
  } else {
    ctx.fillStyle = pal.track;
    ctx.fillRect(56, py, size.w - 112, ph);
  }
  ctx.restore();

  ctx.strokeStyle = pal.rule;
  ctx.lineWidth = 2;
  ctx.strokeRect(56, py, size.w - 112, ph);

  if (!d.premium) {
    ctx.fillStyle = "rgba(17,17,17,0.82)";
    ctx.fillRect(56, py + ph - 48, size.w - 112, 48);
    ctx.fillStyle = "#F5F2EB";
    ctx.font = "600 19px 'IBM Plex Mono', monospace";
    ctx.fillText("DEMO PRINT · UNLOCK WATERMARK-FREE COLLECTOR PORTRAIT FOR RM 15", 76, py + ph - 17);
  }

  // Pet name + dedication
  ctx.fillStyle = pal.ink;
  ctx.font = "900 72px Archivo, Helvetica, sans-serif";
  ctx.fillText(d.name.toUpperCase(), 56, 864);
  ctx.fillStyle = pal.sub;
  ctx.font = "500 24px 'IBM Plex Mono', monospace";
  ctx.fillText((d.note ? "“" + d.note.slice(0, 46) + "”" : d.species.toUpperCase() + " · RESCUE CARE DOSSIER"), 56, 904);

  // Two ruled metric blocks
  const y = 936;
  ctx.fillStyle = pal.panel;
  ctx.fillRect(56, y, 472, 152);
  ctx.fillRect(552, y, 472, 152);
  ctx.strokeStyle = pal.rule;
  ctx.lineWidth = 2;
  ctx.strokeRect(56, y, 472, 152);
  ctx.strokeRect(552, y, 472, 152);

  const pInk = theme === "sunset" ? "#FFFFFF" : pal.ink;
  const pSub = theme === "sunset" ? "#B8B6AE" : pal.sub;
  ctx.fillStyle = pSub;
  ctx.font = "600 19px 'IBM Plex Mono', monospace";
  ctx.fillText("PAWSCORE (0-100)", 82, y + 40);
  ctx.fillText("LONG-STAY RISK (>=90D)", 578, y + 40);

  ctx.fillStyle = pInk;
  ctx.font = "700 74px 'IBM Plex Mono', monospace";
  ctx.fillText(d.score == null ? "—" : Math.round(d.score) + "", 82, y + 124);
  ctx.fillStyle = d.longStay >= 0.6 ? (theme === "sunset" ? "#FF6B52" : pal.accent) : pal.ok;
  ctx.fillText(Math.round(d.longStay * 100) + "%", 578, y + 124);

  // Care goal bar
  const gy = 1144;
  ctx.fillStyle = pal.ink;
  ctx.font = "700 24px 'IBM Plex Mono', monospace";
  ctx.fillText(`CARE GOAL RM ${d.goal}   /   RAISED RM ${Math.round(d.raised)}`, 56, gy);
  ctx.fillStyle = pal.track;
  ctx.fillRect(56, gy + 20, size.w - 112, 18);
  const frac = Math.max(0.03, Math.min(1, d.raised / Math.max(d.goal, 1)));
  ctx.fillStyle = pal.ok;
  ctx.fillRect(56, gy + 20, (size.w - 112) * frac, 18);

  // Footer rule
  ctx.fillStyle = pal.rule;
  ctx.fillRect(56, gy + 64, size.w - 112, 1);
  ctx.fillStyle = pal.sub;
  ctx.font = "500 19px 'IBM Plex Mono', monospace";
  ctx.fillText(d.url, 56, gy + 102);
  ctx.fillText("VERIFIED SHARE = RM 0.50 SPONSOR MATCH · BUILT BY SCARTTISH", 56, gy + 134);
  return c;
}

export function downloadCanvas(c: HTMLCanvasElement, name: string) {
  const a = document.createElement("a");
  a.href = c.toDataURL("image/png");
  a.download = name;
  a.click();
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = () => rej(new Error("image load failed"));
    i.src = src;
  });
}
