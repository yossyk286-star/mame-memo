"use client";

import BackLink from "@/components/BackLink";
import Link from "next/link";
import { useEffect, useId, useMemo, useState } from "react";
import BagGlass from "@/components/BagGlass";
import { SingleChips } from "@/components/ChipGroup";
import { beanTitle, roastColor, Stars, stars, yen } from "@/components/RecordCard";
import { announceBuddy, pick } from "@/lib/buddy";
import { deleteBag, listBags, listRecords, peekBags, peekRecords, putBag } from "@/lib/db";
import { PROCESSES, ROASTS } from "@/lib/glossary";
import { today } from "@/lib/lastScan";
import { askServer, blobToBase64 } from "@/lib/askServer";
import { sizeChoices, specsToBag } from "@/lib/bagSpecs";
import { shrinkForReading } from "@/lib/photo";
import { bestRecipe, forCups, recipeText } from "@/lib/recipe";
import type { Bag, Recipe, Spec, TastingRecord } from "@/lib/types";
import EmptyState from "@/components/EmptyState";
import { tr, trJoin, trv } from "@/lib/i18n";
import { askConfirm } from "@/components/ConfirmSheet";
import { reducedMotion, useFeatures } from "@/lib/features";
import { agedDays, costPerCup, drinkPhase, drinkWindow, remaining, sizeOf, toggleFrozen, type DrinkPhase } from "@/lib/bottleLife";

function emptyBag(): Omit<Bag, "id" | "createdAt"> {
  return { origin: "", farm: "", roast: null, process: null, shop: "", note: "", price: null, boughtAt: today(), finished: false, size: null, openedAt: null };
}

type BagDraft = Omit<Bag, "id" | "createdAt">;

/** 買った豆の登録と、あとからの直し。どちらも同じ欄を使う */
function BagForm({ initial, submit, onSave, onCancel }: { initial: BagDraft; submit: string; onSave: (d: BagDraft) => void; onCancel: () => void }) {
  const id = useId();
  const [draft, setDraft] = useState(initial);
  const set = <K extends keyof typeof draft>(key: K, value: (typeof draft)[K]) => setDraft((d) => ({ ...d, [key]: value }));

  return (
    <form
      className="card"
      style={{ gap: 14 }}
      onSubmit={(e) => {
        e.preventDefault();
        if (draft.origin.trim()) onSave({ ...draft, origin: draft.origin.trim() });
      }}
    >
      <div className="row" style={{ flexWrap: "nowrap" }}>
        <div className="field" style={{ flex: 1 }}>
          <label className="label" htmlFor={`${id}-origin`}>
            {tr("産地（国）")} <span className="req">{tr("必須")}</span>
          </label>
          <input
            id={`${id}-origin`}
            className="input"
            placeholder={tr("例：エチオピア")}
            value={draft.origin}
            onChange={(e) => set("origin", e.target.value)}
          />
        </div>
        <div className="field" style={{ flex: 1 }}>
          <label className="label" htmlFor={`${id}-farm`}>
            {tr("農園・品種")}
          </label>
          <input id={`${id}-farm`} className="input" value={draft.farm} onChange={(e) => set("farm", e.target.value)} />
        </div>
      </div>
      <fieldset className="field">
        <legend className="label">{tr("焙煎度")}</legend>
        <SingleChips options={ROASTS} value={draft.roast} onChange={(v) => set("roast", v)} />
      </fieldset>
      <fieldset className="field">
        <legend className="label">{tr("精製方法")}</legend>
        <SingleChips options={PROCESSES} value={draft.process} onChange={(v) => set("process", v)} />
      </fieldset>
      <div className="field">
        <label className="label" htmlFor={`${id}-shop`}>
          {tr("買ったお店")}
        </label>
        <input id={`${id}-shop`} className="input" placeholder={tr("例：〇〇珈琲")} value={draft.shop} onChange={(e) => set("shop", e.target.value)} />
      </div>
      <fieldset className="field">
        <legend className="label">{tr("量")}</legend>
        <div className="chip-wrap">
          {sizeChoices(draft.size).map((g) => (
            <button key={g} type="button" className="chip" aria-pressed={draft.size === g} onClick={() => set("size", draft.size === g ? null : g)}>
              {`${g}g`}
            </button>
          ))}
        </div>
      </fieldset>
      <div className="field">
        <label className="label" htmlFor={`${id}-price`}>
          {tr("買った値段（円）")}
        </label>
        <input
          id={`${id}-price`}
          className="input"
          inputMode="numeric"
          placeholder={tr("例：1800")}
          value={draft.price ?? ""}
          onChange={(e) => {
            const digits = e.target.value.normalize("NFKC").replace(/\D/g, "");
            set("price", digits ? Number(digits) : null);
          }}
        />
      </div>
      <div className="row" style={{ flexWrap: "nowrap" }}>
        <div className="field" style={{ flex: 1, minWidth: 0 }}>
          <label className="label" htmlFor={`${id}-roasted`}>
            {tr("焙煎日")}
          </label>
          <input
            id={`${id}-roasted`}
            type="date"
            className="input"
            max={today()}
            value={draft.openedAt ?? ""}
            onChange={(e) => set("openedAt", e.target.value || null)}
          />
        </div>
        <div className="field" style={{ flex: 1, minWidth: 0 }}>
          <label className="label" htmlFor={`${id}-bought`}>
            {tr("買った日")}
          </label>
          <input
            id={`${id}-bought`}
            type="date"
            className="input"
            max={today()}
            value={draft.boughtAt}
            onChange={(e) => e.target.value && set("boughtAt", e.target.value)}
          />
        </div>
      </div>
      <div className="row">
        <button type="submit" className="btn-primary" style={{ flex: 1 }} disabled={!draft.origin.trim()}>
          {submit}
        </button>
        <button type="button" className="btn-secondary" onClick={onCancel}>
          {tr("やめる")}
        </button>
      </div>
    </form>
  );
}

/** 袋を撮って登録・手で登録の2つのボタンと、登録するフォーム */
function AddBag({ onAdded }: { onAdded: (b: Bag) => void }) {
  const [draft, setDraft] = useState<BagDraft | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [scanned, setScanned] = useState(false);

  async function read(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const image = await blobToBase64(await shrinkForReading(file));
      const { specs } = await askServer<{ specs: Spec[] }>({ specImage: image });
      if (specs.length === 0) throw new Error("スペックが見つかりませんでした。袋の裏の文字が写るように撮ってみてください");
      setDraft({ ...emptyBag(), ...specsToBag(specs, today()) });
      setScanned(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "読み取りに失敗しました");
    }
    setBusy(false);
  }

  if (draft) {
    return (
      <>
        {scanned && (
          <p className="tips" role="status" style={{ margin: 0 }}>
            {tr("袋から読んだ内容を入れました。違う所を直してから登録してください。")}
          </p>
        )}
        <BagForm
          initial={draft}
          submit={tr("登録する")}
          onCancel={() => setDraft(null)}
          onSave={async (d) => {
            const bag: Bag = { ...d, id: crypto.randomUUID(), createdAt: Date.now() };
            await putBag(bag);
            onAdded(bag);
            setDraft(null);
          }}
        />
      </>
    );
  }
  return (
    <div className="bag-add">
      <button
        type="button"
        className="btn-primary"
        onClick={() => {
          setScanned(false);
          setDraft(emptyBag());
        }}
      >
        {tr("＋ 買った豆を登録")}
      </button>
      <label className="btn-secondary" style={{ cursor: "pointer" }} aria-busy={busy}>
        {busy ? tr("読んでいます…") : tr("袋を撮って登録")}
        <input type="file" accept="image/*" capture="environment" className="visually-hidden" disabled={busy} onChange={read} />
      </label>
      {error && (
        <p className="error field-msg" role="alert">
          {trv(error)}
        </p>
      )}
    </div>
  );
}

const PHASES: Record<DrinkPhase, string> = { wait: "もう少し待つ", now: "今がおいしい", soon: "そろそろ" };

/** 飲み頃（待つ・今・そろそろ）を色と帯で見せる。押すと日数を変えたり冷凍にしたりできる */
function DrinkTime({ bag: b, onChange }: { bag: Bag; onChange: (b: Bag) => void }) {
  const phase = drinkPhase(b);
  const days = agedDays(b);
  const { from, to } = drinkWindow(b);
  // 帯の右端は飲み頃の終わりより少し先
  const end = Math.round(to * 1.35);
  const pct = (n: number) => `${Math.min(100, (n / end) * 100)}%`;
  const setDays = (next: { from: number; to: number }) => onChange({ ...b, drink: next });
  return (
    <details className="drink-time" data-phase={phase}>
      <summary>
        <span className="drink-pill">{tr(PHASES[phase])}</span>
        <span className="drink-days">
          {b.frozenAt
            ? tr("冷凍中・{0}日目で止めています", days)
            : b.openedAt
              ? days <= 0
                ? tr("今日焙煎")
                : tr("焙煎から{0}日", days)
              : tr("買ってから{0}日", days)}
        </span>
        <span className="meter-change">{tr("変える")}</span>
        <span className="drink-bar" aria-hidden="true" style={{ "--from": pct(from), "--to": pct(to) } as React.CSSProperties}>
          <i style={{ left: pct(days) }} />
        </span>
      </summary>
      <div className="drink-edit">
        <DayStep label={tr("飲み頃の始まり")} value={from} min={0} max={to - 1} onChange={(v) => setDays({ from: v, to })} />
        <DayStep label={tr("飲み頃の終わり")} value={to} min={from + 1} max={180} onChange={(v) => setDays({ from, to: v })} />
        <p className="muted">{tr("日数は目安です。店や豆で違うので、好みに合わせて変えてください。")}</p>
        <button type="button" className="btn-secondary" onClick={() => onChange(toggleFrozen(b, today()))}>
          {b.frozenAt ? tr("冷凍から出した（日数を進める）") : tr("冷凍した（日数を止める）")}
        </button>
      </div>
    </details>
  );
}

function DayStep({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  return (
    <div className="day-step" role="group" aria-label={label}>
      <span>{label}</span>
      <button type="button" className="btn-secondary" aria-label={tr("1日へらす")} disabled={value <= min} onClick={() => onChange(value - 1)}>
        −
      </button>
      <b>{tr("{0}日目", value)}</b>
      <button type="button" className="btn-secondary" aria-label={tr("1日ふやす")} disabled={value >= max} onClick={() => onChange(value + 1)}>
        ＋
      </button>
    </div>
  );
}

/** 何杯分かを選ぶと量が出て、そのままタイマーで淹れられる */
function BrewBox({ bag: b, recipe, pour, left }: { bag: Bag; recipe?: Recipe; pour: number; left: number | null }) {
  const [cups, setCups] = useState(1);
  const { dose, water } = forCups(recipe, cups, pour);
  const times = left === null ? null : Math.floor(left / dose);
  return (
    <div className="brew-box">
      <div className="chip-wrap" role="group" aria-label={tr("何杯分")}>
        {[1, 2, 3, 4].map((n) => (
          <button key={n} type="button" className="chip" aria-pressed={cups === n} onClick={() => setCups(n)}>
            {tr("{0}杯", n)}
          </button>
        ))}
      </div>
      <p className="brew-amount">{tr("豆{0}g・お湯{1}ml", dose, water)}</p>
      {times !== null && <p className="muted">{times > 0 ? tr("残りの豆で、あと{0}回淹れられます", times) : tr("残りの豆では少し足りません")}</p>}
      <Link href={`/brew?bag=${b.id}&cups=${cups}`} className="btn-primary">
        {tr("タイマーで淹れる")}
      </Link>
    </div>
  );
}

function BagCard({
  bag: b,
  records,
  cafe,
  onChange,
  onDelete,
}: {
  bag: Bag;
  records: TastingRecord[];
  /** お店で飲んだ1杯の平均の値段。まだわからなければ null */
  cafe: number | null;
  onChange: (b: Bag) => void;
  onDelete: (id: string) => void;
}) {
  const mine = records.filter((r) => r.bagId === b.id);
  const avg = mine.length ? mine.reduce((a, r) => a + r.overall, 0) / mine.length : 0;
  const best = bestRecipe(mine);
  const f = useFeatures();
  // 残りメーター（45）と、焙煎からの日数・飲み頃（46）
  const left = remaining(b, mine, f.pour);
  // 残りを変えているときのスライダーの値（%）。閉じているときは null
  const [editPct, setEditPct] = useState<number | null>(null);
  // 押した瞬間に袋がゆらっと揺れる間（そのあとで残りの変更に移る）
  const [slosh, setSlosh] = useState(false);
  const [editing, setEditing] = useState(false);
  const cost = costPerCup(b, forCups(best?.recipe, 1, f.pour).dose);
  if (editing) {
    return (
      <BagForm
        initial={b}
        submit={tr("保存する")}
        onCancel={() => setEditing(false)}
        onSave={(d) => {
          onChange({ ...b, ...d });
          setEditing(false);
        }}
      />
    );
  }
  return (
    <article className="card" style={{ gap: 6, opacity: b.finished ? 0.7 : 1 }}>
      <div className="card-top">
        <h2 style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <i className="kind-dot" style={{ background: roastColor(b.roast) }} aria-hidden="true" />
          {beanTitle(b)}
        </h2>
        <span style={{ display: "flex", alignItems: "center", gap: 4, flexShrink: 0 }}>
          {b.finished && <span className="muted">{tr("飲みきった")}</span>}
          {!b.finished && b.low && <span className="muted">{tr("残りわずか")}</span>}
          {/* 直す・削除はあまり使わないので、ボタンの列から外して右上に小さく置く */}
          <button type="button" className="text-btn" onClick={() => setEditing(true)}>
            {tr("直す")}
          </button>
          <button type="button" className="text-btn text-danger" onClick={() => onDelete(b.id)}>
            {tr("削除")}
          </button>
        </span>
      </div>
      <p className="muted" style={{ margin: 0, fontSize: 13 }}>
        {[
          trJoin([b.roast, b.process].filter((t) => t && t !== "不明")),
          b.shop,
          b.price && yen(b.price),
          tr("{0}に購入", b.boughtAt.slice(5).replace("-", "/")),
        ]
          .filter(Boolean)
          .map((t, i, all) => (
            // 「1,500/円」のように1つの項目の途中で折り返さないよう、項目ごとにまとめる。
            // 「・」は行の頭に来られないので、前の項目の後ろに付けて、そこで折り返せるようにする
            <span key={i} style={{ whiteSpace: "nowrap" }}>
              {trv(t)}
              {i < all.length - 1 && tr("・")}
            </span>
          ))}
      </p>
      {!b.finished &&
        f.meter &&
        (editPct !== null ? (
          // 残りを自分で決める。スライダーで5%きざみ、「決める」で保存
          <div className="meter-row meter-edit">
            <input type="range" min={0} max={100} step={5} value={editPct} onChange={(e) => setEditPct(Number(e.target.value))} aria-label={tr("残り")} />
            <b className="meter-edit-num">{editPct}%</b>
            <button type="button" className="text-btn" onClick={() => setEditPct(null)}>
              {tr("やめる")}
            </button>
            <button
              type="button"
              className="btn-secondary meter-edit-ok"
              onClick={() => {
                onChange({ ...b, leftSet: { ratio: editPct / 100, count: mine.length } });
                setEditPct(null);
              }}
            >
              {tr("決める")}
            </button>
          </div>
        ) : (
          // メーターを押すと残りを自分で変えられる
          <button
            type="button"
            className="meter-row"
            onClick={() => {
              const open = () => {
                setSlosh(false);
                setEditPct(Math.round(left.ratio * 20) * 5);
              };
              if (reducedMotion()) return open();
              setSlosh(true);
              setTimeout(open, 420);
            }}
            aria-label={tr("残り約{0}%", Math.round(left.ratio * 100)) + "・" + tr("変える")}
          >
            <BagGlass ratio={left.ratio} color={left.ratio < 0.25 ? "var(--danger)" : roastColor(b.roast)} sloshing={slosh} />
            <span className="muted">{left.cups > 0 ? tr("残り約{0}%・あと{1}杯くらい", Math.round(left.ratio * 100), left.cups) : tr("そろそろ空きそう")}</span>
            <span className="meter-change">{tr("変える")}</span>
          </button>
        ))}
      {!b.finished && <DrinkTime bag={b} onChange={onChange} />}
      {cost !== null && (
        <p className="cup-cost">
          <strong>{tr("1杯{0}円", cost.toLocaleString("ja-JP"))}</strong>
          <span className="muted">{cafe !== null ? tr("豆だけの値段・お店の平均は{0}円", cafe.toLocaleString("ja-JP")) : tr("豆だけの値段")}</span>
        </p>
      )}
      <p style={{ margin: 0, fontSize: 15 }}>
        {mine.length > 0 ? (
          <>
            {tr("{0}回記録・平均", mine.length)} <Stars n={Math.round(avg * 2) / 2} />
          </>
        ) : (
          <span className="muted">{tr("まだ記録していません")}</span>
        )}
      </p>
      {best?.recipe && (
        <p className="best-recipe">
          <strong>{tr("いちばん良かったレシピ")}</strong>
          {tr("（{0}・{1}）", stars(best.overall), best.method ?? tr("淹れ方未入力"))}
          <br />
          {recipeText(best.recipe)}
        </p>
      )}
      {!b.finished && <BrewBox bag={b} recipe={best?.recipe} pour={f.pour} left={f.meter ? left.ratio * sizeOf(b) : null} />}
      {mine.length > 0 && (
        <details className="bottle-history">
          <summary>{tr("記録を見る")}</summary>
          {mine.map((r) => (
            <Link key={r.id} href={`/record?id=${r.id}`}>
              {r.date.slice(5).replace("-", "/")} <Stars n={r.overall} /> {r.method ?? ""} {r.recipe ? recipeText(r.recipe) : r.memo.slice(0, 20)}
            </Link>
          ))}
        </details>
      )}
      <div className="row">
        {!b.finished && (
          <Link href={`/new?bag=${b.id}`} className="btn-secondary" style={{ flex: "1 0 100%", whiteSpace: "nowrap" }}>
            {tr("飲んだ・記録する")}
          </Link>
        )}
        {!b.finished && (
          <button
            type="button"
            className="btn-secondary"
            aria-pressed={!!b.low}
            onClick={() => onChange({ ...b, low: !b.low })}
            style={{ flex: 1, whiteSpace: "nowrap" }}
          >
            {b.low && "✓ "}
            {tr("残りわずか")}
          </button>
        )}
        <button type="button" className="btn-secondary" style={{ flex: 1 }} onClick={() => onChange({ ...b, finished: !b.finished })}>
          {b.finished ? tr("まだある") : tr("飲みきった")}
        </button>
      </div>
    </article>
  );
}

/** 家で淹れるために買った豆。1袋を何回かに分けて記録し、淹れ方や日にちでの変化も追える */
export default function BagsPage() {
  const [bags, setBags] = useState<Bag[] | null>(peekBags);
  const [records, setRecords] = useState<TastingRecord[]>(() => peekRecords() ?? []);

  useEffect(() => {
    listBags().then(setBags);
    listRecords().then(setRecords);
  }, []);

  const [open, done] = useMemo(() => [(bags ?? []).filter((b) => !b.finished), (bags ?? []).filter((b) => b.finished)], [bags]);

  // お店で飲んだ1杯の平均（値段を入れた記録が2杯以上あるときだけ）
  const cafe = useMemo(() => {
    const prices = records.filter((r) => r.price && !r.bagId && r.shop.trim() !== "家").map((r) => r.price ?? 0);
    return prices.length >= 2 ? Math.round(prices.reduce((a, p) => a + p, 0) / prices.length) : null;
  }, [records]);

  async function change(b: Bag) {
    // 残りわずかにしたら、相棒が次の豆を探すよう声をかける
    if (b.low && !bags?.find((x) => x.id === b.id)?.low)
      announceBuddy({
        mood: "normal",
        text: pick([tr("{0}、そろそろなくなりそう？次の豆探す？", beanTitle(b)), tr("{0}、残り少なくなってきたね。次も同じ豆にする？", beanTitle(b))]),
        action: { label: tr("調べる"), href: "/scan" },
      });
    await putBag(b);
    setBags((bs) => bs?.map((x) => (x.id === b.id ? b : x)) ?? null);
  }

  async function remove(id: string) {
    if (!(await askConfirm({ message: tr("この豆を削除しますか？（記録は残ります）"), action: tr("削除") }))) return;
    await deleteBag(id);
    setBags((bs) => bs?.filter((x) => x.id !== id) ?? null);
  }

  return (
    <>
      <header className="sub-header">
        <BackLink fallback="/taste" />
        <h1>{tr("家の豆")}</h1>
      </header>
      <p className="lead">{tr("買った豆を登録しておくと、淹れるたびにすぐ記録できて、淹れ方や日にちでの味の変化も追えます。")}</p>
      <main className="content">
        <AddBag onAdded={(b) => setBags((bs) => [b, ...(bs ?? [])])} />
        {bags?.length === 0 && (
          <EmptyState title={tr("家の豆、まだないよ")}>{tr("買った豆を上の「＋ 買った豆を登録」から入れておくと、淹れるたびにすぐ記録できるよ。")}</EmptyState>
        )}
        {open.map((b) => (
          <BagCard key={b.id} bag={b} records={records} cafe={cafe} onChange={change} onDelete={remove} />
        ))}
        {done.length > 0 && <h2 className="date-head">{tr("飲みきった豆")}</h2>}
        {done.map((b) => (
          <BagCard key={b.id} bag={b} records={records} cafe={cafe} onChange={change} onDelete={remove} />
        ))}
      </main>
    </>
  );
}
