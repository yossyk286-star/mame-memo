"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import BackLink from "@/components/BackLink";
import { DRILLS, loadDone, saveDone } from "@/lib/train";
import { tr } from "@/lib/i18n";

/** 舌のトレーニング：家にあるもので酸味・苦味・甘さ・香りを練習する */
export default function TrainPage() {
  const [done, setDone] = useState<string[]>([]);
  useEffect(() => setDone(loadDone()), []);
  const toggle = (id: string) => {
    const next = done.includes(id) ? done.filter((x) => x !== id) : [...done, id];
    setDone(next);
    saveDone(next);
  };
  const nextUp = DRILLS.find((d) => !done.includes(d.id));

  return (
    <>
      <header className="sub-header">
        <BackLink fallback="/taste" />
        <h1>{tr("舌のトレーニング")}</h1>
      </header>
      <main className="content" style={{ paddingBottom: 96 }}>
        <p className="muted" style={{ fontSize: 14, margin: 0 }}>
          {tr("台所にあるもので、味の違いを感じる練習。1回5分ほどです。")}
        </p>
        <div className="train-progress" aria-label={tr("{0}/{1} やった", done.length, DRILLS.length)}>
          <span className="train-count">
            <strong>{done.length}</strong> / {DRILLS.length}
          </span>
          <span className="train-bar">
            <span style={{ width: `${(done.length / DRILLS.length) * 100}%` }} />
          </span>
        </div>
        <ol className="train-list">
          {DRILLS.map((d, i) => {
            const isDone = done.includes(d.id);
            return (
              <li key={d.id}>
                <details className="train-item" open={d.id === nextUp?.id}>
                  <summary>
                    <span className={isDone ? "train-num done" : "train-num"} aria-hidden="true">
                      {isDone ? (
                        <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path className="check-path" d="M3.5 8.5l3 3 6-7" />
                        </svg>
                      ) : (
                        i + 1
                      )}
                    </span>
                    <span className="train-head">
                      <strong>{tr(d.title)}</strong>
                      <span className="muted">{tr(d.skill)}</span>
                    </span>
                  </summary>
                  <div className="train-body">
                    <p className="train-need">
                      <span className="muted">{tr("用意するもの")}</span>
                      {tr(d.need)}
                    </p>
                    <ol>
                      {d.steps.map((s) => (
                        <li key={s}>{tr(s)}</li>
                      ))}
                    </ol>
                    <p className="train-coffee">
                      <span className="muted">{tr("コーヒーでは")}</span>
                      {tr(d.coffee)}
                    </p>
                    <button type="button" className={isDone ? "btn-secondary" : "btn-primary"} onClick={() => toggle(d.id)}>
                      {isDone ? tr("やったを取り消す") : tr("やってみた")}
                    </button>
                  </div>
                </details>
              </li>
            );
          })}
        </ol>
        <Link href="/wheel" className="guide-open">
          {tr("フレーバーホイールで味の言葉を見る")} ›
        </Link>
      </main>
    </>
  );
}
