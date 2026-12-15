/**
 * 改良版6：マイランキング。2杯を見比べて「どっちがまた飲みたい？」に答えるだけで、好きな順の並びができる。
 * 並びは記録の id の配列（いちばん好きが先頭）。端末に保存し、書き出しにも含める
 */
const KEY = "mame-memo:rank";

export function loadRank(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function saveRank(ids: string[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify([...new Set(ids)]));
  } catch {}
}

/** 読み込んだ並びを足す（今の並びにない id だけ、後ろに） */
export function mergeRank(ids: unknown) {
  if (!Array.isArray(ids)) return;
  const mine = loadRank();
  saveRank([...mine, ...ids.filter((x): x is string => typeof x === "string" && !mine.includes(x))]);
}

/**
 * 2分探索で入れる場所を決める。lo〜hi のあいだで、次に比べる相手の位置を返す。
 * 「新しい杯のほうが好き」なら hi = mid、「前の杯のほうが好き」なら lo = mid + 1
 */
export type Insert = { id: string; lo: number; hi: number };

export function midOf(s: Insert) {
  return Math.floor((s.lo + s.hi) / 2);
}

/** 並びの位置から 10点満点の目安（1位が10.0、最下位が 5.0 くらい） */
export function scoreAt(i: number, n: number) {
  if (n <= 1) return 10;
  return Math.round((10 - (5 * i) / (n - 1)) * 10) / 10;
}
