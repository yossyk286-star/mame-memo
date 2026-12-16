"use client";

import { clientReady } from "@/lib/pageSwap";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Hint from "@/components/Hint";
import MenuScan from "@/components/MenuScan";
import ScanTabs from "@/components/ScanTabs";
import SeasonCard from "@/components/SeasonCard";
import ShopBar from "@/components/ShopBar";
import { loadTodayMenu, resetShop } from "@/lib/foodPairing";
import { LAST_SCAN_EVENT, loadLastScan, saveLastScan } from "@/lib/lastScan";
import RecentLookups from "@/components/RecentLookups";
import type { ScannedBean } from "@/lib/menuScan";
import { tr } from "@/lib/i18n";

/** お店でメニューを撮って、注文を決めるために確認するだけの画面。記録はあとからでもできる */
export default function ScanPage() {
  const router = useRouter();
  // 2回目からは今日の一覧ですぐ描く（最初はサーバーの絵と合わせるため、読んでから）
  const [beans, setBeans] = useState<ScannedBean[] | null>(() => (clientReady ? (loadLastScan()?.beans ?? []) : null));
  // 今日のお店のメニューの数（調べるたびに増えるので、一覧が変わった合図で数え直す）
  const [counts, setCounts] = useState(() =>
    clientReady ? { beans: loadLastScan()?.beans.length ?? 0, dishes: loadTodayMenu().length } : { beans: 0, dishes: 0 },
  );
  // 「新しいお店」で一覧を作り直すための番号
  const [shop, setShop] = useState(0);
  // 辞典・農園のページ・記録の検索から「この名前で調べる」で来たときの名前（?q=）
  const [q, setQ] = useState("");
  // 「いまが旬」から来たときは、押したらすぐ調べる
  const [auto, setAuto] = useState(false);
  useEffect(() => {
    const v = new URLSearchParams(location.search).get("q");
    if (v) {
      setQ(v);
      setShop((n) => n + 1);
    }
  }, []);

  useEffect(() => {
    setBeans(loadLastScan()?.beans ?? []);
    const count = () => setCounts({ beans: loadLastScan()?.beans.length ?? 0, dishes: loadTodayMenu().length });
    count();
    window.addEventListener(LAST_SCAN_EVENT, count);
    return () => window.removeEventListener(LAST_SCAN_EVENT, count);
  }, []);

  return (
    <>
      <header className="page-header">
        <h1>{tr("メニューを見る")}</h1>
        <Link href="/show" className="header-pill" data-tour="scan-show">
          {tr("店員さんに見せる")}
        </Link>
      </header>

      <ScanTabs current="drink" />
      <ShopBar
        drinks={counts.beans}
        dishes={counts.dishes}
        onReset={() => {
          resetShop();
          setBeans([]);
          setShop((n) => n + 1);
        }}
      />

      {beans && <MenuScan key={shop} initialQuery={q} autoSearch={auto} initialBeans={beans} onPick={(b) => router.push(`/new?bean=${encodeURIComponent(b.name)}`)} />}

      <Hint id="scan-page" className="lead scan-hint">
        {tr("撮った結果は今日のあいだ残るので、あとから「記録する」でも同じ豆から選べます。 次に試したい豆は「☆」で")}
        <Link href="/wishlist">{tr("気になる豆")}</Link>
        {tr("に残せます。")}
      </Hint>

      {/* 今日まだ何も調べていないあいだだけ、季節の豆をすすめる */}
      {beans && counts.beans === 0 && (
        <SeasonCard
          onPick={(name) => {
            setQ(name);
            setAuto(true);
            setShop((n) => n + 1);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        />
      )}

      {/* 今日まだ何も調べていないときだけ、前に調べたものを下に出す */}
      {beans && counts.beans === 0 && (
        <RecentLookups
          onOpen={(d) => {
            saveLastScan([d]);
            setBeans([d]);
            setShop((n) => n + 1);
          }}
          onRecord={(d) => {
            saveLastScan([d]);
            router.push(`/new?bean=${encodeURIComponent(d.name)}`);
          }}
        />
      )}
    </>
  );
}
