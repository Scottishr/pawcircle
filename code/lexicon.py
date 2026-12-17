"""Tiny lexicon features that the browser can reproduce (no API)."""
import re
import numpy as np

POS = set("""playful friendly loving gentle sweet calm affectionate cuddly lovely adorable cute handsome beautiful
healthy energetic loyal smart playful loving affectionate affectionate social gentle quiet friendly trainable
docile house house-trained clean vaccinated dewormed sterilized neutered spayed lovely lovely wonderful
best amazing perfect fun happy love loves enjoy cuddles hugs kisses soft fluffy playful patient obedient
good-natured good mannered confident curious cheerful adorable delightful precious wonderful charming
sweetheart sweetheart calm docile easy-going easygoing excellent""".split())
NEG = set("""injury injured injured hurt wound wounded ill sick sickly disease diseased infection infected
distemper feline feline disease ringworm mites fleas tick ticks worm worms diarrhoea diarrhea vomiting
blind deaf amputated missing leg limb eye eyes leg legs wound wounds surgery operation operation fracture
fracture fractured broken broken pelvis fracture spinal paralyzed paralyse paralysis urgent urgent need needs
abandoned abandoned abused abused neglected neglected starving starving malnourished malnourished thin skinny
emaciated injured wounded painful pain suffering suffer sick ill underweight weak weakness recovery recovering
surgery surgeries""" .split())
URG = set("""urgent urgently need needs needed emergency asap soon immediately critical desperate help support
please donate fund funding sponsor rescue rescued""" .split())
SHY = set("""shy timid scared afraid fearful nervous anxious anxious aggressive aggressive biting bites snappy
snapping growling growl hiss hisses scratch scratches scratching skittish skittish""".split())
COMP = set("""needs needs requires attention care care needs treatment special special-needs special needs
medical surgery surgery medicine medicine medication medication daily daily medications""".split())


def toks(s):
    return re.findall(r"[a-z']+", (s or "").lower())


def lexicon_feats(desc):
    t = toks(desc)
    n = max(len(t), 1)
    cnt = lambda s: sum(w in s for w in t)
    return [cnt(POS) / n, cnt(NEG) / n, cnt(URG) / n, cnt(SHY) / n, cnt(COMP) / n,
            np.log1p(cnt(POS)), np.log1p(cnt(NEG)), np.log1p(cnt(URG)), np.log1p(cnt(SHY)),
            float(cnt(POS) > 0), float(cnt(NEG) > 0), float(cnt(URG) > 0), float(cnt(SHY) > 0)]


LEX_COLS = ["lex_pos", "lex_neg", "lex_urg", "lex_shy", "lex_comp", "lex_pos_log", "lex_neg_log",
            "lex_urg_log", "lex_shy_log", "lex_has_pos", "lex_has_neg", "lex_has_urg", "lex_has_shy"]
