"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import ReplyDraftBanner from "@/components/admin/reply-draft-banner";
import { ROOM_LIMIT } from "@/lib/capacity";
import { DEFAULT_CLOSED_WEEKDAYS } from "@/lib/business-days";
import { fetchVisitOrdinals } from "@/lib/visit-count";
import { dogAgeDisplay, dogWeightDisplay } from "@/lib/dog-age";
import { buildDayTimeline } from "@/lib/day-timeline";
import DayTimelineChart from "@/components/admin/day-timeline-chart";
import { findCheckoutAddon, formatAddonTime } from "@/types/booking";
import WebStopNotice, { type WebStopState } from "@/components/admin/web-stop-notice";

interface DogInfo {
  name: string;
  breed: string;
  weight: number;
  age: number | null;
  // 年齢・体重は「いつ申告された値か」で読む（2026-09-21 CEO指摘）。
  // 生年月があれば年齢は自動計算、無ければ申告日を添える（lib/dog-age.ts が正本）。
  age_months?: number | null;
  birth_date?: string | null;
  updated_at?: string | null;
  sex: string | null;
  allergies: string | null;
  meal_notes: string | null;
  medication_notes: string | null;
}

interface ReservationRow {
  id: string;
  plan: string;
  date: string;
  checkin_time: string;
  checkout_date: string | null;
  status: string;
  source: string;
  walk_option: boolean;
  // notes = お客様が書いた備考（予約確認メールに載る）
  // admin_notes = スタッフメモ（お客様には見えない）。取り違え厳禁
  // （memory: reference_reservation_memo_fields）
  notes: string | null;
  admin_notes: string | null;
  dog_count: number;
  // 時間帯ごとの混み具合の図（lib/day-timeline.ts）で使う時刻
  checkin_extension_from: string | null;
  checkout_extension_until: string | null;
  checkin_addon_plan: string | null;
  checkin_addon_from: string | null;
  checkout_addon_plan: string | null;
  checkout_time: string | null;
  customers: {
    id: string;
    last_name: string;
    first_name: string;
    phone: string;
    total_visits: number;
    first_visit_date: string | null;
    last_visit_date: string | null;
  };
  reservation_dogs: { dogs: DogInfo | null }[];
}

interface DaySummary {
  date: string;
  total: number;
  daycareCount: number;
  stayCount: number;
}


const PLAN_LABELS: Record<string, string> = {
  spot: "スポット", "4h": "半日", "8h": "1日", stay: "宿泊",
};
const PLAN_COLORS: Record<string, string> = {
  "4h": "bg-sky-100 text-sky-700",
  "8h": "bg-amber-100 text-amber-700",
  stay: "bg-purple-100 text-purple-700",
  spot: "bg-gray-100 text-gray-600",
};
const CLOSED_WEEKDAYS = DEFAULT_CLOSED_WEEKDAYS; // 水・木（正本は lib/business-days.ts）
const DAYS = ["日", "月", "火", "水", "木", "金", "土"];
// 管理画面トップのカレンダーの表示状態（タブを閉じるまで保持）
const CAL_STATE_KEY = "admin-calendar-state";

export default function AdminDashboard() {
  const [todayRes, setTodayRes] = useState<ReservationRow[]>([]);
  const [stayingOver, setStayingOver] = useState<ReservationRow[]>([]);
  const [pendingRes, setPendingRes] = useState<ReservationRow[]>([]);
  // 予約ID → その予約が何回目のご利用か（顧客の通算回数ではない）
  const [visitOrdinals, setVisitOrdinals] = useState<Record<string, number>>({});
  const [calSummaries, setCalSummaries] = useState<DaySummary[]>([]);
  const [closedMap, setClosedMap] = useState<Record<string, boolean>>({});
  // 午後から営業（宿泊のみ）の日（daily_capacity.afternoon_only）。カレンダーに「午」の目印を出す
  const [afternoonOnlySet, setAfternoonOnlySet] = useState<Set<string>>(new Set());
  // Web受付を止めている日の目印（"宿" "1日" "半" "Web止"）。カレンダーに出す
  const [stopLabels, setStopLabels] = useState<Record<string, string>>({});
  // 選んだ日のWeb受付（種類ごと）。読めなければ null＝切り替えを出さない
  const [dayStop, setDayStop] = useState<{ date: string; state: WebStopState } | null>(null);
  // 既定は月表示（週より予定の見通しが立てやすい・2026-09-28 CEO要望）
  const [calView, setCalView] = useState<"week" | "month">("month");
  const [loading, setLoading] = useState(true);

  const fmtDate = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const realToday = fmtDate(new Date());
  const [selectedDate, setSelectedDate] = useState(realToday);
  const [calOffset, setCalOffset] = useState(0);
  // 予約詳細を開いて戻ってきたとき、見ていた月・週と選んだ日を復元する。
  // ページが作り直されると state が初期値に戻り、いつも今月（今日）に戻ってしまっていたため。
  // 復元が済むまでは取得を始めない（初期値での取得と復元後の取得が競合しないように）。
  const [calReady, setCalReady] = useState(false);

  // 週の開始日（日曜）
  const getWeekStart = (offset: number) => {
    const d = new Date();
    const day = d.getDay();
    d.setDate(d.getDate() - day + offset * 7);
    return d;
  };

  // 月の日付一覧（カレンダー表示用、前後の空白含む）
  const getMonthDates = (offset: number) => {
    const d = new Date();
    d.setDate(1);
    d.setMonth(d.getMonth() + offset);
    const year = d.getFullYear();
    const month = d.getMonth();
    const firstDay = new Date(year, month, 1).getDay(); // 0=日
    const startPad = firstDay; // 日曜始まり
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const dates: (string | null)[] = [];
    for (let i = 0; i < startPad; i++) dates.push(null);
    for (let i = 1; i <= daysInMonth; i++) {
      dates.push(fmtDate(new Date(year, month, i)));
    }
    return { dates, year, month };
  };

  // カレンダーの日付範囲
  const getCalDates = (): string[] => {
    if (calView === "week") {
      const start = getWeekStart(calOffset);
      return Array.from({ length: 7 }, (_, i) => {
        const d = new Date(start);
        d.setDate(d.getDate() + i);
        return fmtDate(d);
      });
    } else {
      const { dates } = getMonthDates(calOffset);
      return dates.filter(Boolean) as string[];
    }
  };

  // カレンダーのタイトル
  const getCalTitle = () => {
    if (calView === "week") {
      const start = getWeekStart(calOffset);
      const end = new Date(start);
      end.setDate(end.getDate() + 6);
      const sm = start.getMonth() + 1;
      const em = end.getMonth() + 1;
      if (sm === em) return `${start.getFullYear()}年${sm}月`;
      return `${sm}月〜${em}月`;
    } else {
      const { year, month } = getMonthDates(calOffset);
      return `${year}年${month + 1}月`;
    }
  };

  // 定休判定：daily_capacityの上書き（臨時営業/臨時休業）を優先、無ければ曜日
  const dayClosedState = (dateStr: string, dow: number) => {
    const regularClosed = CLOSED_WEEKDAYS.includes(dow);
    const isClosed = dateStr in closedMap ? closedMap[dateStr] : regularClosed;
    return { isClosed, isTempOpen: regularClosed && !isClosed, isTempClosed: !regularClosed && isClosed };
  };

  // 混雑度の背景色（定員ROOM_LIMITに対する予約数。空き=緑/やや=黄/混雑=赤）
  const fullnessBg = (total: number) => {
    if (total <= 0) return "";
    const r = total / ROOM_LIMIT;
    if (r >= 0.8) return "bg-red-100";
    if (r >= 0.5) return "bg-amber-100";
    return "bg-green-50";
  };

  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(CAL_STATE_KEY) || "null");
      // calOffset は「今日から何か月（週）ずれているか」なので、別の日に保存した値は使わない
      if (saved && saved.savedOn === realToday) {
        if (saved.view === "week" || saved.view === "month") setCalView(saved.view);
        if (Number.isInteger(saved.offset)) setCalOffset(saved.offset);
        if (typeof saved.selectedDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(saved.selectedDate)) {
          setSelectedDate(saved.selectedDate);
        }
      }
    } catch {
      // 読めなければ既定（今月・今日）のまま
    }
    setCalReady(true);
  }, []);

  useEffect(() => {
    if (!calReady) return;
    try {
      sessionStorage.setItem(
        CAL_STATE_KEY,
        JSON.stringify({ view: calView, offset: calOffset, selectedDate, savedOn: realToday }),
      );
    } catch {
      // 保存できなくても表示には影響しない
    }
  }, [calReady, calView, calOffset, selectedDate]);

  useEffect(() => {
    if (!calReady) return;
    fetchCalSummaries();
  }, [calReady, calOffset, calView]);

  useEffect(() => {
    if (!calReady) return;
    fetchDayData();
  }, [calReady, selectedDate]);

  const fetchCalSummaries = async () => {
    const dates = getCalDates();
    if (dates.length === 0) return;
    const firstDate = dates[0];
    const lastDate = dates[dates.length - 1];

    const { data: res } = await supabase.from("reservations")
      .select("date, plan, dog_count, status")
      .in("status", ["confirmed", "pending"])
      .gte("date", firstDate).lte("date", lastDate);

    // 臨時営業/臨時休業の上書き（daily_capacity.closed）を取得
    const { data: capRows } = await supabase.from("daily_capacity")
      .select("date, closed")
      .gte("date", firstDate).lte("date", lastDate);
    const cmap: Record<string, boolean> = {};
    for (const row of capRows || []) cmap[row.date] = row.closed;
    setClosedMap(cmap);

    // Web受付を止めている日（全部・種類ごと）。カレンダーの目印に使う（読めなければ目印なし）
    const { data: stopRows } = await supabase.from("daily_capacity")
      .select("date, web_closed, web_stop_stay, web_stop_8h, web_stop_4h")
      .gte("date", firstDate).lte("date", lastDate);
    const smap: Record<string, string> = {};
    for (const r of stopRows || []) {
      const label = r.web_closed
        ? "Web止"
        : [r.web_stop_stay && "宿", r.web_stop_8h && "1日", r.web_stop_4h && "半"].filter(Boolean).join("");
      if (label) smap[r.date] = label;
    }
    setStopLabels(smap);

    // 午後から営業の日（上と別の問い合わせ＝この列が読めなくても休業表示は巻き込まれない）
    const { data: aoRows } = await supabase.from("daily_capacity")
      .select("date")
      .eq("afternoon_only", true)
      .gte("date", firstDate).lte("date", lastDate);
    setAfternoonOnlySet(new Set((aoRows || []).map((r) => r.date)));

    const summaries: DaySummary[] = dates.map((date) => {
      // カレンダー数字は「その日のチェックイン作業量」を表す。
      // 連泊中（前日以前CI）はここでは加算しない。
      const daycareRes = (res || []).filter((r) => r.date === date && r.plan !== "stay");
      const stayCheckinRes = (res || []).filter((r) => r.date === date && r.plan === "stay");
      let daycareCount = 0, stayCount = 0;
      for (const r of daycareRes) { daycareCount += (r.dog_count || 1); }
      for (const r of stayCheckinRes) { stayCount += (r.dog_count || 1); }
      return { date, total: daycareCount + stayCount, daycareCount, stayCount };
    });

    setCalSummaries(summaries);
  };

  const fetchDayStop = async (date: string) => {
    const { data, error } = await supabase.from("daily_capacity")
      .select("web_closed, web_stop_stay, web_stop_8h, web_stop_4h")
      .eq("date", date)
      .maybeSingle();
    if (error) {
      setDayStop(null);
      return;
    }
    setDayStop({
      date,
      state: {
        web_closed: !!data?.web_closed,
        web_stop_stay: !!data?.web_stop_stay,
        web_stop_8h: !!data?.web_stop_8h,
        web_stop_4h: !!data?.web_stop_4h,
      },
    });
  };

  const fetchDayData = async () => {
    setLoading(true);
    fetchDayStop(selectedDate);

    const selectFields = `
      id, plan, date, checkin_time, checkout_date, status, source, walk_option, notes, admin_notes, dog_count,
      checkin_extension_from, checkout_extension_until, checkin_addon_plan, checkin_addon_from, checkout_addon_plan, checkout_time,
      customers!inner(id, last_name, first_name, phone, total_visits, first_visit_date, last_visit_date),
      reservation_dogs(dogs(name, breed, weight, age, age_months, birth_date, updated_at, sex, allergies, meal_notes, medication_notes))
    `;

    const [{ data: todayData }, { data: stayData }, { data: pendingData }] = await Promise.all([
      supabase.from("reservations").select(selectFields).eq("date", selectedDate).neq("status", "cancelled").order("checkin_time"),
      supabase.from("reservations").select(selectFields).eq("plan", "stay").lt("date", selectedDate).gte("checkout_date", selectedDate).neq("status", "cancelled"),
      supabase.from("reservations").select(selectFields).eq("status", "pending").order("date").order("checkin_time"),
    ]);

    const allData = [...(todayData || []), ...(stayData || []), ...(pendingData || [])] as unknown as ReservationRow[];
    // 予約ごとの「何回目か」を取得（来店日順。顧客の通算回数を全カードに貼ると全部同じ数字になるため）
    const customerIds = [...new Set(allData.map((r) => r.customers.id))];
    setVisitOrdinals(customerIds.length > 0 ? await fetchVisitOrdinals(customerIds) : {});
    setTodayRes((todayData as unknown as ReservationRow[]) || []);
    setStayingOver((stayData as unknown as ReservationRow[]) || []);
    setPendingRes((pendingData as unknown as ReservationRow[]) || []);
    setLoading(false);
  };

  const formatDisplayDate = (dateStr: string) => {
    const d = new Date(dateStr + "T00:00:00");
    return `${d.getMonth() + 1}月${d.getDate()}日（${DAYS[d.getDay()]}）`;
  };

  const groupByTime = (reservations: ReservationRow[]) => {
    const groups: Record<string, ReservationRow[]> = {};
    for (const r of reservations) {
      const time = r.checkin_time.slice(0, 5);
      if (!groups[time]) groups[time] = [];
      groups[time].push(r);
    }
    return Object.entries(groups).sort(([a], [b]) => a.localeCompare(b));
  };

  // 確認待ちは「これからの分」と「日付が過ぎた分」に分ける（総点検 #12）。
  // 判定は他のカレンダー表示と同じ realToday（スタッフ端末＝JST）を使い、基準をそろえる。
  const upcomingPending = pendingRes.filter((r) => (r.checkout_date || r.date) >= realToday);
  const pastPending = pendingRes.filter((r) => (r.checkout_date || r.date) < realToday);

  const allReservations = [...stayingOver, ...todayRes];
  const totalDogs = allReservations.reduce((sum, r) => sum + (r.dog_count || r.reservation_dogs.length), 0);
  const isToday = selectedDate === realToday;
  // 時間帯ごとのお部屋（出入りの合計＝totalDogs は同じ時間に埋まる数ではないので、見出しには出さない・11-29 CEO）
  const timeline = buildDayTimeline(selectedDate, allReservations);

  return (
    <div className="space-y-4">
      <ReplyDraftBanner />
      {/* 予約検索への動線 */}
      <div className="flex justify-end">
        <Link href="/admin/reservations" className="flex items-center gap-1 text-sm text-[#B87942] active:opacity-70">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
          </svg>
          予約を検索
        </Link>
      </div>
      {/* カレンダー */}
      <div className="bg-white rounded-xl p-3">
        {/* ヘッダー: 月表示 + ナビ + 切替 */}
        <div className="flex items-center justify-between mb-2">
          <button onClick={() => setCalOffset((o) => o - 1)} className="p-2 rounded-lg active:bg-gray-100">
            <svg className="w-4 h-4 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <div className="flex items-center gap-3">
            <button onClick={() => { setCalOffset(0); setSelectedDate(realToday); }} className="text-sm font-medium text-gray-700 active:text-[#B87942]">
              {getCalTitle()}
            </button>
            <div className="flex bg-gray-100 rounded-lg p-0.5">
              <button
                onClick={() => { setCalView("week"); setCalOffset(0); }}
                className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${calView === "week" ? "bg-white text-gray-700 shadow-sm" : "text-gray-400"}`}
              >週</button>
              <button
                onClick={() => { setCalView("month"); setCalOffset(0); }}
                className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${calView === "month" ? "bg-white text-gray-700 shadow-sm" : "text-gray-400"}`}
              >月</button>
            </div>
          </div>
          <button onClick={() => setCalOffset((o) => o + 1)} className="p-2 rounded-lg active:bg-gray-100">
            <svg className="w-4 h-4 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>

        {/* 曜日ヘッダー */}
        {calView === "month" && (
          <div className="grid grid-cols-7 mb-1">
            {DAYS.map((day) => (
              <div key={day} className="text-center text-[10px] text-gray-400">{day}</div>
            ))}
          </div>
        )}

        {/* カレンダーグリッド */}
        <div className="grid grid-cols-7 gap-1">
          {calView === "month" ? (
            // 月表示
            (() => {
              const { dates } = getMonthDates(calOffset);
              return dates.map((dateStr, i) => {
                if (!dateStr) return <div key={`pad-${i}`} />;
                const d = new Date(dateStr + "T00:00:00");
                const summary = calSummaries.find((s) => s.date === dateStr);
                const { isClosed, isTempOpen, isTempClosed } = dayClosedState(dateStr, d.getDay());
                const isSelected = dateStr === selectedDate;
                const isTodayDate = dateStr === realToday;
                return (
                  <button
                    key={dateStr}
                    onClick={() => setSelectedDate(dateStr)}
                    className={`relative flex flex-col items-center py-1 rounded-lg text-center transition-colors ${
                      isSelected ? "bg-[#B87942] text-white" :
                      isClosed ? "bg-gray-50 text-gray-300" :
                      (summary?.total ?? 0) > 0 ? fullnessBg(summary!.total) :
                      isTempOpen ? "bg-green-50" :
                      "active:bg-gray-100"
                    }`}
                  >
                    {(isTempOpen || isTempClosed) && (
                      <span className={`absolute top-0 right-0 text-[8px] leading-none px-0.5 rounded ${isTempOpen ? "bg-green-600 text-white" : "bg-gray-400 text-white"}`}>{isTempOpen ? "営" : "休"}</span>
                    )}
                    {afternoonOnlySet.has(dateStr) && !isClosed && (
                      <span className="absolute top-0 left-0 text-[8px] leading-none px-0.5 rounded bg-sky-600 text-white">午</span>
                    )}
                    <span className={`text-xs font-dm ${isTodayDate && !isSelected ? "text-[#B87942] font-bold" : ""}`}>
                      {d.getDate()}
                    </span>
                    {summary && summary.total > 0 && (
                      <span className={`text-[9px] font-dm ${isSelected ? "text-white/90" : "text-gray-600"}`}>
                        {summary.total}/{ROOM_LIMIT}
                      </span>
                    )}
                    {stopLabels[dateStr] && !isClosed && (
                      <span className={`text-[8px] leading-none px-0.5 rounded ${isSelected ? "bg-white/90 text-rose-700" : "bg-rose-100 text-rose-700"}`}>
                        ⨯{stopLabels[dateStr]}
                      </span>
                    )}
                  </button>
                );
              });
            })()
          ) : (
            // 週表示
            calSummaries.map((s) => {
              const d = new Date(s.date + "T00:00:00");
              const { isClosed, isTempOpen, isTempClosed } = dayClosedState(s.date, d.getDay());
              const isSelected = s.date === selectedDate;
              const isTodayDate = s.date === realToday;
              return (
                <button
                  key={s.date}
                  onClick={() => setSelectedDate(s.date)}
                  className={`relative flex flex-col items-center py-2 rounded-lg text-center transition-colors ${
                    isSelected ? "bg-[#B87942] text-white" :
                    isClosed ? "bg-gray-50 text-gray-300" :
                    s.total > 0 ? fullnessBg(s.total) :
                    isTempOpen ? "bg-green-50" :
                    "active:bg-gray-100"
                  }`}
                >
                  {(isTempOpen || isTempClosed) && (
                    <span className={`absolute top-0 right-0 text-[8px] leading-none px-0.5 rounded ${isTempOpen ? "bg-green-600 text-white" : "bg-gray-400 text-white"}`}>{isTempOpen ? "営" : "休"}</span>
                  )}
                  {afternoonOnlySet.has(s.date) && !isClosed && (
                    <span className="absolute top-0 left-0 text-[8px] leading-none px-0.5 rounded bg-sky-600 text-white">午</span>
                  )}
                  <span className={`text-[10px] ${isSelected ? "text-white/80" : isClosed ? "text-gray-300" : "text-gray-400"}`}>
                    {DAYS[d.getDay()]}
                  </span>
                  <span className={`text-sm font-medium font-dm ${isTodayDate && !isSelected ? "text-[#B87942]" : ""}`}>
                    {d.getDate()}
                  </span>
                  {s.total > 0 && (
                    <span className={`text-[10px] font-dm mt-0.5 ${isSelected ? "text-white/90" : "text-gray-600"}`}>
                      {s.total}/{ROOM_LIMIT}
                    </span>
                  )}
                  {stopLabels[s.date] && !isClosed && (
                    <span className={`text-[9px] leading-none mt-0.5 px-0.5 rounded ${isSelected ? "bg-white/90 text-rose-700" : "bg-rose-100 text-rose-700"}`}>
                      ⨯{stopLabels[s.date]}
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>
        {/* 混雑度の凡例（定員19室） */}
        <div className="flex items-center justify-center gap-3 mt-2 text-[10px] text-gray-400">
          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-green-50 border border-green-200" />空き</span>
          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-amber-100" />やや混雑</span>
          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-red-100" />混雑</span>
          <span className="text-gray-300">｜数字=予約数/19室</span>
          <span className="flex items-center gap-1"><span className="px-0.5 rounded bg-rose-100 text-rose-700">⨯宿</span>Web受付停止</span>
        </div>
      </div>

      {/* 選択日の概要 */}
      <div className="px-1">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-medium text-gray-800">{formatDisplayDate(selectedDate)}</h2>
        </div>
        {totalDogs > 0 && (() => {
          // 下のリスト部と同じ分類・同じ語彙で内訳を出す（日中 + IN + OUT + 連泊中 = totalDogs）
          const headCount = (rs: ReservationRow[]) =>
            rs.reduce((s, r) => s + (r.dog_count || r.reservation_dogs.length), 0);
          const dayCount = headCount(todayRes.filter((r) => r.plan !== "stay"));
          const checkinCount = headCount(todayRes.filter((r) => r.plan === "stay"));
          const checkoutCount = headCount(stayingOver.filter((r) => r.checkout_date === selectedDate));
          const stayOverCount = headCount(stayingOver.filter((r) => r.checkout_date && r.checkout_date > selectedDate));
          const parts: string[] = [];
          if (dayCount > 0) parts.push(`日中${dayCount}`);
          if (checkinCount > 0) parts.push(`チェックイン${checkinCount}`);
          if (checkoutCount > 0) parts.push(`チェックアウト${checkoutCount}`);
          if (stayOverCount > 0) parts.push(`連泊中${stayOverCount}`);
          return (
            <div className="mt-1 text-xs text-gray-400">
              {parts.join("・")}
            </div>
          );
        })()}
      </div>

      {!loading && <DayTimelineChart timeline={timeline} />}

      {/* この日のWeb受付を止めているときだけ表示（切り替えは設定画面）。休業日には出さない */}
      {!loading && dayStop?.date === selectedDate && (() => {
        const d = new Date(selectedDate + "T00:00:00");
        if (dayClosedState(selectedDate, d.getDay()).isClosed) return null;
        return <WebStopNotice state={dayStop.state} />;
      })()}

      {loading ? (
        <div className="py-12 text-center">
          <div className="animate-spin w-6 h-6 border-2 border-[#B87942] border-t-transparent rounded-full mx-auto" />
        </div>
      ) : (
        <>
          {/* 確認待ち予約（これからの分） */}
          {upcomingPending.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-medium text-orange-600">確認待ち（{upcomingPending.length}件）</h3>
              {upcomingPending.map((r) => (
                <PendingCard key={r.id} r={r} />
              ))}
            </div>
          )}

          {/* 過ぎた確認待ち（総点検 #12）。
              確認待ちは日付で絞られていないため、確定もキャンセルもされないまま
              日付が過ぎた予約が「これからの確認待ち」に混ざって永久に積み上がる。
              ⚠️ 隠すのではなく別枠に分ける。既定は開いた状態で、件数は常に見える。
              スタッフが「見えなくなった」と取りこぼす方が事故が大きいため。 */}
          {pastPending.length > 0 && (
            <details open className="bg-white rounded-xl p-3">
              <summary className="text-sm font-medium text-gray-600 cursor-pointer active:opacity-70">
                過ぎた確認待ち（{pastPending.length}件）
              </summary>
              <p className="text-xs text-gray-500 mt-1.5">
                お預かり日が過ぎたまま、確定もキャンセルもされていない予約です。確定またはキャンセルの処理をお願いします。
              </p>
              <div className="space-y-2 mt-2">
                {pastPending.map((r) => (
                  <PendingCard key={r.id} r={r} past />
                ))}
              </div>
            </details>
          )}

          {(() => {
            const dayCare = todayRes.filter((r) => r.plan !== "stay");
            const stayCheckin = todayRes.filter((r) => r.plan === "stay");
            const stayCheckout = stayingOver.filter((r) => r.checkout_date === selectedDate);
            const stayOver = stayingOver
              .filter((r) => r.checkout_date && r.checkout_date > selectedDate)
              .sort((a, b) => (a.checkout_date || "").localeCompare(b.checkout_date || ""));
            const renderTimeGroup = (rs: ReservationRow[]) => (
              <div className="space-y-2">
                {groupByTime(rs).map(([time, group]) => (
                  <div key={time}>
                    <div className="flex items-center gap-2 mb-1.5">
                      <span className="text-sm font-medium font-dm text-gray-500">チェックイン {time}</span>
                      <div className="flex-1 h-px bg-[#E5DDD8]" />
                    </div>
                    <div className="space-y-2 ml-1">
                      {group.map((r) => (
                        <ReservationCards key={r.id} r={r} visitOrdinal={visitOrdinals[r.id]} />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            );
            const hasAny = dayCare.length + stayCheckin.length + stayCheckout.length + stayOver.length > 0;

            return (
              <>
                {/* 日中預かり */}
                {dayCare.length > 0 && (
                  <div>
                    <div className="flex items-center gap-2 mb-3 pb-2 border-b-2 border-[#B87942]">
                      <h3 className="text-lg font-medium text-[#B87942]">
                        日中預かり
                      </h3>
                      <span className="text-sm text-[#B87942]/70">（{dayCare.length}件）</span>
                    </div>
                    {renderTimeGroup(dayCare)}
                  </div>
                )}

                {/* 宿泊 */}
                {stayCheckin.length > 0 && (
                  <div>
                    <div className="flex items-center gap-2 mb-3 pb-2 border-b-2 border-purple-500">
                      <h3 className="text-lg font-medium text-purple-600">
                        宿泊
                      </h3>
                      <span className="text-sm text-purple-600/70">（{stayCheckin.length}件）</span>
                    </div>
                    {renderTimeGroup(stayCheckin)}
                  </div>
                )}

                {/* 宿泊中 → チェックアウト（当日CO分） */}
                {stayCheckout.length > 0 && (
                  <div className="opacity-80">
                    <div className="flex items-center gap-2 mb-3 pb-2 border-b-2 border-gray-300">
                      <h3 className="text-lg font-medium text-gray-500">
                        宿泊中 → チェックアウト
                      </h3>
                      <span className="text-sm text-gray-400">（{stayCheckout.length}件）</span>
                    </div>
                    <div className="space-y-2">
                      {stayCheckout.map((r) => (
                        <ReservationCards key={r.id} r={r} isStayOver visitOrdinal={visitOrdinals[r.id]} />
                      ))}
                    </div>
                  </div>
                )}

                {/* 連泊中 */}
                {stayOver.length > 0 && (
                  <div className="opacity-80">
                    <div className="flex items-center gap-2 mb-3 pb-2 border-b-2 border-gray-300">
                      <h3 className="text-lg font-medium text-gray-500">
                        連泊中
                      </h3>
                      <span className="text-sm text-gray-400">（{stayOver.length}件）</span>
                    </div>
                    <div className="space-y-2">
                      {stayOver.map((r) => (
                        <ReservationCards key={r.id} r={r} isStayOver visitOrdinal={visitOrdinals[r.id]} />
                      ))}
                    </div>
                  </div>
                )}

                {!hasAny && (
                  <div className="bg-white rounded-xl p-8 text-center text-sm text-gray-500">
                    予約はありません
                  </div>
                )}
              </>
            );
          })()}
        </>
      )}
    </div>
  );
}

/** 犬情報1行表示（統一フォーマット） */
function DogLine({ dog }: { dog: DogInfo }) {
  const sexLabel = dog.sex === "male" ? "オス" : dog.sex === "female" ? "メス" : "";
  const details = [dog.breed, sexLabel, dogAgeDisplay(dog), dogWeightDisplay(dog.weight, dog.updated_at)].filter(Boolean).join(" / ");
  return (
    <p className="text-sm">
      <span className="font-medium text-gray-700">{dog.name}</span>
      <span className="text-gray-400 ml-2">{details}</span>
    </p>
  );
}

/** 確認待ち1件のカード。past=true は日付が過ぎたまま処理されていない分（総点検 #12） */
function PendingCard({ r, past }: { r: ReservationRow; past?: boolean }) {
  const dogs = r.reservation_dogs.map((rd) => rd.dogs).filter(Boolean) as DogInfo[];
  const formatD = (dd: string) => {
    const dt = new Date(dd + "T00:00:00");
    return `${dt.getMonth() + 1}/${dt.getDate()}（${DAYS[dt.getDay()]}）`;
  };
  return (
    <Link
      href={`/admin/reservations/${r.id}`}
      className={`block border rounded-xl p-4 ${
        past
          ? "bg-gray-50 border-gray-200 active:bg-gray-100"
          : "bg-orange-50 border-orange-200 active:bg-orange-100"
      }`}
    >
      <div className="flex items-start justify-between mb-1">
        <div>
          <p className="text-base font-medium text-gray-800">
            {r.customers.last_name} {r.customers.first_name} 様
          </p>
          <p className="text-sm text-gray-500 mt-0.5">
            {formatD(r.date)} {r.checkin_time.slice(0, 5)} / {PLAN_LABELS[r.plan]}
          </p>
        </div>
        <span className={`text-sm font-medium ${past ? "text-gray-500" : "text-orange-600"}`}>
          確認待ち
        </span>
      </div>
      {dogs.map((dog, i) => (
        <DogLine key={i} dog={dog} />
      ))}
      <p className={`text-xs mt-2 flex items-center gap-1 ${past ? "text-gray-500" : "text-orange-500"}`}>
        タップして確認・確定
        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
        </svg>
      </p>
    </Link>
  );
}

/** 1予約=1カード（複数頭は縦並びで表示） */
function ReservationCards({ r, isStayOver, visitOrdinal }: { r: ReservationRow; isStayOver?: boolean; visitOrdinal?: number }) {
  const dogs = r.reservation_dogs.map((rd) => rd.dogs).filter(Boolean) as DogInfo[];
  const totalDogs = dogs.length || r.dog_count || 1;
  const hasDogAlert = dogs.some((d) => d.allergies || d.meal_notes || d.medication_notes);
  const hasNotes = r.notes;
  // スタッフメモ（admin_notes）はお客様の備考（notes）とは別物。
  // 従来は詳細画面を開かないと存在すら分からなかった（総点検 #13）。
  const hasAdminNotes = r.admin_notes;
  const planColor = PLAN_COLORS[r.plan] || PLAN_COLORS.spot;
  // 「◯回目」はこの予約が何回目か（来店日順）。初回はバッジを出さない（従来どおり）
  const isRepeater = !!visitOrdinal && visitOrdinal >= 2;

  return (
    <Link
      href={`/admin/reservations/${r.id}`}
      className="block bg-white rounded-xl p-4 active:bg-gray-50"
    >
      {/* 上段: プランバッジ + バッジ */}
      <div className="flex items-start justify-between mb-1">
        <div className="flex items-center gap-2 flex-wrap">
          {isStayOver ? (
            <span className="text-sm text-purple-600 font-medium">
              CO {r.checkout_date ? `${new Date(r.checkout_date + "T00:00:00").getMonth() + 1}/${new Date(r.checkout_date + "T00:00:00").getDate()}` : ""}
              {/* お迎えの時刻（延長 → 半日/1日の終わり → お迎え予定・2026-12-01〜）。未定は出さない */}
              {(() => {
                const t = r.checkout_extension_until
                  ? `〜${formatAddonTime(r.checkout_extension_until)}`
                  : findCheckoutAddon(r.checkout_addon_plan)
                    ? `〜${findCheckoutAddon(r.checkout_addon_plan)!.until}`
                    : r.checkout_time
                      ? `${formatAddonTime(r.checkout_time)}ごろ`
                      : "";
                return t ? <span className="ml-1 text-xs text-purple-500">迎 {t}</span> : null;
              })()}
            </span>
          ) : (
            <span className={`text-sm px-1.5 py-0.5 rounded font-medium ${planColor}`}>
              {PLAN_LABELS[r.plan]}
            </span>
          )}
          {totalDogs > 1 && (
            <span className="text-xs px-1.5 py-0.5 rounded bg-gray-100 text-gray-500">{totalDogs}頭</span>
          )}
          {r.source === "line" && (
            <span className="text-xs px-1.5 py-0.5 rounded font-medium bg-green-100 text-green-700 border border-green-300">LINE</span>
          )}
          {r.source === "web" && (
            <span className="text-xs px-1.5 py-0.5 rounded font-medium bg-blue-100 text-blue-700 border border-blue-300">WEB</span>
          )}
          {r.source === "phone" && (
            <span className="text-xs px-1.5 py-0.5 rounded font-medium bg-gray-100 text-gray-600">電話</span>
          )}
          {r.source === "walk_in" && (
            <span className="text-xs px-1.5 py-0.5 rounded font-medium bg-amber-100 text-amber-700 border border-amber-300">来店</span>
          )}
          {isRepeater && (
            <span className="text-xs px-1.5 py-0.5 rounded bg-blue-50 text-blue-600">
              {visitOrdinal}回目
            </span>
          )}
          {r.status === "pending" && (
            <span className="text-xs px-1.5 py-0.5 rounded bg-orange-100 text-orange-700">確認待ち</span>
          )}
        </div>
        <div className="flex items-center justify-end gap-1.5 flex-wrap">
          {hasDogAlert && <span className="text-xs px-1.5 py-0.5 rounded bg-gray-100 text-gray-600">⚠ 注意事項</span>}
          {hasNotes && <span className="text-xs px-1.5 py-0.5 rounded bg-gray-100 text-gray-500">📝 備考</span>}
          {hasAdminNotes && <span className="text-xs px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-600 border border-indigo-200">📌 スタッフメモ</span>}
        </div>
      </div>

      {/* 中段: お客様名 + 電話 */}
      <div className="flex items-center justify-between">
        <p className="text-base font-medium text-gray-800">
          {r.customers.last_name} {r.customers.first_name} 様
        </p>
        <a href={`tel:${r.customers.phone}`} className="text-xs text-[#B87942]" onClick={(e) => e.stopPropagation()}>
          {r.customers.phone}
        </a>
      </div>

      {/* 犬情報（複数頭は縦並び） */}
      {dogs.length > 0 && (
        <div className="mt-1.5 space-y-0.5">
          {dogs.map((dog, i) => (
            <DogLine key={i} dog={dog} />
          ))}
        </div>
      )}
    </Link>
  );
}
