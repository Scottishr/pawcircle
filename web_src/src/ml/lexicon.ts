// Browser replica of code/lexicon.py (same word sets and formulas).
export const POS = new Set(
  "playful friendly loving gentle sweet calm affectionate cuddly lovely adorable cute handsome beautiful healthy energetic loyal smart social quiet trainable docile house house-trained clean vaccinated dewormed sterilized neutered spayed wonderful best amazing perfect fun happy love loves enjoy cuddles hugs kisses soft fluffy patient obedient good-natured good mannered confident curious cheerful delightful precious charming sweetheart easy-going easygoing excellent".split(" ")
);
export const NEG = new Set(
  "injury injured hurt wound wounded ill sick sickly disease diseased infection infected distemper feline ringworm mites fleas tick ticks worm worms diarrhoea diarrhea vomiting blind deaf amputated missing leg limb eye eyes surgery operation fracture fractured broken pelvis spinal paralyzed paralyse paralysis urgent need needs abandoned abused neglected starving malnourished thin skinny emaciated painful pain suffering suffer underweight weak weakness recovery recovering surgeries".split(" ")
);
export const URG = new Set(
  "urgent urgently need needs needed emergency asap soon immediately critical desperate help support please donate fund funding sponsor rescue rescued".split(" ")
);
export const SHY = new Set(
  "shy timid scared afraid fearful nervous anxious aggressive biting bites snappy snapping growling growl hiss hisses scratch scratches scratching skittish".split(" ")
);
export const COMP = new Set(
  "attention care requires treatment special special-needs medical surgery medicine medication daily medications".split(" ")
);

export function tokens(s: string): string[] {
  return ((s || "").toLowerCase().match(/[a-z']+/g) || []);
}

export function lexiconFeats(desc: string): number[] {
  const t = tokens(desc);
  const n = Math.max(t.length, 1);
  const cnt = (s: Set<string>) => t.filter((w) => s.has(w)).length;
  const p = cnt(POS), ne = cnt(NEG), u = cnt(URG), sh = cnt(SHY), c = cnt(COMP);
  const lp = (v: number) => Math.log1p(v);
  return [p / n, ne / n, u / n, sh / n, c / n, lp(p), lp(ne), lp(u), lp(sh), p > 0 ? 1 : 0, ne > 0 ? 1 : 0, u > 0 ? 1 : 0, sh > 0 ? 1 : 0];
}
export const LEX_COLS = ["lex_pos", "lex_neg", "lex_urg", "lex_shy", "lex_comp", "lex_pos_log", "lex_neg_log", "lex_urg_log", "lex_shy_log", "lex_has_pos", "lex_has_neg", "lex_has_urg", "lex_has_shy"];
