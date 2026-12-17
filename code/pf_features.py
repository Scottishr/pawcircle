"""
PetFinder.my - AI Fur Good  |  feature engineering (shared by sandbox + Kaggle notebook)

Builds one row per pet (train + test) from:
  - tabular listing columns (train.csv / test.csv)
  - description-derived text stats
  - Google Vision image metadata (labelAnnotations, imageProperties, cropHints) per photo
  - Google NL sentiment JSON per profile
Text TF-IDF/SVD is fitted *inside* the CV folds (see model script), not here.
"""
import json
import os
import glob
from collections import Counter

import numpy as np
import pandas as pd

sys_path_hack = None
try:
    from lexicon import lexicon_feats, LEX_COLS
except Exception:
    import sys
    sys.path.insert(0, os.path.dirname(__file__))
    from lexicon import lexicon_feats, LEX_COLS

CAT_COLS = ["Type", "Breed1", "Breed2", "Gender", "Color1", "Color2", "Color3",
            "MaturitySize", "FurLength", "Vaccinated", "Dewormed", "Sterilized",
            "Health", "State"]

# descriptions of interest for image metadata (lower-cased google vision labels)
LABEL_VOCAB = None  # built from train, saved to json


def _hsv_sat(r, g, b):
    mx, mn = max(r, g, b), min(r, g, b)
    return 0.0 if mx == 0 else (mx - mn) / mx


def pet_from_filename(fn):
    return os.path.basename(fn).split("-")[0].replace(".json", "")


def build_label_vocab(meta_dir, top_k=90):
    cnt = Counter()
    for f in sorted(glob.glob(os.path.join(meta_dir, "*.json"))):
        try:
            d = json.load(open(f))
        except Exception:
            continue
        for l in d.get("labelAnnotations", [])[:8]:
            cnt[l.get("description", "").lower().strip()] += 1
    return [w for w, _ in cnt.most_common(top_k) if w]


def aggregate_meta(meta_dir, vocab):
    """Returns DataFrame indexed by PetID with aggregated image-metadata features."""
    rows = {}
    vidx = {w: i for i, w in enumerate(vocab)}
    nv = len(vocab)
    for f in sorted(glob.glob(os.path.join(meta_dir, "*.json"))):
        pid = pet_from_filename(f)
        try:
            d = json.load(open(f))
        except Exception:
            continue
        labs = d.get("labelAnnotations", [])
        scores = np.zeros(nv, dtype=np.float32)
        hit = np.zeros(nv, dtype=np.float32)
        n_labels = len(labs)
        max_score = 0.0
        for l in labs:
            desc = l.get("description", "").lower().strip()
            sc = float(l.get("score", 0.0))
            max_score = max(max_score, sc)
            j = vidx.get(desc)
            if j is not None:
                scores[j] = max(scores[j], sc)
                hit[j] = 1.0
        # image properties
        cols = d.get("imagePropertiesAnnotation", {}).get("dominantColors", {}).get("colors", [])
        sats, vals, scs, frs = [], [], [], []
        for c in cols:
            col = c.get("color", {})
            r, g, b = col.get("red", 0), col.get("green", 0), col.get("blue", 0)
            sats.append(_hsv_sat(r, g, b))
            vals.append((r + g + b) / 765.0)
            scs.append(float(c.get("score", 0)))
            frs.append(float(c.get("pixelFraction", 0)))
        crops = d.get("cropHintsAnnotation", {}).get("cropHints", [])
        crop_conf = float(np.mean([float(c.get("confidence", 0)) for c in crops])) if crops else 0.0
        face = 1.0 if d.get("faceAnnotations") else 0.0
        text = 1.0 if d.get("textAnnotations") else 0.0
        feat = np.concatenate([
            scores, hit,
            np.array([n_labels, max_score, len(cols),
                      np.mean(sats) if sats else 0, np.std(sats) if sats else 0,
                      np.mean(vals) if vals else 0, np.mean(scs) if scs else 0,
                      np.max(frs) if frs else 0, crop_conf, face, text], dtype=np.float32)])
        rows[pid] = rows.get(pid, []) + [feat]
    out = {}
    for pid, feats in rows.items():
        out[pid] = np.mean(np.stack(feats), axis=0)
    cols = [f"lbl_{w.replace(' ', '_')[:24]}_s" for w in vocab] + \
           [f"lbl_{w.replace(' ', '_')[:24]}_hit" for w in vocab] + \
           ["n_labels", "max_label_score", "n_colors", "sat_mean", "sat_std",
            "bright_mean", "color_score_mean", "top_color_frac", "crop_conf",
            "has_face", "has_text"]
    df = pd.DataFrame.from_dict(out, orient="index", columns=cols)
    df.index.name = "PetID"
    return df


def parse_sentiment(sent_dir, pids):
    cols = ["s_doc_score", "s_doc_mag", "s_n_sent", "s_score_mean", "s_score_max",
            "s_score_min", "s_mag_mean", "s_frac_pos", "s_frac_neg", "s_tokens",
            "s_entities", "s_n_people"]
    rows = []
    for pid in pids:
        f = os.path.join(sent_dir, f"{pid}.json")
        v = [np.nan] * len(cols)
        if os.path.exists(f):
            try:
                d = json.load(open(f))
                doc = d.get("documentSentiment", {})
                sents = d.get("sentences", [])
                sc = [float(s.get("sentiment", {}).get("score", 0)) for s in sents] or [0.0]
                mg = [float(s.get("sentiment", {}).get("magnitude", 0)) for s in sents] or [0.0]
                ents = d.get("entities", [])
                n_people = sum(1 for e in ents if e.get("type") == "PERSON")
                v = [float(doc.get("score", 0)), float(doc.get("magnitude", 0)), len(sents),
                     float(np.mean(sc)), float(np.max(sc)), float(np.min(sc)),
                     float(np.mean(mg)), float(np.mean([x > 0.25 for x in sc])),
                     float(np.mean([x < -0.25 for x in sc])),
                     len(d.get("tokens", [])), len(ents), n_people]
            except Exception:
                pass
        rows.append(v)
    return pd.DataFrame(rows, columns=cols, index=pd.Index(pids, name="PetID"))


def add_text_stats(df):
    desc = df["Description"].fillna("").astype(str)
    words = desc.str.split()
    df["desc_len"] = desc.str.len()
    df["desc_words"] = words.str.len()
    df["desc_uniq_ratio"] = words.apply(lambda w: len(set(w)) / max(len(w), 1))
    df["desc_sentences"] = desc.str.count(r"[.!?]") + 1
    df["desc_exclaim"] = desc.str.count("!")
    df["desc_question"] = desc.str.count(r"\?")
    df["desc_caps_ratio"] = desc.apply(lambda s: sum(c.isupper() for c in s) / max(len(s), 1))
    df["desc_digit_ratio"] = desc.apply(lambda s: sum(c.isdigit() for c in s) / max(len(s), 1))
    name = df["Name"].fillna("").astype(str).str.strip().str.lower()
    df["has_name"] = ((name != "") & (~name.isin(["no name", "none", "unnamed", "noname"]))).astype(int)
    df["name_len"] = df["Name"].fillna("").astype(str).str.len().clip(upper=40)
    return df


def build(split, data_dir, vocab=None):
    sub = "train" if split == "train" else "test"
    df = pd.read_csv(os.path.join(data_dir, sub, f"{sub}.csv"))
    meta_dir = os.path.join(data_dir, f"{sub}_metadata")
    sent_dir = os.path.join(data_dir, f"{sub}_sentiment")
    if vocab is None:
        vocab = build_label_vocab(meta_dir)
    df = df.drop(columns=[c for c in ["Description"] if c == "x"], errors="ignore")
    df = add_text_stats(df)
    meta = aggregate_meta(meta_dir, vocab)
    sent = parse_sentiment(sent_dir, df["PetID"].tolist())
    # map vision metadata by PetID (test metadata filenames may be per-photo too)
    df = df.merge(meta, left_on="PetID", right_index=True, how="left")
    df = df.join(sent, on="PetID")
    df["Age_log"] = np.log1p(df["Age"])
    df["Fee_log"] = np.log1p(df["Fee"])
    df["has_fee"] = (df["Fee"] > 0).astype(int)
    df["is_mixed"] = ((df["Breed1"] == 307) | (df["Breed2"] > 0)).astype(int)
    df["qty_log"] = np.log1p(df["Quantity"])
    df["photo_per_pet"] = df["PhotoAmt"] / df["Quantity"].clip(lower=1)
    df["video_flag"] = (df["VideoAmt"] > 0).astype(int)
    df["low_photo"] = (df["PhotoAmt"] <= 1).astype(int)
    df["s_doc_pos"] = (df["s_doc_score"] > 0.25).astype(int)
    df["missing_desc"] = (df["desc_len"] < 20).astype(int)
    df["state_id"] = df["State"].astype(int)
    # lexicon features (browser-reproducible)
    lex = np.array([lexicon_feats(d) for d in df["Description"].fillna("")], dtype=np.float32)
    for i, c in enumerate(LEX_COLS):
        df[c] = lex[:, i]
    # cheap image stats (browser-reproducible)
    p = f"/home/ubuntu/petfinder/outputs/{split}_imgstats.parquet"
    if os.path.exists(p):
        ims = pd.read_parquet(p)
        df = df.merge(ims, left_on="PetID", right_index=True, how="left")
    return df, vocab


IMG_COLS = ["img_n", "img_bright_mean", "img_bright_std", "img_sat_mean", "img_sat_std", "img_sharp_mean",
            "img_sharp_max", "img_sharp_std", "img_dark_frac", "img_bright_frac", "img_contrast",
            "img_r_mean", "img_g_mean", "img_b_mean", "img_edge_density", "img_aspect",
            "img_long_side_log", "img_center_brightness_ratio", "img_colorfulness"]


def feature_columns(df, vocab):
    meta_cols = [f"lbl_{w.replace(' ', '_')[:24]}_s" for w in vocab] + \
                [f"lbl_{w.replace(' ', '_')[:24]}_hit" for w in vocab] + \
                ["n_labels", "max_label_score", "n_colors", "sat_mean", "sat_std",
                 "bright_mean", "color_score_mean", "top_color_frac", "crop_conf",
                 "has_face", "has_text"]
    base = ["Type", "Age_log", "Breed1", "Breed2", "Gender", "Color1", "Color2", "Color3",
            "MaturitySize", "FurLength", "Vaccinated", "Dewormed", "Sterilized", "Health",
            "Quantity", "qty_log", "Fee", "Fee_log", "has_fee", "VideoAmt", "video_flag",
            "PhotoAmt", "photo_per_pet", "low_photo", "has_name", "name_len", "is_mixed",
            "desc_len", "desc_words", "desc_uniq_ratio", "desc_sentences", "desc_exclaim",
            "desc_question", "desc_caps_ratio", "desc_digit_ratio", "missing_desc", "State"]
    sent = ["s_doc_score", "s_doc_mag", "s_n_sent", "s_score_mean", "s_score_max",
            "s_score_min", "s_mag_mean", "s_frac_pos", "s_frac_neg", "s_tokens",
            "s_entities", "s_n_people", "s_doc_pos"]
    lex = [c for c in LEX_COLS if c in df.columns]
    imgs = [c for c in IMG_COLS if c in df.columns]
    return base + sent + lex + imgs + [c for c in meta_cols if c in df.columns]


if __name__ == "__main__":
    import sys
    data_dir = sys.argv[1] if len(sys.argv) > 1 else "/home/ubuntu/petfinder/data/petfinder-adoption-prediction"
    tr, vocab = build("train", data_dir)
    json.dump(vocab, open("/home/ubuntu/petfinder/outputs/label_vocab.json", "w"))
    te, _ = build("test", data_dir, vocab)
    os.makedirs("/home/ubuntu/petfinder/outputs", exist_ok=True)
    tr.to_parquet("/home/ubuntu/petfinder/outputs/train_feats.parquet")
    te.to_parquet("/home/ubuntu/petfinder/outputs/test_feats.parquet")
    fc = feature_columns(tr, vocab)
    print("train", tr.shape, "test", te.shape, "n_features", len(fc))
    print(tr[fc].isna().mean().sort_values(ascending=False).head(5))
