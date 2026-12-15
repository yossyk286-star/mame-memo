"use client";

import { useEffect, useMemo, useState } from "react";
import BackLink from "@/components/BackLink";
import FlavorWheel from "@/components/FlavorWheel";
import { listRecords } from "@/lib/db";
import { WHEEL } from "@/lib/flavorWheel";
import { tr } from "@/lib/i18n";
import type { TastingRecord } from "@/lib/types";

/** 味の地図：フレーバーホイールを眺めて言葉を覚える。自分がよく感じた仲間ほど濃く出る */
export default function WheelPage() {
  const [records, setRecords] = useState<TastingRecord[] | null>(null);
  useEffect(() => {
    listRecords().then(setRecords, () => setRecords([]));
  }, []);
  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const r of records ?? []) for (const f of r.flavors) m.set(f, (m.get(f) ?? 0) + 1);
    return m;
  }, [records]);
  // よく感じる仲間と、まだ出会っていない仲間
  const insight = useMemo(() => {
    const per = WHEEL.map((g) => ({ g, n: g.notes.reduce((s, x) => s + (counts.get(x.name) ?? 0), 0) }));
    const top = per
      .filter((x) => x.n > 0)
      .sort((a, b) => b.n - a.n)
      .slice(0, 2);
    const yet = per.filter((x) => x.n === 0).map((x) => x.g);
    return { top, next: yet[0] };
  }, [counts]);

  return (
    <>
      <header className="sub-header">
        <BackLink fallback="/taste" />
        <h1>{tr("フレーバーホイール")}</h1>
      </header>
      <main className="content" style={{ paddingBottom: 96 }}>
        <p className="muted" style={{ fontSize: 13, margin: "0 0 8px" }}>
          {records && records.length > 0
            ? tr("記録で選んだ味が多い仲間ほど濃く出ます。仲間を押すと言葉と、よく出る豆が分かります")
            : tr("味の言葉を9つの仲間に分けた地図です。仲間を押すと言葉と、よく出る豆が分かります")}
        </p>
        {insight.top.length > 0 && (
          <div className="card wheel-insight">
            <p>
              {tr("よく感じる味：")}
              <strong>{insight.top.map((x) => tr(x.g.name)).join(tr("・"))}</strong>
            </p>
            {insight.next && <p className="muted">{tr("まだ出会っていない「{0}」の味は、{1}で見つかりやすいです", insight.next.name, insight.next.meet)}</p>}
          </div>
        )}
        <FlavorWheel counts={counts} />
      </main>
    </>
  );
}
