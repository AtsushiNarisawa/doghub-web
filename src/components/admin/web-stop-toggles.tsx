"use client";

// 日ごとの画面の「この日のWeb受付」切り替え（宿泊・1日・半日をそれぞれ止める・2026-11-29 CEO）。
// 判定の決まりは lib/booking-rules.ts の「種類ごとのWeb受付停止」が正本。
// 止めるのはお客様の Web・LINE 予約だけ＝スタッフの電話予約は警告を見て入れられる。もう入っている予約は変わらない。

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { WEB_STOP_PLAN_LABELS, type WebStopPlan } from "@/lib/booking-rules";

export interface WebStopState {
  web_closed: boolean;
  web_stop_stay: boolean;
  web_stop_8h: boolean;
  web_stop_4h: boolean;
}

const COLUMN: Record<WebStopPlan, "web_stop_stay" | "web_stop_8h" | "web_stop_4h"> = {
  stay: "web_stop_stay",
  "8h": "web_stop_8h",
  "4h": "web_stop_4h",
};

const HINT: Record<WebStopPlan, string> = {
  stay: "その日の晩に泊まる新しい予約（連泊でまたぐ分も）。その日のチェックアウトは止めません",
  "8h": "日帰りの1日と、チェックアウト後の1日",
  "4h": "日帰りの半日と、チェックアウト後の半日",
};

export default function WebStopToggles({
  date,
  dateLabel,
  state,
  hasRow,
  editable,
  onSaved,
}: {
  /** "YYYY-MM-DD" */
  date: string;
  /** 「1月2日（土）」 */
  dateLabel: string;
  state: WebStopState;
  /** daily_capacity にその日の行があるか */
  hasRow: boolean;
  /** 過去の日は切り替えない */
  editable: boolean;
  onSaved: (next: WebStopState) => void;
}) {
  const [saving, setSaving] = useState<WebStopPlan | null>(null);
  const [error, setError] = useState("");

  const toggle = async (plan: WebStopPlan) => {
    if (!editable || saving) return;
    const col = COLUMN[plan];
    const next = !state[col];
    const name = WEB_STOP_PLAN_LABELS[plan];
    const message = next
      ? `${dateLabel}の「${name}」のWeb受付を止めますか？\n\n・止まるもの：${HINT[plan]}\n・お客様には「Webでのご予約を締め切りました。お電話でご相談ください」と出ます\n・スタッフは管理画面から引き続き入れられます\n・もう入っている予約は変わりません`
      : `${dateLabel}の「${name}」のWeb受付を再開しますか？`;
    if (!confirm(message)) return;

    setSaving(plan);
    setError("");
    // 行がない日は新しく作る。この切り替えは営業日にしか出さない（休業日は呼ばれない）ので、
    // 新しい行の closed=false（既定値）で営業の扱いが変わることはない。
    const { error: err } = hasRow
      ? await supabase.from("daily_capacity").update({ [col]: next }).eq("date", date)
      : await supabase.from("daily_capacity").insert({ date, [col]: next });
    setSaving(null);
    if (err) {
      console.error("[admin] web stop toggle error:", err);
      setError("保存できませんでした。時間をおいてもう一度お試しください");
      return;
    }
    onSaved({ ...state, [col]: next });
  };

  return (
    <div className="bg-white rounded-xl p-3">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="text-sm font-medium text-gray-700">この日のWeb受付</h3>
        <span className="text-[10px] text-gray-400">押すと切り替わります</span>
      </div>
      {state.web_closed ? (
        <p className="mt-2 text-xs text-gray-600 bg-gray-50 rounded-lg p-2">
          この日はWeb受付を<span className="font-medium">全部</span>止めています（設定画面の「Web受付停止」）。種類ごとの切り替えより優先されます。
        </p>
      ) : null}
      <div className="grid grid-cols-3 gap-2 mt-2">
        {(["stay", "8h", "4h"] as WebStopPlan[]).map((plan) => {
          const stopped = state.web_closed || state[COLUMN[plan]];
          return (
            <button
              key={plan}
              type="button"
              disabled={!editable || state.web_closed || saving !== null}
              onClick={() => toggle(plan)}
              className={`py-2 rounded-lg text-sm transition-colors ${
                stopped ? "bg-rose-50 text-rose-700 border border-rose-200" : "bg-green-50 text-green-700 border border-green-200"
              } ${!editable || state.web_closed ? "opacity-60" : "active:opacity-70"}`}
            >
              <span className="font-medium">{WEB_STOP_PLAN_LABELS[plan]}</span>
              <span className="block text-[11px]">{saving === plan ? "保存中…" : stopped ? "⨯ 停止中" : "● 受付中"}</span>
            </button>
          );
        })}
      </div>
      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
      <p className="mt-2 text-[10px] text-gray-400 leading-relaxed">
        止めるのはお客様のWeb・LINE予約だけです。電話の予約は管理画面から入れられます。
      </p>
    </div>
  );
}
