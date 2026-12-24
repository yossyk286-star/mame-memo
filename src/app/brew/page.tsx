"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import BackLink from "@/components/BackLink";
import EmptyState from "@/components/EmptyState";
import { beanTitle } from "@/components/RecordCard";
import { getBag, listRecords } from "@/lib/db";
import { useFeatures } from "@/lib/features";
import { tr } from "@/lib/i18n";
import { applyFix, bestRecipe, clock, emptyRecipe, forCups, isFix, parseTime, pourSteps, recipeFromQuery, recipeQuery, recipeText } from "@/lib/recipe";
import type { Bag, Method, Recipe } from "@/lib/types";
import { dropTimer, keepTimer, keptTimer } from "@/lib/timerKeep";
import { useWakeLock } from "@/lib/useWakeLock";

/** 決まった時間が残っていないときの、できあがりの目安（秒） */
const USUAL_TIME: Partial<Record<Method, number>> = { ドリップ: 150, フレンチプレス: 240, エアロプレス: 120, サイフォン: 90, エスプレッソ: 30 };

/** 淹れている途中のタイマー */
const RUN_KEY = "mame-memo:brew-run";
/** 目安の時間を過ぎてから（止めた時は止めてから）、続きを残しておく時間（ミリ秒） */
const KEEP_AFTER = 10 * 60_000;

type Plan = { bag: Bag; recipe: Recipe; method: Method; tip: string; many: boolean };

/** 淹れるタイマー。家の豆の「タイマーで淹れる」から ?bag=id で来る。?cups=杯数、?fix=次に変えること、またはレシピそのもの（recipeQuery） */
function Brew() {
  const params = useSearchParams();
  const router = useRouter();
  const { pour } = useFeatures();
  const [plan, setPlan] = useState<Plan | null | undefined>(undefined);
  useEffect(() => {
    Promise.all([getBag(params.get("bag") ?? ""), listRecords()]).then(([bag, rs]) => {
      if (!bag) return setPlan(null);
      const best = bestRecipe(rs.filter((r) => r.bagId === bag.id)) ?? bestRecipe(rs);
      const method = best?.method ?? "ドリップ";
      const given = recipeFromQuery(params);
      const cups = Math.min(6, Math.max(1, Number(params.get("cups")) || 1));
      const base = given ?? { ...(best?.recipe ?? emptyRecipe()), ...forCups(best?.recipe, cups, pour) };
      const fix = params.get("fix");
      const next = isFix(fix) ? applyFix({ ...base }, fix) : { tip: "", recipe: base };
      setPlan({ bag, recipe: next.recipe, method, tip: next.tip, many: !given && cups > 1 });
    });
  }, [params, pour]);

  // 始めた時刻と、止めたところまでの秒数。画面を消して戻っても時計はずれない
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [kept, setKept] = useState(0);
  const [now, setNow] = useState(0);
  const running = startedAt !== null;
  useEffect(() => {
    if (startedAt === null) return;
    const t = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(t);
  }, [startedAt]);
  useWakeLock(running);
  const sec = kept + (startedAt === null ? 0 : Math.max(0, (now - startedAt) / 1000));

  const total = plan ? (parseTime(plan.recipe.time) ?? USUAL_TIME[plan.method] ?? 150) : 150;
  const { dose, water } = plan ? forCups(plan.recipe, 1, plan.recipe.dose ?? pour) : { dose: 0, water: 0 };
  const steps = useMemo(
    () =>
      plan?.method === "ドリップ"
        ? pourSteps(dose, water, total)
        : [
            { at: 0, ml: water },
            { at: total, ml: null },
          ],
    [plan, dose, water, total],
  );
  const at = steps.reduce((a, s, i) => (sec >= s.at ? i : a), 0);
  const step = steps[at];
  const next = steps[at + 1];
  const began = running || kept > 0;

  // 次に注ぐ時に短く鳴らして、震わせる（音は始めるボタンを押した時に使えるようにしておく）
  const audio = useRef<AudioContext | null>(null);
  const said = useRef(0);
  useEffect(() => {
    if (!running || at <= said.current) return;
    said.current = at;
    navigator.vibrate?.(at === steps.length - 1 ? [200, 100, 200] : 200);
    beep(audio.current, at === steps.length - 1 ? 2 : 1);
  }, [at, running, steps.length]);
  useEffect(() => () => void audio.current?.close().catch(() => {}), []);

  // 途中でページが読み直されたら、続きから。過ぎた分の合図は鳴らさない
  const runId = params.toString();
  useEffect(() => {
    if (!plan) return;
    const run = keptTimer<{ startedAt: number | null; kept: number }>(RUN_KEY, runId);
    if (!run) return;
    const t = Date.now();
    const past = run.kept + (run.startedAt === null ? 0 : (t - run.startedAt) / 1000);
    said.current = steps.reduce((a, s, i) => (past >= s.at ? i : a), 0);
    setKept(run.kept);
    setNow(t);
    setStartedAt(run.startedAt);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 開いた時の1回だけ
  }, [plan, runId]);

  function wakeAudio() {
    try {
      audio.current ??= new AudioContext();
      audio.current.resume().catch(() => {});
    } catch {}
  }
  // 続きから始めた時は、画面のどこかに触ったら音が出るようになる
  useEffect(() => {
    if (!running) return;
    window.addEventListener("pointerup", wakeAudio, { once: true });
    return () => window.removeEventListener("pointerup", wakeAudio);
  }, [running]);
  function start() {
    wakeAudio();
    const t = Date.now();
    setNow(t);
    setStartedAt(t);
    keepTimer(RUN_KEY, runId, t + Math.max(0, total - kept) * 1000 + KEEP_AFTER, { startedAt: t, kept });
  }
  function pause() {
    setKept(sec);
    setStartedAt(null);
    keepTimer(RUN_KEY, runId, Date.now() + KEEP_AFTER, { startedAt: null, kept: sec });
  }
  function reset() {
    dropTimer(RUN_KEY);
    said.current = 0;
    setKept(0);
    setStartedAt(null);
  }
  function finish() {
    if (!plan) return;
    dropTimer(RUN_KEY);
    const recipe: Recipe = { ...plan.recipe, dose, water, time: began ? clock(sec) : plan.recipe.time };
    router.replace(`/new?bag=${plan.bag.id}&${recipeQuery(recipe)}`);
  }

  if (plan === undefined) return null;
  if (plan === null) {
    return (
      <EmptyState title={tr("この豆が見つかりませんでした")} mood="sad" actions={[{ href: "/bags", label: tr("家の豆へ") }]}>
        {tr("消した豆かもしれません。")}
      </EmptyState>
    );
  }
  const from = step.at;
  const to = next?.at ?? total;
  const ratio = next ? Math.min(1, Math.max(0, (sec - from) / (to - from))) : 1;
  return (
    <>
      <section className="card brew">
        <h2>{beanTitle(plan.bag)}</h2>
        <p className="muted brew-recipe">{recipeText({ ...plan.recipe, dose, water, time: "" })}</p>
        {plan.tip && <p className="brew-tip">{tr("今回変えるのは1つだけ：{0}", plan.tip)}</p>}
        <p className="brew-clock" role="timer">
          {clock(sec)}
        </p>
        <p className="brew-now" aria-live="polite">
          {step.ml === null ? tr("できあがり") : at === 0 && plan.method === "ドリップ" ? tr("{0}mlで蒸らす", step.ml) : tr("{0}mlまで注ぐ", step.ml)}
        </p>
        <div className="brew-bar" aria-hidden="true">
          <i style={{ width: `${ratio * 100}%` }} />
        </div>
        <p className="muted brew-next">
          {!began
            ? tr("お湯が沸いたら、注ぎ始めと同時に押してください")
            : next
              ? tr("あと{0}秒で：{1}", Math.max(0, Math.ceil(next.at - sec)), next.ml === null ? tr("できあがり") : tr("{0}mlまで", next.ml))
              : tr("落ちきったら、下のボタンで味を残せます")}
        </p>
        <ol className="brew-steps">
          {steps.map((s, i) => (
            <li key={i} data-state={i < at ? "done" : i === at ? "now" : undefined}>
              <span>{clock(s.at)}</span>
              {s.ml === null ? tr("できあがり") : i === 0 && plan.method === "ドリップ" ? tr("{0}mlで蒸らす", s.ml) : tr("{0}mlまで", s.ml)}
            </li>
          ))}
        </ol>
        {plan.many && <p className="muted brew-many">{tr("量が多いと落ちるのに時間がかかります。お湯が下がってから次を注いでください。")}</p>}
      </section>
      <button type="button" className={running ? "btn-secondary" : "btn-primary"} onClick={running ? pause : start}>
        {running ? tr("止める") : began ? tr("続ける") : tr("淹れ始める")}
      </button>
      {began && (
        <button type="button" className={running ? "btn-primary" : "btn-secondary"} onClick={finish}>
          {tr("できた・味を記録する")}
        </button>
      )}
      {began && !running && (
        <button type="button" className="text-btn" onClick={reset}>
          {tr("最初からやり直す")}
        </button>
      )}
      <p className="muted brew-many">{tr("かかった時間は記録に入ります。注ぐ量と時間は目安です。")}</p>
    </>
  );
}

function beep(ctx: AudioContext | null, times: number) {
  if (!ctx || ctx.state !== "running") return;
  for (let i = 0; i < times; i++) {
    const t = ctx.currentTime + i * 0.25;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.25, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.2);
  }
}

export default function BrewPage() {
  return (
    <>
      <header className="sub-header">
        <BackLink fallback="/bags" />
        <h1>{tr("淹れる")}</h1>
      </header>
      <main className="content" style={{ paddingTop: 16 }}>
        <Suspense>
          <Brew />
        </Suspense>
      </main>
    </>
  );
}
