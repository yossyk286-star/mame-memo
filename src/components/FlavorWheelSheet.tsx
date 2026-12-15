"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import FlavorWheel from "@/components/FlavorWheel";
import { markSheetOrigin } from "@/lib/sheetDepth";
import { tr } from "@/lib/i18n";

/** 記録画面の「ホイールから選ぶ」で開く */
export default function FlavorWheelSheet({ value, onChange, onClose }: { value: string[]; onChange: (v: string[]) => void; onClose: () => void }) {
  useEffect(() => {
    markSheetOrigin();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return createPortal(
    <div className="sheet-backdrop" onClick={onClose}>
      <section className="sheet sheet-tall" role="dialog" aria-modal="true" aria-labelledby="wheel-title" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          <h2 id="wheel-title">{tr("フレーバーホイール")}</h2>
          <button type="button" className="btn-secondary" onClick={onClose} autoFocus>
            {tr("決定")}
          </button>
        </div>
        <p className="muted" style={{ margin: 0, fontSize: 13 }}>
          {tr("近い仲間を押すと言葉と説明が出ます。感じた味を押して選びましょう")}
        </p>
        <FlavorWheel value={value} onChange={onChange} />
      </section>
    </div>,
    document.body,
  );
}
