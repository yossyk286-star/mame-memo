import { BAG_SIZES } from "./bottleLife";
import type { Bag, Process, Roast, Spec } from "./types";

/** 「2026.11.05」「2026年11月5日」「26/11/05」を YYYY-MM-DD に。日付として読めなければ null */
export function readDate(s: string): string | null {
  const m = s.normalize("NFKC").match(/(\d{4}|\d{2})\s*[./年-]\s*(\d{1,2})\s*[./月-]\s*(\d{1,2})/);
  if (!m) return null;
  const y = m[1].length === 2 ? 2000 + Number(m[1]) : Number(m[1]);
  const d = new Date(y, Number(m[2]) - 1, Number(m[3]));
  if (d.getMonth() !== Number(m[2]) - 1 || d.getDate() !== Number(m[3])) return null;
  return `${y}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`;
}

function readRoast(s: string): Roast | null {
  if (/浅|ライト|シナモン|light|cinnamon/i.test(s)) return "浅煎り";
  if (/深|フル|フレンチ|イタリアン|dark|full|french|italian/i.test(s)) return "深煎り";
  if (/中|ミディアム|ハイ|シティ|medium|high|city/i.test(s)) return "中煎り";
  return null;
}

function readProcess(s: string): Process | null {
  if (/anaerobic|アナエロ|嫌気/i.test(s)) return "Anaerobic";
  if (/honey|ハニー/i.test(s)) return "Honey";
  if (/washed|ウォッシュ|ウオッシュ|水洗/i.test(s) && !/非水洗/.test(s)) return "Washed";
  if (/natural|ナチュラル|非水洗/i.test(s)) return "Natural";
  return null;
}

function readSize(s: string): number | null {
  const m = s.normalize("NFKC").match(/(\d+(?:\.\d+)?)\s*(kg|g|グラム)/i);
  if (!m) return null;
  const g = Math.round(Number(m[1]) * (m[2].toLowerCase() === "kg" ? 1000 : 1));
  return g >= 10 && g <= 5000 ? g : null;
}

/** 袋から読んだ項目を、家の豆の欄に入れる形にする。欄のない項目（標高など）は説明にまとめる */
export function specsToBag(specs: Spec[], today: string): Partial<Bag> {
  const get = (...labels: string[]) => specs.find((s) => labels.includes(s.label))?.value.trim() ?? "";
  const roastedAt = readDate(get("焙煎日"));
  const used = ["焙煎日", "焙煎度", "精製", "内容量", "産地", "農園", "品種", "お店", "地域"];
  const place = [get("農園"), get("品種")].filter(Boolean).join(" / ");
  // 産地（国）が書いていなければ地域を産地に、書いてあれば地域は農園の欄の代わりにする
  const origin = get("産地") || get("地域");
  return {
    origin,
    farm: place || (get("産地") ? get("地域") : ""),
    roast: readRoast(get("焙煎度")),
    process: readProcess(get("精製")),
    shop: get("お店"),
    size: readSize(get("内容量")),
    // 読み違えて先の日付になったときは入れない
    openedAt: roastedAt && roastedAt <= today ? roastedAt : null,
    note: specs
      .filter((s) => !used.includes(s.label))
      .map((s) => `${s.label}：${s.value}`)
      .join("、"),
  };
}

/** 選べる量。よくある量にないものは足して見せる */
export function sizeChoices(size: number | null | undefined) {
  return size && !BAG_SIZES.includes(size) ? [...BAG_SIZES, size].sort((a, b) => a - b) : BAG_SIZES;
}
