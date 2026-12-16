import { useEffect, useState } from "react";

/**
 * 改良版：読み込み中の見せ方を、待った時間で変える。
 * 1秒未満は何も出さない（ちらつかないように）。1〜10秒は中身の形をした灰色の仮表示。10秒を超えたら進み具合のバー
 */
export type LoadPhase = "wait" | "shape" | "bar";

export function useLoadPhase() {
  const [ms, setMs] = useState(0);
  useEffect(() => {
    const t0 = Date.now();
    const id = setInterval(() => setMs(Date.now() - t0), 250);
    return () => clearInterval(id);
  }, []);
  const phase: LoadPhase = ms < 1000 ? "wait" : ms < 10000 ? "shape" : "bar";
  // 終わりの時間はわからないので、だんだん 95% に近づける（10秒で 0、そこから半分ずつ）
  const progress = ms < 10000 ? 0 : 0.95 * (1 - Math.pow(0.5, (ms - 10000) / 8000)) + 0.05;
  return { phase, progress };
}
