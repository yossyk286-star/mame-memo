"use client";

import { useEffect, useState } from "react";
import { sendAI } from "@/lib/askServer";
import { loadPasscode } from "@/lib/passcode";
import { tr, trv } from "@/lib/i18n";
import type { FlavorWords as Answer } from "@/lib/schemas";

type Levels = Partial<Record<"acidity" | "bitterness" | "sweetness" | "body", number>>;

const LEVEL_NAMES: [keyof Levels, string][] = [
  ["acidity", "酸味"],
  ["bitterness", "苦味"],
  ["sweetness", "甘さ"],
  ["body", "コク"],
];

/**
 * 改良版2：飲んで感じたことを自由に書くと、AI が味の言葉に直す。
 * 出た言葉は押すと「感じた味」に入る。味の強さも読み取れたら、まとめて入れられる
 */
export default function FlavorWords({
  value,
  onChange,
  onLevels,
  bean,
  seed,
}: {
  value: string[];
  onChange: (v: string[]) => void;
  onLevels: (l: Levels) => void;
  /** 豆の名前（わかれば AI に添える） */
  bean?: string;
  /** はじめに入れておく文（メモ欄に書いたことなど） */
  seed?: string;
}) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [passcode, setPasscode] = useState("");
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [levelsDone, setLevelsDone] = useState(false);

  useEffect(() => {
    const p = loadPasscode();
    setPasscode(p);
    setSaved(!!p);
  }, []);

  async function run() {
    const t = text.trim();
    if (!t) return;
    if (!passcode) return setError("合言葉を入れてください");
    if (!navigator.onLine) return setError("オフラインのため使えません");
    setBusy(true);
    setError("");
    try {
      const res = await sendAI({ describe: t, bean: bean ?? "" }, passcode);
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) setSaved(false);
      if (!res.ok) throw new Error(data.error ?? "うまく言葉にできませんでした");
      setAnswer(data as Answer);
      setLevelsDone(false);
      setSaved(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "うまく言葉にできませんでした");
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <button
        type="button"
        className="wheel-open"
        onClick={() => {
          setOpen(true);
          if (!text && seed) setText(seed);
        }}
      >
        {/* Lucide の pen-line（ISC） */}
        <svg
          className="words-spark"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M12 20h9" />
          <path d="M16.376 3.622a1 1 0 0 1 3.002 3.002L7.368 18.635a2 2 0 0 1-.855.506l-2.872.838a.5.5 0 0 1-.62-.62l.838-2.872a2 2 0 0 1 .506-.854z" />
        </svg>
        {tr("感じたことを言葉にする（AI）")}
      </button>
    );
  }

  const levels: Levels = {};
  for (const [k] of LEVEL_NAMES) {
    const v = answer?.[k];
    if (typeof v === "number" && v >= 1 && v <= 5) levels[k] = v;
  }
  const levelText = LEVEL_NAMES.filter(([k]) => levels[k])
    .map(([k, name]) => `${tr(name)} ${levels[k]}`)
    .join("・");

  return (
    <div className={`words-box${busy ? " ai-glow" : ""}`}>
      <label className="label" htmlFor="f-words">
        {tr("飲んで感じたことを、自由に書いてください")}
      </label>
      <textarea
        id="f-words"
        className="input"
        rows={3}
        maxLength={300}
        placeholder={tr("例：すっぱいけどジュースみたいで、後味が紅茶っぽい")}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      {!saved && (
        <input
          className="input"
          aria-label={tr("合言葉")}
          placeholder={tr("合言葉")}
          autoComplete="off"
          autoCapitalize="off"
          value={passcode}
          onChange={(e) => setPasscode(e.target.value)}
        />
      )}
      <div className="row" style={{ flexWrap: "nowrap" }}>
        <button type="button" className="btn-secondary" disabled={busy || !text.trim()} onClick={run}>
          {busy ? tr("考え中…") : answer ? tr("もう一度") : tr("言葉にする")}
        </button>
        <button type="button" className="btn-secondary btn-plain" onClick={() => setOpen(false)}>
          {tr("閉じる")}
        </button>
      </div>
      {error && (
        <p className="error" role="alert">
          {trv(error)}
        </p>
      )}
      {answer && (
        <div className="words-result" aria-live="polite">
          <p className="muted" style={{ margin: 0, fontSize: 14 }}>
            {tr("押すと「感じた味」に入ります")}
          </p>
          {answer.words.map((w) => {
            const on = value.includes(w.word);
            return (
              <button
                type="button"
                key={w.word}
                className="words-item"
                aria-pressed={on}
                onClick={() => onChange(on ? value.filter((x) => x !== w.word) : [...value, w.word])}
              >
                <span className="words-word">{trv(w.word)}</span>
                <span className="words-why">{trv(w.why)}</span>
              </button>
            );
          })}
          {levelText && (
            <button
              type="button"
              className="btn-secondary"
              disabled={levelsDone}
              onClick={() => {
                onLevels(levels);
                setLevelsDone(true);
              }}
            >
              {levelsDone ? tr("味の強さを入れました") : tr("味の強さも入れる（{0}）", levelText)}
            </button>
          )}
          {answer.tip && <p className="words-tip">{trv(answer.tip)}</p>}
        </div>
      )}
    </div>
  );
}
