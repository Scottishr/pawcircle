"""Per-photo cheap image stats (all reproducible in a browser canvas) aggregated per pet.
Output: outputs/train_imgstats.parquet, outputs/test_imgstats.parquet
"""
import os, glob, sys
import numpy as np
import pandas as pd
from PIL import Image
from multiprocessing import Pool

COLS = ["img_bright_mean", "img_bright_std", "img_sat_mean", "img_sat_std", "img_sharp_mean", "img_sharp_max",
        "img_sharp_std", "img_dark_frac", "img_bright_frac", "img_contrast", "img_r_mean", "img_g_mean", "img_b_mean",
        "img_edge_density", "img_aspect", "img_long_side_log", "img_center_brightness_ratio", "img_colorfulness"]


def stats(path):
    try:
        im = Image.open(path).convert("RGB")
        w, h = im.size
        im = im.resize((128, 128), Image.BILINEAR)
        a = np.asarray(im, dtype=np.float32) / 255.0
        r, g, b = a[..., 0], a[..., 1], a[..., 2]
        lum = 0.299 * r + 0.587 * g + 0.114 * b
        mx = a.max(-1); mn = a.min(-1)
        sat = np.where(mx > 1e-5, (mx - mn) / (mx + 1e-5), 0.0)
        lap = lum[:-2, 1:-1] + lum[2:, 1:-1] + lum[1:-1, :-2] + lum[1:-1, 2:] - 4 * lum[1:-1, 1:-1]
        gx = np.abs(np.diff(lum, axis=1)); gy = np.abs(np.diff(lum, axis=0))
        cen = lum[32:96, 32:96].mean(); border = np.concatenate([lum[:16].ravel(), lum[-16:].ravel(), lum[:, :16].ravel(), lum[:, -16:].ravel()]).mean()
        rg = r - g
        colorfulness = np.sqrt(rg.std() ** 2 + (((r + g) / 2 - b).std()) ** 2) + 0.3 * np.sqrt(rg.mean() ** 2 + (((r + g) / 2 - b).mean()) ** 2)
        return [lum.mean(), lum.std(), sat.mean(), sat.std(), float(np.var(lap)), float(np.max(lum) - np.min(lum)),
                float(np.var(lap)), float((lum < 0.15).mean()), float((lum > 0.85).mean()),
                float(np.percentile(lum, 95) - np.percentile(lum, 5)), r.mean(), g.mean(), b.mean(),
                float(0.5 * (gx.mean() + gy.mean())), w / max(h, 1), float(np.log1p(max(w, h))),
                float(cen / (border + 1e-6)), float(colorfulness)]
    except Exception:
        return [np.nan] * len(COLS)


def run(split, root):
    d = f"{root}/{split}_images"
    files = sorted(glob.glob(d + "/*.jpg"))
    print(split, len(files), flush=True)
    with Pool(6) as p:
        res = p.map(stats, files, chunksize=200)
    df = pd.DataFrame(res, columns=COLS)
    df["PetID"] = [os.path.basename(f).split("-")[0] for f in files]
    g = df.groupby("PetID")
    out = g.agg(
        img_n=("img_bright_mean", "size"),
        img_bright_mean=("img_bright_mean", "mean"), img_bright_std=("img_bright_std", "mean"),
        img_sat_mean=("img_sat_mean", "mean"), img_sat_std=("img_sat_std", "mean"),
        img_sharp_mean=("img_sharp_mean", "mean"), img_sharp_max=("img_sharp_max", "max"),
        img_sharp_std=("img_sharp_std", "mean"), img_dark_frac=("img_dark_frac", "mean"),
        img_bright_frac=("img_bright_frac", "mean"), img_contrast=("img_contrast", "mean"),
        img_r_mean=("img_r_mean", "mean"), img_g_mean=("img_g_mean", "mean"), img_b_mean=("img_b_mean", "mean"),
        img_edge_density=("img_edge_density", "mean"), img_aspect=("img_aspect", "mean"),
        img_long_side_log=("img_long_side_log", "mean"), img_center_brightness_ratio=("img_center_brightness_ratio", "mean"),
        img_colorfulness=("img_colorfulness", "mean"))
    out.to_parquet(f"/home/ubuntu/petfinder/outputs/{split}_imgstats.parquet")
    print(out.shape, flush=True)


if __name__ == "__main__":
    root = "/home/ubuntu/petfinder/data/petfinder-adoption-prediction"
    run("train", root); run("test", root)
