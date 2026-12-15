"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { tr } from "@/lib/i18n";
import { loadRank } from "@/lib/rank";

/** 改良版6：記録の画面に、マイランキングの順位か「比べて入れる」を出す */
export default function RankBadge({ id }: { id: string }) {
  const [rank, setRank] = useState<string[] | null>(null);
  useEffect(() => setRank(loadRank()), []);
  if (!rank) return null;
  const at = rank.indexOf(id);
  return (
    <Link href={at >= 0 ? "/rank" : `/rank?add=${encodeURIComponent(id)}`} className="rank-badge">
      {at >= 0 ? tr("マイランキング {0}位", at + 1) : tr("比べてランキングに入れる")}
      <span aria-hidden="true">›</span>
    </Link>
  );
}
