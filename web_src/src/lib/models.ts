import type { LgbmModel } from "../ml/trees";
import { loadAppeal, appealStatus } from "../ml/appeal";

const cache = new Map<string, Promise<any>>();
export function loadJson<T>(url: string): Promise<T> {
  if (!cache.has(url)) {
    cache.set(url, fetch(url).then((r) => { if (!r.ok) throw new Error(url + " " + r.status); return r.json(); }));
  }
  return cache.get(url)!;
}
export const loadUrgencyModel = () => loadJson<LgbmModel>("./models/urgency_model.json");
export const loadBotModel = () => loadJson<LgbmModel>("./models/botfilter.json");
export const loadEconomics = () => loadJson<any>("./data/economics.json");
export const loadBotMetrics = () => loadJson<any>("./data/botfilter_metrics.json");
export const loadUrgencyMetrics = () => loadJson<any>("./data/urgency_metrics.json");

export async function ensureAppeal(): Promise<boolean> {
  if (appealStatus().ready) return true;
  return loadAppeal("./models/appeal_int8.onnx");
}

export function imgEl(src: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error("image load failed: " + src)); i.src = src; });
}
