import type { PetInput } from "../ml/urgency";

export interface ScoreBundle {
  appeal: number | null; flags: number[] | null; longStayProb: number; p100: number; expWaitDays: number; probs: number[];
  priority: number; imgPresent: boolean; inferenceMs?: number;
}
export interface StoredPet {
  id: string; input: PetInput; name: string; species: "dog" | "cat"; photo: string | null; score: ScoreBundle;
  goalRm: number; raisedRm: number; donors: number; shares: number; verifiedShares: number; premium: boolean; createdAt: number;
  shelter: string; rescuer: string; story: string; sponsor: string;
}
export type LedgerKind = "donation" | "match" | "premium" | "payout" | "blocked";
export interface LedgerEntry { id: string; ts: number; kind: LedgerKind; petId: string; petName: string; amountRm: number; from: string; verified: boolean; note: string; settled?: boolean; }

const PETS = "pawcircle.pets.v1";
const LEDGER = "pawcircle.ledger.v1";
const RATE = "pawcircle.rate.v1";

function read<T>(k: string, d: T): T { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } }
function write(k: string, v: unknown) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* quota */ } }
const uid = () => Math.random().toString(36).slice(2, 10);

export const getPets = (): StoredPet[] => read<StoredPet[]>(PETS, []);
export function savePet(p: StoredPet) { const all = getPets().filter((x) => x.id !== p.id); write(PETS, [p, ...all].slice(0, 24)); }
export function getPet(id: string): StoredPet | undefined { return getPets().find((p) => p.id === id); }
export function removePet(id: string) { write(PETS, getPets().filter((p) => p.id !== id)); }

export const getLedger = (): LedgerEntry[] => read<LedgerEntry[]>(LEDGER, []);
export function addLedger(e: Omit<LedgerEntry, "id" | "ts">) { const l = getLedger(); l.unshift({ ...e, id: uid(), ts: Date.now() }); write(LEDGER, l.slice(0, 400)); }
export function clearLedger() { write(LEDGER, []); }

export function settleMatches(): number {
  const l = getLedger(); let n = 0; const by = new Map<string, { name: string; amt: number }>();
  l.forEach((e) => { if (e.kind === "match" && !e.settled) { const b = by.get(e.petId) ?? { name: e.petName, amt: 0 }; b.amt += e.amountRm; by.set(e.petId, b); n++; } });
  l.forEach((e) => { if (e.kind === "match") e.settled = true; });
  by.forEach((v, k) => l.unshift({ id: uid(), ts: Date.now(), kind: "payout", petId: k, petName: v.name, amountRm: v.amt, from: "PawCircle sponsor pool", verified: true, note: "Simulated payout (Stripe test-mode transfer)", settled: true }));
  write(LEDGER, l.slice(0, 400)); return n;
}

export const stripeFee = (amt: number) => (amt > 0 ? 0.03 * amt + 1 : 0);

export interface CheckoutDraft { kind: "donation" | "premium"; petId: string; petName: string; amountRm: number; name: string; email: string; verified: boolean; honeypot: boolean; }
export function completeCheckout(d: CheckoutDraft): LedgerEntry {
  const fee = stripeFee(d.amountRm);
  if (d.kind === "donation") {
    const pets = getPets(); const p = pets.find((x) => x.id === d.petId);
    if (p) { p.raisedRm += d.amountRm; p.donors += 1; savePet(p); }
    addLedger({ kind: "donation", petId: d.petId, petName: d.petName, amountRm: d.amountRm, from: d.name || "Anonymous", verified: d.verified, note: `Simulated Stripe test payment · processing fee RM${fee.toFixed(2)}` });
    if (!d.verified) addLedger({ kind: "blocked", petId: d.petId, petName: d.petName, amountRm: 0, from: d.name || "Anonymous", verified: false, note: "Counted for review: engagement not verified by the bot filter (no sponsor match)" });
  } else {
    const pets = getPets(); const p = pets.find((x) => x.id === d.petId);
    if (p) { p.premium = true; savePet(p); }
    addLedger({ kind: "premium", petId: d.petId, petName: d.petName, amountRm: d.amountRm, from: d.name || "Anonymous", verified: d.verified, note: "PawScore Portrait unlock (10% to PetFinder.my, simulated)" });
    addLedger({ kind: "donation", petId: d.petId, petName: d.petName, amountRm: +(d.amountRm * 0.1).toFixed(2), from: "Portrait share → PetFinder.my", verified: true, note: "Simulated platform donation" });
  }
  return getLedger()[0];
}

/** Verified share/pledge → sponsor match (RM0.50 per verified action, RM150 cap per pet). */
export function addVerifiedAction(petId: string, petName: string, verified: boolean, kindNote: string) {
  const pets = getPets(); const p = pets.find((x) => x.id === petId);
  if (!p) return null;
  if (verified) {
    const capped = Math.min(0.5, Math.max(0, 150 - (p.score ? 0 : 0) - matchTotal(petId)));
    p.verifiedShares += 1; p.shares += 1; savePet(p);
    if (capped > 0) addLedger({ kind: "match", petId, petName, amountRm: capped, from: "Sponsor match (mock brands)", verified: true, note: kindNote });
  } else { p.shares += 1; savePet(p); addLedger({ kind: "blocked", petId, petName, amountRm: 0, from: "Unverified action", verified: false, note: `Blocked by bot filter: ${kindNote}` }); }
  return p;
}
export function matchTotal(petId: string): number { return getLedger().filter((e) => e.kind === "match" && e.petId === petId).reduce((s, e) => s + e.amountRm, 0); }

/** Demo rate limit: max 20 scored pets per hour per browser. */
export function allowScore(): boolean {
  const now = Date.now(); const arr = read<number[]>(RATE, []).filter((t) => now - t < 3600e3);
  if (arr.length >= 20) { write(RATE, arr); return false; }
  arr.push(now); write(RATE, arr); return true;
}
