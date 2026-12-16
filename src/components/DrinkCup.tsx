import { DRINK_CUPS, ICED, LAYER_INFO } from "@/lib/drinkCups";
import { tr, trv } from "@/lib/i18n";

/** 改良版10：ドリンクの中身をグラスの断面図で描く。legend で中身の名前も並べる */
export default function DrinkCup({ name, size = 44, legend = false }: { name: string; size?: number; legend?: boolean }) {
  const cup = DRINK_CUPS[name];
  if (!cup) return null;
  // グラスの形（幅と高さ）。小さいカップほど低い
  const h = { small: 30, mid: 40, tall: 52 }[cup.size];
  const top = 58 - h;
  const wTop = { small: 30, mid: 34, tall: 30 }[cup.size];
  const wBottom = wTop - 6;
  const cx = 30;
  let y = 58;
  const total = cup.layers.reduce((s, [, r]) => s + r, 0) || 1;
  const fill = Math.min(1, total);
  const id = `cup-${name}`;
  const path = `M${cx - wTop / 2},${top} L${cx + wTop / 2},${top} L${cx + wBottom / 2},58 L${cx - wBottom / 2},58 Z`;
  return (
    <span className={legend ? "drink-cup drink-cup-legend" : "drink-cup"}>
      <svg viewBox="0 0 60 62" width={size} height={size * (62 / 60)} aria-hidden="true">
        <defs>
          <clipPath id={id}>
            <path d={path} />
          </clipPath>
        </defs>
        <g clipPath={`url(#${id})`}>
          {cup.layers.map(([kind, r], i) => {
            const lh = (h * fill * r) / total;
            y -= lh;
            return (
              <rect
                key={i}
                x={0}
                y={y}
                width={60}
                height={lh + 0.3}
                fill={LAYER_INFO[kind].color}
                stroke={kind === "foam" || kind === "cream" ? "rgba(120,100,80,0.25)" : "none"}
                strokeWidth={0.6}
              />
            );
          })}
          {ICED.has(name) &&
            [
              [cx - 8, top + 10],
              [cx + 1, top + 16],
              [cx - 5, top + 24],
            ].map(([x, yy], i) => (
              <rect key={`ice${i}`} x={x} y={yy} width={8} height={8} rx={2} fill="rgba(255,255,255,0.55)" stroke="rgba(120,160,200,0.5)" strokeWidth={0.8} />
            ))}
        </g>
        <path d={path} fill="none" stroke="currentColor" strokeOpacity={0.35} strokeWidth={1.4} strokeLinejoin="round" />
      </svg>
      {legend && (
        <span className="drink-legend" aria-label={tr("中身")}>
          {[...cup.layers]
            .filter(([, r]) => r > 0)
            .reverse()
            .map(([kind, r]) => (
              <span key={kind}>
                <i style={{ background: LAYER_INFO[kind].color }} />
                {trv(LAYER_INFO[kind].label)}
                <span className="muted"> {Math.round((r / total) * 100)}%</span>
              </span>
            ))}
        </span>
      )}
    </span>
  );
}
