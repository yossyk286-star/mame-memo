"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import BackLink from "@/components/BackLink";
import { askConfirm } from "@/components/ConfirmSheet";
import { cardImage, shareImage } from "@/lib/shareImage";
import { toast } from "@/lib/toast";
import EmptyState from "@/components/EmptyState";
import { Stars, beanTitle, shortDate } from "@/components/RecordCard";
import { listRecords } from "@/lib/db";
import { tr, trv } from "@/lib/i18n";
import { loadRank, midOf, saveRank, scoreAt, type Insert } from "@/lib/rank";
import type { TastingRecord } from "@/lib/types";

function Pick({ r, onClick, label }: { r: TastingRecord; onClick: () => void; label: string }) {
  return (
    <button type="button" className="rank-pick" onClick={onClick} aria-label={tr("{0}を選ぶ", label)}>
      <span className="rank-pick-title">{beanTitle(r)}</span>
      <span className="muted rank-pick-meta">
        {r.shop} ・ {shortDate(r.date)}
      </span>
      <Stars n={r.overall} />
      {r.flavors.length > 0 && (
        <span className="rank-pick-flavors">
          {r.flavors
            .slice(0, 3)
            .map((f) => trv(f))
            .join(tr("・"))}
        </span>
      )}
    </button>
  );
}

/** 改良版6：マイランキング */
export default function RankPage() {
  const [records, setRecords] = useState<TastingRecord[] | null>(null);
  const [order, setOrder] = useState<string[]>([]);
  const [ins, setIns] = useState<Insert | null>(null);

  useEffect(() => {
    const saved = loadRank();
    setOrder(saved);
    listRecords().then(
      (rs) => {
        setRecords(rs);
        // 記録の画面の「比べてランキングに入れる」から来たときは、その杯から比べはじめる
        const add = new URLSearchParams(location.search).get("add");
        const ranked = saved.filter((id) => rs.some((r) => r.id === id));
        if (add && rs.some((r) => r.id === add) && !saved.includes(add)) {
          if (ranked.length === 0) {
            setOrder([add]);
            saveRank([add]);
          } else setIns({ id: add, lo: 0, hi: ranked.length });
        }
      },
      () => setRecords([]),
    );
  }, []);

  const byId = useMemo(() => new Map((records ?? []).map((r) => [r.id, r])), [records]);
  // 消した記録は並びから外して見せる
  const ranked = order.filter((id) => byId.has(id));
  const unranked = (records ?? []).filter((r) => !order.includes(r.id));

  function commit(next: string[]) {
    setOrder(next);
    saveRank(next);
  }

  /** 次の1杯を入れはじめる。まだ並びが空なら、そのまま1位に */
  function startNext() {
    const r = unranked[0];
    if (!r) return;
    if (ranked.length === 0) return commit([r.id]);
    setIns({ id: r.id, lo: 0, hi: ranked.length });
  }

  function answer(newIsBetter: boolean | null) {
    if (!ins) return;
    const mid = midOf(ins);
    // 「同じくらい」はその杯のすぐ下に入れる
    const next: Insert = newIsBetter === null ? { ...ins, lo: mid + 1, hi: mid + 1 } : newIsBetter ? { ...ins, hi: mid } : { ...ins, lo: mid + 1 };
    if (next.lo >= next.hi) {
      const at = next.lo;
      commit([...ranked.slice(0, at), ins.id, ...ranked.slice(at)]);
      setIns(null);
    } else setIns(next);
  }

  const cur = ins ? byId.get(ins.id) : null;
  const other = ins ? byId.get(ranked[midOf(ins)]) : null;

  return (
    <>
      <header className="sub-header">
        <BackLink fallback="/taste" />
        <h1>{tr("マイランキング")}</h1>
      </header>
      <main className="content" style={{ paddingBottom: 96 }}>
        {records && records.length === 0 && <EmptyState title={tr("記録がまだありません")} actions={[{ href: "/new", label: tr("記録する") }]} />}

        {cur && other ? (
          <section className="card rank-duel" aria-live="polite">
            <h2 style={{ fontSize: 18, margin: 0 }}>{tr("どっちがまた飲みたい？")}</h2>
            <div className="rank-pair">
              <Pick r={cur} label={beanTitle(cur)} onClick={() => answer(true)} />
              <span className="rank-vs" aria-hidden="true">
                vs
              </span>
              <Pick r={other} label={beanTitle(other)} onClick={() => answer(false)} />
            </div>
            <div className="row" style={{ justifyContent: "center" }}>
              <button type="button" className="btn-secondary btn-plain" onClick={() => answer(null)}>
                {tr("同じくらい")}
              </button>
              <button type="button" className="btn-secondary btn-plain" onClick={() => setIns(null)}>
                {tr("あとで")}
              </button>
            </div>
          </section>
        ) : (
          unranked.length > 0 && (
            <section className="card rank-start">
              <p style={{ margin: 0 }}>
                {ranked.length === 0
                  ? tr("2杯を見比べて「どっちがまた飲みたい？」に答えるだけで、好きな順のランキングができます")
                  : tr("まだランキングに入っていない杯が{0}杯あります", unranked.length)}
              </p>
              <button type="button" className="btn-primary" onClick={startNext}>
                {ranked.length === 0 ? tr("はじめる") : tr("比べて入れる")}
              </button>
            </section>
          )
        )}

        {!ins && ranked.length > 1 && unranked.length === 0 && (
          <EmptyState kind="done" title={tr("全部の杯が並びました")}>
            {tr("新しく記録したら、また比べて入れられます。")}
          </EmptyState>
        )}
        {ranked.length > 0 && (
          <ol className="rank-list">
            {ranked.map((id, i) => {
              const r = byId.get(id)!;
              return (
                <li key={id}>
                  <Link href={`/record?id=${id}`} className="rank-row">
                    <span className={`rank-no${i < 3 ? ` rank-top rank-top-${i + 1}` : ""}`}>{i + 1}</span>
                    <span className="rank-body">
                      <span className="rank-title">{beanTitle(r)}</span>
                      <span className="muted rank-meta">
                        {r.shop} ・ {shortDate(r.date)}
                      </span>
                    </span>
                    <span className="rank-score">{scoreAt(i, ranked.length).toFixed(1)}</span>
                  </Link>
                </li>
              );
            })}
          </ol>
        )}
        {ranked.length >= 3 && !ins && (
          <button
            type="button"
            className="btn-primary"
            style={{ marginTop: 16 }}
            onClick={async () => {
              const top = ranked.slice(0, 3).map((id) => byId.get(id)!);
              const blob = await cardImage({
                eyebrow: tr("マイランキング"),
                title: tr("わたしのベスト3"),
                stats: [],
                lines: top.map((r, i) => tr("{0}位　{1}（{2}）", i + 1, beanTitle(r), r.shop)),
              });
              await shareImage(blob, tr("わたしのベスト3")).catch(() => toast("共有できませんでした", { tone: "warn" }));
            }}
          >
            {tr("ベスト3を画像で送る")}
          </button>
        )}
        {ranked.length > 1 && (
          <button
            type="button"
            className="btn-secondary btn-plain"
            style={{ marginTop: 16 }}
            onClick={async () => {
              const ok = await askConfirm({ message: tr("ランキングを最初から作り直しますか？（記録は消えません）"), action: tr("作り直す") });
              if (!ok) return;
              commit([]);
              setIns(null);
            }}
          >
            {tr("ランキングを作り直す")}
          </button>
        )}
      </main>
    </>
  );
}
