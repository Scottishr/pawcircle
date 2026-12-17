import type { PetInput } from "../ml/urgency";
import { scoreUrgency, careGoal } from "../ml/urgency";
import { computeImgStats, DEFAULT_IMG } from "../ml/imgstats";
import { scoreAppeal } from "../ml/appeal";
import { ensureAppeal, imgEl, loadUrgencyModel } from "./models";
import { DEMO_PETS } from "../data/pets";
import { getPet, savePet, type StoredPet, type ScoreBundle } from "./store";

const mem = new Map<string, ScoreBundle>();
let appealOffline = false;

export async function scorePet(input: PetInput, imgUrl: string | null): Promise<ScoreBundle> {
  const model = await loadUrgencyModel();
  let img = DEFAULT_IMG, appeal: number | null = null, flags: number[] | null = null, ms: number | undefined, imgPresent = false;
  if (imgUrl) {
    try {
      const el = await imgEl(imgUrl);
      img = computeImgStats(el, el.naturalWidth, el.naturalHeight); imgPresent = true;
      if (!appealOffline && (await ensureAppeal())) {
        const a = await scoreAppeal(el); appeal = a.score; flags = a.flags; ms = a.ms;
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
  const p: StoredPet = {
    id: d.id, input: d.input, name: d.name, species: d.species, photo: d.img, score, goalRm: careGoal(score.expWaitDays, d.input.quantity),
    raisedRm: 0, donors: 0, shares: 0, verifiedShares: 0, premium: false, createdAt: Date.now(), shelter: d.shelter, rescuer: d.rescuer, story: d.story, sponsor: "PawCircle sponsor pool",
  };
  const old = getPet(id);
  if (old) { p.raisedRm = old.raisedRm; p.donors = old.donors; p.shares = old.shares; p.verifiedShares = old.verifiedShares; p.premium = old.premium; p.goalRm = old.goalRm || p.goalRm; p.createdAt = old.createdAt; }
  savePet(p);
  return p;
}

export async function scoreAllDemo(onOne?: (id: string, s: ScoreBundle) => void): Promise<Map<string, ScoreBundle>> {
  const out = new Map<string, ScoreBundle>();
  for (const d of DEMO_PETS) {
    try { const s = await scorePet(d.input, d.img); mem.set(d.id, s); out.set(d.id, s); onOne?.(d.id, s); }
    catch (e) { console.warn(e); }
  }
  return out;
}
export const setAppealOffline = (v: boolean) => { appealOffline = v; };
