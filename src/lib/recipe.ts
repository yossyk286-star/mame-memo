import type { Grind, Recipe, TastingRecord } from "./types";
import { tr } from "./i18n";

export const GRINDS: Grind[] = ["細挽き", "中細挽き", "中挽き", "粗挽き"];

export function emptyRecipe(): Recipe {
  return { dose: null, water: null, tempC: null, grind: null, time: "" };
}

export function hasRecipe(r: Recipe | undefined): r is Recipe {
  return !!r && (r.dose != null || r.water != null || r.tempC != null || r.grind != null || r.mill != null || !!r.time.trim());
}

/** 「豆15g・お湯240ml（1:16）・92℃・中細挽き・2:30」 */
export function recipeText(r: Recipe) {
  return [
    r.dose != null && tr("豆{0}g", r.dose),
    r.water != null && tr("お湯{0}ml{1}", r.water, r.dose ? tr("（1:{0}）", Math.round(r.water / r.dose)) : ""),
    r.tempC != null && `${r.tempC}℃`,
    r.grind && tr(r.grind),
    r.mill != null && tr("目盛り{0}", r.mill),
    r.time.trim(),
  ]
    .filter(Boolean)
    .join(tr("・"));
}

/** レシピ付きの記録のうち、いちばん評価が高いもの（同じなら新しいほう） */
export function bestRecipe(records: TastingRecord[]) {
  return records.filter((r) => hasRecipe(r.recipe)).sort((a, b) => b.overall - a.overall || b.createdAt - a.createdAt)[0];
}

/** レシピが何杯分か。設定の「1回に使う豆の量」で割って決める（45g で 1回15g なら3杯分） */
function cupsIn(r: Recipe | undefined, pour: number) {
  return r?.dose ? Math.max(1, Math.round(r.dose / pour)) : 1;
}

/** 何杯分かの豆とお湯。元のレシピがなければ、設定の豆の量と 1:16 で出す */
export function forCups(r: Recipe | undefined, cups: number, pour: number) {
  const dose = r?.dose || pour;
  const water = r?.water || dose * 16;
  const k = cups / cupsIn(r, pour);
  return { dose: Math.round(dose * k * 10) / 10, water: Math.round((water * k) / 5) * 5 };
}

/** 「2:30」「2分30秒」「150秒」を秒にする。読めなければ null */
export function parseTime(s: string): number | null {
  const t = s.normalize("NFKC").trim();
  const m = t.match(/^(\d{1,2})\s*(?::|分)\s*(\d{1,2})?\s*秒?$/) ?? null;
  if (m) return Number(m[1]) * 60 + Number(m[2] ?? 0) || null;
  const sec = t.match(/^(\d{2,3})\s*秒?$/);
  return sec ? Number(sec[1]) : null;
}

export function clock(sec: number) {
  return `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, "0")}`;
}

/** 淹れるときの合図。at 秒になったら ml まで注ぐ。ml が null は「できあがり」 */
export type PourStep = { at: number; ml: number | null };

/** ドリップの注ぎ方。最初に豆の2倍のお湯で蒸らし、残りを3回に分ける。時間はできあがりの時間に合わせて伸び縮みする */
export function pourSteps(dose: number, water: number, total: number): PourStep[] {
  const five = (n: number) => Math.round(n / 5) * 5;
  const bloom = five(Math.min(dose * 2, water * 0.3));
  const rest = water - bloom;
  return [
    { at: 0, ml: bloom },
    { at: five(total * 0.2), ml: five(bloom + rest / 3) },
    { at: five(total * 0.467), ml: five(bloom + (rest * 2) / 3) },
    { at: five(total * 0.7), ml: water },
    { at: total, ml: null },
  ];
}

/** 「次はここだけ変える」。感じたことごとに、変えるのは1つだけ */
export type Fix = "sour" | "bitter" | "weak" | "strong";
export const FIXES: { key: Fix; label: string }[] = [
  { key: "sour", label: "すっぱい" },
  { key: "bitter", label: "苦い" },
  { key: "weak", label: "うすい" },
  { key: "strong", label: "濃い" },
];

export function isFix(s: string | null): s is Fix {
  return FIXES.some((f) => f.key === s);
}

/** 変えることの一言と、変えたあとのレシピ */
export function applyFix(r: Recipe, fix: Fix): { tip: string; recipe: Recipe } {
  // すっぱい・苦いは挽き目。もう細かく（粗く）できないときはお湯の温度で変える
  if (fix === "sour") {
    if (r.grind === "細挽き") {
      const t = Math.min(100, (r.tempC ?? 90) + 2);
      return { tip: tr("お湯を{0}℃にする", t), recipe: { ...r, tempC: t } };
    }
    return { tip: tr("少し細かく挽く"), recipe: r };
  }
  if (fix === "bitter") {
    if (r.grind === "粗挽き") {
      const t = Math.max(70, (r.tempC ?? 90) - 2);
      return { tip: tr("お湯を{0}℃にする", t), recipe: { ...r, tempC: t } };
    }
    return { tip: tr("少し粗く挽く"), recipe: r };
  }
  if (fix === "weak") {
    if (r.dose == null) return { tip: tr("豆を少し増やす"), recipe: r };
    const dose = r.dose + Math.max(1, Math.round(r.dose * 0.07));
    return { tip: tr("豆を{0}gにする", dose), recipe: { ...r, dose } };
  }
  if (r.water == null) return { tip: tr("お湯を少し増やす"), recipe: r };
  const water = r.water + Math.max(10, Math.round((r.water * 0.08) / 10) * 10);
  return { tip: tr("お湯を{0}mlにする", water), recipe: { ...r, water } };
}

/** レシピを画面から画面へ渡す（/brew と /new の ?d=豆&w=お湯&c=温度&g=挽き目&k=目盛り&t=時間） */
export function recipeQuery(r: Recipe) {
  const q = new URLSearchParams();
  if (r.dose != null) q.set("d", String(r.dose));
  if (r.water != null) q.set("w", String(r.water));
  if (r.tempC != null) q.set("c", String(r.tempC));
  if (r.grind) q.set("g", r.grind);
  if (r.mill != null) q.set("k", String(r.mill));
  if (r.time.trim()) q.set("t", r.time.trim());
  return q.toString();
}

export function recipeFromQuery(q: URLSearchParams): Recipe | null {
  const num = (k: string) => {
    const n = Number(q.get(k));
    return q.get(k) && Number.isFinite(n) && n > 0 ? n : null;
  };
  const g = q.get("g");
  const r: Recipe = { dose: num("d"), water: num("w"), tempC: num("c"), grind: GRINDS.find((x) => x === g) ?? null, mill: num("k"), time: q.get("t") ?? "" };
  return hasRecipe(r) ? r : null;
}
