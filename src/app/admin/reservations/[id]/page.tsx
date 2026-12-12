"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { adminFetch } from "@/lib/admin-fetch";
import { fetchVisitOrdinals } from "@/lib/visit-count";
import { dogAgeDisplay, dogWeightDisplay } from "@/lib/dog-age";
import {
  afternoonOnlyDatesToCheck,
  findAfternoonOnlyViolation,
  afternoonOnlyStaffWarning,
} from "@/lib/booking-rules";
import {
  CHECKIN_ADDON_8H_FROM_OPTIONS,
  CHECKOUT_TIME_OPTIONS,
  checkinAddonLabel,
  checkoutAddonLabel,
  formatAddonTime,
} from "@/types/booking";
import { DestinationPicker } from "@/components/admin/destination-picker";
import { EmailStatusBadge } from "@/components/admin/email-status-badge";
import { MemoriesSection } from "@/components/admin/memories-section";
import { formatAttribution, type Attribution } from "@/lib/attribution";

interface Reservation {
  id: string;
  plan: string;
  date: string;
  checkin_time: string;
  checkout_date: string | null;
  // 宿泊に付けた半日・1日（2026-11-22〜）。CO後は CO日の部屋数に数える／CI前は数えない
  checkout_addon_plan: string | null;
  checkin_addon_plan: string | null;
  checkin_addon_from: string | null;
  checkin_extension_from: string | null;
  checkout_extension_until: string | null;
  // 宿泊のお迎え予定時刻（9:00〜11:00・目安・2026-12-01〜）。延長・半日/1日が付いていれば使わない
  checkout_time: string | null;
  status: string;
  total_price: number | null;
  extra_hours_fee: number;
  walk_option: boolean;
  referral_source: string | null;
  attribution: Attribution | null;
  notes: string | null;
  admin_notes: string | null;
  destination: string | null;
  source: string;
  dog_count: number;
  cancel_reason: string | null;
  created_at: string;
  customers: {
    id: string;
    last_name: string;
    first_name: string;
    last_name_kana: string;
    first_name_kana: string;
    phone: string;
    email: string;
    email_bounced: boolean;
    email_opt_out: boolean;
    // 口コミ依頼の除外フラグ。⚠️ DBは「送らない=true」で、画面は「送る」側に反転して見せる
    // （memory: project_review_request_opt_out_202607）
    review_request_opt_out: boolean;
    line_id: string | null;
    postal_code: string | null;
    address: string | null;
    total_visits: number;
  };
  reservation_dogs: {
    dogs: {
      id: string;
      name: string;
      breed: string;
      weight: number;
      age: number | null;
      // 年齢は生年月から自動計算し、無ければ申告日を添えて表示する（lib/dog-age.ts が正本）
      age_months?: number | null;
      birth_date?: string | null;
      updated_at?: string | null;
      sex: string;
      neutered: boolean;
      rabies_vaccine_expires_at: string | null;
      mixed_vaccine_expires_at: string | null;
      allergies: string | null;
      meal_notes: string | null;
      medication_notes: string | null;
    };
  }[];
}

const PLAN_LABELS: Record<string, string> = { spot: "スポット", "4h": "半日（4時間）", "8h": "1日（8時間）", stay: "宿泊" };
const PLAN_COLORS: Record<string, string> = {
  "4h": "bg-sky-100 text-sky-700",
  "8h": "bg-amber-100 text-amber-700",
  stay: "bg-purple-100 text-purple-700",
  spot: "bg-gray-100 text-gray-600",
};
const STATUS_MAP: Record<string, { label: string; color: string }> = {
  confirmed: { label: "確定", color: "bg-green-100 text-green-700" },
  pending: { label: "確認待ち", color: "bg-orange-100 text-orange-700" },
  completed: { label: "完了", color: "bg-blue-100 text-blue-700" },
  cancelled: { label: "キャンセル", color: "bg-gray-100 text-gray-500" },
  // ご連絡なくお越しにならなかった予約。お客様への通知は一切しない（2026-08-30 総点検 #15）
  no_show: { label: "無断キャンセル", color: "bg-gray-200 text-gray-700" },
};

export default function ReservationDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const [res, setRes] = useState<Reservation | null>(null);
  const [adminNotes, setAdminNotes] = useState("");
  const [destination, setDestination] = useState("");
  const [destEditing, setDestEditing] = useState(false);
  const [destSaved, setDestSaved] = useState(false);
  const [pastVisits, setPastVisits] = useState<{ id: string; date: string; plan: string }[]>([]);
  // この予約が何回目のご利用か（顧客の通算回数ではない）
  const [visitOrdinal, setVisitOrdinal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [memoSaved, setMemoSaved] = useState(false);
  const [memoEditing, setMemoEditing] = useState(false);
  // 備考（notes）はお客様の確認メール・予約変更画面に載る欄。スタッフメモ（admin_notes）とは別
  const [notes, setNotes] = useState("");
  const [notesEditing, setNotesEditing] = useState(false);
  const [notesSaved, setNotesSaved] = useState(false);
  const [rescheduling, setRescheduling] = useState(false);
  const [newDate, setNewDate] = useState("");
  const [newCheckinTime, setNewCheckinTime] = useState("");
  const [newCheckoutDate, setNewCheckoutDate] = useState("");
  const [composing, setComposing] = useState(false);
  // 半日・1日の付け外し（宿泊のみ）
  const [addonEditing, setAddonEditing] = useState(false);
  const [coAddonInput, setCoAddonInput] = useState<"" | "4h" | "8h">("");
  const [ciAddonInput, setCiAddonInput] = useState<"" | "4h" | "8h">("");
  const [ciAddonFromInput, setCiAddonFromInput] = useState("07:00");
  // お迎えの予定時刻（宿泊・延長/半日/1日なし）
  const [coTimeEditing, setCoTimeEditing] = useState(false);
  const [coTimeInput, setCoTimeInput] = useState("");
  // 毎朝の要返信チェックが作った返信の下書き（reservation_reply_drafts・2026-11-06）
  const [replyDraft, setReplyDraft] = useState<{ subject: string; body: string; confirm_note: string | null } | null>(null);
  const [msgSubject, setMsgSubject] = useState("");
  const [msgBody, setMsgBody] = useState("");
  const [sendingMsg, setSendingMsg] = useState(false);
  const [savingOptOut, setSavingOptOut] = useState(false);
  const [optOutSaved, setOptOutSaved] = useState(false);

  useEffect(() => { fetchReservation(); }, [id]);

  // 下書きが読めないときは無いものとして扱う（画面を止めない）
  const fetchReplyDraft = async () => {
    const { data, error } = await supabase
      .from("reservation_reply_drafts" as never)
      .select("subject, body, confirm_note")
      .eq("reservation_id", id)
      .maybeSingle();
    setReplyDraft(error || !data ? null : (data as unknown as { subject: string; body: string; confirm_note: string | null }));
  };
  useEffect(() => { fetchReplyDraft(); }, [id]);

  const discardReplyDraft = async () => {
    await supabase.from("reservation_reply_drafts" as never).delete().eq("reservation_id", id);
    setReplyDraft(null);
  };

  const fetchReservation = async () => {
    const { data } = await supabase
      .from("reservations")
      .select("*, customers!inner(*), reservation_dogs(dogs(*))")
      .eq("id", id)
      .single();

    if (data) {
      setRes(data as unknown as Reservation);
      setAdminNotes(data.admin_notes || "");
      setNotes(data.notes || "");
      setDestination(data.destination || "");
      const customerId = (data as unknown as Reservation).customers.id;
      const { data: history } = await supabase
        .from("reservations")
        .select("id, date, plan, status")
        .eq("customer_id", customerId)
        .neq("id", id)
        .in("status", ["confirmed", "completed"])
        .order("date", { ascending: false })
        .limit(10);
      setPastVisits(history || []);
      // 「◯回目」はこの予約が何回目か（来店日順）。顧客の通算回数だと同じ方の予約が全部同じ数字になる。
      // pastVisits は履歴リスト表示用に別途保持。
      setVisitOrdinal((await fetchVisitOrdinals([customerId]))[id as string] ?? 0);
    }
    setLoading(false);
  };

  const updateStatus = async (newStatus: string) => {
    if (newStatus === "cancelled" && !confirm("この予約をキャンセルしますか？")) return;
    // 「無断キャンセル」はお客様の履歴に残る記録なので、必ず確認してから。
    // この操作でお客様にメール・LINEが飛ぶことはない（api/admin/update-status の notifyCustomer）。
    if (
      newStatus === "no_show" &&
      !confirm("この予約を「無断キャンセル」として記録しますか？\n\nご連絡なくお越しにならなかった場合の記録です。\nお客様にはメールもLINEも送りません。")
    )
      return;
    setSaving(true);
    try {
      const resp = await adminFetch("/api/admin/update-status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reservation_id: id, status: newStatus }),
      });
      if (!resp.ok) {
        const data = await resp.json().catch(() => ({}));
        alert(data.error || "更新に失敗しました");
      }
      await fetchReservation();
    } catch {
      alert("通信エラーが発生しました");
    }
    setSaving(false);
  };

  // 口コミ依頼のオン/オフ（総点検 #18）。
  // 従来は顧客詳細画面まで2画面移動しないと切り替えられず、お礼を送る直前に止められなかった。
  //
  // 🔴 向きに注意（memory: project_review_request_opt_out_202607）:
  //    画面のチェック    = 「口コミ依頼を送る」… 既定オン
  //    DBの列 review_request_opt_out = 「送らない」… 画面の逆
  //    したがって送る(send=true) のとき DB には false を書く。
  // 判定ロジック（lib/review-opt-out.ts）は一切変更していない。書き込む列も顧客詳細と同じ。
  const toggleReviewRequest = async (send: boolean) => {
    if (!res) return;
    const nextOptOut = !send;
    setSavingOptOut(true);
    setOptOutSaved(false);
    const { error } = await supabase
      .from("customers")
      .update({ review_request_opt_out: nextOptOut })
      .eq("id", res.customers.id);
    setSavingOptOut(false);
    if (error) {
      alert(`保存に失敗しました: ${error.message}`);
      return;
    }
    setRes((prev) =>
      prev ? { ...prev, customers: { ...prev.customers, review_request_opt_out: nextOptOut } } : prev,
    );
    setOptOutSaved(true);
    setTimeout(() => setOptOutSaved(false), 3000);
  };

  const startAddonEdit = () => {
    if (!res) return;
    setCoAddonInput((res.checkout_addon_plan as "4h" | "8h" | null) || "");
    setCiAddonInput((res.checkin_addon_plan as "4h" | "8h" | null) || "");
    setCiAddonFromInput(res.checkin_addon_from?.slice(0, 5) || "07:00");
    setAddonEditing(true);
  };

  // お迎えの予定時刻を入れる／直す／未定に戻す（api/admin/set-checkout-time）。部屋数・料金・通知は動かない
  const saveCheckoutTime = async () => {
    if (!res) return;
    if ((res.checkout_time || "").slice(0, 5) === coTimeInput) {
      setCoTimeEditing(false);
      return;
    }
    setSaving(true);
    try {
      const resp = await adminFetch("/api/admin/set-checkout-time", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reservation_id: id, time: coTimeInput || null }),
      });
      if (!resp.ok) {
        const data = await resp.json().catch(() => ({}));
        alert(data.error || "保存に失敗しました");
        return;
      }
      setCoTimeEditing(false);
      await fetchReservation();
    } finally {
      setSaving(false);
    }
  };

  // 半日・1日を付ける／外す（api/admin/set-addon）。CO後は CO日の部屋数が動く。お客様への通知はしない。
  const saveAddon = async () => {
    if (!res) return;
    const calls: { side: "checkout" | "checkin"; plan: "4h" | "8h" | null; from?: string }[] = [];
    if ((res.checkout_addon_plan || "") !== coAddonInput) {
      calls.push({ side: "checkout", plan: coAddonInput || null });
    }
    const ciFrom = ciAddonInput === "4h" ? "10:00" : ciAddonFromInput;
    if (
      (res.checkin_addon_plan || "") !== ciAddonInput ||
      (ciAddonInput && (res.checkin_addon_from || "").slice(0, 5) !== ciFrom)
    ) {
      calls.push({ side: "checkin", plan: ciAddonInput || null, from: ciFrom });
    }
    if (calls.length === 0) {
      setAddonEditing(false);
      return;
    }
    setSaving(true);
    try {
      for (const c of calls) {
        const resp = await adminFetch("/api/admin/set-addon", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ reservation_id: id, ...c }),
        });
        if (!resp.ok) {
          const data = await resp.json().catch(() => ({}));
          alert(data.error || "変更に失敗しました");
          break;
        }
      }
      setAddonEditing(false);
      await fetchReservation();
    } catch {
      alert("通信エラー");
    }
    setSaving(false);
  };

  const startReschedule = () => {
    if (!res) return;
    setNewDate(res.date);
    setNewCheckinTime(res.checkin_time?.slice(0, 5) || "");
    setNewCheckoutDate(res.checkout_date || "");
    setRescheduling(true);
  };

  const saveReschedule = async () => {
    if (!newDate || !res) return;

    // 午後から営業（宿泊のみ）の日のルールに触れる変更先なら、確認のうえで変更できる
    // （お客様のWeb予約では止めている日程。判定式は lib/booking-rules.ts が正本）。
    const nextBooking = {
      plan: res.plan,
      date: newDate,
      checkoutDate: res.plan === "stay" ? newCheckoutDate || res.checkout_date : null,
      checkinTime: newCheckinTime || res.checkin_time,
    };
    const aoCheckDates = afternoonOnlyDatesToCheck(nextBooking);
    if (aoCheckDates.length > 0) {
      const { data: aoRows } = await supabase
        .from("daily_capacity")
        .select("date")
        .in("date", aoCheckDates)
        .eq("afternoon_only", true);
      const aoDates = new Set((aoRows || []).map((r) => r.date));
      const violation = findAfternoonOnlyViolation(nextBooking, (d) => aoDates.has(d));
      if (violation && !confirm(`${afternoonOnlyStaffWarning(violation)}\n\nこのまま日程を変更しますか？`)) {
        return;
      }
    }

    setSaving(true);
    try {
      const resp = await adminFetch("/api/admin/reschedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reservation_id: id,
          new_date: newDate,
          new_checkin_time: newCheckinTime,
          new_checkout_date: newCheckoutDate || undefined,
        }),
      });
      if (resp.ok) {
        setRescheduling(false);
        await fetchReservation();
      } else {
        const data = await resp.json().catch(() => ({}));
        alert(data.error || "変更に失敗しました");
      }
    } catch {
      alert("通信エラー");
    }
    setSaving(false);
  };

  const saveAdminNotes = async () => {
    setSaving(true);
    setMemoSaved(false);
    const { error } = await supabase
      .from("reservations")
      .update({ admin_notes: adminNotes })
      .eq("id", id);
    setSaving(false);
    if (error) {
      alert("メモの保存に失敗しました");
    } else {
      setMemoEditing(false);
      setMemoSaved(true);
      setTimeout(() => setMemoSaved(false), 3000);
    }
  };

  // 備考の修正。保存してもお客様にメールは送らない（送り済みの確認メールは古い内容のまま）
  const saveNotes = async () => {
    if (!res) return;
    setSaving(true);
    setNotesSaved(false);
    const value = notes.trim() || null;
    const { error } = await supabase
      .from("reservations")
      .update({ notes: value })
      .eq("id", id);
    setSaving(false);
    if (error) {
      alert("備考の保存に失敗しました");
    } else {
      setRes({ ...res, notes: value });
      setNotes(value || "");
      setNotesEditing(false);
      setNotesSaved(true);
      setTimeout(() => setNotesSaved(false), 3000);
    }
  };

  const saveDestination = async () => {
    setSaving(true);
    setDestSaved(false);
    const { error } = await supabase
      .from("reservations")
      .update({ destination: destination.trim() || null })
      .eq("id", id);
    setSaving(false);
    if (error) {
      alert("行き先の保存に失敗しました");
    } else {
      setDestEditing(false);
      setDestSaved(true);
      setTimeout(() => setDestSaved(false), 3000);
    }
  };

  const openCompose = () => {
    if (!res) return;
    const dateLabel = (() => {
      const dt = new Date(res.date + "T00:00:00");
      return `${dt.getMonth() + 1}月${dt.getDate()}日`;
    })();
    setMsgSubject(replyDraft?.subject || `【DogHub箱根仙石原】ご予約について（${dateLabel}）`);
    setMsgBody(replyDraft?.body || "");
    setComposing(true);
  };

  const sendMessage = async () => {
    if (!msgSubject.trim() || !msgBody.trim()) {
      alert("件名と本文を入力してください");
      return;
    }
    if (!confirm(`${res?.customers.email} にメールを送信しますか？`)) return;
    setSendingMsg(true);
    try {
      const resp = await adminFetch("/api/admin/send-message", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reservation_id: id,
          subject: msgSubject.trim(),
          body: msgBody.trim(),
        }),
      });
      const data = await resp.json();
      if (resp.ok) {
        alert(`${data.sent_to} にメールを送信しました`);
        // 画面を開いた後に下書きが作られた場合も残さない（11-21 森田様の件）＝表示に関係なく必ず消す
        await discardReplyDraft();
        setComposing(false);
        setMsgSubject("");
        setMsgBody("");
        await fetchReservation();
      } else {
        alert(`送信失敗: ${data.error}`);
      }
    } catch {
      alert("通信エラーが発生しました");
    }
    setSendingMsg(false);
  };

  const fmtDate = (d: string) => {
    const date = new Date(d + "T00:00:00");
    return `${date.getMonth() + 1}/${date.getDate()}（${"日月火水木金土"[date.getDay()]}）`;
  };

  if (loading) {
    return (
      <div className="py-16 text-center">
        <div className="animate-spin w-6 h-6 border-2 border-[#B87942] border-t-transparent rounded-full mx-auto" />
      </div>
    );
  }

  if (!res) return <p className="text-center text-gray-500 py-8">予約が見つかりません</p>;

  const customer = res.customers;
  const dogs = res.reservation_dogs.map((rd) => rd.dogs);
  const planColor = PLAN_COLORS[res.plan] || PLAN_COLORS.spot;

  // 日付ベースの自動完了判定
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const endDate = res.plan === "stay" && res.checkout_date
    ? new Date(res.checkout_date + "T00:00:00")
    : new Date(res.date + "T00:00:00");
  const isPast = endDate < today;
  const effectiveStatus = (res.status === "confirmed" && isPast) ? "completed" : res.status;
  const status = STATUS_MAP[effectiveStatus] || STATUS_MAP.confirmed;
  const stayNights = res.plan === "stay" && res.checkout_date
    ? Math.max(1, Math.round((new Date(res.checkout_date).getTime() - new Date(res.date).getTime()) / 86400000))
    : 0;

  return (
    <div className="space-y-3">
      {/* ヘッダー: 戻る + ステータスバッジ */}
      <div className="flex items-center justify-between">
        <button onClick={() => router.back()} className="text-sm text-gray-500 flex items-center gap-1">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
          戻る
        </button>
        <div className="flex items-center gap-1.5">
          {res.source === "line" && (
            <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-green-100 text-green-700 border border-green-300">
              LINE予約
            </span>
          )}
          {res.source === "web" && (
            <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-blue-100 text-blue-700 border border-blue-300">
              WEB予約
            </span>
          )}
          {res.source === "phone" && (
            <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-gray-100 text-gray-600">
              電話予約
            </span>
          )}
          {res.source === "walk_in" && (
            <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-amber-100 text-amber-700 border border-amber-300">
              来店予約
            </span>
          )}
          <span className={`text-sm px-3 py-1 rounded-full font-medium ${status.color}`}>{status.label}</span>
        </div>
      </div>

      {/* 確認待ちアクション */}
      {res.status === "pending" && (
        <div className="bg-orange-50 border border-orange-200 rounded-xl p-4 space-y-2">
          <p className="text-sm font-medium text-orange-700">この予約は確認待ちです</p>
          <button
            onClick={() => updateStatus("confirmed")}
            disabled={saving}
            className="w-full py-3 bg-green-600 text-white rounded-xl text-sm font-medium active:bg-green-700 disabled:opacity-50"
          >
            {saving ? "処理中..." : "予約を確定する"}
          </button>
          <button
            onClick={() => updateStatus("cancelled")}
            disabled={saving}
            className="w-full py-2.5 border border-red-300 text-red-600 rounded-xl text-xs active:bg-red-50 disabled:opacity-50"
          >
            キャンセルする
          </button>
        </div>
      )}

      {/* メインカード: お客様 + 予約概要 */}
      <div className="bg-white rounded-xl p-4">
        {/* お客様名 + 電話 */}
        <div className="flex items-start justify-between mb-3">
          <div>
            <p className="text-lg font-medium text-gray-800">
              {customer.last_name} {customer.first_name} 様
            </p>
            <p className="text-xs text-gray-400">
              {customer.last_name_kana} {customer.first_name_kana}
              {visitOrdinal >= 2 ? (
                <span className="ml-2 text-blue-500">{visitOrdinal}回目</span>
              ) : null}
            </p>
          </div>
          <a href={`tel:${customer.phone}`} className="text-sm text-[#B87942] font-medium" onClick={(e) => e.stopPropagation()}>
            {customer.phone}
          </a>
        </div>

        {/* 予約概要: プラン + 日時 */}
        {rescheduling ? (
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 mb-3 space-y-2">
            <p className="text-sm font-medium text-amber-800">日程変更</p>
            <div>
              <label className="text-xs text-gray-500">日付</label>
              <input type="date" value={newDate} onChange={(e) => setNewDate(e.target.value)}
                className="w-full mt-1 px-3 py-2 text-sm border border-gray-200 rounded-lg focus:border-[#B87942] focus:outline-none" />
            </div>
            <div>
              <label className="text-xs text-gray-500">チェックイン時間</label>
              <input type="time" value={newCheckinTime} onChange={(e) => setNewCheckinTime(e.target.value)}
                className="w-full mt-1 px-3 py-2 text-sm border border-gray-200 rounded-lg focus:border-[#B87942] focus:outline-none" />
            </div>
            {res.plan === "stay" && (
              <div>
                <label className="text-xs text-gray-500">チェックアウト日</label>
                <input type="date" value={newCheckoutDate} onChange={(e) => setNewCheckoutDate(e.target.value)}
                  min={newDate}
                  className="w-full mt-1 px-3 py-2 text-sm border border-gray-200 rounded-lg focus:border-[#B87942] focus:outline-none" />
              </div>
            )}
            <div className="flex gap-2">
              <button onClick={saveReschedule} disabled={saving}
                className="flex-1 py-2 bg-[#B87942] text-white text-sm rounded-lg font-medium disabled:opacity-50">
                {saving ? "変更中..." : "変更を保存"}
              </button>
              <button onClick={() => setRescheduling(false)}
                className="px-4 py-2 bg-gray-100 text-sm text-gray-500 rounded-lg">
                キャンセル
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2 mb-3 flex-wrap">
            <span className={`text-sm px-2 py-1 rounded font-medium ${planColor}`}>{PLAN_LABELS[res.plan]}</span>
            <span className="text-sm text-gray-700">{fmtDate(res.date)} {res.checkin_time.slice(0, 5)}</span>
            {res.checkout_date && (
              <span className="text-sm text-gray-500">→ CO {fmtDate(res.checkout_date)}{stayNights > 1 ? `（${stayNights}泊）` : ""}</span>
            )}
            {res.status !== "cancelled" && (
              <button onClick={startReschedule} className="text-xs text-[#B87942] font-medium ml-1">
                日程変更
              </button>
            )}
          </div>
        )}
        {res.walk_option && <p className="text-xs text-[#B87942] mb-2">🐕 お散歩オプションあり</p>}

        {/* お迎えの予定時刻（宿泊・2026-12-01〜）。「時間帯ごとのお部屋」図の迎の数に使う。
            延長・半日/1日が付いていればその時刻がお迎え＝ここでは入れない */}
        {res.plan === "stay" && res.checkout_date && (
          res.checkout_extension_until || res.checkout_addon_plan ? (
            <p className="text-xs text-gray-500 mb-2">
              🏠 お迎え：
              {res.checkout_extension_until
                ? `延長の ${formatAddonTime(res.checkout_extension_until)} まで`
                : `${checkoutAddonLabel(res.checkout_addon_plan)} の終わりまで`}
            </p>
          ) : coTimeEditing ? (
            <div className="flex items-center gap-2 mb-2 flex-wrap">
              <span className="text-xs text-gray-500">🏠 お迎え予定</span>
              <select
                value={coTimeInput}
                onChange={(e) => setCoTimeInput(e.target.value)}
                className="px-2 py-1.5 text-sm border border-gray-200 rounded-lg bg-white"
              >
                <option value="">未定（9:00〜11:00）</option>
                {CHECKOUT_TIME_OPTIONS.map((t) => (
                  <option key={t} value={t}>{formatAddonTime(t)}ごろ</option>
                ))}
              </select>
              <button onClick={saveCheckoutTime} disabled={saving}
                className="px-3 py-1.5 bg-[#B87942] text-white text-xs rounded-lg font-medium disabled:opacity-50">
                {saving ? "保存中..." : "保存"}
              </button>
              <button onClick={() => setCoTimeEditing(false)} className="px-3 py-1.5 bg-gray-100 text-xs text-gray-500 rounded-lg">
                キャンセル
              </button>
              <p className="w-full text-[11px] text-gray-400">9:00〜11:00の中なら料金は変わりません。お客様にメール・LINE は送られません。</p>
            </div>
          ) : (
            <div className="flex items-center gap-2 mb-2">
              <p className={`text-xs ${res.checkout_time ? "text-gray-700" : "text-gray-400"}`}>
                🏠 お迎え予定：{res.checkout_time ? `${formatAddonTime(res.checkout_time)}ごろ` : "未定（9:00〜11:00）"}
              </p>
              {(res.status === "confirmed" || res.status === "pending") && (
                <button
                  onClick={() => {
                    setCoTimeInput((res.checkout_time || "").slice(0, 5));
                    setCoTimeEditing(true);
                  }}
                  className="text-xs text-[#B87942] font-medium ml-1"
                >
                  {res.checkout_time ? "変更" : "入れる"}
                </button>
              )}
            </div>
          )
        )}

        {/* 宿泊に付けた半日・1日（2026-11-22〜 確定扱い）。電話・LINE で受けた付け外しはここで行う */}
        {res.plan === "stay" && res.checkout_date && (
          addonEditing ? (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 mb-3 space-y-2">
              <p className="text-sm font-medium text-amber-800">半日・1日を付ける／外す</p>
              <div>
                <label className="text-xs text-gray-500">チェックイン前（部屋数は変わりません）</label>
                <select
                  value={ciAddonInput}
                  onChange={(e) => setCiAddonInput(e.target.value as "" | "4h" | "8h")}
                  disabled={!!res.checkin_extension_from}
                  className="w-full mt-1 px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white"
                >
                  <option value="">なし</option>
                  <option value="4h">半日（10:00〜）</option>
                  <option value="8h">1日</option>
                </select>
                {ciAddonInput === "8h" && (
                  <select
                    value={ciAddonFromInput}
                    onChange={(e) => setCiAddonFromInput(e.target.value)}
                    className="w-full mt-1 px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white"
                  >
                    {CHECKIN_ADDON_8H_FROM_OPTIONS.map((t) => (
                      <option key={t} value={t}>{t}から</option>
                    ))}
                  </select>
                )}
                {res.checkin_extension_from && (
                  <p className="text-xs text-gray-500 mt-1">早預かり（{res.checkin_extension_from.slice(0, 5)}〜）が付いているため選べません</p>
                )}
              </div>
              <div>
                <label className="text-xs text-gray-500">チェックアウト後（チェックアウト日の部屋数に頭数分を数えます）</label>
                <select
                  value={coAddonInput}
                  onChange={(e) => setCoAddonInput(e.target.value as "" | "4h" | "8h")}
                  disabled={!!res.checkout_extension_until}
                  className="w-full mt-1 px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white"
                >
                  <option value="">なし</option>
                  <option value="4h">半日（〜15:00）</option>
                  <option value="8h">1日（〜17:00）</option>
                </select>
                {res.checkout_extension_until && (
                  <p className="text-xs text-gray-500 mt-1">延長預かり（〜{res.checkout_extension_until.slice(0, 5)}）が付いているため選べません</p>
                )}
              </div>
              <p className="text-xs text-gray-500">※お客様にメール・LINE は送られません。定休日・臨時休業のチェックアウト日には付けられません。</p>
              <div className="flex gap-2">
                <button onClick={saveAddon} disabled={saving}
                  className="flex-1 py-2 bg-[#B87942] text-white text-sm rounded-lg font-medium disabled:opacity-50">
                  {saving ? "保存中..." : "保存"}
                </button>
                <button onClick={() => setAddonEditing(false)}
                  className="px-4 py-2 bg-gray-100 text-sm text-gray-500 rounded-lg">
                  キャンセル
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-start gap-2 mb-2 flex-wrap">
              <div className="text-xs text-[#B87942] space-y-0.5">
                {checkinAddonLabel(res.checkin_addon_plan, res.checkin_addon_from) && (
                  <p>🕒 {checkinAddonLabel(res.checkin_addon_plan, res.checkin_addon_from)}</p>
                )}
                {checkoutAddonLabel(res.checkout_addon_plan) && (
                  <p>🕒 {checkoutAddonLabel(res.checkout_addon_plan)}</p>
                )}
                {!res.checkin_addon_plan && !res.checkout_addon_plan && (
                  <p className="text-gray-400">半日・1日の付け足し なし</p>
                )}
              </div>
              {(res.status === "confirmed" || res.status === "pending") && (
                <button onClick={startAddonEdit} className="text-xs text-[#B87942] font-medium ml-1">
                  半日・1日を変更
                </button>
              )}
            </div>
          )
        )}

        {/* キャンセル理由 */}
        {res.status === "cancelled" && res.cancel_reason && (
          <div className="bg-red-50 rounded-lg px-3 py-2 mb-3">
            <p className="text-xs text-red-500 mb-0.5">キャンセル理由</p>
            <p className="text-sm text-red-700">{res.cancel_reason}</p>
          </div>
        )}

        {/* 備考（お客様の確認メールに載る欄。スタッフも修正できる） */}
        {notesEditing ? (
          <div className="bg-gray-50 rounded-lg px-3 py-2 mb-3">
            <p className="text-xs text-gray-500 mb-1">📝 備考</p>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={4}
              autoFocus
              maxLength={2000}
              className="w-full p-3 rounded-lg border border-gray-200 bg-white text-sm focus:border-[#B87942] focus:outline-none resize-none"
            />
            <p className="text-xs text-gray-500 mt-1">
              ※備考はお客様の予約確認メール・予約変更画面に表示される欄です。お客様に見せない内容はスタッフメモへ。<br />
              ※保存してもお客様にメールは送られません（送信済みのメールは修正前の内容のままです）。
            </p>
            <div className="flex items-center gap-2 mt-2">
              <button
                onClick={saveNotes}
                disabled={saving}
                className="px-4 py-2 rounded-lg bg-[#B87942] text-white text-sm font-medium active:bg-[#A06830] disabled:opacity-50"
              >
                {saving ? "保存中..." : "保存"}
              </button>
              <button
                onClick={() => { setNotesEditing(false); setNotes(res.notes || ""); }}
                className="px-4 py-2 rounded-lg bg-gray-100 text-sm text-gray-500 active:bg-gray-200"
              >
                キャンセル
              </button>
            </div>
          </div>
        ) : res.notes ? (
          <div className="bg-gray-50 rounded-lg px-3 py-2 mb-3">
            <p className="text-xs text-gray-500 mb-0.5">📝 備考</p>
            <p className="text-sm text-gray-700 whitespace-pre-wrap">{res.notes}</p>
            <div className="flex items-center gap-4 mt-2">
              <button
                onClick={() => setNotesEditing(true)}
                className="text-xs text-[#B87942] font-medium active:text-[#A06830]"
              >
                備考を修正
              </button>
              {customer.email && !composing && (
                <button
                  onClick={openCompose}
                  className="text-xs text-[#B87942] font-medium active:text-[#A06830]"
                >
                  ✉ この内容に返信する
                </button>
              )}
              {notesSaved && <span className="text-xs text-green-600">保存しました</span>}
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-3 mb-3">
            <button
              onClick={() => setNotesEditing(true)}
              className="text-xs text-[#B87942] font-medium active:text-[#A06830]"
            >
              + 備考を入力
            </button>
            {notesSaved && <span className="text-xs text-green-600">保存しました</span>}
          </div>
        )}

        {/* 区切り線 */}
        <div className="border-t border-gray-100 pt-3">
          {/* ワンちゃん一覧 */}
          <div className="space-y-3">
            {dogs.map((dog, i) => {
              const sexLabel = dog.sex === "male" ? "オス" : dog.sex === "female" ? "メス" : "";
              // 年齢は生年月があれば自動計算、無ければ「◯月◯日 申告」を添える（lib/dog-age.ts）
              const details = [dog.breed, sexLabel, dogAgeDisplay(dog), dogWeightDisplay(dog.weight, dog.updated_at), dog.neutered ? "去勢済" : ""].filter(Boolean).join(" / ");
              const hasAlert = dog.allergies || dog.meal_notes || dog.medication_notes;
              return (
                <div key={i}>
                  <div className="flex items-center justify-between">
                    <p className="text-base font-medium text-gray-800">
                      {dogs.length > 1 && <span className="text-gray-400 mr-1">{i + 1}.</span>}
                      {dog.name}
                    </p>
                    {hasAlert && <span className="text-xs px-1.5 py-0.5 rounded bg-gray-100 text-gray-600">⚠ 注意事項</span>}
                  </div>
                  <p className="text-sm text-gray-500">{details}</p>

                  {hasAlert && (
                    <div className="mt-1.5 bg-gray-50 rounded-lg px-3 py-2 text-sm space-y-1">
                      <p className="text-gray-600 font-medium text-xs">⚠ 注意事項</p>
                      {dog.allergies && <p className="text-gray-700">{dog.allergies}</p>}
                      {dog.meal_notes && <p className="text-gray-700">{dog.meal_notes}</p>}
                      {dog.medication_notes && <p className="text-gray-700">{dog.medication_notes}</p>}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 返信の下書きのお知らせ */}
      {replyDraft && !composing && customer.email && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
          <p className="text-sm font-medium text-amber-900 mb-1">✉ 返信の下書きがあります</p>
          {replyDraft.confirm_note && (
            <p className="text-sm text-red-700 mb-2">送信前に確認: {replyDraft.confirm_note}</p>
          )}
          <div className="flex gap-2 mt-2">
            <button
              onClick={openCompose}
              className="flex-1 py-2.5 rounded-lg bg-[#B87942] text-white text-sm font-medium active:bg-[#A06830]"
            >
              下書きを開く
            </button>
            <button
              onClick={() => { if (confirm("この下書きを捨てますか？")) discardReplyDraft(); }}
              className="px-4 py-2.5 rounded-lg border border-gray-200 text-sm text-gray-500 active:bg-gray-50"
            >
              捨てる
            </button>
          </div>
        </div>
      )}

      {/* メッセージ送信フォーム */}
      {composing && customer.email && (
        <div className="bg-white rounded-xl p-4 border-2 border-[#B87942]">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm font-medium text-gray-700">✉ お客様にメッセージを送信</p>
            <button
              onClick={() => setComposing(false)}
              disabled={sendingMsg}
              className="text-xs text-gray-400 active:text-gray-600"
            >
              閉じる
            </button>
          </div>

          <p className="text-xs text-gray-500 mb-1">宛先</p>
          <p className="text-sm text-gray-700 mb-1 break-all">{customer.email}</p>
          {(customer.email_bounced || customer.email_opt_out) && (
            <div className="mb-3">
              <EmailStatusBadge bounced={customer.email_bounced} optedOut={customer.email_opt_out} />
              <p className="text-xs text-red-600 mt-1">
                {customer.email_bounced
                  ? "このアドレスは過去に不達（宛先不明）でした。送信しても届かない可能性が高いです。"
                  : "このお客様はメール配信を停止しています。送信前にご確認ください。"}
              </p>
            </div>
          )}

          {res.notes && (
            <div className="bg-gray-50 rounded-lg px-3 py-2 mb-3">
              <p className="text-xs text-gray-500 mb-0.5">お客様の備考（参考）</p>
              <p className="text-sm text-gray-700 whitespace-pre-wrap">{res.notes}</p>
            </div>
          )}

          {replyDraft?.confirm_note && (
            <div className="bg-red-50 rounded-lg px-3 py-2 mb-3">
              <p className="text-sm text-red-700">送信前に確認: {replyDraft.confirm_note}</p>
            </div>
          )}

          <label className="text-xs text-gray-500">件名</label>
          <input
            type="text"
            value={msgSubject}
            onChange={(e) => setMsgSubject(e.target.value)}
            disabled={sendingMsg}
            maxLength={200}
            className="w-full mt-1 mb-3 px-3 py-2 text-sm border border-gray-200 rounded-lg focus:border-[#B87942] focus:outline-none disabled:bg-gray-50"
          />

          <label className="text-xs text-gray-500">本文</label>
          <textarea
            value={msgBody}
            onChange={(e) => setMsgBody(e.target.value)}
            disabled={sendingMsg}
            rows={8}
            maxLength={5000}
            placeholder={`${customer.last_name}様\n\nこの度はご予約いただきありがとうございます。\n\nご要望の件についてですが…\n\nDogHub箱根仙石原`}
            className="w-full mt-1 p-3 text-sm border border-gray-200 rounded-lg focus:border-[#B87942] focus:outline-none resize-none disabled:bg-gray-50"
          />
          <p className="text-xs text-gray-400 mt-1 mb-3">
            ※メール下部に予約内容（プラン・日付・ワンちゃん名）が自動で添付されます。<br />
            ※署名・連絡先は自動で付与されます。
          </p>

          <div className="flex gap-2 pb-20">
            <button
              onClick={sendMessage}
              disabled={sendingMsg || !msgSubject.trim() || !msgBody.trim()}
              className="flex-1 py-3 bg-[#B87942] text-white text-sm rounded-lg font-medium active:bg-[#A06830] disabled:opacity-50"
            >
              {sendingMsg ? "送信中..." : "メールを送信"}
            </button>
            <button
              onClick={() => setComposing(false)}
              disabled={sendingMsg}
              className="px-4 py-3 bg-gray-100 text-sm text-gray-500 rounded-lg disabled:opacity-50"
            >
              キャンセル
            </button>
          </div>
        </div>
      )}

      {/* 思い出の動画・写真（記念ショート動画 1段目・2026-11-28 S84）。載せた回だけ翌朝のお礼にリンクが付く */}
      <MemoriesSection reservationId={res.id} isCancelled={res.status === "cancelled"} />

      {/* 行き先（来店時にスタッフが後から入力する導線） */}
      <div className="bg-white rounded-xl p-4">
        <p className="text-xs font-medium text-gray-500 mb-2">行き先</p>
        {destEditing ? (
          <>
            <DestinationPicker plan={res.plan} value={destination} onChange={setDestination} />
            <div className="flex items-center gap-2 mt-3">
              <button
                onClick={saveDestination}
                disabled={saving}
                className="px-4 py-2 rounded-lg bg-[#B87942] text-white text-sm font-medium active:bg-[#A06830] disabled:opacity-50"
              >
                {saving ? "保存中..." : "保存"}
              </button>
              <button
                onClick={() => { setDestEditing(false); setDestination(res?.destination || ""); }}
                className="px-4 py-2 rounded-lg bg-gray-100 text-sm text-gray-500 active:bg-gray-200"
              >
                キャンセル
              </button>
            </div>
          </>
        ) : destination ? (
          <>
            <div className="bg-gray-50 rounded-lg p-3 text-sm text-gray-700">
              {destination}
            </div>
            <div className="flex items-center gap-3 mt-2">
              <button
                onClick={() => setDestEditing(true)}
                className="text-xs text-[#B87942] font-medium active:text-[#A06830]"
              >
                行き先を修正
              </button>
              {destSaved && <span className="text-xs text-green-600">保存しました</span>}
            </div>
          </>
        ) : (
          <div className="flex items-center gap-3">
            <button
              onClick={() => setDestEditing(true)}
              className="text-sm text-[#B87942] font-medium active:text-[#A06830]"
            >
              + 行き先を入力
            </button>
            {destSaved && <span className="text-xs text-green-600">保存しました</span>}
          </div>
        )}
      </div>

      {/* スタッフメモ */}
      <div className="bg-white rounded-xl p-4">
        <p className="text-xs font-medium text-gray-500 mb-2">スタッフメモ</p>
        {memoEditing ? (
          <>
            <textarea
              value={adminNotes}
              onChange={(e) => setAdminNotes(e.target.value)}
              placeholder="メモを入力..."
              rows={4}
              autoFocus
              className="w-full p-3 rounded-lg border border-gray-200 text-sm focus:border-[#B87942] focus:outline-none resize-none"
            />
            <div className="flex items-center gap-2 mt-2">
              <button
                onClick={saveAdminNotes}
                disabled={saving}
                className="px-4 py-2 rounded-lg bg-[#B87942] text-white text-sm font-medium active:bg-[#A06830] disabled:opacity-50"
              >
                {saving ? "保存中..." : "保存"}
              </button>
              <button
                onClick={() => { setMemoEditing(false); setAdminNotes(res?.admin_notes || ""); }}
                className="px-4 py-2 rounded-lg bg-gray-100 text-sm text-gray-500 active:bg-gray-200"
              >
                キャンセル
              </button>
            </div>
          </>
        ) : adminNotes ? (
          <>
            <div className="bg-gray-50 rounded-lg p-3 text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">
              {adminNotes}
            </div>
            <div className="flex items-center gap-3 mt-2">
              <button
                onClick={() => setMemoEditing(true)}
                className="text-xs text-[#B87942] font-medium active:text-[#A06830]"
              >
                メモを修正
              </button>
              {memoSaved && <span className="text-xs text-green-600">保存しました</span>}
            </div>
          </>
        ) : (
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMemoEditing(true)}
              className="text-sm text-[#B87942] font-medium active:text-[#A06830]"
            >
              + メモを追加
            </button>
            {memoSaved && <span className="text-xs text-green-600">保存しました</span>}
          </div>
        )}
      </div>

      {/* メッセージ送信ボタン（備考がない場合・キャンセル済みでも常時表示） */}
      {customer.email && !composing && (
        <div className="bg-white rounded-xl p-4">
          <button
            onClick={openCompose}
            className="w-full py-2.5 rounded-lg bg-[#B87942] text-white text-sm font-medium active:bg-[#A06830] flex items-center justify-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
            お客様にメッセージを送信
          </button>
        </div>
      )}

      {/* アクション */}
      {effectiveStatus !== "cancelled" && (
        <div className="bg-white rounded-xl p-4 space-y-2">
          {/* 確認メール再送 */}
          {customer.email && (
            <button
              onClick={async () => {
                const warn = customer.email_bounced
                  ? "⚠ このアドレスは過去に不達（宛先不明）です。届かない可能性が高いです。\n\n"
                  : customer.email_opt_out
                    ? "⚠ このお客様はメール配信を停止しています。\n\n"
                    : "";
                if (!confirm(`${warn}${customer.last_name}様（${customer.email}）に確認メールを再送しますか？`)) return;
                setSaving(true);
                try {
                  const r = await adminFetch("/api/admin/resend-email", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ reservation_id: id }),
                  });
                  const data = await r.json();
                  if (r.ok) {
                    alert(`${data.sent_to} にメールを送信しました`);
                  } else {
                    alert(`送信失敗: ${data.error}`);
                  }
                } catch {
                  alert("通信エラー");
                }
                setSaving(false);
              }}
              disabled={saving}
              className="w-full py-2.5 rounded-lg bg-blue-50 text-blue-600 text-sm font-medium active:bg-blue-100 disabled:opacity-50"
            >
              確認メールを再送する
            </button>
          )}
          {!isPast && effectiveStatus !== "pending" && (
            <button
              onClick={() => updateStatus("cancelled")}
              disabled={saving}
              className="w-full py-2.5 rounded-lg bg-red-50 text-red-500 text-sm font-medium active:bg-red-100 disabled:opacity-50"
            >
              キャンセル
            </button>
          )}
          {/* 無断キャンセル（総点検 #15）。
              過ぎた日の予約にだけ出す。⚠️ 一覧の1タップ操作にはしない（誤操作でお客様の履歴に付くため）。 */}
          {isPast && res.status !== "no_show" && (
            <div>
              <button
                onClick={() => updateStatus("no_show")}
                disabled={saving}
                className="w-full py-2.5 rounded-lg bg-gray-100 text-gray-700 text-sm font-medium active:bg-gray-200 disabled:opacity-50"
              >
                無断キャンセルとして記録
              </button>
              <p className="mt-1.5 text-xs text-gray-500 leading-relaxed">
                ご連絡なくお越しにならなかったときの記録です。お客様にはメールもLINEも送りません。
              </p>
            </div>
          )}
          {res.status === "no_show" && (
            <div>
              <button
                onClick={() => updateStatus("confirmed")}
                disabled={saving}
                className="w-full py-2.5 rounded-lg bg-gray-100 text-gray-700 text-sm font-medium active:bg-gray-200 disabled:opacity-50"
              >
                無断キャンセルの記録を取り消す
              </button>
              <p className="mt-1.5 text-xs text-gray-500 leading-relaxed">
                「完了」に戻します。こちらもお客様には通知しません。
              </p>
            </div>
          )}
          {/* お礼メール送信ボタン */}
          {effectiveStatus === "completed" && (
            <button
              onClick={async () => {
                // メールで送る場合だけ不達・配信停止を警告する（LINEで送るなら関係ないため出さない）。
                // 自動送信（毎朝のcron）はこの2つを送らない側に倒しているが、
                // 手動はスタッフが承知のうえで送れるよう「止めずに知らせる」に留める。
                const warn = customer.line_id
                  ? ""
                  : customer.email_bounced
                    ? "⚠ このアドレスは過去に不達（宛先不明）です。届かない可能性が高いです。\n（自動のお礼メールは送っていません）\n\n"
                    : customer.email_opt_out
                      ? "⚠ このお客様はメール配信を停止しています。\n（自動のお礼メールは送っていません）\n\n"
                      : "";
                if (!confirm(`${warn}${customer.last_name}様にお礼のご連絡（LINE登録があればLINE、なければメール）を送信しますか？`)) return;
                setSaving(true);
                try {
                  const resp = await adminFetch("/api/admin/send-thankyou", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ reservation_id: id }),
                  });
                  const data = await resp.json();
                  if (resp.ok) {
                    const channelLabel = data.channel === "line" ? "LINE" : "メール";
                    alert(`お礼を${channelLabel}で送信しました${data.isFirstVisit ? "（口コミリンク付き）" : ""}`);
                  } else {
                    alert(data.error || "送信に失敗しました");
                  }
                } catch {
                  alert("通信エラーが発生しました");
                }
                setSaving(false);
              }}
              disabled={saving}
              className="w-full py-2.5 rounded-lg bg-amber-50 text-amber-700 text-sm font-medium active:bg-amber-100 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
              お礼メールを送信
            </button>
          )}
          {/* 口コミ依頼のオン/オフ（総点検 #18）。お礼を送るボタンのすぐ隣で切り替えられるようにする。
              ⚠️ チェックは「送る」側＝既定オン。外すとこのお客様にだけ口コミのご案内を付けない。 */}
          {effectiveStatus === "completed" && (
            <div className="rounded-lg border border-gray-200 p-3">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={!customer.review_request_opt_out}
                  disabled={savingOptOut}
                  onChange={(e) => toggleReviewRequest(e.target.checked)}
                  className="mt-0.5 w-5 h-5 shrink-0 accent-[#B87942] disabled:opacity-50"
                />
                <span className="text-sm text-gray-700">
                  口コミ依頼を送る
                  <span className="block text-xs text-gray-500 mt-1 leading-relaxed">
                    通常は全員オンです。<strong className="font-medium">チェックを外すと</strong>、{customer.last_name}様には
                    お礼メール・LINEの「Googleで口コミを書く」のご案内だけを送りません。
                    お礼メッセージ本体・リマインド・予約確認メールはこれまで通りお送りします。
                    この設定はお客様ごとで、他のご予約にも効きます。
                  </span>
                </span>
              </label>
              {savingOptOut && <p className="mt-2 text-xs text-gray-500">保存中...</p>}
              {optOutSaved && <p className="mt-2 text-xs text-green-600">保存しました</p>}
            </div>
          )}
        </div>
      )}

      {/* お客様詳細（折りたたみ） */}
      <details className="bg-white rounded-xl">
        <summary className="p-4 text-sm text-gray-500 cursor-pointer active:bg-gray-50 list-none flex items-center justify-between">
          <span>お客様詳細・来店履歴</span>
          <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
          </svg>
        </summary>
        <div className="px-4 pb-4 space-y-2 text-sm">
          {customer.email && (
            <p className="text-gray-600 flex items-center gap-2 flex-wrap">
              <span className="break-all">{customer.email}</span>
              <EmailStatusBadge bounced={customer.email_bounced} optedOut={customer.email_opt_out} />
            </p>
          )}
          {customer.address && <p className="text-gray-500">〒{customer.postal_code} {customer.address}</p>}
          <p className="text-gray-400 text-xs">予約元: {res.source}{res.referral_source ? ` / ${res.referral_source}` : ""}</p>
          {formatAttribution(res.attribution) && (
            <p className="text-gray-400 text-xs">流入元: {formatAttribution(res.attribution)}</p>
          )}

          {pastVisits.length > 0 && (
            <div className="pt-2 border-t border-gray-100">
              <p className="text-xs text-gray-400 mb-1.5">過去の来店</p>
              {pastVisits.map((v) => (
                <Link key={v.id} href={`/admin/reservations/${v.id}`} className="flex justify-between py-1.5 text-sm active:bg-gray-50 rounded">
                  <span className="text-gray-600">{fmtDate(v.date)}</span>
                  <span className="text-gray-400">{PLAN_LABELS[v.plan] || v.plan}</span>
                </Link>
              ))}
            </div>
          )}

          <Link
            href={`/admin/customers/${customer.id}`}
            className="block text-center text-sm text-[#B87942] py-2.5 border border-[#B87942] rounded-xl mt-2 active:bg-orange-50"
          >
            顧客詳細ページへ
          </Link>
        </div>
      </details>
    </div>
  );
}
