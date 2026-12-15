"use client";

import { useEffect, useMemo, useState } from "react";
import BackLink from "@/components/BackLink";
import FlavorWheel from "@/components/FlavorWheel";
import { listRecords } from "@/lib/db";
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
        <FlavorWheel counts={counts} />
      </main>
    </>
  );
}
