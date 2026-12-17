import * as ort from "onnxruntime-web";

ort.env.wasm.numThreads = 1;
ort.env.wasm.wasmPaths = new URL("ort/", document.baseURI).href;

let session: ort.InferenceSession | null = null;
let loadErr: string | null = null;
const MEAN = [0.485, 0.456, 0.406], STD = [0.229, 0.224, 0.225];
export const FLAGS = ["Focus", "Eyes", "Face", "Near", "Action", "Accessory", "Group", "Collage", "Human", "Occlusion", "Info", "Blur"];

export function appealStatus() { return { ready: !!session, error: loadErr }; }

export async function loadAppeal(url = "./models/appeal_fp32.onnx"): Promise<boolean> {
  if (session) return true;
  try {
    session = await ort.InferenceSession.create(url, { executionProviders: ["wasm"] });
    loadErr = null;
    return true;
  } catch (e) {
    loadErr = String(e);
    return false;
  }
}

export interface AppealResult { score: number; flags: number[]; ms: number; }
export async function scoreAppeal(src: CanvasImageSource): Promise<AppealResult> {
  if (!session) throw new Error("Appeal model not loaded");
  const t0 = performance.now();
  const c = document.createElement("canvas"); c.width = 224; c.height = 224;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
  ctx.drawImage(src, 0, 0, 224, 224);
  const d = ctx.getImageData(0, 0, 224, 224).data;
  const data = new Float32Array(3 * 224 * 224);
  const n = 224 * 224;
  for (let i = 0; i < n; i++) {
    const r = d[i * 4] / 255, g = d[i * 4 + 1] / 255, b = d[i * 4 + 2] / 255;
    data[i] = (r - MEAN[0]) / STD[0];
    data[n + i] = (g - MEAN[1]) / STD[1];
    data[2 * n + i] = (b - MEAN[2]) / STD[2];
  }
  const feeds = { image: new ort.Tensor("float32", data, [1, 3, 224, 224]) };
  const out = await session.run(feeds);
  const score = Number(out.appeal_score.data[0]);
  const flags = Array.from(out.flag_probs.data as Float32Array);
  return { score, flags, ms: performance.now() - t0 };
}

/** Photo coach: turn predicted composition-flag probabilities into actionable tips. */
export interface Tip { title: string; body: string; priority: number; }
export function photoTips(flags: number[], score: number): Tip[] {
  const tips: Tip[] = [];
  const f = (i: number) => flags[i] ?? 0;
  if (f(11) > 0.45) tips.push({ title: "Retake a sharper photo", body: "Motion blur hurts first impressions. Hold steady, tap to focus, and take the photo in daylight.", priority: f(11) });
  if (f(0) < 0.4) tips.push({ title: "Put your pet in focus", body: "Make sure the whole face is sharp and centred; busy backgrounds pull attention away.", priority: 0.8 - f(0) });
  if (f(2) < 0.5 || f(1) < 0.5) tips.push({ title: "Show the face and eyes", body: "Photos where the pet's face and eyes are visible get noticed more. Get down to eye level.", priority: 0.9 - Math.min(f(1), f(2)) });
  if (f(3) < 0.45) tips.push({ title: "Get closer", body: "A close, fill-the-frame shot usually works better than a wide shot of the pet in a room.", priority: 0.7 - f(3) });
  if (f(6) > 0.5) tips.push({ title: "Pick a solo hero photo", body: "Group shots make it hard for adopters to picture a single pet. Use one clear solo photo as the cover.", priority: f(6) - 0.4 });
  if (f(4) < 0.25) tips.push({ title: "Capture a playful moment", body: "Action shots (playing, mid-yawn, running) add personality and make the pet feel alive.", priority: 0.5 - f(4) });
  if (f(8) > 0.4) tips.push({ title: "Remove distracting people", body: "Human faces and hands in frame can distract from the pet.", priority: f(8) - 0.3 });
  if (score < 60 && tips.length < 2) tips.push({ title: "Try a bright, simple background", body: "Clean, uncluttered backgrounds keep the focus on your pet.", priority: 0.3 });
  return tips.sort((a, b) => b.priority - a.priority).slice(0, 4);
}
