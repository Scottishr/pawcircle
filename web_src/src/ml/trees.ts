// LightGBM (multiclass / binary) tree interpreter for exported JSON models.
export type TreeNode = number | [number, number, TreeNode, TreeNode];

export interface LgbmModel {
  format: string;
  features: string[];
  trees: TreeNode[];
  num_class?: number;
  wait_midpoints_days?: number[];
  note?: string;
}

export function rawScores(model: LgbmModel, x: number[]): number[] {
  const nc = model.num_class ?? 1;
  const acc = new Array(nc).fill(0);
  for (let j = 0; j < model.trees.length; j++) {
    const t = model.trees[j];
    let node: TreeNode = t;
    while (typeof node !== "number") {
      const [f, thr, L, R] = node;
      const v = Number.isFinite(x[f]) ? x[f] : -999;
      node = v <= thr ? L : R;
    }
    acc[j % nc] += node as number;
  }
  return acc;
}

export function softmax(s: number[]): number[] {
  const m = Math.max(...s);
  const e = s.map((v) => Math.exp(v - m));
  const z = e.reduce((a, b) => a + b, 0);
  return e.map((v) => v / z);
}

export function sigmoid(z: number): number {
  return 1 / (1 + Math.exp(-z));
}

export function predictMulticlass(model: LgbmModel, x: number[]): number[] {
  return softmax(rawScores(model, x));
}

export function predictBinary(model: LgbmModel, x: number[]): number {
  return sigmoid(rawScores(model, x)[0]);
}
