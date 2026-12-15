"use client";

import { useState } from "react";
import { WHEEL, groupOf } from "@/lib/flavorWheel";
import { tr, trv } from "@/lib/i18n";

/**
 * フレーバーホイール。内側の輪で味の仲間を選び、下に出る言葉を押して選ぶ。
 * value/onChange があれば記録用（選べる）、なければ眺める用（counts で自分がよく感じた仲間を濃く）
 */
export default function FlavorWheel({ value, onChange, counts }: { value?: string[]; onChange?: (v: string[]) => void; counts?: Map<string, number> }) {
  const first = value?.map(groupOf).find(Boolean)?.name ?? WHEEL[0].name;
  const [open, setOpen] = useState(first);
  const group = WHEEL.find((g) => g.name === open) ?? WHEEL[0];
  const selectable = !!onChange;

  const size = 300;
  const c = size / 2;
  const rOut = 146;
  const rIn = 58;
  const step = (Math.PI * 2) / WHEEL.length;
  const pt = (r: number, a: number) => [c + r * Math.sin(a), c - r * Math.cos(a)] as const;
  const arc = (i: number) => {
    const a0 = i * step + 0.012;
    const a1 = (i + 1) * step - 0.012;
    const [x0, y0] = pt(rOut, a0);
    const [x1, y1] = pt(rOut, a1);
    const [x2, y2] = pt(rIn, a1);
    const [x3, y3] = pt(rIn, a0);
    return `M${x0},${y0} A${rOut},${rOut} 0 0 1 ${x1},${y1} L${x2},${y2} A${rIn},${rIn} 0 0 0 ${x3},${y3} Z`;
  };
  const picked = (g: (typeof WHEEL)[number]) => g.notes.filter((n) => value?.includes(n.name)).length;
  const groupCount = (g: (typeof WHEEL)[number]) => g.notes.reduce((s, n) => s + (counts?.get(n.name) ?? 0), 0);
  const maxCount = Math.max(1, ...WHEEL.map(groupCount));

  function toggle(name: string) {
    if (!onChange || !value) return;
    onChange(value.includes(name) ? value.filter((x) => x !== name) : [...value, name]);
  }

  return (
    <div className="wheel">
      <svg viewBox={`0 0 ${size} ${size}`} className="wheel-svg" role="group" aria-label={tr("味の仲間")}>
        {WHEEL.map((g, i) => {
          const on = g.name === open;
          const n = picked(g);
          const mid = (i + 0.5) * step;
          const [tx, ty] = pt((rOut + rIn) / 2, mid);
          const fade = counts && WHEEL.some((x) => groupCount(x) > 0) ? 0.35 + 0.65 * (groupCount(g) / maxCount) : 1;
          return (
            <g
              key={g.name}
              className="wheel-seg"
              role="button"
              tabIndex={0}
              aria-pressed={on}
              aria-label={g.name}
              onClick={() => setOpen(g.name)}
              onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), setOpen(g.name))}
            >
              <path d={arc(i)} fill={g.color} opacity={on ? 1 : fade * 0.78} stroke={on ? "var(--text)" : "none"} strokeWidth={on ? 2.5 : 0} />
              <text x={tx} y={ty} textAnchor="middle" dominantBaseline="middle" className="wheel-label">
                {trv(g.name)
                  .split("・")
                  .map((part, k, arr) => (
                    <tspan key={k} x={tx} dy={k === 0 ? (arr.length > 1 ? "-0.55em" : 0) : "1.1em"}>
                      {part}
                    </tspan>
                  ))}
              </text>
              {n > 0 && (
                <>
                  <circle cx={pt(rOut - 14, mid)[0]} cy={pt(rOut - 14, mid)[1]} r={9} fill="var(--surface)" />
                  <text
                    x={pt(rOut - 14, mid)[0]}
                    y={pt(rOut - 14, mid)[1]}
                    textAnchor="middle"
                    dominantBaseline="central"
                    className="wheel-badge"
                    fill={g.color}
                  >
                    {n}
                  </text>
                </>
              )}
            </g>
          );
        })}
        <text x={c} y={c} textAnchor="middle" dominantBaseline="middle" className="wheel-center">
          {selectable ? tr("{0}つ選択", value?.length ?? 0) : tr("味の地図")}
        </text>
      </svg>

      <div className="wheel-notes" style={{ ["--g" as string]: group.color }}>
        <p className="wheel-group-name">
          {trv(group.name)}
          <span className="wheel-meet">{tr("出会いやすい豆：{0}", group.meet)}</span>
        </p>
        {group.notes.map((n) => {
          const on = !!value?.includes(n.name);
          const times = counts?.get(n.name);
          const body = (
            <>
              <span className="wheel-note-name">
                {trv(n.name)}
                {!!times && <span className="muted"> {tr("{0}回", times)}</span>}
              </span>
              <span className="wheel-note-hint">{trv(n.hint)}</span>
            </>
          );
          return selectable ? (
            <button type="button" key={n.name} className="wheel-note" aria-pressed={on} onClick={() => toggle(n.name)}>
              {body}
            </button>
          ) : (
            <div key={n.name} className="wheel-note">
              {body}
            </div>
          );
        })}
      </div>
    </div>
  );
}
