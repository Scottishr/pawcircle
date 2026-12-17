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
  { id: "editorial", label: "Warm Editorial", swatch: "linear-gradient(135deg,#FFFBF4,#0D9488)" },
  { id: "sunset", label: "Tropical Sunset", swatch: "linear-gradient(135deg,#FF5F45,#F59E0B)" },
  { id: "midnight", label: "Midnight Gold", swatch: "linear-gradient(135deg,#0F172A,#0D9488)" },
  { id: "polaroid", label: "Berry Keepsake", swatch: "linear-gradient(135deg,#7C3AED,#EC4899)" },
];

export function renderCard(d: CardData, size: { w: number; h: number } = { w: 1080, h: 1350 }): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = size.w;
  c.height = size.h;
  const ctx = c.getContext("2d")!;
  const theme = d.theme ?? "editorial";

  // Palette per theme
  const pal = {
    editorial: {
      bg1: "#FFFBF4", bg2: "#F6EFE2", ink: "#121A18", sub: "#56635E",
      accent: "#0D9488", coral: "#F04E37", sun: "#F59E0B",
      card: "#FFFFFF", track: "#E8DFCE", footer: "#56635E",
    },
    sunset: {
      bg1: "#FFF1EB", bg2: "#FFE4C8", ink: "#24130F", sub: "#7C4535",
      accent: "#E11D48", coral: "#EA580C", sun: "#D97706",
      card: "rgba(255,255,255,0.92)", track: "#F8D2BF", footer: "#7C4535",
    },
    midnight: {
      bg1: "#0F172A", bg2: "#132A2E", ink: "#F8FAFC", sub: "#94A3B8",
      accent: "#2DD4BF", coral: "#FB7185", sun: "#FBBF24",
      card: "rgba(255,255,255,0.08)", track: "rgba(255,255,255,0.14)", footer: "#94A3B8",
    },
    polaroid: {
      bg1: "#FAF5FF", bg2: "#FCE7F3", ink: "#1E1233", sub: "#6B548A",
      accent: "#7C3AED", coral: "#DB2777", sun: "#D97706",
      card: "#FFFFFF", track: "#E9D5FF", footer: "#6B548A",
    },
  }[theme];

  // Background gradient + soft ambient glow
  const bg = ctx.createLinearGradient(0, 0, size.w, size.h);
  bg.addColorStop(0, pal.bg1);
  bg.addColorStop(1, pal.bg2);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size.w, size.h);

  const glow = ctx.createRadialGradient(size.w * 0.85, size.h * 0.12, 20, size.w * 0.85, size.h * 0.12, 420);
  glow.addColorStop(0, theme === "midnight" ? "rgba(45,212,191,0.22)" : "rgba(255,95,69,0.14)");
  glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, size.w, size.h);

  // Header
  ctx.fillStyle = pal.ink;
  ctx.font = "900 54px Fraunces, Georgia, serif";
  ctx.fillText("PawCircle", 56, 88);
  ctx.fillStyle = pal.accent;
  ctx.font = "700 24px 'DM Sans', sans-serif";
  ctx.fillText("SPONSOR THE WAIT · VERIFY THE LOVE", 56, 128);

  if (d.premium) {
    ctx.fillStyle = pal.accent;
    roundRect(ctx, size.w - 310, 44, 254, 48, 24);
    ctx.fill();
    ctx.fillStyle = theme === "midnight" ? "#0F172A" : "#FFFFFF";
    ctx.font = "700 22px 'DM Sans', sans-serif";
    ctx.fillText("COLLECTOR EDITION", size.w - 284, 75);
  }

  // Photo frame
  const py = 160, ph = 620;
  ctx.save();
  ctx.beginPath();
  roundRect(ctx, 56, py, size.w - 112, ph, 38);
  ctx.clip();
  if (d.photo) {
    const s = Math.max((size.w - 112) / d.photo.width, ph / d.photo.height);
    const dw = d.photo.width * s, dh = d.photo.height * s;
    ctx.drawImage(d.photo, 56 + (size.w - 112 - dw) / 2, py + (ph - dh) * 0.22, dw, dh);
  } else {
    ctx.fillStyle = pal.track;
    ctx.fillRect(56, py, size.w - 112, ph);
    ctx.fillStyle = pal.sub;
    ctx.font = "700 40px 'DM Sans'";
    ctx.fillText("photo", 500, 480);
  }
  // Soft bottom vignette for readability
  const vig = ctx.createLinearGradient(0, py + ph - 170, 0, py + ph);
  vig.addColorStop(0, "rgba(0,0,0,0)");
  vig.addColorStop(1, "rgba(0,0,0,0.58)");
  ctx.fillStyle = vig;
  ctx.fillRect(56, py + ph - 170, size.w - 112, 170);

  if (!d.premium) {
    ctx.fillStyle = "rgba(255,251,244,0.88)";
    ctx.font = "700 22px 'DM Sans'";
    ctx.fillText("DEMO · unlock watermark-free portrait for RM 15", 84, py + ph - 28);
  } else if (d.note) {
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "italic 700 30px Fraunces, Georgia, serif";
    ctx.fillText("“" + d.note.slice(0, 48) + "”", 84, py + ph - 32);
  }
  ctx.restore();

  // Name & subtitle
  ctx.fillStyle = pal.ink;
  ctx.font = "900 66px Fraunces, Georgia, serif";
  ctx.fillText(d.name, 56, 858);
  ctx.fillStyle = pal.sub;
  ctx.font = "500 28px 'DM Sans'";
  ctx.fillText((d.note && !d.premium ? d.note.slice(0, 52) : d.species + " · rescue fundraising card"), 56, 898);

  // Scores
  const y = 948;
  ctx.fillStyle = pal.card;
  roundRect(ctx, 56, y, 464, 152, 28);
  ctx.fill();
  roundRect(ctx, 540, y, 484, 152, 28);
  ctx.fill();
  ctx.fillStyle = pal.sub;
  ctx.font = "700 22px 'DM Sans'";
  ctx.fillText("PAWSCORE (PHOTO APPEAL)", 84, y + 44);
  ctx.fillText("LONG-STAY RISK (3+ MONTHS)", 568, y + 44);
  ctx.fillStyle = pal.accent;
  ctx.font = "900 74px Fraunces, Georgia, serif";
  ctx.fillText(d.score == null ? "—" : Math.round(d.score) + "", 84, y + 124);
  ctx.fillStyle = d.longStay >= 0.6 ? pal.coral : d.longStay >= 0.45 ? pal.sun : pal.accent;
  ctx.fillText(Math.round(d.longStay * 100) + "%", 568, y + 124);

  // Goal bar
  const gy = 1152;
  ctx.fillStyle = pal.ink;
  ctx.font = "700 28px 'DM Sans'";
  ctx.fillText(`Care goal RM ${d.goal}  ·  raised RM ${Math.round(d.raised)}`, 56, gy);
  ctx.fillStyle = pal.track;
  roundRect(ctx, 56, gy + 22, size.w - 112, 30, 15);
  ctx.fill();
  const frac = Math.max(0.03, Math.min(1, d.raised / Math.max(d.goal, 1)));
  ctx.fillStyle = pal.accent;
  roundRect(ctx, 56, gy + 22, (size.w - 112) * frac, 30, 15);
  ctx.fill();

  ctx.fillStyle = pal.footer;
  ctx.font = "500 23px 'DM Sans'";
  ctx.fillText(d.url, 56, gy + 100);
  ctx.fillText("Every verified share unlocks a RM 0.50 sponsor match · Built by Scarttish", 56, gy + 136);
  return c;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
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
