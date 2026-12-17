"""
PetFinder.my - AI Fur Good | PawScore appeal model (photo -> 0-100 shareability score + 12 photo flags)
EfficientNet-B0 (ImageNet pretrained, timm) fine-tuned on Pawpularity.
5-fold stratified CV, baselines (mean / flags-only / classical-feature GBM), honest error analysis,
ONNX export (fp32 + static QDQ int8), parity + latency checks.

Usage: python appeal_train.py [--smoke] [--epochs 7] [--backbone efficientnet_b0]
"""
import argparse, glob, json, os, random, sys, time
from multiprocessing import Pool
import numpy as np
import pandas as pd

FLAGS = ["Focus", "Eyes", "Face", "Near", "Action", "Accessory", "Group", "Collage", "Human", "Occlusion", "Info", "Blur"]
MEAN = [0.485, 0.456, 0.406]; STD = [0.229, 0.224, 0.225]
IMG = 224


def find_root(name):
    cands = [f"/kaggle/input/competitions/petfinder-ai-fur-good/{name}", f"/kaggle/input/petfinder-ai-fur-good/{name}",
             f"/kaggle/input/{name}", f"/home/ubuntu/petfinder/data/{name}"]
    for c in cands:
        if os.path.exists(os.path.join(c, "train.csv")):
            return c
    for r, d, f in os.walk("/kaggle/input" if os.path.exists("/kaggle/input") else "."):
        if "train.csv" in f and name in r:
            return r
    raise FileNotFoundError(name)


def classical_feats(path):
    from PIL import Image
    try:
        im = Image.open(path).convert("RGB"); w, h = im.size
        a = np.asarray(im.resize((128, 128), Image.BILINEAR), dtype=np.float32) / 255.0
        r, g, b = a[..., 0], a[..., 1], a[..., 2]
        lum = 0.299 * r + 0.587 * g + 0.114 * b
        mx = a.max(-1); mn = a.min(-1); sat = np.where(mx > 1e-5, (mx - mn) / (mx + 1e-5), 0)
        lap = lum[:-2, 1:-1] + lum[2:, 1:-1] + lum[1:-1, :-2] + lum[1:-1, 2:] - 4 * lum[1:-1, 1:-1]
        gx = np.abs(np.diff(lum, axis=1)).mean(); gy = np.abs(np.diff(lum, axis=0)).mean()
        cen = lum[32:96, 32:96].mean(); border = np.concatenate([lum[:16].ravel(), lum[-16:].ravel(), lum[:, :16].ravel(), lum[:, -16:].ravel()]).mean()
        hists = [np.histogram(c, bins=8, range=(0, 1))[0] / (128 * 128) for c in (r, g, b)]
        rg = r - g; yb = 0.5 * (r + g) - b
        colorfulness = np.sqrt(rg.std() ** 2 + yb.std() ** 2) + 0.3 * np.sqrt(rg.mean() ** 2 + yb.mean() ** 2)
        return [w / max(h, 1), float(np.log1p(w * h)), r.mean(), g.mean(), b.mean(), r.std(), g.std(), b.std(),
                lum.mean(), lum.std(), sat.mean(), sat.std(), float(np.var(lap)), float(np.log1p(np.var(lap))),
                float(0.5 * (gx + gy)), float((lum < 0.15).mean()), float((lum > 0.85).mean()),
                cen, border, float(cen / (border + 1e-6)), float(colorfulness), float(np.percentile(lum, 95) - np.percentile(lum, 5))] + \
               [float(v) for c in hists for v in c]
    except Exception:
        return [np.nan] * 46
NCF = 46


def rmse(a, b): return float(np.sqrt(np.mean((np.asarray(a, float) - np.asarray(b, float)) ** 2)))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--smoke", action="store_true")
    ap.add_argument("--epochs", type=int, default=7)
    ap.add_argument("--backbone", default="efficientnet_b0")
    ap.add_argument("--out", default="/home/ubuntu/petfinder/outputs/appeal")
    ap.add_argument("--folds", type=int, default=5)
    ap.add_argument("--skip_final", action="store_true")
    args = ap.parse_args()
    os.makedirs(args.out, exist_ok=True)
    T0 = time.time()
    import torch, torch.nn as nn, torch.nn.functional as F, timm
    from torch.utils.data import Dataset, DataLoader
    from torchvision import transforms as T
    from PIL import Image
    from sklearn.model_selection import StratifiedKFold
    from sklearn.linear_model import Ridge
    from sklearn.ensemble import HistGradientBoostingRegressor
    from sklearn.metrics import roc_auc_score

    seed = 42
    random.seed(seed); np.random.seed(seed); torch.manual_seed(seed)
    dev = "cuda" if torch.cuda.is_available() else "cpu"
    root = find_root("petfinder-pawpularity-score")
    df = pd.read_csv(os.path.join(root, "train.csv")).rename(columns={"Subject Focus": "Focus"})
    df["path"] = [os.path.join(root, "train", i + ".jpg") for i in df["Id"]]
    if args.smoke:
        df = df.sample(360, random_state=0).reset_index(drop=True)
        args.epochs = 1; args.folds = 2
    n = len(df); y = df["Pawpularity"].values.astype(np.float32)
    print("data", root, df.shape, "device", dev, flush=True)

    # ---------- folds ----------
    bins = pd.qcut(df["Pawpularity"], 10, labels=False, duplicates="drop")
    df["fold"] = -1
    skf = StratifiedKFold(args.folds, shuffle=True, random_state=seed)
    for k, (_, v) in enumerate(skf.split(df, bins)):
        df.loc[v, "fold"] = k
    oof = np.zeros(n); oof_flags = np.zeros((n, len(FLAGS)))
    fold_info = []
    results = {}

    # ---------- baselines ----------
    X_flags = df[FLAGS].values.astype(np.float32)
    pred_mean = np.zeros(n)
    for k in range(args.folds):
        trm = (df.fold != k).values; vam = ~trm
        pred_mean[vam] = y[trm].mean()
    results["baseline_mean"] = rmse(pred_mean, y)
    pred_r = np.zeros(n)
    for k in range(args.folds):
        trm = (df.fold != k).values; vam = ~trm
        r = Ridge(alpha=1.0).fit(X_flags[trm], y[trm]); pred_r[vam] = r.predict(X_flags[vam])
    results["baseline_flags_ridge"] = rmse(pred_r, y)
    print("mean baseline", round(results["baseline_mean"], 3), "flags ridge", round(results["baseline_flags_ridge"], 3), flush=True)
    # classical features
    t = time.time()
    with Pool(min(6, os.cpu_count() or 4)) as p:
        CF = np.array(p.map(classical_feats, df["path"].tolist(), chunksize=50), dtype=np.float32)
    print("classical feats", CF.shape, round(time.time() - t), "s", flush=True)
    mu = np.nanmean(CF, 0); sd = np.nanstd(CF, 0) + 1e-6
    CFn = np.nan_to_num((CF - mu) / sd, nan=0.0, posinf=0.0, neginf=0.0)
    pred_c = np.zeros(n)
    for k in range(args.folds):
        trm = (df.fold != k).values; vam = ~trm
        m = HistGradientBoostingRegressor(random_state=seed, max_iter=200, learning_rate=0.06).fit(CFn[trm], y[trm])
        pred_c[vam] = m.predict(CFn[vam])
    results["baseline_classical_gbm"] = rmse(pred_c, y)
    pred_cf = np.zeros(n)
    Xcf = np.concatenate([CFn, X_flags], 1)
    for k in range(args.folds):
        trm = (df.fold != k).values; vam = ~trm
        m = HistGradientBoostingRegressor(random_state=seed, max_iter=200, learning_rate=0.06).fit(Xcf[trm], y[trm])
        pred_cf[vam] = m.predict(Xcf[vam])
    results["baseline_classical+flags_gbm"] = rmse(pred_cf, y)
    print("classical gbm", round(results["baseline_classical_gbm"], 3), "classical+flags", round(results["baseline_classical+flags_gbm"], 3), flush=True)

    # ---------- dataset / model ----------
    class DS(Dataset):
        def __init__(self, frame, train):
            self.paths = frame["path"].tolist(); self.y = frame["Pawpularity"].values.astype(np.float32) / 100.0
            self.f = frame[FLAGS].values.astype(np.float32); self.train = train
            self.aug = T.Compose([T.RandomResizedCrop(IMG, scale=(0.72, 1.0), ratio=(0.8, 1.25)), T.RandomHorizontalFlip(),
                                  T.ColorJitter(0.2, 0.2, 0.2, 0.03)])
            self.eva = T.Compose([T.Resize((IMG, IMG))])
            self.norm = T.Compose([T.ToTensor(), T.Normalize(MEAN, STD)])
        def __len__(self): return len(self.paths)
        def __getitem__(self, i):
            im = Image.open(self.paths[i]).convert("RGB")
            im = self.aug(im) if self.train else self.eva(im)
            return self.norm(im), self.y[i], torch.from_numpy(self.f[i])

    class Net(nn.Module):
        def __init__(self, bb):
            super().__init__()
            self.bb = timm.create_model(bb, pretrained=True, num_classes=0, global_pool="avg", drop_rate=0.2)
            d = self.bb.num_features
            self.score = nn.Linear(d, 1); self.flags = nn.Linear(d, len(FLAGS))
        def forward(self, x):
            z = self.bb(x)
            return torch.sigmoid(self.score(z)).squeeze(1) * 100.0, self.flags(z)

    @torch.no_grad()
    def predict(model, frame, tta=False, bs=32):
        model.eval(); dl = DataLoader(DS(frame, False), batch_size=bs, shuffle=False, num_workers=2)
        S, FL = [], []
        for x, _, _ in dl:
            x = x.to(dev)
            with torch.autocast("cuda", enabled=(dev == "cuda"), dtype=torch.float16):
                s, fl = model(x)
            if tta:
                with torch.autocast("cuda", enabled=(dev == "cuda"), dtype=torch.float16):
                    s2, fl2 = model(torch.flip(x, dims=[3]))
                s = (s.float() + s2.float()) / 2; fl = (fl.float() + fl2.float()) / 2
            S.append(s.float().cpu().numpy()); FL.append(torch.sigmoid(fl.float()).cpu().numpy())
        return np.concatenate(S), np.concatenate(FL)

    def train_one(frame_tr, frame_va, epochs, tag):
        torch.manual_seed(seed)
        model = Net(args.backbone).to(dev)
        dl = DataLoader(DS(frame_tr, True), batch_size=32, shuffle=True, num_workers=2, pin_memory=True, drop_last=len(frame_tr) > 40)
        opt = torch.optim.AdamW(model.parameters(), lr=3e-4, weight_decay=1e-5)
        sched = torch.optim.lr_scheduler.OneCycleLR(opt, max_lr=3e-4, total_steps=max(1, epochs * max(1, len(dl))), pct_start=0.1)
        scaler = torch.amp.GradScaler("cuda", enabled=(dev == "cuda"))
        best = {"rmse": 1e9, "state": None, "ep": 0}; hist = []
        for ep in range(epochs):
            model.train(); tot = 0.0
            for x, yy, ff in dl:
                x, yy, ff = x.to(dev), yy.to(dev), ff.to(dev)
                with torch.amp.autocast("cuda", enabled=(dev == "cuda"), dtype=torch.float16):
                    s, fl = model(x)
                    loss = F.binary_cross_entropy(s.float() / 100.0, yy) + 0.2 * F.binary_cross_entropy_with_logits(fl.float(), ff)
                opt.zero_grad(set_to_none=True); scaler.scale(loss).backward(); scaler.step(opt); scaler.update(); sched.step()
                tot += loss.item() * len(x)
            rec = {"ep": ep + 1, "loss": tot / max(len(frame_tr), 1)}
            if frame_va is not None and len(frame_va):
                sv, _ = predict(model, frame_va)
                rec["val_rmse"] = rmse(sv, frame_va["Pawpularity"].values)
                if rec["val_rmse"] < best["rmse"]:
                    best = {"rmse": rec["val_rmse"], "state": {k2: v.detach().cpu().clone() for k2, v in model.state_dict().items()}, "ep": ep + 1}
            hist.append(rec); print(tag, rec, f"{time.time()-T0:.0f}s", flush=True)
        if best["state"] is not None:
            model.load_state_dict(best["state"])
        return model, best, hist

    # ---------- CV ----------
    for k in range(args.folds):
        ftr = df[df.fold != k]; fva = df[df.fold == k].reset_index(drop=True)
        model, best, hist = train_one(ftr, fva, args.epochs, f"fold{k}")
        vi = (df.fold == k).values
        sv, fl = predict(model, fva)
        sv_t, _ = predict(model, fva, tta=True)
        oof[vi] = sv; oof_flags[vi] = fl
        fi = {"fold": k, "best_ep": best["ep"], "val_rmse": best["rmse"], "val_rmse_tta": rmse(sv_t, fva["Pawpularity"].values), "history": hist}
        fold_info.append(fi)
        torch.save(best["state"], os.path.join(args.out, f"fold{k}.pt"))
        del model
        if dev == "cuda": torch.cuda.empty_cache()
    from scipy.stats import spearmanr, pearsonr
    results["cnn_" + args.backbone] = rmse(oof, y)
    results["cnn_oof_pearson"] = float(pearsonr(oof, y)[0]); results["cnn_oof_spearman"] = float(spearmanr(oof, y)[0])
    print("CNN OOF RMSE", round(results["cnn_" + args.backbone], 3), "spearman", round(results["cnn_oof_spearman"], 3), flush=True)
    # calibration / errors / flag AUC
    q = pd.qcut(oof, 10, labels=False, duplicates="drop"); cal = []
    for d in sorted(set(q)):
        m = q == d
        cal.append({"decile": int(d), "mean_pred": float(oof[m].mean()), "mean_actual": float(y[m].mean()), "n": int(m.sum())})
    err = {"rmse_blur": rmse(oof[df.Blur == 1], y[df.Blur == 1]), "rmse_clear": rmse(oof[df.Blur == 0], y[df.Blur == 0]),
           "n_blur": int((df.Blur == 1).sum()), "rmse_score_ge80": rmse(oof[y >= 80], y[y >= 80]), "rmse_score_lt80": rmse(oof[y < 80], y[y < 80]),
           "rmse_focus0": rmse(oof[df.Focus == 0], y[df.Focus == 0]), "rmse_face0": rmse(oof[df.Face == 0], y[df.Face == 0])}
    flag_auc = {f: float(roc_auc_score(df[f].values, oof_flags[:, j])) for j, f in enumerate(FLAGS)}
    flag_prev = {f: float(df[f].mean()) for f in FLAGS}
    # observational association of each flag with the score (coach tips direction)
    flag_gap = {f: float(y[df[f] == 1].mean() - y[df[f] == 0].mean()) for f in FLAGS}
    print("flag AUC", {k2: round(v, 3) for k2, v in flag_auc.items()}, flush=True)
    print("flag gap", {k2: round(v, 2) for k2, v in flag_gap.items()}, flush=True)

    # ---------- final model + ONNX ----------
    final = None; ver = {}
    if not args.skip_final:
        ep_full = int(np.median([f["best_ep"] for f in fold_info]))
        final, _, _ = train_one(df, None, ep_full, "full")
        torch.save(final.state_dict(), os.path.join(args.out, "full.pt"))

        class Deploy(nn.Module):
            def __init__(self, m): super().__init__(); self.m = m
            def forward(self, x):
                s, fl = self.m(x); return s.unsqueeze(1), torch.sigmoid(fl)
        dm = Deploy(final).eval().cpu()
        fp32 = os.path.join(args.out, "appeal_fp32.onnx")
        torch.onnx.export(dm, torch.randn(1, 3, IMG, IMG), fp32, input_names=["image"], output_names=["appeal_score", "flag_probs"],
                          dynamic_axes={"image": {0: "batch"}, "appeal_score": {0: "batch"}, "flag_probs": {0: "batch"}}, opset_version=17, dynamo=False)
        import onnx, onnxruntime as ort
        onnx.checker.check_model(onnx.load(fp32))
        from onnxruntime.quantization import quantize_static, QuantFormat, QuantType, CalibrationDataReader
        sample = df.sample(min(200, len(df)), random_state=0)
        pre = T.Compose([T.Resize((IMG, IMG)), T.ToTensor(), T.Normalize(MEAN, STD)])

        class Reader(CalibrationDataReader):
            def __init__(self, paths):
                self.it = iter(paths)
            def get_next(self):
                p = next(self.it, None)
                if p is None: return None
                x = pre(Image.open(p).convert("RGB")).unsqueeze(0).numpy().astype(np.float32)
                return {"image": x}
        int8 = os.path.join(args.out, "appeal_int8.onnx")
        quantize_static(fp32, int8, Reader(sample["path"].tolist()), quant_format=QuantFormat.QDQ, per_channel=True,
                        weight_type=QuantType.QInt8, activation_type=QuantType.QInt8)
        print("fp32 MB", os.path.getsize(fp32) / 1e6, "int8 MB", os.path.getsize(int8) / 1e6, flush=True)
        # parity on fold-0 validation images
        val_paths = df[df.fold == 0]["path"].tolist(); val_y = df[df.fold == 0]["Pawpularity"].values.astype(np.float32)
        use = val_paths[: min(1000, len(val_paths))]
        Xs = np.concatenate([pre(Image.open(p).convert("RGB")).unsqueeze(0).numpy() for p in use]).astype(np.float32)
        s32 = ort.InferenceSession(fp32, providers=["CPUExecutionProvider"]); s8 = ort.InferenceSession(int8, providers=["CPUExecutionProvider"])
        with torch.no_grad(): tp, _ = Deploy(final)(torch.from_numpy(Xs))
        tp = tp.numpy().ravel()
        a32 = np.concatenate([s32.run(None, {"image": Xs[i:i + 8]})[0] for i in range(0, len(Xs), 8)]).ravel()
        a8 = np.concatenate([s8.run(None, {"image": Xs[i:i + 8]})[0] for i in range(0, len(Xs), 8)]).ravel()
        ver["fp32_vs_torch_max_abs"] = float(np.abs(a32 - tp).max()); ver["int8_vs_fp32_max_abs"] = float(np.abs(a8 - a32).max())
        ver["int8_vs_fp32_rmse_diff"] = float(rmse(a8, a32)); ver["fp32_rmse_on_sample"] = rmse(a32, val_y[:len(Xs)]); ver["int8_rmse_on_sample"] = rmse(a8, val_y[:len(Xs)])
        for nm, ss in [("fp32", s32), ("int8", s8)]:
            x1 = Xs[0:1]; ss.run(None, {"image": x1}); t = time.time()
            for _ in range(10): ss.run(None, {"image": x1})
            ver[f"{nm}_ms_per_image_cpu"] = (time.time() - t) / 10 * 1000
        print("verify", json.dumps(ver), flush=True)

    import matplotlib
    matplotlib.use("Agg"); import matplotlib.pyplot as plt
    fig, ax = plt.subplots(1, 3, figsize=(18, 4.6))
    ax[0].hist(y, bins=50, color="#0f766e"); ax[0].set_title("Pawpularity score distribution (9,912 photos)"); ax[0].set_xlabel("score")
    ax[0].axvline(y.mean(), color="k", ls="--", lw=1); ax[0].text(y.mean() + 1, ax[0].get_ylim()[1] * .9, f"mean {y.mean():.1f}", fontsize=9)
    ax[1].plot([0, 100], [0, 100], "k--", lw=1)
    ax[1].scatter([c["mean_pred"] for c in cal], [c["mean_actual"] for c in cal], color="#e11d48"); ax[1].set_xlabel("Predicted"); ax[1].set_ylabel("Actual mean")
    ax[1].set_title("Calibration by predicted decile (OOF)")
    ks = ["baseline_mean", "baseline_flags_ridge", "baseline_classical_gbm", "baseline_classical+flags_gbm", "cnn_" + args.backbone]
    vs = [results[k] for k in ks]
    ax[2].barh(ks, vs, color=["#94a3b8"] * 4 + ["#0f766e"]); ax[2].set_xlim(min(vs) * 0.7, max(vs) + 1)
    for i, v in enumerate(vs): ax[2].text(v + 0.2, i, f"{v:.2f}", va="center", fontsize=9)
    ax[2].set_title("RMSE (5-fold OOF, lower is better)"); ax[2].invert_yaxis()
    plt.tight_layout(); plt.savefig(os.path.join(args.out, "appeal_plots.png"), dpi=120); plt.close()

    json.dump({"results": results, "folds": fold_info, "calibration": cal, "errors": err, "flag_auc": flag_auc,
               "flag_prevalence": flag_prev, "flag_score_gap": flag_gap, "verification": ver, "n": n,
               "epochs": args.epochs, "backbone": args.backbone, "runtime_s": time.time() - T0,
               "oof_rmse": rmse(oof, y), "oof": oof.tolist(), "y": y.tolist(), "blur": df["Blur"].tolist(),
               "fold": df.fold.tolist(), "flag_oof": oof_flags.tolist()},
              open(os.path.join(args.out, "appeal_metrics.json"), "w"), default=float, indent=1)
    print("DONE", round(time.time() - T0), "s", flush=True)


if __name__ == "__main__":
    main()
