export interface Sponsor { id: string; name: string; kind: string; poolRm: number; usedRm: number; matchRm: number; capRm: number; blurb: string; tone: string; }
export const SPONSORS: Sponsor[] = [
  { id: "s1", name: "Kopi & Co. Pet Supplies", kind: "Pet retailer", poolRm: 3000, usedRm: 0, matchRm: 0.5, capRm: 150, blurb: "Puts RM 0.50 behind every verified share of a pet page.", tone: "teal" },
  { id: "s2", name: "Meowth Motors", kind: "Local business", poolRm: 1500, usedRm: 0, matchRm: 0.5, capRm: 150, blurb: "Community partner for cat rescues in Kuala Lumpur.", tone: "coral" },
  { id: "s3", name: "Tails & Trails Vet Clinic", kind: "Veterinary clinic", poolRm: 1200, usedRm: 0, matchRm: 0.5, capRm: 150, blurb: "Matches shares for senior and special-needs pets.", tone: "sun" },
];
export const TOTAL_POOL = SPONSORS.reduce((s, x) => s + x.poolRm, 0);
