import { tr, trv } from "@/lib/i18n";

/** 10秒を超えた待ち時間に出す、進み具合のバー */
export default function LoadBar({ label, progress }: { label: string; progress: number }) {
  return (
    <div className="load-bar" role="progressbar" aria-label={trv(label)} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)}>
      <p className="skel-label">
        {trv(label)}
        <span className="muted">{tr("もう少しかかります")}</span>
      </p>
      <span className="load-track">
        <span style={{ width: `${Math.round(progress * 100)}%` }} />
      </span>
    </div>
  );
}
