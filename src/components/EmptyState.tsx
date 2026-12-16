import Link from "next/link";
import BuddyFace from "./BuddyFace";
import type { BuddyMood } from "@/lib/buddy";
import { trv } from "@/lib/i18n";

type Action = { href: string; label: string } | { onClick: () => void; label: string };

/**
 * 空の画面。種類ごとに見せ方を変える（改良版）
 * - first：はじめて（相棒と、最初の一歩のボタン）
 * - done：やり終えた（✓が描かれる）
 * - none：探して0件（虫めがね。条件をゆるめるボタン）
 * - error：うまくいかなかった（注意の印。やり直すボタン）
 */
export type EmptyKind = "first" | "done" | "none" | "error";

function KindIcon({ kind }: { kind: Exclude<EmptyKind, "first"> }) {
  return (
    <span className={`empty-icon empty-icon-${kind}`} aria-hidden="true">
      <svg viewBox="0 0 48 48" width="48" height="48" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        {kind === "done" && (
          <>
            <circle cx="24" cy="24" r="18" />
            <path className="empty-tick" d="M16 24.5l5.5 5.5L32.5 19" pathLength={1} />
          </>
        )}
        {kind === "none" && (
          <>
            <circle cx="21" cy="21" r="11" />
            <path d="M29 29l9 9M17 21h8" />
          </>
        )}
        {kind === "error" && (
          <>
            <path d="M24 7 43 40H5z" />
            <path d="M24 19v10M24 34.5v.5" />
          </>
        )}
      </svg>
    </span>
  );
}

export default function EmptyState({
  title,
  children,
  actions = [],
  mood = "happy",
  kind = "first",
}: {
  title: string;
  children?: React.ReactNode;
  actions?: Action[];
  mood?: BuddyMood;
  kind?: EmptyKind;
}) {
  return (
    <div className={`buddy-empty empty-${kind}`} role={kind === "error" ? "alert" : undefined}>
      {kind === "first" ? <BuddyFace mood={mood} size={72} /> : <KindIcon kind={kind} />}
      <strong>{trv(title)}</strong>
      {children && <span>{children}</span>}
      {actions.length > 0 && (
        <div className="empty-actions">
          {actions.map((a, i) => {
            // はじめての画面だけ最初のボタンを目立たせる。ほかは控えめに
            const cls = i === 0 && kind !== "none" ? "btn-primary" : "btn-secondary";
            return "href" in a ? (
              <Link key={a.label} href={a.href} className={cls}>
                {trv(a.label)}
              </Link>
            ) : (
              <button key={a.label} type="button" className={cls} onClick={a.onClick}>
                {trv(a.label)}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
