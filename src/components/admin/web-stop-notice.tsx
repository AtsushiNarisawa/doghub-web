// 日ごとの画面に出す「この日はWeb受付を止めています」の表示（2026-11-30 CEO：切り替えは設定画面に集める）。
// 止める・再開するのは 設定 → 営業日 →「Web受付の停止」タブ。判定の決まりは lib/booking-rules.ts が正本。

import Link from "next/link";
import { WEB_STOP_PLAN_LABELS, type WebStopPlan } from "@/lib/booking-rules";

export interface WebStopState {
  web_closed: boolean;
  web_stop_stay: boolean;
  web_stop_8h: boolean;
  web_stop_4h: boolean;
}

const COLUMN: Record<WebStopPlan, keyof WebStopState> = {
  stay: "web_stop_stay",
  "8h": "web_stop_8h",
  "4h": "web_stop_4h",
};

export default function WebStopNotice({ state }: { state: WebStopState }) {
  const kinds = (["stay", "8h", "4h"] as WebStopPlan[]).filter((p) => state[COLUMN[p]]);
  if (!state.web_closed && kinds.length === 0) return null;
  const what = state.web_closed ? "Web受付を全部" : `${kinds.map((p) => WEB_STOP_PLAN_LABELS[p]).join("・")}のWeb受付を`;

  return (
    <div className="bg-rose-50 border border-rose-200 rounded-xl px-3 py-2 text-xs text-rose-800 leading-relaxed">
      この日は<span className="font-medium">{what}</span>止めています（お客様の Web・LINE 予約だけ。電話の予約は入れられます）。
      <Link href="/admin/settings" className="ml-1 underline text-rose-700">
        変更は設定から
      </Link>
    </div>
  );
}
