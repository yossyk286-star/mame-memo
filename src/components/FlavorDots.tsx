"use client";

import { notesIn } from "@/components/AnswerCheck";
import { groupOf } from "@/lib/flavorWheel";
import { tr, trv } from "@/lib/i18n";

/** 改良版9：メニューの説明に出てくる味の言葉を、フレーバーホイールの仲間の色で並べる（ひと目で味の方向がわかるように） */
export default function FlavorDots({ text }: { text: string }) {
  const words = notesIn(text);
  if (words.length === 0) return null;
  return (
    <div className="flavor-dots" aria-label={tr("味の仲間")}>
      {words.map((w) => {
        const g = groupOf(w);
        return (
          <span key={w} className="flavor-dot" style={{ ["--g" as string]: g?.color ?? "var(--muted)" }}>
            <i aria-hidden="true" />
            {trv(w)}
          </span>
        );
      })}
    </div>
  );
}
