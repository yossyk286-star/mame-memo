"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getBag } from "@/lib/db";
import { tr } from "@/lib/i18n";
import { applyFix, FIXES, recipeQuery, recipeText, type Fix } from "@/lib/recipe";
import type { Recipe } from "@/lib/types";

/** 「次は、ここだけ変えてみる」。気になった味を押すと、変えることを1つだけ出す（AI は使わない） */
export default function NextFix({ recipe, bagId }: { recipe: Recipe; bagId?: string }) {
  const [fix, setFix] = useState<Fix | null>(null);
  // 豆が残っているときだけ、そのままタイマーへ進める
  const [canBrew, setCanBrew] = useState(false);
  useEffect(() => {
    if (!bagId) return setCanBrew(false);
    getBag(bagId).then((b) => setCanBrew(!!b && !b.finished));
  }, [bagId]);
  const next = fix && applyFix(recipe, fix);
  return (
    <section className="card next-fix">
      <h2>{tr("次は、ここだけ変えてみる")}</h2>
      <p className="muted">{tr("気になった味はどれですか？")}</p>
      <div className="chip-wrap">
        {FIXES.map((f) => (
          <button key={f.key} type="button" className="chip" aria-pressed={fix === f.key} onClick={() => setFix(fix === f.key ? null : f.key)}>
            {tr(f.label)}
          </button>
        ))}
      </div>
      {next && (
        <div role="status" className="next-fix-out">
          <strong>{next.tip}</strong>
          <span className="muted">{tr("ほかは同じまま：{0}", recipeText(next.recipe))}</span>
          <span className="muted">{tr("必ずこうなるとは限らないので、試してみてください。")}</span>
        </div>
      )}
      {next && canBrew && (
        <Link href={`/brew?bag=${bagId}&${recipeQuery(recipe)}&fix=${fix}`} className="btn-primary">
          {tr("この淹れ方でもう1回")}
        </Link>
      )}
    </section>
  );
}
