"use client";

import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { DEFAULT_CLOSED_WEEKDAYS } from "@/lib/business-days";
import {
  findAfternoonOnlyViolation,
  AFTERNOON_OPEN_TIME,
  WEB_STOP_PLAN_LABELS,
  type WebStopPlan,
} from "@/lib/booking-rules";
import { MemorialScenesSection } from "@/components/admin/memorial-scenes-section";

const WEEKDAY_LABELS = ["日", "月", "火", "水", "木", "金", "土"];

// 日本の祝日（2025〜2027年）
const HOLIDAYS: Record<string, string> = {
  // 2025
  "2025-01-01": "元日", "2025-01-13": "成人の日", "2025-02-11": "建国記念の日",
  "2025-02-23": "天皇誕生日", "2025-02-24": "振替休日", "2025-03-20": "春分の日",
  "2025-04-29": "昭和の日", "2025-05-03": "憲法記念日", "2025-05-04": "みどりの日",
  "2025-05-05": "こどもの日", "2025-05-06": "振替休日",
  "2025-07-21": "海の日", "2025-08-11": "山の日",
  "2025-09-15": "敬老の日", "2025-09-23": "秋分の日",
  "2025-10-13": "スポーツの日", "2025-11-03": "文化の日",
  "2025-11-23": "勤労感謝の日", "2025-11-24": "振替休日",
  // 2026
  "2026-01-01": "元日", "2026-01-12": "成人の日", "2026-02-11": "建国記念の日",
  "2026-02-23": "天皇誕生日", "2026-03-20": "春分の日",
  "2026-04-29": "昭和の日", "2026-05-03": "憲法記念日", "2026-05-04": "みどりの日",
  "2026-05-05": "こどもの日", "2026-05-06": "振替休日",
  "2026-07-20": "海の日", "2026-08-11": "山の日",
  "2026-09-21": "敬老の日", "2026-09-22": "国民の休日", "2026-09-23": "秋分の日",
  "2026-10-12": "スポーツの日", "2026-11-03": "文化の日",
  "2026-11-23": "勤労感謝の日",
  // 2027
  "2027-01-01": "元日", "2027-01-11": "成人の日", "2027-02-11": "建国記念の日",
  "2027-02-23": "天皇誕生日", "2027-03-21": "春分の日", "2027-03-22": "振替休日",
  "2027-04-29": "昭和の日", "2027-05-03": "憲法記念日", "2027-05-04": "みどりの日",
  "2027-05-05": "こどもの日",
  "2027-07-19": "海の日", "2027-08-11": "山の日",
  "2027-09-20": "敬老の日", "2027-09-23": "秋分の日",
  "2027-10-11": "スポーツの日", "2027-11-03": "文化の日",
  "2027-11-23": "勤労感謝の日",
};

interface Settings {
  booking_window_days: number;
  closed_weekdays: number[];
}

interface DayOverride {
  date: string;
  closed: boolean;
}

const DEFAULT_SETTINGS: Settings = {
  booking_window_days: 180,
  // 定休日（水・木）の正本は lib/business-days.ts（総点検 #29）
  closed_weekdays: DEFAULT_CLOSED_WEEKDAYS,
};

// 種類ごとのWeb受付停止（宿泊・1日・半日・2026-11-29 CEO）。判定の正本は lib/booking-rules.ts
const WEB_STOP_COLUMN: Record<WebStopPlan, "web_stop_stay" | "web_stop_8h" | "web_stop_4h"> = {
  stay: "web_stop_stay",
  "8h": "web_stop_8h",
  "4h": "web_stop_4h",
};
const WEB_STOP_HINT: Record<WebStopPlan, string> = {
  stay: "その日の晩に泊まる新しい予約（連泊でまたぐ分も）。その日のチェックアウトは止めません",
  "8h": "日帰りの1日と、チェックアウト後の1日",
  "4h": "日帰りの半日と、チェックアウト後の半日",
};
const WEB_STOP_SHORT: Record<WebStopPlan, string> = { stay: "宿", "8h": "1日", "4h": "半" };
type WebStopKinds = Record<WebStopPlan, boolean>;

function fmtDate(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [overrides, setOverrides] = useState<DayOverride[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [savingDate, setSavingDate] = useState<string | null>(null);
  const [calendarSaved, setCalendarSaved] = useState<string | null>(null);
  // Web受付停止日（web_closed=true）。臨時休業（closed）とは別軸で持つ
  const [webClosedDates, setWebClosedDates] = useState<string[]>([]);
  // 午後から営業（宿泊のみ）の日（afternoon_only=true）。closed・web_closed とも別軸
  const [afternoonOnlyDates, setAfternoonOnlyDates] = useState<string[]>([]);
  // カレンダーをタップしたときに何を切り替えるか
  const [calMode, setCalMode] = useState<"closed" | "web" | "afternoon">("closed");
  // 「Web受付の停止」タブで、全部止めるか・種類（宿泊・1日・半日）だけ止めるか
  const [webKind, setWebKind] = useState<"all" | WebStopPlan>("all");
  // 種類ごとに止めている日（日付 → 種類ごとの停止）
  const [webStopKinds, setWebStopKinds] = useState<Record<string, WebStopKinds>>({});
  const [calMonth, setCalMonth] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });

  // 月のカレンダー日付を生成
  const getMonthDays = useCallback(() => {
    const first = new Date(calMonth.year, calMonth.month, 1);
    const start = new Date(first);
    start.setDate(start.getDate() - start.getDay()); // 月初の週の日曜
    const last = new Date(calMonth.year, calMonth.month + 1, 0);
    const end = new Date(last);
    end.setDate(end.getDate() + (6 - end.getDay())); // 月末の週の土曜
    const days: Date[] = [];
    const d = new Date(start);
    while (d <= end) {
      days.push(new Date(d));
      d.setDate(d.getDate() + 1);
    }
    return days;
  }, [calMonth]);

  // データ取得（月ごと）
  const fetchAll = useCallback(async () => {
    setLoading(true);

    const { data: settingsData } = await supabase.from("site_settings").select("key, value");
    if (settingsData) {
      const map: Record<string, string> = {};
      for (const row of settingsData) map[row.key] = row.value;
      setSettings({
        booking_window_days: map.booking_window_days
          ? parseInt(map.booking_window_days)
          : DEFAULT_SETTINGS.booking_window_days,
        closed_weekdays: map.closed_weekdays
          ? map.closed_weekdays.split(",").map(Number).filter((n) => !isNaN(n))
          : DEFAULT_SETTINGS.closed_weekdays,
      });
    }

    // 表示月の前後を含めてcapacityを取得
    const rangeStart = new Date(calMonth.year, calMonth.month - 1, 1);
    const rangeEnd = new Date(calMonth.year, calMonth.month + 2, 0);
    const { data: capData } = await supabase
      .from("daily_capacity")
      .select("date, closed, web_closed")
      .gte("date", fmtDate(rangeStart))
      .lte("date", fmtDate(rangeEnd));

    // Web受付停止日（臨時休業とは別軸なので独立して持つ）
    setWebClosedDates(
      capData ? capData.filter((r) => r.web_closed).map((r) => r.date) : [],
    );

    // 午後から営業の日（上と別の問い合わせ＝この列が読めなくても休業の表示は巻き込まれない）
    const { data: aoData } = await supabase
      .from("daily_capacity")
      .select("date")
      .eq("afternoon_only", true)
      .gte("date", fmtDate(rangeStart))
      .lte("date", fmtDate(rangeEnd));
    setAfternoonOnlyDates((aoData || []).map((r) => r.date));

    // 種類ごとのWeb受付停止の日（これも別の問い合わせ）
    const { data: wsData } = await supabase
      .from("daily_capacity")
      .select("date, web_stop_stay, web_stop_8h, web_stop_4h")
      .or("web_stop_stay.eq.true,web_stop_8h.eq.true,web_stop_4h.eq.true")
      .gte("date", fmtDate(rangeStart))
      .lte("date", fmtDate(rangeEnd));
    const wsMap: Record<string, WebStopKinds> = {};
    for (const r of wsData || []) {
      wsMap[r.date] = { stay: !!r.web_stop_stay, "8h": !!r.web_stop_8h, "4h": !!r.web_stop_4h };
    }
    setWebStopKinds(wsMap);

    if (capData && settingsData) {
      const cw = settingsData
        ? ((() => { const m: Record<string, string> = {}; for (const row of settingsData) m[row.key] = row.value; return m.closed_weekdays ? m.closed_weekdays.split(",").map(Number).filter((n: number) => !isNaN(n)) : DEFAULT_CLOSED_WEEKDAYS; })())
        : DEFAULT_CLOSED_WEEKDAYS;

      // 臨時休業（通常営業日なのにclosed=true）または臨時営業（定休日なのにclosed=false）のみ抽出
      const overrideList = capData.filter((r) => {
        const d = new Date(r.date + "T00:00:00");
        const isRegularClosed = cw.includes(d.getDay());
        if (isRegularClosed && !r.closed) return true;  // 定休日 → 臨時営業
        if (!isRegularClosed && r.closed) return true;   // 営業日 → 臨時休業
        return false;
      });
      setOverrides(overrideList.map((r) => ({ date: r.date, closed: r.closed })));
    } else {
      setOverrides([]);
    }

    setLoading(false);
  }, [calMonth]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const isDayClosed = (date: Date) => {
    const dateStr = fmtDate(date);
    const override = overrides.find((o) => o.date === dateStr);
    if (override) return override.closed;
    return settings.closed_weekdays.includes(date.getDay());
  };

  const isWebClosed = (date: Date) => webClosedDates.includes(fmtDate(date));

  /**
   * Web受付停止の ON/OFF。
   * 臨時休業（closed）とは別物＝店は開いており、スタッフはこの画面から予約を入れられる。
   * お客様側は「× 満席です。お問い合わせください」になる。
   */
  const toggleWebClosed = async (date: Date) => {
    const dateStr = fmtDate(date);
    const todayStr = fmtDate(new Date());
    if (dateStr < todayStr) return;

    const DAYS_JP = ["日", "月", "火", "水", "木", "金", "土"];
    const dateLabel = `${date.getMonth() + 1}/${date.getDate()}（${DAYS_JP[date.getDay()]}）`;
    const next = !isWebClosed(date);
    // 休業日は止めるものがない。行のない定休日に行を作ると closed=false（臨時営業）になってしまうので、ここで止める（再開＝止めていた分を外すのは通す）
    if (next && isDayClosed(date)) {
      alert(`${dateLabel} はお休みの日なので、Web受付を止める必要はありません。`);
      return;
    }

    const message = next
      ? `${dateLabel} のWeb受付を停止しますか？\n\n・お客様のカレンダーは「×」になり、「満席です。お問い合わせください」と表示されます\n・お店は通常どおり営業します（臨時休業ではありません）\n・スタッフはこの管理画面から引き続き予約を入れられます`
      : `${dateLabel} のWeb受付を再開しますか？\n\nお客様が通常どおりWebから予約できるようになります。`;
    if (!confirm(message)) return;

    setSavingDate(dateStr);

    const { data: existing } = await supabase
      .from("daily_capacity")
      .select("date")
      .eq("date", dateStr)
      .maybeSingle();

    if (existing) {
      await supabase.from("daily_capacity").update({ web_closed: next }).eq("date", dateStr);
    } else {
      await supabase.from("daily_capacity").insert({ date: dateStr, closed: isDayClosed(date), web_closed: next });
    }

    setWebClosedDates((prev) =>
      next ? [...prev.filter((d) => d !== dateStr), dateStr] : prev.filter((d) => d !== dateStr),
    );
    setSavingDate(null);
    setCalendarSaved(next ? "Web受付を停止しました" : "Web受付を再開しました");
  };

  const webStopOf = (date: Date): WebStopKinds =>
    webStopKinds[fmtDate(date)] || { stay: false, "8h": false, "4h": false };

  /** 種類ごとに止めている日の目印（「宿・半」など）。止めていなければ空 */
  const webStopLabel = (date: Date) => {
    const k = webStopOf(date);
    return (["stay", "8h", "4h"] as WebStopPlan[]).filter((p) => k[p]).map((p) => WEB_STOP_SHORT[p]).join("・");
  };

  /**
   * 種類ごとのWeb受付停止の ON/OFF（宿泊・1日・半日のどれか）。
   * 止めるのはお客様の Web・LINE 予約だけ＝スタッフは警告を見て入れられる。もう入っている予約は変わらない。
   */
  const toggleWebStopKind = async (date: Date, plan: WebStopPlan) => {
    const dateStr = fmtDate(date);
    const todayStr = fmtDate(new Date());
    if (dateStr < todayStr) return;

    const DAYS_JP = ["日", "月", "火", "水", "木", "金", "土"];
    const dateLabel = `${date.getMonth() + 1}/${date.getDate()}（${DAYS_JP[date.getDay()]}）`;
    // 休業日は止めるものがない。行のない定休日に行を作ると closed=false（臨時営業）になってしまうので、ここで止める
    if (isDayClosed(date)) {
      alert(`${dateLabel} はお休みの日なので、Web受付を止める必要はありません。`);
      return;
    }
    if (isWebClosed(date)) {
      alert(`${dateLabel} はWeb受付を「全部」止めています。種類ごとに切り替えるときは、先に「全部」で再開してください。`);
      return;
    }

    const col = WEB_STOP_COLUMN[plan];
    const name = WEB_STOP_PLAN_LABELS[plan];
    const next = !webStopOf(date)[plan];
    const message = next
      ? `${dateLabel} の「${name}」のWeb受付を止めますか？\n\n・止まるもの：${WEB_STOP_HINT[plan]}\n・お客様には「Webでのご予約を締め切りました。お電話でご相談ください」と出ます\n・スタッフは管理画面から引き続き入れられます\n・もう入っている予約は変わりません`
      : `${dateLabel} の「${name}」のWeb受付を再開しますか？`;
    if (!confirm(message)) return;

    setSavingDate(dateStr);
    const { data: existing } = await supabase
      .from("daily_capacity")
      .select("date")
      .eq("date", dateStr)
      .maybeSingle();
    const { error } = existing
      ? await supabase.from("daily_capacity").update({ [col]: next }).eq("date", dateStr)
      : await supabase.from("daily_capacity").insert({ date: dateStr, closed: isDayClosed(date), [col]: next });
    setSavingDate(null);
    if (error) {
      console.error("[admin] web stop kind toggle error:", error);
      setCalendarSaved(null);
      alert("保存できませんでした。時間をおいてもう一度お試しください");
      return;
    }
    setWebStopKinds((prev) => ({ ...prev, [dateStr]: { ...webStopOf(date), [plan]: next } }));
    setCalendarSaved(next ? `${dateLabel} の「${name}」のWeb受付を止めました` : `${dateLabel} の「${name}」のWeb受付を再開しました`);
  };

  const isAfternoonOnly = (date: Date) => afternoonOnlyDates.includes(fmtDate(date));

  /**
   * 午後から営業（宿泊のみ）の ON/OFF。
   * お客様の日帰り・14時前のお預け・前の晩からの宿泊を止める（判定は lib/booking-rules.ts）。
   * スタッフは管理画面から警告を見たうえで入力できる。
   */
  const toggleAfternoonOnly = async (date: Date) => {
    const dateStr = fmtDate(date);
    const todayStr = fmtDate(new Date());
    if (dateStr < todayStr) return;

    const DAYS_JP = ["日", "月", "火", "水", "木", "金", "土"];
    const dateLabel = `${date.getMonth() + 1}/${date.getDate()}（${DAYS_JP[date.getDay()]}）`;
    const next = !isAfternoonOnly(date);
    // 休業日に「午後から営業」は入れない。行のない定休日に行を作ると closed=false（臨時営業）になってしまう
    if (next && isDayClosed(date)) {
      alert(`${dateLabel} はお休みの日です。午後から開けるときは、先に「営業日」の切り替えで営業日にしてください。`);
      return;
    }

    let message: string;
    if (next) {
      // すでに入っている予約のうち、この日のルールに触れるものを数えて先に見せる
      // （切り替えても既存の予約は自動ではキャンセル・変更されないため）
      const { data: rows } = await supabase
        .from("reservations")
        .select("plan, date, checkout_date, checkin_time, checkin_extension_from")
        .in("status", ["confirmed", "pending"])
        .or(`date.eq.${dateStr},and(plan.eq.stay,date.lt.${dateStr},checkout_date.gte.${dateStr})`);
      const counts = { day_plan: 0, early_checkin: 0, overnight_before: 0 };
      for (const r of rows || []) {
        const v = findAfternoonOnlyViolation(
          {
            plan: r.plan,
            date: r.date,
            checkoutDate: r.checkout_date,
            checkinTime: r.checkin_time,
            checkinExtensionFrom: r.checkin_extension_from,
          },
          (d) => d === dateStr,
        );
        if (v) counts[v.kind]++;
      }
      const total = counts.day_plan + counts.early_checkin + counts.overnight_before;
      const conflictText =
        total > 0
          ? `\n\n⚠ この日にかかる予約のうち、ルールに合わないものが${total}件あります（自動ではキャンセル・変更されません。お客様へのご連絡が必要です）\n・日帰り: ${counts.day_plan}件\n・${AFTERNOON_OPEN_TIME}より前のお預け: ${counts.early_checkin}件\n・前の晩からの宿泊: ${counts.overnight_before}件`
          : "\n\nこの日にかかる予約で、ルールに合わないものはありません。";
      message = `${dateLabel} を「午後から営業（宿泊のみ）」にしますか？\n\n・お客様は、この日の日帰りのお預かりを予約できなくなります\n・宿泊は${AFTERNOON_OPEN_TIME}からのチェックインのみ受け付けます（早預かりは「お電話でご相談ください」と案内）\n・前の晩からの宿泊（この日の朝のお迎え・連泊）も受け付けません\n・スタッフはこの管理画面から、警告を確認のうえ入力できます${conflictText}`;
    } else {
      message = `${dateLabel} の「午後から営業」を解除しますか？\n\n通常どおり、日帰りも早預かりも受け付けるようになります。`;
    }
    if (!confirm(message)) return;

    setSavingDate(dateStr);

    const { data: existing } = await supabase
      .from("daily_capacity")
      .select("date")
      .eq("date", dateStr)
      .maybeSingle();

    if (existing) {
      await supabase.from("daily_capacity").update({ afternoon_only: next }).eq("date", dateStr);
    } else {
      await supabase.from("daily_capacity").insert({ date: dateStr, closed: isDayClosed(date), afternoon_only: next });
    }

    setAfternoonOnlyDates((prev) =>
      next ? [...prev.filter((d) => d !== dateStr), dateStr] : prev.filter((d) => d !== dateStr),
    );
    setSavingDate(null);
    setCalendarSaved(next ? "午後から営業（宿泊のみ）にしました" : "午後から営業を解除しました");
  };

  const isOverridden = (date: Date) => {
    const dateStr = fmtDate(date);
    const override = overrides.find((o) => o.date === dateStr);
    if (!override) return false;
    const isRegularClosed = settings.closed_weekdays.includes(date.getDay());
    // 通常営業日にclosed=true（臨時休業）、または定休日にclosed=false（臨時営業）
    return (isRegularClosed && !override.closed) || (!isRegularClosed && override.closed);
  };

  const toggleDay = async (date: Date) => {
    const dateStr = fmtDate(date);
    const todayStr = fmtDate(new Date());
    if (dateStr < todayStr) return;

    const isRegularClosed = settings.closed_weekdays.includes(date.getDay());
    const currentlyOverridden = isOverridden(date);
    const DAYS_JP = ["日", "月", "火", "水", "木", "金", "土"];
    const dateLabel = `${date.getMonth() + 1}/${date.getDate()}（${DAYS_JP[date.getDay()]}）`;

    // 変更内容を判定
    let actionLabel: string;
    let newClosed: boolean;
    if (currentlyOverridden) {
      newClosed = isRegularClosed;
      actionLabel = isRegularClosed ? `${dateLabel} を定休日に戻しますか？` : `${dateLabel} を営業日に戻しますか？`;
    } else {
      newClosed = !isRegularClosed;
      actionLabel = newClosed
        ? `${dateLabel} を臨時休業にしますか？\n\nこの日は営業日です。臨時休業にすると、お客様からの予約を受け付けなくなります。`
        : `${dateLabel} を臨時営業にしますか？`;
    }

    if (!confirm(actionLabel)) return;

    setSavingDate(dateStr);

    if (currentlyOverridden) {
      // オーバーライド済み → デフォルトに戻す
      const { data: existing } = await supabase
        .from("daily_capacity")
        .select("date")
        .eq("date", dateStr)
        .maybeSingle();

      if (existing) {
        await supabase.from("daily_capacity").update({ closed: newClosed }).eq("date", dateStr);
      }
      setOverrides((prev) => prev.filter((o) => o.date !== dateStr));
    } else {
      // デフォルト状態 → 反転してオーバーライド
      const { data: existing } = await supabase
        .from("daily_capacity")
        .select("date")
        .eq("date", dateStr)
        .maybeSingle();

      if (existing) {
        await supabase.from("daily_capacity").update({ closed: newClosed }).eq("date", dateStr);
      } else {
        await supabase.from("daily_capacity").insert({ date: dateStr, closed: newClosed });
      }
      setOverrides((prev) => [...prev.filter((o) => o.date !== dateStr), { date: dateStr, closed: newClosed }]);
    }

    setSavingDate(null);
    setCalendarSaved(newClosed ? "臨時休業に変更しました" : "営業日に変更しました");
    setTimeout(() => setCalendarSaved(null), 2000);
  };

  const navigateMonth = (dir: number) => {
    setCalMonth((prev) => {
      let m = prev.month + dir;
      let y = prev.year;
      if (m < 0) { m = 11; y--; }
      if (m > 11) { m = 0; y++; }
      return { year: y, month: m };
    });
  };

  const goThisMonth = () => {
    const now = new Date();
    setCalMonth({ year: now.getFullYear(), month: now.getMonth() });
  };

  const saveBookingWindow = async () => {
    setSaving(true);
    await supabase.from("site_settings").upsert({
      key: "booking_window_days",
      value: String(settings.booking_window_days),
      updated_at: new Date().toISOString(),
    });
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  if (loading) {
    return (
      <div className="py-16 text-center">
        <div className="animate-spin w-6 h-6 border-2 border-[#B87942] border-t-transparent rounded-full mx-auto" />
      </div>
    );
  }

  const calendarDays = getMonthDays();
  const todayStr = fmtDate(new Date());
  const isCurrentMonth = calMonth.year === new Date().getFullYear() && calMonth.month === new Date().getMonth();

  return (
    <div className="space-y-4">
      {/* 営業日カレンダー */}
      <div className="bg-white rounded-xl p-4 space-y-3">
        <div>
          <h3 className="text-base font-medium mb-1">営業日</h3>
          <p className="text-sm text-gray-500">タップで臨時休業・臨時営業を切り替え</p>
          {calendarSaved && (
            <p className="text-sm text-green-600 font-medium bg-green-50 rounded-lg px-3 py-2 mt-1">
              ✓ {calendarSaved}
            </p>
          )}
        </div>

        {/* 月ナビ */}
        <div className="flex items-center justify-between">
          <button onClick={() => navigateMonth(-1)} className="p-2 text-gray-500 active:text-gray-800">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <div className="text-center">
            <span className="text-sm font-medium text-gray-800">
              {calMonth.year}年{calMonth.month + 1}月
            </span>
            {!isCurrentMonth && (
              <button onClick={goThisMonth} className="ml-2 text-xs text-[#B87942] font-medium">
                今月
              </button>
            )}
          </div>
          <button onClick={() => navigateMonth(1)} className="p-2 text-gray-500 active:text-gray-800">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>

        {/* 日付をタップしたときに切り替える対象 */}
        <div className="space-y-1.5">
          <div className="flex gap-1 p-1 bg-gray-100 rounded-lg">
            <button
              onClick={() => setCalMode("closed")}
              className={`flex-1 py-2 rounded-md text-sm font-medium transition-colors ${
                calMode === "closed" ? "bg-white text-gray-800 shadow-sm" : "text-gray-500"
              }`}
            >
              臨時休業／臨時営業
            </button>
            <button
              onClick={() => setCalMode("web")}
              className={`flex-1 py-2 rounded-md text-sm font-medium transition-colors ${
                calMode === "web" ? "bg-white text-gray-800 shadow-sm" : "text-gray-500"
              }`}
            >
              Web受付の停止
            </button>
            <button
              onClick={() => setCalMode("afternoon")}
              className={`flex-1 py-2 rounded-md text-sm font-medium transition-colors ${
                calMode === "afternoon" ? "bg-white text-gray-800 shadow-sm" : "text-gray-500"
              }`}
            >
              午後から営業
            </button>
          </div>
          {calMode === "web" && (
            <div className="flex gap-1">
              {(["all", "stay", "8h", "4h"] as const).map((k) => (
                <button
                  key={k}
                  onClick={() => setWebKind(k)}
                  className={`flex-1 py-1.5 rounded-md text-xs font-medium border transition-colors ${
                    webKind === k
                      ? "bg-purple-50 text-purple-700 border-purple-300"
                      : "bg-white text-gray-500 border-gray-200"
                  }`}
                >
                  {k === "all" ? "全部" : `${WEB_STOP_PLAN_LABELS[k]}だけ`}
                </button>
              ))}
            </div>
          )}
          <p className="text-xs text-gray-500 leading-relaxed">
            {calMode === "web" && webKind !== "all" ? (
              <>日付をタップすると、その日の<strong>{WEB_STOP_PLAN_LABELS[webKind]}だけ</strong>お客様のWeb予約を止めます（止まるもの：{WEB_STOP_HINT[webKind]}）。お客様には「<strong>Webでのご予約を締め切りました。お電話でご相談ください</strong>」と出ます。もう一度タップで再開。<strong>スタッフは管理画面から警告を見て入れられます</strong>。止めるかどうかは、予約一覧の日ごとの画面の「時間帯ごとのお部屋」の図が目安になります。</>
            ) : calMode === "closed" ? (
              <>日付をタップすると<strong>お店の営業日そのもの</strong>を切り替えます。臨時休業にすると、お客様も<strong>スタッフも</strong>その日の予約を入れられなくなります。</>
            ) : calMode === "afternoon" ? (
              <>日付をタップすると、その日を<strong>午後から営業（宿泊のみ）</strong>にします。午前は無人の日です。お客様は<strong>日帰り・{AFTERNOON_OPEN_TIME}前のお預け・前の晩からの宿泊</strong>を予約できず、{AFTERNOON_OPEN_TIME}からの宿泊だけ受け付けます。<strong>スタッフはこの管理画面から、警告を確認のうえ入力できます</strong>。</>
            ) : (
              <>日付をタップすると<strong>お客様のWeb予約だけ</strong>止めます。お客様には「<strong>× 満席です。お問い合わせください</strong>」と表示され、お店は通常どおり営業。<strong>スタッフはこの管理画面から引き続き予約を入れられます</strong>（お電話で受けた分など）。</>
            )}
          </p>
        </div>

        {/* 凡例 */}
        <div className="flex flex-wrap gap-2 text-xs text-gray-500">
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded bg-white border border-gray-200 inline-block" />
            営業
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded bg-white border-2 border-purple-400 inline-block" />
            Web受付停止（全部）
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded bg-white border border-dashed border-purple-400 inline-block" />
            種類ごとに停止（宿・1日・半）
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded bg-white border-2 border-sky-500 inline-block" />
            午後から営業
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded bg-gray-300 inline-block" />
            定休
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded bg-red-400 inline-block" />
            臨時休業
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded bg-green-400 inline-block" />
            臨時営業
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded bg-orange-300 inline-block" />
            祝日
          </span>
        </div>

        {/* 曜日ヘッダー */}
        <div className="grid grid-cols-7 gap-1">
          {WEEKDAY_LABELS.map((label, i) => (
            <div key={i} className={`text-center text-sm font-medium py-1 ${
              i === 0 ? "text-red-500" : i === 6 ? "text-blue-500" : "text-gray-500"
            }`}>
              {label}
            </div>
          ))}
        </div>

        {/* カレンダー本体 */}
        <div className="grid grid-cols-7 gap-1">
          {calendarDays.map((date) => {
            const dateStr = fmtDate(date);
            const isPast = dateStr < todayStr;
            const isToday = dateStr === todayStr;
            const closed = isDayClosed(date);
            const overridden = isOverridden(date);
            const isRegularClosed = settings.closed_weekdays.includes(date.getDay());
            const isSaving = savingDate === dateStr;
            const isThisMonth = date.getMonth() === calMonth.month;
            const holiday = HOLIDAYS[dateStr];
            const webClosed = isWebClosed(date);
            const afternoonOnly = isAfternoonOnly(date);
            const stopLabel = webClosed || closed ? "" : webStopLabel(date);

            let bgClass = "bg-white border border-gray-100";
            if (!isThisMonth) {
              bgClass = "bg-gray-50 opacity-25";
            } else if (isPast) {
              bgClass = closed ? "bg-gray-200 opacity-40" : "bg-gray-50 opacity-40";
            } else if (overridden && closed) {
              bgClass = "bg-red-100 border-2 border-red-300";
            } else if (overridden && !closed) {
              bgClass = "bg-green-100 border-2 border-green-300";
            } else if (isRegularClosed) {
              bgClass = "bg-gray-200";
            } else if (holiday) {
              bgClass = "bg-orange-50 border border-orange-200";
            }
            // 午後から営業・Web受付停止は営業日そのものの状態とは別軸なので、枠線で重ねて示す
            // （両方ONなら Web受付停止の方が強い＝Web予約は全部止まるので紫を優先）
            if (isThisMonth && !isPast && afternoonOnly && !closed) {
              bgClass = "bg-sky-50 border-2 border-sky-500";
            }
            if (isThisMonth && !isPast && stopLabel && !afternoonOnly) {
              bgClass = "bg-purple-50/40 border-2 border-dashed border-purple-300";
            }
            if (isThisMonth && !isPast && webClosed && !closed) {
              bgClass = "bg-purple-50 border-2 border-purple-400";
            }

            return (
              <button
                key={dateStr}
                onClick={() =>
                  isThisMonth &&
                  !isPast &&
                  (calMode === "web"
                    ? webKind === "all"
                      ? toggleWebClosed(date)
                      : toggleWebStopKind(date, webKind)
                    : calMode === "afternoon"
                      ? toggleAfternoonOnly(date)
                      : toggleDay(date))
                }
                disabled={!isThisMonth || isPast || isSaving}
                className={`aspect-square rounded-lg flex flex-col items-center justify-center transition-all ${bgClass} ${
                  !isThisMonth || isPast ? "cursor-default" : "active:scale-95"
                }`}
              >
                <span className={`text-sm leading-none ${
                  isToday
                    ? "font-bold text-[#B87942]"
                    : !isThisMonth
                    ? "text-gray-500"
                    : holiday
                    ? "text-orange-600"
                    : date.getDay() === 0
                    ? "text-red-500"
                    : date.getDay() === 6
                    ? "text-blue-500"
                    : closed && !isPast
                    ? "text-gray-500"
                    : "text-gray-700"
                }`}>
                  {date.getDate()}
                </span>
                {isToday && (
                  <span className="text-xs text-[#B87942] font-medium leading-none mt-0.5">今日</span>
                )}
                {webClosed && isThisMonth && !isPast && (
                  <span className="text-xs text-purple-600 font-medium leading-none mt-0.5">Web停止</span>
                )}
                {afternoonOnly && !webClosed && !closed && isThisMonth && !isPast && (
                  <span className="text-xs text-sky-700 font-medium leading-none mt-0.5">午後〜</span>
                )}
                {stopLabel && isThisMonth && !isPast && (
                  <span className="text-[10px] text-purple-600 font-medium leading-none mt-0.5">⨯{stopLabel}</span>
                )}
                {holiday && isThisMonth && !isToday && !webClosed && !afternoonOnly && !stopLabel && (
                  <span className="text-xs text-orange-500 leading-none mt-0.5 truncate w-full text-center px-0.5">
                    {holiday.length > 3 ? holiday.slice(0, 3) : holiday}
                  </span>
                )}
                {isSaving && (
                  <span className="text-xs text-gray-500 leading-none mt-0.5">...</span>
                )}
              </button>
            );
          })}
        </div>

        {/* 今月の祝日リスト */}
        {(() => {
          const monthHolidays = Object.entries(HOLIDAYS)
            .filter(([d]) => d.startsWith(`${calMonth.year}-${String(calMonth.month + 1).padStart(2, "0")}`))
            .sort(([a], [b]) => a.localeCompare(b));
          if (monthHolidays.length === 0) return null;
          return (
            <div className="bg-orange-50 rounded-lg px-3 py-2">
              <p className="text-xs text-orange-600 font-medium mb-1">祝日</p>
              {monthHolidays.map(([d, name]) => (
                <p key={d} className="text-sm text-orange-700">
                  {parseInt(d.split("-")[2])}日 {name}
                </p>
              ))}
            </div>
          );
        })()}

        <p className="text-sm text-gray-500">
          定休日: {settings.closed_weekdays.map((d) => WEEKDAY_LABELS[d]).join("・")}曜日
        </p>
      </div>

      {/* 予約受付期間 */}
      <div className="bg-white rounded-xl p-4 space-y-4">
        <div>
          <h3 className="text-base font-medium mb-1">予約受付期間</h3>
          <p className="text-sm text-gray-500">何日先まで予約を受け付けるか</p>
        </div>

        <div className="flex items-center gap-4">
          <button
            onClick={() => setSettings((prev) => ({ ...prev, booking_window_days: Math.max(7, prev.booking_window_days - 30) }))}
            className="w-11 h-11 rounded-lg bg-gray-100 text-xl font-light active:bg-gray-200 flex items-center justify-center"
          >
            −
          </button>
          <div className="flex-1 text-center">
            <span className="text-3xl font-medium font-dm">{settings.booking_window_days}</span>
            <span className="text-sm text-gray-500 ml-1">日先まで</span>
          </div>
          <button
            onClick={() => setSettings((prev) => ({ ...prev, booking_window_days: Math.min(365, prev.booking_window_days + 30) }))}
            className="w-11 h-11 rounded-lg bg-gray-100 text-xl font-light active:bg-gray-200 flex items-center justify-center"
          >
            ＋
          </button>
        </div>

        <div className="flex gap-2 flex-wrap">
          {[30, 60, 90, 180, 365].map((d) => (
            <button
              key={d}
              onClick={() => setSettings((prev) => ({ ...prev, booking_window_days: d }))}
              className={`px-3 py-1.5 rounded-full text-sm transition-all ${
                settings.booking_window_days === d
                  ? "bg-[#B87942] text-white"
                  : "bg-gray-100 text-gray-500 active:bg-gray-200"
              }`}
            >
              {d}日
            </button>
          ))}
        </div>

        <p className="text-sm text-gray-500 bg-gray-50 rounded-lg px-3 py-2">
          本日から約{Math.round(settings.booking_window_days / 30)}ヶ月先まで受付
        </p>

        <button
          onClick={saveBookingWindow}
          disabled={saving}
          className={`w-full py-3 rounded-xl text-base font-medium transition-all ${
            saved
              ? "bg-green-500 text-white"
              : "bg-[#B87942] text-white active:bg-[#A06830] disabled:opacity-50"
          }`}
        >
          {saved ? "保存しました" : saving ? "保存中..." : "受付期間を保存"}
        </button>
      </div>

      {/* 記念動画の景色（2段目-B・2026-11-28 S88） */}
      <MemorialScenesSection />
    </div>
  );
}
