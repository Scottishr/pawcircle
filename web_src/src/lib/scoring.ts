import type { PetInput } from "../ml/urgency";
import { scoreUrgency, careGoal } from "../ml/urgency";
import { computeImgStats, DEFAULT_IMG, type ImgStats } from "../ml/imgstats";
import { scoreAppeal } from "../ml/appeal";
import { ensureAppeal, imgEl, loadUrgencyModel } from "./models";
import { DEMO_PETS } from "../data/pets";
import { getPet, savePet, type StoredPet, type ScoreBundle } from "./store";

const mem = new Map<string, ScoreBundle>();
let appealOffline = false;

/** Seeded partial demo progress on 4 pets so the showcase grid feels alive on first load */
const DEMO_SEED: Record<string, { raisedRm: number; donors: number; verifiedShares: number }> = {
  p7: { raisedRm: 185, donors: 6, verifiedShares: 18 },
  p1: { raisedRm: 110, donors: 4, verifiedShares: 12 },
  p8: { raisedRm: 75, donors: 3, verifiedShares: 9 },
  p9: { raisedRm: 60, donors: 2, verifiedShares: 6 },
};

/** Fast deterministic canvas photo-quality fallback when EfficientNet-B0 ONNX is not loaded yet */
function canvasPawScore(img: ImgStats): number {
  const bright = img.img_bright_mean > 0 ? img.img_bright_mean : 0.5;
  const contrast = img.img_contrast > 0 ? img.img_contrast : 0.4;
  const sat = img.img_sat_mean > 0 ? img.img_sat_mean : 0.3;
  const sharp = img.img_sharp_mean > 0 ? img.img_sharp_mean : 0.08;
  const center = img.img_center_brightness_ratio > 0 ? img.img_center_brightness_ratio : 1.0;
  const bScore = 1 - Math.min(1, Math.abs(bright - 0.52) * 2.1);
  const cScore = Math.min(1, contrast / 0.65);
  const sScore = Math.min(1, sharp / 0.12);
  const satScore = Math.min(1, sat / 0.45);
  const focusScore = 1 - Math.min(1, Math.abs(center - 1.06) * 1.4);
  const raw = 54 + 13 * bScore + 10 * cScore + 9 * sScore + 5 * satScore + 5 * focusScore;
  return Math.round(Math.max(48, Math.min(93, raw)));
}

export async function scorePet(input: PetInput, imgUrl: string | null): Promise<ScoreBundle> {
  const model = await loadUrgencyModel();
  let img = DEFAULT_IMG, appeal: number | null = null, flags: number[] | null = null, ms: number | undefined, imgPresent = false;
  if (imgUrl) {
    try {
      const el = await imgEl(imgUrl);
      img = computeImgStats(el, el.naturalWidth, el.naturalHeight); imgPresent = true;
      if (!appealOffline && (await ensureAppeal())) {
        const a = await scoreAppeal(el); appeal = a.score; flags = a.flags; ms = a.ms;
      } else {
        appeal = canvasPawScore(img);
      }
    } catch (e) { console.warn("photo scoring unavailable", e); }
  }
  const u = scoreUrgency(model, input, img);
  const ap = appeal == null ? 0.5 : 1 - appeal / 100;
  const priority = Math.max(0, Math.min(1, 0.62 * u.longStayProb + 0.26 * ap + 0.12 * u.p100));
  return { appeal, flags, longStayProb: u.longStayProb, p100: u.p100, expWaitDays: u.expWaitDays, probs: u.probs, priority, imgPresent, inferenceMs: ms };
}

/** Loads (or computes and caches) a scored demo pet in the local ledger store. */
export async function ensureDemoPet(id: string): Promise<StoredPet | undefined> {
  const d = DEMO_PETS.find((p) => p.id === id); if (!d) return undefined;
  const existing = getPet(id);
  if (existing && existing.score && existing.score.appeal !== null) return existing;
  const score = mem.get(id) ?? (await scorePet(d.input, d.img));
  mem.set(id, score);
  const seed = DEMO_SEED[id];
  const p: StoredPet = {
    id: d.id, input: d.input, name: d.name, species: d.species, photo: d.img, score, goalRm: careGoal(score.expWaitDays, d.input.quantity),
    raisedRm: seed?.raisedRm ?? 0, donors: seed?.donors ?? 0, shares: seed?.verifiedShares ?? 0, verifiedShares: seed?.verifiedShares ?? 0,
    premium: false, createdAt: Date.now(), shelter: d.shelter, rescuer: d.rescuer, story: d.story, sponsor: "PawCircle sponsor pool",
  };
  const old = getPet(id);
  if (old) {
    p.raisedRm = old.raisedRm || p.raisedRm;
    p.donors = old.donors || p.donors;
    p.shares = old.shares || p.shares;
    p.verifiedShares = old.verifiedShares || p.verifiedShares;
    p.premium = old.premium;
    p.goalRm = old.goalRm || p.goalRm;
    p.createdAt = old.createdAt;
  }
  savePet(p);
  return p;
}

export async function scoreAllDemo(onOne?: (id: string, s: ScoreBundle) => void): Promise<Map<string, ScoreBundle>> {
  const out = new Map<string, ScoreBundle>();
  for (const d of DEMO_PETS) {
    try {
      const p = await ensureDemoPet(d.id);
      const s = p?.score ?? (await scorePet(d.input, d.img));
      mem.set(d.id, s); out.set(d.id, s); onOne?.(d.id, s);
    } catch (e) { console.warn(e); }
  }
  return out;
}
export const setAppealOffline = (v: boolean) => { appealOffline = v; };
