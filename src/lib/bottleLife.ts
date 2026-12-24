import type { Bag, Roast, TastingRecord } from "./types";

/** 豆の袋のよくある量（g）。登録のときに選ばなかったら 200g */
export const BAG_SIZES = [100, 150, 200, 250, 500];

export function sizeOf(b: Bag) {
  return b.size ?? 200;
}

/** 残りの割合（0〜1）と、あと何杯か（45）。pour は設定の「1回に使う豆の量」 */
export function remaining(b: Bag, mine: TastingRecord[], pour: number) {
  const size = sizeOf(b);
  // 自分で残りを決めていたら、そこから後の記録の分だけ減らす
  const start = b.leftSet ? size * b.leftSet.ratio : size;
  // 新しい順に並んでいるので、前から「決めたあとに増えた数」だけ数える。豆の量を書いた記録はその量で減らす
  const since = b.leftSet ? mine.slice(0, Math.max(0, mine.length - b.leftSet.count)) : mine;
  const used = since.reduce((g, r) => g + (r.recipe?.dose ?? pour), 0);
  const left = Math.max(0, start - used);
  return { ratio: left / size, cups: Math.floor(left / pour) };
}

/** 焙煎した日。入れていなければ買った日（46） */
export function roastedOf(b: Bag) {
  return b.openedAt ?? b.boughtAt;
}

/** 飲み頃の目安（焙煎から何日目〜何日目）。店や豆で違うので、袋ごとに変えられる */
const USUAL_DRINK: Record<Roast, { from: number; to: number }> = {
  浅煎り: { from: 7, to: 30 },
  中煎り: { from: 5, to: 30 },
  深煎り: { from: 3, to: 30 },
  不明: { from: 5, to: 30 },
};

export function drinkWindow(b: Bag) {
  return b.drink ?? USUAL_DRINK[b.roast ?? "不明"];
}

/** 焙煎からの日数。冷凍していた間は数えない */
export function agedDays(b: Bag) {
  const frozen = (b.frozenDays ?? 0) + (b.frozenAt ? Math.max(0, daysSinceDate(b.frozenAt)) : 0);
  return Math.max(0, daysSinceDate(roastedOf(b)) - frozen);
}

export type DrinkPhase = "wait" | "now" | "soon";

/** いまの飲み頃。焙煎日がわからないときは、早すぎるかどうかは言えないので「待つ」は出さない */
export function drinkPhase(b: Bag): DrinkPhase {
  const { from, to } = drinkWindow(b);
  const days = agedDays(b);
  if (days >= to) return "soon";
  return days < from && b.openedAt ? "wait" : "now";
}

/** 冷凍する／冷凍から出す */
export function toggleFrozen(b: Bag, today: string): Bag {
  if (!b.frozenAt) return { ...b, frozenAt: today };
  return { ...b, frozenAt: null, frozenDays: (b.frozenDays ?? 0) + Math.max(0, daysSinceDate(b.frozenAt)) };
}

/** 1杯あたりの豆代（円）。値段と量の両方を入れた袋だけ */
export function costPerCup(b: Bag, dose: number) {
  return b.price && b.size ? Math.round((b.price / b.size) * dose) : null;
}

export function daysSinceDate(date: string, now = new Date()) {
  const [y, m, d] = date.split("-").map(Number);
  const t = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime() - new Date(y, m - 1, d).getTime();
  return Math.round(t / 86_400_000);
}
