"use client";

import { WHEEL } from "@/lib/flavorWheel";
import { tr, trv } from "@/lib/i18n";
import type { TastingRecord } from "@/lib/types";

const AXES: ["acidity" | "bitterness" | "sweetness" | "body", string][] = [
  ["acidity", "酸味"],
  ["bitterness", "苦味"],
  ["sweetness", "甘さ"],
  ["body", "コク"],
];

const ALL_NOTES = WHEEL.flatMap((g) => g.notes.map((n) => n.name));

/** お店の説明に出てくる味の言葉（ホイールの言葉を探す。長い言葉から先に見て、柑橘の中の「橘」などの重なりを避ける） */
export function notesIn(text: string) {
  let rest = text;
  const found: string[] = [];
  for (const n of [...ALL_NOTES].sort((a, b) => b.length - a.length)) {
    if (rest.includes(n)) {
      found.push(n);
      rest = rest.split(n).join("　");
    }
  }
  // 説明に出てくる順に
  return found.sort((a, b) => text.indexOf(a) - text.indexOf(b));
}

/**
 * 改良版3：答え合わせ。メニューを読んだときの味の予想・お店の説明と、自分が感じたことを並べる。
 * 予想とのずれから「自分の舌のくせ」に気づけるように
 */
export default function AnswerCheck({ r }: { r: TastingRecord }) {
  const pairs = r.predicted ? AXES.map(([k, label]) => [label, r.predicted![k], r[k] ?? null] as const).filter(([, , mine]) => mine != null) : [];
  const menuWords = notesIn(r.menuNote ?? "");
  const hit = menuWords.filter((w) => r.flavors.includes(w));
  if (pairs.length === 0 && (menuWords.length === 0 || r.flavors.length === 0)) return null;

  // いちばんずれた軸をひとことで
  const big = [...pairs].sort((a, b) => Math.abs(b[2]! - b[1]) - Math.abs(a[2]! - a[1]))[0];
  const diff = big ? big[2]! - big[1] : 0;
  const summary = !big
    ? ""
    : Math.abs(diff) < 1
      ? tr("予想どおりの味でした。メニューから味を思い描く力がついています")
      : diff > 0
        ? tr("予想より{0}を強く感じました。{0}に気づきやすい舌かもしれません", big[0])
        : tr("予想より{0}を弱く感じました。ほかの味に目が向いていたのかもしれません", big[0]);

  return (
    <>
      <h2 className="section-title" data-en="CHECK">
        {tr("答え合わせ")}
      </h2>
      <div className="card check-card">
        {pairs.length > 0 && (
          <>
            <div className="check-legend" aria-hidden="true">
              <span>
                <i className="check-dot check-pred" /> {tr("メニューからの予想")}
              </span>
              <span>
                <i className="check-dot check-mine" /> {tr("あなた")}
              </span>
            </div>
            {pairs.map(([label, pred, mine]) => (
              <div key={label} className="check-row" aria-label={tr("{0} 予想{1}・あなた{2}", label, pred, mine)}>
                <span className="check-label">{trv(label)}</span>
                <span className="check-track">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <i key={n} className={`${n === pred ? "is-pred" : ""} ${n === mine ? "is-mine" : ""}`} />
                  ))}
                </span>
              </div>
            ))}
            {summary && <p className="check-summary">{summary}</p>}
          </>
        )}
        {menuWords.length > 0 && r.flavors.length > 0 && (
          <div className="check-words">
            <p className="muted" style={{ margin: 0, fontSize: 14 }}>
              {tr("お店の説明にあった味")}
            </p>
            <div className="tags">
              {menuWords.map((w) => (
                <span key={w} className={hit.includes(w) ? "tag tag-plain check-hit" : "tag tag-plain check-miss"}>
                  {hit.includes(w) ? "✓ " : ""}
                  {trv(w)}
                </span>
              ))}
            </div>
            <p className="check-summary">
              {hit.length === menuWords.length
                ? tr("説明の味を全部感じとれました")
                : hit.length > 0
                  ? tr("{0}つのうち{1}つ感じとれました", menuWords.length, hit.length)
                  : tr("説明とは違う味を感じたようです。自分の感じ方も大事な記録です")}
            </p>
          </div>
        )}
      </div>
    </>
  );
}
