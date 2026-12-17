import type { ImgStats } from "./imgstats";
import { lexiconFeats, LEX_COLS } from "./lexicon";
import { predictMulticlass, type LgbmModel } from "./trees";

export interface PetInput {
  species: "dog" | "cat";
  name: string;
  ageMonths: number;
  breed1: number;
  breed2: number;
  gender: number;
  color1: number;
  color2: number;
  color3: number;
  maturitySize: number;
  furLength: number;
  vaccinated: number;
  dewormed: number;
  sterilized: number;
  health: number;
  quantity: number;
  fee: number;
  state: number;
  videoAmt: number;
  photoAmt: number;
  description: string;
}

export const WAIT_MID = [0.5, 4, 19, 60, 150];
const NO_NAME = ["no name", "none", "unnamed", "noname"];

export function textStats(p: PetInput) {
  const d = p.description || "";
  const words = d.trim() === "" ? [] : d.trim().split(/\s+/);
  const uniq = new Set(words).size / Math.max(words.length, 1);
  const cnt = (re: RegExp) => (d.match(re) || []).length;
  const len = d.length || 0;
  const name = (p.name || "").trim().toLowerCase();
  return {
    has_name: name !== "" && !NO_NAME.includes(name) ? 1 : 0,
    name_len: Math.min((p.name || "").length, 40),
    is_mixed: p.breed1 === 307 || p.breed2 > 0 ? 1 : 0,
    desc_len: len, desc_words: words.length, desc_uniq_ratio: uniq,
    desc_sentences: cnt(/[.!?]/g) + 1, desc_exclaim: cnt(/!/g), desc_question: cnt(/\?/g),
    desc_caps_ratio: len ? (d.match(/[A-Z]/g) || []).length / len : 0,
    desc_digit_ratio: len ? (d.match(/[0-9]/g) || []).length / len : 0,
    missing_desc: len < 20 ? 1 : 0,
  };
}

export function buildUrgencyFeatures(features: string[], p: PetInput, img: ImgStats): number[] {
  const t = textStats(p);
  const lex = lexiconFeats(p.description);
  const q = Math.max(p.quantity || 1, 1);
  const lx: Record<string, number> = Object.fromEntries(LEX_COLS.map((c, i) => [c, lex[i]]));
  const tab: Record<string, number> = {
    Type: p.species === "dog" ? 1 : 2, Age_log: Math.log1p(p.ageMonths || 0), Breed1: p.breed1, Breed2: p.breed2,
    Gender: p.gender, Color1: p.color1, Color2: p.color2, Color3: p.color3, MaturitySize: p.maturitySize, FurLength: p.furLength,
    Vaccinated: p.vaccinated, Dewormed: p.dewormed, Sterilized: p.sterilized, Health: p.health, Quantity: p.quantity,
    qty_log: Math.log1p(p.quantity || 0), Fee: p.fee, Fee_log: Math.log1p(p.fee || 0), has_fee: p.fee > 0 ? 1 : 0,
    VideoAmt: p.videoAmt, video_flag: p.videoAmt > 0 ? 1 : 0, PhotoAmt: p.photoAmt, photo_per_pet: (p.photoAmt || 0) / q,
    low_photo: p.photoAmt <= 1 ? 1 : 0, State: p.state, state_id: p.state, Age: p.ageMonths,
  };
  return features.map((f) => {
    let v: number | undefined;
    if (f in tab) v = tab[f];
    else if (f in t) v = (t as any)[f];
    else if (f in lx) v = lx[f];
    else if (f in img) v = img[f];
    else v = NaN;
    return Number.isFinite(v as number) ? (v as number) : -999;
  });
}

export interface UrgencyScore {
  probs: number[]; longStayProb: number; p100: number; expWaitDays: number;
}
export function scoreUrgency(model: LgbmModel, p: PetInput, img: ImgStats): UrgencyScore {
  const probs = predictMulticlass(model, buildUrgencyFeatures(model.features, p, img));
  const mid = model.wait_midpoints_days ?? WAIT_MID;
  return {
    probs,
    longStayProb: probs[3] + probs[4],
    p100: probs[4],
    expWaitDays: probs.reduce((s, v, i) => s + v * (mid[i] ?? WAIT_MID[i]), 0),
  };
}

export function urgencyTier(longStayProb: number): { label: string; tone: "low" | "mid" | "high" } {
  if (longStayProb >= 0.6) return { label: "High long-stay risk", tone: "high" };
  if (longStayProb >= 0.45) return { label: "Elevated risk", tone: "mid" };
  return { label: "Likely adopted soon", tone: "low" };
}

/** Care-days funding goal (RM). Uses expected wait days, daily care cost and quantity. */
export function careGoal(expWaitDays: number, quantity = 1, dailyCostRm = 6): number {
  const days = Math.max(14, Math.min(expWaitDays * 1.25, 300));
  const raw = days * dailyCostRm * Math.max(quantity, 1);
  return Math.max(50, Math.round(raw / 10) * 10);
}
