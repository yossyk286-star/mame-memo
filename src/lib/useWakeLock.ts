"use client";

import { useEffect } from "react";

type Lock = { release: () => Promise<void> };

/** on の間は画面を消さない（使えない端末では何もしない）。ほかのアプリから戻ったら頼み直す */
export function useWakeLock(on: boolean) {
  useEffect(() => {
    if (!on) return;
    let lock: Lock | null = null;
    let alive = true;
    const nav = navigator as unknown as { wakeLock?: { request: (t: "screen") => Promise<Lock> } };
    const ask = () => {
      if (document.visibilityState !== "visible") return;
      nav.wakeLock
        ?.request("screen")
        .then((l) => {
          if (alive) lock = l;
          else l.release().catch(() => {});
        })
        .catch(() => {});
    };
    ask();
    document.addEventListener("visibilitychange", ask);
    return () => {
      alive = false;
      document.removeEventListener("visibilitychange", ask);
      lock?.release().catch(() => {});
    };
  }, [on]);
}
