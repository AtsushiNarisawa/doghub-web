"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import type { BookingFormData } from "@/types/booking";
import {
  PLANS,
  CHECKOUT_ADDON_OPTIONS,
  CHECKOUT_TIME_OPTIONS,
  CHECKIN_ADDON_OPTIONS,
  CHECKIN_ADDON_8H_FROM_OPTIONS,
  checkoutAddonPrice,
  findCheckinAddon,
  formatAddonTime,
} from "@/types/booking";
import { supabase } from "@/lib/supabase";
import { fetchSiteSettings } from "@/lib/site-settings";
import { WEB_ROOM_LIMIT, LOW_STOCK_REMAINING } from "@/lib/capacity";
import { getJstToday, addDaysJst } from "@/lib/datetime";
import {
  isLateBooking as isLateBookingDate,
  lastCheckoutDate,
  findAfternoonOnlyViolation,
  afternoonOnlyCustomerMessage,
  formatDateJaWithWeekday,
  AFTERNOON_OPEN_TIME,
  checkoutAddonBlockReason,
  isWebStopped,
  checkoutAddonCustomerMessage,
  checkoutExtensionBlockReason,
  checkoutExtensionCustomerMessage,
  type CheckoutDayRow,
} from "@/lib/booking-rules";
import { DEFAULT_CLOSED_WEEKDAYS, getJstWeekday } from "@/lib/business-days";
import { BookingCalendar, type CalendarDayState } from "./booking-calendar";

interface Props {
  form: BookingFormData;
  onChange: (form: BookingFormData) => void;
  onNext: () => void;
  /** 料金ページの「◯◯プランを予約する」から ?plan= 付きで来た（プランは選択済みの状態で開く） */
  prefilledPlan?: boolean;
  /** 選んだら次の入力欄まで自動で送るか（確認画面から「修正する」で戻ったときは送らない） */
  autoAdvance?: boolean;
}

/**
 * ステップ①の中の操作を GA4 に送る（2026-10-21 設計書 docs/specs/booking_step1_dropoff_design_2026-10-21.md）。
 * booking_step（2/3/4）とは別のイベントにして、既存のファネルの数字・形は変えない。
 */
function pushStep1Event(event: string, params: Record<string, unknown>) {
  if (typeof window === "undefined") return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event, ...params });
}

/** 今日（JST）から何日先か。YYYY-MM-DD 文字列どうしで計算（端末のタイムゾーンに依存しない） */
function daysAhead(dateStr: string, todayStr: string): number {
  const toUtc = (s: string) => {
    const [y, m, d] = s.split("-").map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((toUtc(dateStr) - toUtc(todayStr)) / 86400000);
}

type ScrollTarget = "date" | "time" | "checkout" | "next";

interface CapacityInfo {
  total_remaining: number;
  closed: boolean;
}

export function Step1Plan({ form, onChange, onNext, prefilledPlan = false, autoAdvance = true }: Props) {
  const [capacity, setCapacity] = useState<CapacityInfo | null>(null);
  const [loadingCapacity, setLoadingCapacity] = useState(false);
  const [bookingWindowDays, setBookingWindowDays] = useState(180);
  const [closedWeekdays, setClosedWeekdays] = useState<number[]>(DEFAULT_CLOSED_WEEKDAYS);
  const [showOtherInput, setShowOtherInput] = useState(false);
  // 各日の daily_capacity 行そのもの（チェックアウト日に半日・1日を付けられるかの判定に使う）
  const [capRows, setCapRows] = useState<Record<string, CheckoutDayRow>>({});

  // ── 選んだら次の入力欄が見えるように自動で送る ──
  // スマホでは、プランを押してもカレンダーが画面の外に出るだけで「押したのに何も起きない」に
  // 見えていた（2026-10-21 実測・375×812 で「日程を選択」が上から約900px）。
  // 送り先の欄は選んだ直後にはまだ描画されていないことがあるので、目標だけ覚えておき、
  // 描画されたら送る。判定（選べる日・押せない理由）には一切関わらない＝見た目の移動だけ。
  const dateSectionRef = useRef<HTMLDivElement>(null);
  const timeSectionRef = useRef<HTMLDivElement>(null);
  const checkoutSectionRef = useRef<HTMLDivElement>(null);
  const nextAreaRef = useRef<HTMLDivElement>(null);
  const [scrollTarget, setScrollTarget] = useState<ScrollTarget | null>(null);
  const requestScroll = (target: ScrollTarget) => {
    if (autoAdvance) setScrollTarget(target);
  };
  // 料金ページから ?plan= で来た方は、プランの一覧を畳んで「選択中のプラン」1行にする（変更は可能）
  const [planLocked, setPlanLocked] = useState<boolean>(prefilledPlan && !!form.plan);
  // ?plan= の読み取りは親の初回描画のあと（URL を読む useEffect）なので、届いた時点で畳む
  useEffect(() => {
    if (prefilledPlan && form.plan) setPlanLocked(true);
    // form.plan を依存に入れない＝「変更する」で開いたあとにプランを選び直しても再び畳まない
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefilledPlan]);

  // 設定を取得
  useEffect(() => {
    fetchSiteSettings().then((s) => {
      setBookingWindowDays(s.bookingWindowDays);
      setClosedWeekdays(s.closedWeekdays);
    });
    // 臨時休業/臨時営業 + 各日の空き室数をまとめて取得（カレンダーの空き表示に使う）
    supabase
      .from("daily_capacity")
      .select("date, closed, web_closed, day_booked, stay_booked, web_stop_stay, web_stop_8h, web_stop_4h")
      .gte("date", new Date().toISOString().split("T")[0])
      .then(({ data, error }) => {
        if (error) {
          console.error("[booking] daily_capacity fetch error:", error);
          // フェイルセーフ: 空のマップで継続（closed=曜日判定、空き=満室扱いせず通常表示）
          setClosedOverrides({});
          setRemainingMap({});
          return;
        }
        if (data) {
          const closedMap: Record<string, boolean> = {};
          const remMap: Record<string, number> = {};
          const rowMap: Record<string, CheckoutDayRow> = {};
          data.forEach((r) => {
            closedMap[r.date] = r.closed;
            rowMap[r.date] = r;
            // web_closed=true の日は「Web受付停止」＝残0扱いにして × 満席（お問い合わせ）へ倒す。
            // 店を閉める closed とは別物で、スタッフは管理画面から引き続き受け付けられる。
            remMap[r.date] = r.web_closed
              ? 0
              : WEB_ROOM_LIMIT - ((r.day_booked || 0) + (r.stay_booked || 0));
          });
          setClosedOverrides(closedMap);
          setRemainingMap(remMap);
          setCapRows(rowMap);
        }
      });
    // 午後から営業（宿泊のみ）の日。上の問い合わせと分けている＝この列が読めなくても
    // 休業・空き表示は巻き込まれない。読めなければ通常営業として扱う（予約APIと同じフェイルセーフ）。
    supabase
      .from("daily_capacity")
      .select("date")
      .eq("afternoon_only", true)
      .gte("date", getJstToday())
      .then(({ data, error }) => {
        if (error) {
          console.error("[booking] afternoon_only fetch error:", error);
          return;
        }
        setAfternoonOnlyDates(new Set((data || []).map((r) => r.date)));
      });
  }, []);

  // 受付期限: 当日予約不可（翌日以降）。17時以降の翌日予約は仮予約として受付。
  // 当日/翌日の基準はサーバー(route.ts)と同じ JST で判定する。端末ローカルTZ依存だと
  // 海外端末やTZ誤設定でサーバー判定とズレ、選べた日が当日扱いで弾かれる/翌日が隠れる。
  const getMinDate = () => addDaysJst(getJstToday(), 1);

  // 前日17時以降の翌日予約かどうか判定。判定式は lib/booking-rules.ts の1箇所だけに置く
  // （この画面・確認画面・完了画面・サーバーが同じ関数を呼ぶ。総点検 #27）。
  const isLateBooking = (dateStr: string) => isLateBookingDate(dateStr);

  // 受付上限日（JST基準）
  const getMaxDate = () => addDaysJst(getJstToday(), bookingWindowDays);

  // 定休日チェック（設定から取得）
  // 容量データからclosed状態を取得（カレンダー表示で使用）
  const [closedOverrides, setClosedOverrides] = useState<Record<string, boolean>>({});
  // 各日の空き室数（カレンダーの ○/△/× 表示で使用）。レコードがない日は満室でない＝空きありとみなす。
  const [remainingMap, setRemainingMap] = useState<Record<string, number>>({});

  // カレンダー1マスの空き状況（レコードなし=WEB_ROOM_LIMIT=空きあり）
  const getDayRemaining = (dateStr: string): number =>
    dateStr in remainingMap ? remainingMap[dateStr] : WEB_ROOM_LIMIT;

  // 午後から営業（宿泊のみ）の日。ルールの判定式は lib/booking-rules.ts が正本。
  const [afternoonOnlyDates, setAfternoonOnlyDates] = useState<Set<string>>(new Set());
  const isAfternoonOnly = (dateStr: string) => afternoonOnlyDates.has(dateStr);

  const isClosedDay = (dateStr: string) => {
    // daily_capacityにオーバーライドがあればそちらを優先
    if (dateStr in closedOverrides) return closedOverrides[dateStr];
    return closedWeekdays.includes(getJstWeekday(dateStr));
  };

  // 定休日の曜日名を表示用に変換
  const closedWeekdayNames = () => {
    const labels = ["日", "月", "火", "水", "木", "金", "土"];
    return closedWeekdays.map((d) => labels[d]).join("・");
  };

  // ── カレンダー各マスの状態（チェックイン日／チェックアウト日で共通の部品を使う）──
  // 「選べるか」「○△×のどれか」の判断はこの2つの関数だけが持つ。

  /** チェックイン日：定休日・受付範囲外・満室は選べない */
  const getCheckinDayState = (dateStr: string): CalendarDayState => {
    const closed = isClosedDay(dateStr);
    const outOfRange = dateStr < getMinDate() || dateStr > getMaxDate();
    if (closed || outOfRange) return { disabled: true, mark: null, closed };
    // 午後から営業の日: 日帰りはその日を選べない。
    // 宿泊は「翌朝が午後から営業」になる日（＝その前日）にチェックインできない（朝は無人のため）。
    if (form.plan && form.plan !== "stay" && isAfternoonOnly(dateStr)) {
      return { disabled: true, mark: null, closed: false };
    }
    if (form.plan === "stay" && isAfternoonOnly(addDaysJst(dateStr, 1))) {
      return { disabled: true, mark: null, closed: false };
    }
    // 種類ごとのWeb受付停止（2026-11-29）: 選んだプランを止めている日は × 満席（お問い合わせ）
    if (form.plan && isWebStopped(capRows[dateStr], form.plan)) {
      return { disabled: true, mark: "full", closed: false };
    }
    const remaining = getDayRemaining(dateStr);
    if (remaining <= 0) return { disabled: true, mark: "full", closed: false };
    return {
      disabled: false,
      mark: remaining <= LOW_STOCK_REMAINING ? "low" : "ok",
      closed: false,
    };
  };

  /** その晩が泊まれない（定休日 or 満室 or 翌朝が午後から営業）か */
  const isNightUnavailable = (dateStr: string) =>
    isClosedDay(dateStr) ||
    getDayRemaining(dateStr) <= 0 ||
    isAfternoonOnly(addDaysJst(dateStr, 1)) ||
    isWebStopped(capRows[dateStr], "stay");

  /**
   * チェックアウト日として選べる最終日。判定式は lib/booking-rules.ts に置いてある
   * （ここで選べる日は「いま赤字エラーにならない日」とちょうど同じ範囲）。
   */
  const lastCheckoutFor = (checkin: string): string =>
    lastCheckoutDate(checkin, isNightUnavailable);

  /** チェックアウト日：チェックイン翌日〜上限日のみ。定休日でもお引き取りは承れる */
  const getCheckoutDayState = (dateStr: string): CalendarDayState => {
    if (!form.date) return { disabled: true, mark: null, closed: false };
    const min = addDaysJst(form.date, 1);
    const max = lastCheckoutFor(form.date);
    return { disabled: dateStr < min || dateStr > max, mark: null, closed: false };
  };

  /** チェックイン日を選んだとき。新しい日程でありえないチェックアウト日は外す */
  const handleSelectCheckinDate = (dateStr: string) => {
    let checkout = form.checkout_date;
    if (form.plan === "stay" && checkout) {
      const min = addDaysJst(dateStr, 1);
      const max = lastCheckoutFor(dateStr);
      if (checkout < min || checkout > max) checkout = "";
    }
    // 午後から営業の日は早預かりを受けない（選択肢も出さない）ので、選択済みなら外す
    const clearExtension = form.plan === "stay" && isAfternoonOnly(dateStr);
    onChange({
      ...form,
      date: dateStr,
      checkout_date: checkout,
      ...(clearExtension
        ? { checkin_extension: false, checkin_extension_from: "", checkin_addon: "" as const, checkin_addon_from: "" }
        : {}),
    });
    pushStep1Event("booking_date_select", {
      plan: form.plan,
      days_ahead: daysAhead(dateStr, getJstToday()),
    });
    requestScroll("time");
  };

  // 宿泊期間中に定休日が含まれるかチェック
  // CI日〜CO前日を確認。CO日は除外（チェックアウトのみ対応可能）
  // daily_capacityで臨時営業に設定されている日は定休日でもOK
  const [stayClosedDates, setStayClosedDates] = useState<string[]>([]);

  const checkClosedDaysInStay = useCallback(async (checkin: string, checkout: string) => {
    const start = new Date(checkin);
    const end = new Date(checkout);
    const allDates: string[] = [];
    const d = new Date(start);
    while (d < end) { // CO日を除外
      allDates.push(`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`);
      d.setDate(d.getDate() + 1);
    }

    if (allDates.length === 0) {
      setStayClosedDates([]);
      return;
    }

    try {
      // daily_capacityから全日のclosed状態を取得
      const { data, error } = await supabase
        .from("daily_capacity")
        .select("date, closed")
        .in("date", allDates);
      if (error) throw error;

      const actualClosed = allDates.filter((date) => {
        const cap = data?.find((r) => r.date === date);
        const regularClosed = closedWeekdays.includes(getJstWeekday(date));
        // daily_capacityにレコードがあればそのclosed値、なければ曜日で判定
        return cap ? cap.closed : regularClosed;
      });

      setStayClosedDates(actualClosed);
    } catch (e) {
      // フェイルセーフ: 曜日ベースの判定にフォールバック
      console.error("[booking] checkClosedDaysInStay fetch error:", e);
      const fallback = allDates.filter((date) => closedWeekdays.includes(getJstWeekday(date)));
      setStayClosedDates(fallback);
    }
  }, [closedWeekdays]);

  useEffect(() => {
    if (form.plan === "stay" && form.date && form.checkout_date) {
      checkClosedDaysInStay(form.date, form.checkout_date);
    } else {
      setStayClosedDates([]);
    }
  }, [form.plan, form.date, form.checkout_date, checkClosedDaysInStay]);

  useEffect(() => {
    if (!form.date) {
      setCapacity(null);
      return;
    }
    const fetchCapacity = async () => {
      setLoadingCapacity(true);
      try {
        if (form.plan === "stay" && form.checkout_date) {
          // 宿泊：CI日〜CO前日まで毎日の合計使用部屋数をチェックし、最も埋まっている日に合わせる
          const dates: string[] = [];
          const d = new Date(form.date);
          const end = new Date(form.checkout_date);
          while (d < end) {
            dates.push(`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`);
            d.setDate(d.getDate() + 1);
          }

          const { data: rows, error } = await supabase
            .from("daily_capacity")
            .select("date, day_booked, stay_booked, closed, web_closed")
            .in("date", dates);
          if (error) throw error;

          let minRemaining = WEB_ROOM_LIMIT;
          let closed = false;
          for (const date of dates) {
            const row = rows?.find((r) => r.date === date);
            if (row?.closed) { closed = true; break; }
            // 滞在期間に1日でもWeb受付停止日が含まれるなら、その滞在はWebで取らない
            if (row?.web_closed) { minRemaining = 0; break; }
            const occupied = (row?.day_booked || 0) + (row?.stay_booked || 0);
            minRemaining = Math.min(minRemaining, WEB_ROOM_LIMIT - occupied);
          }

          setCapacity({ total_remaining: minRemaining, closed });
        } else {
          // 日帰り or 宿泊でCO日未選択：CI日のみチェック
          const { data, error } = await supabase
            .from("daily_capacity")
            .select("day_booked, stay_booked, closed, web_closed")
            .eq("date", form.date)
            .maybeSingle();
          if (error) throw error;

          if (data) {
            const occupied = (data.day_booked || 0) + (data.stay_booked || 0);
            setCapacity({
              total_remaining: data.web_closed ? 0 : WEB_ROOM_LIMIT - occupied,
              closed: data.closed,
            });
          } else {
            setCapacity({ total_remaining: WEB_ROOM_LIMIT, closed: false });
          }
        }
      } catch (e) {
        // Supabase 一時障害・ネットワーク不安定時のフェイルセーフ
        // フォールバック: 通常容量で続行（ユーザーが「次へ」進めなくなるのを防ぐ）
        console.error("[booking] capacity fetch error:", e);
        setCapacity({ total_remaining: WEB_ROOM_LIMIT, closed: false });
      } finally {
        setLoadingCapacity(false);
      }
    };
    fetchCapacity();
  }, [form.date, form.plan, form.checkout_date]);

  useEffect(() => {
    if (!scrollTarget) return;
    const ref =
      scrollTarget === "date" ? dateSectionRef
      : scrollTarget === "time" ? timeSectionRef
      : scrollTarget === "checkout" ? checkoutSectionRef
      : nextAreaRef;
    const el = ref.current;
    if (!el) {
      // 時間欄は「空き状況の確認」が終わるまで出ない。確認が終わっても出ない日（休業など）は
      // 送らずに諦める（押せない理由の案内がその場に出る）
      if (scrollTarget === "time" && !loadingCapacity && capacity) setScrollTarget(null);
      return;
    }
    // 次へボタンは「見える位置まで最小限」、それ以外は欄の頭を画面の上に合わせる
    el.scrollIntoView({ behavior: "smooth", block: scrollTarget === "next" ? "nearest" : "start" });
    setScrollTarget(null);
  }, [scrollTarget, form.plan, form.date, form.checkin_time, form.checkout_date, capacity, loadingCapacity]);

  const selectedPlan = PLANS.find((p) => p.id === form.plan);

  // チェックイン時間の選択肢を生成
  const getTimeOptions = () => {
    if (!selectedPlan) return [];
    const startHour = parseInt(selectedPlan.checkinRange.start);
    const endHour = parseInt(selectedPlan.checkinRange.end);
    // 8hプランの通常 start=09, end=09 → 1枠のみ
    const actualEnd = endHour < startHour ? startHour : endHour;

    const options: string[] = [];
    for (let h = startHour; h <= actualEnd; h++) {
      options.push(`${String(h).padStart(2, "0")}:00`);
    }
    return options;
  };

  // 延長時間から料金を計算
  const calcExtension = (fromTime: string, toTime: string) => {
    const [fh] = fromTime.split(":").map(Number);
    const [th] = toTime.split(":").map(Number);
    const hours = Math.max(0, th - fh);
    const fee = hours * 1100;
    return { hours, fee };
  };

  // 午後から営業の日のルールに触れているか（予約APIと同じ関数・同じ文言）
  const afternoonOnlyViolation = findAfternoonOnlyViolation(
    {
      plan: form.plan,
      date: form.date,
      checkoutDate: form.checkout_date,
      checkinTime: form.checkin_time,
      // チェックイン前の半日・1日も「14時より前のお預け」（予約APIと同じ扱い）
      checkinExtensionFrom: form.checkin_extension
        ? form.checkin_extension_from
        : findCheckinAddon(form.checkin_addon)
          ? form.checkin_addon_from || null
          : null,
    },
    isAfternoonOnly
  );

  // チェックアウト日に半日・1日を付けられない理由（予約APIと同じ関数・同じ文言）。
  // この画面では頭数がまだ決まっていないので1頭で判定し、最終の判定はサーバーが頭数で行う。
  // 選んでいる半日・1日の種類も渡す＝その種類を止めている日なら「Web受付停止」と同じ扱い（2026-11-29）
  const coAddonBlock = (coDate: string) =>
    coDate
      ? checkoutAddonBlockReason(coDate, capRows[coDate] ?? null, {
          isStaff: false,
          closedWeekdays,
          addDogs: Math.max(1, form.dogs.length),
          limit: WEB_ROOM_LIMIT,
          plan: form.checkout_addon || null,
        })
      : null;
  const coAddonBlockReason = form.plan === "stay" ? coAddonBlock(form.checkout_date) : null;
  // 種類ごとのWeb受付停止（2026-11-29）: チェックアウト日に止めている半日・1日は選ばせない（理由は「Web受付停止」と同じ案内）
  const coAddonStopped = (plan: string) =>
    form.plan === "stay" && !!form.checkout_date && isWebStopped(capRows[form.checkout_date], plan);
  const coAddonStoppedAny = CHECKOUT_ADDON_OPTIONS.some((o) => coAddonStopped(o.plan));
  // チェックアウト日が定休日・臨時休業なら、時間の延長は付けられない（お引き取りは9:00〜11:00だけ・
  // 2026-11-27 CEO）。予約APIと同じ関数・同じ文言。Web受付停止・満席は対象外（延長は枠を押さえない）。
  const coExtensionBlockReason =
    form.plan === "stay" && form.checkout_date
      ? checkoutExtensionBlockReason(form.checkout_date, capRows[form.checkout_date] ?? null, closedWeekdays)
      : null;
  const ciAddonSelected = findCheckinAddon(form.checkin_addon);
  // お迎えの予定時刻を聞くのは、延長・半日/1日を付けていない宿泊だけ（付けた方はその時刻がお迎え）
  const needsCheckoutTime =
    form.plan === "stay" && !!form.checkout_date && !form.checkout_extension && !form.checkout_addon;

  // 受付期間内にある「午後から営業」の日（カレンダー下の案内に使う）。
  // 宿泊では「前日からのお泊まり」が実際に止まる日だけ出す（前日が休業なら元々泊まれないので案内不要）。
  const upcomingAfternoonOnlyLabels = [...afternoonOnlyDates]
    .filter((d) => d >= getMinDate() && d <= getMaxDate())
    .filter((d) => form.plan !== "stay" || !isClosedDay(addDaysJst(d, -1)))
    .sort()
    .map(formatDateJaWithWeekday);

  // 受付期間内の「臨時営業日」（通常は定休の曜日だが daily_capacity で営業に上書きされている日）。
  // 案内が「定休: 水・木」だけだと、その日に来たい方が予約カレンダーを開く前にあきらめてしまう
  // （2026-09-23 秋分の日を臨時営業にしたのに、サイト上のどこにも出ていなかった）。近い順に最大3日。
  const upcomingTempOpenLabels = Object.entries(closedOverrides)
    .filter(
      ([d, closed]) =>
        !closed &&
        closedWeekdays.includes(getJstWeekday(d)) &&
        d >= getMinDate() &&
        d <= getMaxDate()
    )
    .map(([d]) => d)
    .sort()
    .slice(0, 3)
    .map(formatDateJaWithWeekday);

  const canProceed =
    form.plan &&
    form.date &&
    form.checkin_time &&
    !isClosedDay(form.date) &&
    !afternoonOnlyViolation &&
    capacity &&
    !capacity.closed &&
    capacity.total_remaining > 0 &&
    (form.plan === "stay"
      ? form.checkout_date &&
        stayClosedDates.length === 0 &&
        (!form.checkin_extension || form.checkin_extension_from) &&
        (!form.checkout_extension || form.checkout_extension_until) &&
        !(form.checkout_extension && coExtensionBlockReason) &&
        (!ciAddonSelected || form.checkin_addon_from) &&
        !(form.checkout_addon && coAddonBlockReason)
      // お迎えの予定時刻は任意（2026-12-12 CEO・宿泊の完了率が下がったため必須を外した）
      : true);

  // 「次へ」が押せないとき、何をすれば進めるかを具体的に伝える。
  // 離脱の大半がこのステップで起きており、無言のグレーボタンが主因のため。
  const proceedHint: string | null = (() => {
    if (canProceed) return null;
    if (!form.plan) return "まずはプランをお選びください";
    if (!form.date) return "カレンダーから日付をお選びください";
    if (isClosedDay(form.date)) return "選んだ日は定休日です。別の日をお選びください";
    if (capacity?.closed) return "選んだ日は臨時休業です。別の日をお選びください";
    if (capacity && capacity.total_remaining <= 0) return "選んだ日は満席です。お問い合わせください（TEL 0460-80-0290）";
    if (afternoonOnlyViolation) return afternoonOnlyCustomerMessage(afternoonOnlyViolation);
    if (form.plan === "stay" && form.checkout_date && stayClosedDates.length > 0)
      return "お預かり期間に休業日が含まれています。日程をご確認ください";
    const need: string[] = [];
    if (!form.checkin_time) need.push(form.plan === "stay" ? "到着予定時間" : "チェックイン時間");
    if (form.plan === "stay" && !form.checkout_date) need.push("チェックアウト日");
    if (form.plan === "stay" && form.checkin_extension && !form.checkin_extension_from)
      need.push("早預かりの開始時間");
    if (form.plan === "stay" && form.checkout_extension && !form.checkout_extension_until)
      need.push("延長のお迎え時間");
    if (form.plan === "stay" && ciAddonSelected && !form.checkin_addon_from)
      need.push("チェックイン前の1日お預かりの開始時刻");
    if (form.plan === "stay" && form.checkout_extension && coExtensionBlockReason)
      return checkoutExtensionCustomerMessage(coExtensionBlockReason, form.checkout_date);
    if (form.plan === "stay" && form.checkout_addon && coAddonBlockReason)
      return checkoutAddonCustomerMessage(coAddonBlockReason, form.checkout_date);
    if (need.length > 0) return `あと「${need.join("」「")}」をお選びください`;
    return null;
  })();

  return (
    <div className="space-y-6">
      {/* 施設情報（HPを見ずに来た方向け）。
          スマホの最初の画面にプラン3つが収まるよう、要点（営業・定休・体重）だけを常に見せ、
          紹介文は「詳しく」に畳む（2026-10-21・以前は箱だけで画面の半分近くを使っていた） */}
      <details className="group px-4 py-3 rounded-xl bg-white border border-[#E5DDD8]">
        <summary className="list-none cursor-pointer flex items-start justify-between gap-3">
          <span className="text-[14px] text-[#666] leading-relaxed">
            <span className="text-sm font-medium text-[#3C200F] mr-2">DogHub箱根仙石原</span>
            営業 金〜火 9:00-17:00・定休 {closedWeekdayNames()}
            {upcomingTempOpenLabels.length > 0 && (
              <span className="text-[#B87942]">（{upcomingTempOpenLabels.join("・")}は営業）</span>
            )}
            ・体重15kgまで
          </span>
          <span className="text-[14px] text-[#B87942] whitespace-nowrap mt-0.5">
            <span className="group-open:hidden">詳しく</span>
            <span className="hidden group-open:inline">閉じる</span>
          </span>
        </summary>
        <div className="text-[14px] text-[#666] space-y-1 mt-2">
          <p>箱根・仙石原にある犬のお預かり専門施設です。ドッグラン併設・完全個室・スタッフ常駐で安心してお預けいただけます。</p>
          <p className="text-[14px]">体重15kgを超える場合はご相談ください。</p>
        </div>
      </details>

      {/* プラン選択 */}
      {planLocked && selectedPlan ? (
        <div>
          <h2 className="text-lg font-medium mb-3">プラン</h2>
          <div className="p-4 rounded-xl border-2 border-[#B87942] bg-[#B87942]/5 flex justify-between items-center gap-3">
            <div>
              <p className="font-medium text-[15px]">{selectedPlan.name}</p>
              <p className="text-[#B87942] text-sm mt-0.5">
                ¥{selectedPlan.basePrice.toLocaleString()}{selectedPlan.priceUnit || ""}（1頭あたり）
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPlanLocked(false)}
              className="text-[14px] text-[#B87942] underline underline-offset-2 whitespace-nowrap py-2"
            >
              プランを変更する
            </button>
          </div>
        </div>
      ) : (
      <div>
        <h2 className="text-lg font-medium mb-3">プランを選択</h2>
        <div className="space-y-3">
          {PLANS.filter((p) => p.id !== "spot").map((plan) => (
            <button
              key={plan.id}
              type="button"
              onClick={() => {
                pushStep1Event("booking_plan_select", { plan: plan.id, prefilled: false });
                requestScroll("date");
                onChange({
                  ...form,
                  plan: plan.id,
                  // 午後から営業の日は、プランによって選べる日が変わる（日帰り＝その日／宿泊＝その前日が不可）。
                  // 選べない日付を持ち越すと「○ 空きあり」と並んで表示され紛らわしいので外す
                  date:
                    form.date &&
                    ((plan.id !== "stay" && isAfternoonOnly(form.date)) ||
                      (plan.id === "stay" && isAfternoonOnly(addDaysJst(form.date, 1))))
                      ? ""
                      : form.date,
                  checkin_time: "",
                  checkout_date: "",
                  checkin_extension: false,
                  checkin_extension_from: "",
                  checkout_extension: false,
                  checkout_extension_until: "",
                  checkout_time: "",
                  checkout_addon: "",
                  checkin_addon: "",
                  checkin_addon_from: "",
                  early_morning: false,
                  // お散歩オプションは宿泊のみ。プランを切り替えたら選択を外す
                  // （宿泊で選択→日帰りに戻した時の取りこぼし防止）
                  walk_option: false,
                });
              }}
              className={`w-full text-left p-4 rounded-xl border-2 transition-all ${
                form.plan === plan.id
                  ? "border-[#B87942] bg-[#B87942]/5"
                  : "border-[#E5DDD8] bg-white active:bg-[#F8F5F0]"
              }`}
            >
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <p className="font-medium text-[15px]">{plan.name}</p>
                  <p className="text-[14px] text-[#6B5B4E] mt-1">{plan.description}</p>
                  <p className="text-[14px] text-[#B87942] mt-1">
                    {/* 日帰りは「ご予約できる時刻の幅」と「預かる長さ」を分けて書く（「9:00〜13:00（4時間）」は午前だけに読める）。
                        1日は時間枠で書く＝「7〜9時の間にお預け」は 10時に着く人が使えないと読める（12-13 CEO・/sightseeing と同じ言い回し） */}
                    {plan.maxHours
                      ? `${plan.checkinRange.start.replace(/^0/, "")}〜${plan.checkinRange.end.replace(/^0/, "")}にご予約・そこから${plan.maxHours}時間${plan.id === "8h" ? "（9時のご予約なら 9:00〜17:00）" : ""}`
                      : `お預け ${plan.checkinRange.start}〜${plan.checkinRange.end}`}
                    {plan.checkoutInfo ? `／${plan.checkoutInfo}` : ""}
                  </p>
                </div>
                <div className="text-right ml-3">
                  <p className="text-[#B87942] font-medium whitespace-nowrap">
                    ¥{plan.basePrice.toLocaleString()}{plan.priceUnit || ""}
                  </p>
                  <p className="text-[13px] text-[#6B5B4E] whitespace-nowrap">1頭あたり・税込</p>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
      )}

      {/* 日付選択（カレンダー） */}
      {form.plan && (
        <div ref={dateSectionRef} className="scroll-mt-16">
          <h2 className="text-lg font-medium mb-3">日程を選択</h2>
          <BookingCalendar
            value={form.date}
            onSelect={handleSelectCheckinDate}
            getDayState={getCheckinDayState}
            todayStr={getJstToday()}
            legend={
              <>
                <span className="text-green-600">○ 空きあり</span>
                <span className="text-orange-500">△ 混み合っています</span>
                <span className="text-red-500">× 満席（お問い合わせ）</span>
                <span>グレー: 定休日</span>
                <span className="text-orange-400">数字オレンジ: 祝日</span>
              </>
            }
          />

          {/* 選択日の情報 */}
          {form.date && !isClosedDay(form.date) && (
            <div className="mt-2">
              {loadingCapacity ? (
                <p className="text-[#6B5B4E] text-sm">空き状況を確認中...</p>
              ) : capacity && !capacity.closed ? (
                <div className="flex gap-3">
                  {capacity.total_remaining <= 0
                    ? <span className="text-red-500 text-sm font-medium">× 満席です。お問い合わせください（TEL 0460-80-0290）</span>
                    : capacity.total_remaining <= LOW_STOCK_REMAINING
                      ? <span className="text-orange-500 text-sm">△ 混み合っています</span>
                      : <span className="text-green-600 text-sm">○ 空きあり</span>
                  }
                </div>
              ) : capacity?.closed ? (
                <p className="text-red-500 text-sm">この日は臨時休業です。別の日程をお選びください。</p>
              ) : null}
            </div>
          )}
          {form.date && isClosedDay(form.date) && (
            <p className="text-red-500 text-sm mt-2">{closedWeekdayNames()}曜日は定休日です。別の日程をお選びください。</p>
          )}
          {/* 午後から営業の日の案内（選べない理由をカレンダーの下で先に伝える） */}
          {upcomingAfternoonOnlyLabels.length > 0 && (
            <p className="text-[14px] text-[#6B5B4E] mt-2 leading-relaxed">
              {form.plan === "stay"
                ? `${upcomingAfternoonOnlyLabels.join("・")}は午後（${AFTERNOON_OPEN_TIME}）からの営業のため、前日からのお泊まりはお受けしておりません（当日${AFTERNOON_OPEN_TIME}からのチェックインは承ります）。`
                : `${upcomingAfternoonOnlyLabels.join("・")}は午後（${AFTERNOON_OPEN_TIME}）からの営業のため、日帰りのお預かりはお受けしておりません（宿泊のお預かりは承ります）。`}
            </p>
          )}
        </div>
      )}

      {/* チェックイン時間 */}
      {form.plan && form.date && !isClosedDay(form.date) && capacity && !capacity.closed && (
        <div ref={timeSectionRef} className="scroll-mt-16">
          <h2 className="text-lg font-medium mb-3">
            {form.plan === "stay" ? "到着予定時間（目安）" : "チェックイン時間"}
          </h2>
          {form.plan === "stay" ? (
            <p className="text-[14px] text-[#6B5B4E] mb-2">
              14:00〜17:00の間でお選びください。<span className="text-[#B87942]">当日の変更もOKです</span>
            </p>
          ) : (
            <p className="text-[14px] text-[#6B5B4E] mb-2">
              {selectedPlan?.checkinRange.start}〜{selectedPlan?.checkinRange.end}の間でお選びください
            </p>
          )}
          {getTimeOptions().length > 0 ? (
            <div className="grid grid-cols-4 gap-2">
              {getTimeOptions().map((time) => (
                <button
                  key={time}
                  type="button"
                  onClick={() => {
                    onChange({ ...form, checkin_time: time });
                    pushStep1Event("booking_time_select", { plan: form.plan });
                    // 宿泊は次にチェックアウト日、日帰りはこれで「次へ」が押せる
                    requestScroll(form.plan === "stay" ? "checkout" : "next");
                  }}
                  className={`py-3 rounded-lg text-sm font-medium transition-all ${
                    form.checkin_time === time
                      ? "bg-[#B87942] text-white border border-[#B87942]"
                      : "bg-white text-[#3C200F] border border-[#D9CFC6] active:bg-[#E5DDD8]"
                  }`}
                >
                  {time}
                </button>
              ))}
            </div>
          ) : null}
          {form.plan !== "stay" && selectedPlan?.maxHours ? (
            <p className="text-[14px] text-[#6B5B4E] mt-2">
              {form.checkin_time
                ? `${form.checkin_time}にお預け → ${String(Number(form.checkin_time.split(":")[0]) + selectedPlan.maxHours).padStart(2, "0")}:00までが基本料金です。`
                : `ご予約のお預け時刻から${selectedPlan.maxHours}時間が基本料金です。`}
              過ぎた分は1時間ごとに¥1,100（1頭あたり）。お迎えは17:00までです。
            </p>
          ) : null}
        </div>
      )}

      {/* チェックアウト日（宿泊のみ） */}
      {form.plan === "stay" && form.date && form.checkin_time && (
        <div ref={checkoutSectionRef} className="scroll-mt-16">
          <h2 className="text-lg font-medium mb-3">チェックアウト日</h2>
          <p className="text-[14px] text-[#6B5B4E] mb-2">
            チェックアウト時間: 9:00〜11:00
          </p>
          <BookingCalendar
            key={form.date}
            value={form.checkout_date}
            onSelect={(dateStr) => {
              // 新しいチェックアウト日に半日・1日を付けられないなら、選択を外す（理由は下に出る）
              onChange({
                ...form,
                checkout_date: dateStr,
                ...(form.checkout_addon && coAddonBlock(dateStr) ? { checkout_addon: "" as const } : {}),
              });
              // 下に早預かり・延長の選択（任意）が出る。次へボタンが見えるところまで最小限送る
              requestScroll("next");
            }}
            getDayState={getCheckoutDayState}
            todayStr={getJstToday()}
            initialMonthDate={form.date}
            legend={
              <>
                <span>お帰りの日をお選びください</span>
                <span>グレー: お選びいただけない日</span>
              </>
            }
          />
          <p className="text-[14px] text-[#6B5B4E] mt-2">
            チェックアウト日は{closedWeekdayNames()}曜日（定休日）でもお引き取りいただけます（9:00〜11:00の間。時間の延長・半日・1日はお付けできません）。
          </p>
          {form.checkout_date && stayClosedDates.length > 0 && (
            <p className="text-red-500 text-sm mt-2">
              お預かり期間中に定休日が含まれています（チェックアウト日は定休日でもOKです）。日程をご確認ください。
            </p>
          )}
        </div>
      )}

      {/* 午後から営業の日は早預かりをWebで受けない（お電話でご相談・スタッフが個別に判断） */}
      {form.plan === "stay" && form.checkout_date && isAfternoonOnly(form.date) && (
        <div className="p-4 rounded-xl bg-[#F8F5F0]">
          <p className="text-sm font-medium">チェックイン（{AFTERNOON_OPEN_TIME}）前のお預けについて</p>
          <p className="text-[14px] text-[#6B5B4E] mt-0.5 leading-relaxed">
            {formatDateJaWithWeekday(form.date)}は午後（{AFTERNOON_OPEN_TIME}）からの営業のため、{AFTERNOON_OPEN_TIME}より前のお預けはWebでは承っておりません。ご希望の方はお電話（0460-80-0290）でご相談ください。
          </p>
        </div>
      )}

      {/* チェックイン前の早預かり（宿泊のみ） */}
      {form.plan === "stay" && form.checkout_date && !isAfternoonOnly(form.date) && (
        <div className="space-y-3">
          <label className="flex items-start gap-3 p-4 rounded-xl bg-[#F8F5F0]">
            <input
              type="checkbox"
              checked={form.checkin_extension}
              onChange={(e) =>
                onChange({
                  ...form,
                  checkin_extension: e.target.checked,
                  checkin_extension_from: "",
                  // 時間の早預かりと半日・1日は同時に選べない
                  ...(e.target.checked ? { checkin_addon: "" as const, checkin_addon_from: "" } : {}),
                })
              }
              className="w-5 h-5 rounded accent-[#B87942] mt-0.5"
            />
            <div>
              <span className="text-sm font-medium">チェックイン（14:00）前から預ける</span>
              <p className="text-[14px] text-[#6B5B4E] mt-0.5">
                午前中に箱根へ到着し、そのまま観光を楽しみたい方に（¥1,100/時間）
              </p>
            </div>
          </label>

          {form.checkin_extension && (
            <div>
              <h2 className="text-lg font-medium mb-2">何時頃お預けしますか？</h2>
              <div className="grid grid-cols-4 gap-2">
                {["09:00", "10:00", "11:00", "12:00", "13:00"].map((time) => {
                  const ext = calcExtension(time, "14:00");
                  return (
                    <button
                      key={time}
                      type="button"
                      onClick={() => onChange({ ...form, checkin_extension_from: time })}
                      className={`py-3 rounded-lg text-sm font-medium transition-all ${
                        form.checkin_extension_from === time
                          ? "bg-[#B87942] text-white border border-[#B87942]"
                          : "bg-white text-[#3C200F] border border-[#D9CFC6] active:bg-[#E5DDD8]"
                      }`}
                    >
                      {time}
                    </button>
                  );
                })}
              </div>
              {form.checkin_extension_from && (() => {
                const ext = calcExtension(form.checkin_extension_from, "14:00");
                return (
                  <p className="mt-2 text-[14px] text-[#6B5B4E]">
                    早預かり料金目安: {ext.hours}時間 × ¥1,100 ＝ ¥{ext.fee.toLocaleString()}
                  </p>
                );
              })()}
            </div>
          )}

          {/* チェックイン前に半日・1日を付ける（2026-11-22〜 確定）。CI日はすでに宿泊でお部屋を数えているので
              部屋数は増えない。半日は10時から固定・1日は 7:00／8:00／9:00 から選ぶ（11-22 CEO 決定） */}
          {CHECKIN_ADDON_OPTIONS.map((option) => (
            <div key={option.plan} className="space-y-2">
              <label className="flex items-start gap-3 p-4 rounded-xl bg-[#F8F5F0]">
                <input
                  type="checkbox"
                  checked={form.checkin_addon === option.plan}
                  onChange={(e) =>
                    onChange({
                      ...form,
                      checkin_addon: e.target.checked ? option.plan : "",
                      // 半日は10時固定。1日は開始時刻を下のボタンで選んでもらう
                      checkin_addon_from: e.target.checked && option.plan === "4h" ? option.from : "",
                      ...(e.target.checked ? { checkin_extension: false, checkin_extension_from: "" } : {}),
                    })
                  }
                  className="w-5 h-5 rounded accent-[#B87942] mt-0.5"
                />
                <span className="text-sm font-medium">
                  チェックイン前に{option.name}を付ける（1頭あたり¥{checkoutAddonPrice(option.plan).toLocaleString()}・{option.fromLabel}）
                </span>
              </label>
              {option.plan === "8h" && form.checkin_addon === "8h" && (
                <div className="pl-1">
                  <p className="text-sm font-medium mb-2">何時からお預けしますか？</p>
                  <div className="grid grid-cols-3 gap-2">
                    {CHECKIN_ADDON_8H_FROM_OPTIONS.map((time) => (
                      <button
                        key={time}
                        type="button"
                        onClick={() => onChange({ ...form, checkin_addon_from: time })}
                        className={`py-3 rounded-lg text-sm font-medium transition-all ${
                          form.checkin_addon_from === time
                            ? "bg-[#B87942] text-white border border-[#B87942]"
                            : "bg-white text-[#3C200F] border border-[#D9CFC6] active:bg-[#E5DDD8]"
                        }`}
                      >
                        {time}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
          {ciAddonSelected && (
            <p className="text-[14px] text-[#B87942] leading-relaxed">
              チェックイン前の{ciAddonSelected.name}を付けた場合は、
              {form.checkin_addon_from ? `${formatAddonTime(form.checkin_addon_from)}に` : "お選びの時刻に"}
              お越しください（14時の到着は不要です）。
            </p>
          )}
        </div>
      )}

      {/* チェックアウト後の延長預かり（宿泊のみ） */}
      {form.plan === "stay" && form.checkout_date && (
        <div className="space-y-3">
          <label
            className={`flex items-start gap-3 p-4 rounded-xl bg-[#F8F5F0] ${coExtensionBlockReason ? "opacity-60" : ""}`}
          >
            <input
              type="checkbox"
              // 定休日・臨時休業のチェックアウトでは選べない（選んだ後に日付を変えた方が外せるよう、付いているときは押せる）
              disabled={!!coExtensionBlockReason && !form.checkout_extension}
              checked={form.checkout_extension}
              onChange={(e) =>
                onChange({
                  ...form,
                  checkout_extension: e.target.checked,
                  checkout_extension_until: "",
                  // 時間の延長と半日・1日は同時に選べない
                  ...(e.target.checked ? { checkout_addon: "" as const } : {}),
                })
              }
              className="w-5 h-5 rounded accent-[#B87942] mt-0.5"
            />
            <div>
              <span className="text-sm font-medium">チェックアウト後もそのまま預かりを延長する</span>
              <p className="text-[14px] text-[#6B5B4E] mt-0.5">
                帰る前にランチや温泉をゆっくり楽しんでから迎えに来たい方に（¥1,100/時間）
              </p>
            </div>
          </label>
          {coExtensionBlockReason && (
            <p className="text-[14px] text-red-500 leading-relaxed">
              {checkoutExtensionCustomerMessage(coExtensionBlockReason, form.checkout_date)}
            </p>
          )}

          {form.checkout_extension && !coExtensionBlockReason && (
            <div>
              <h2 className="text-lg font-medium mb-2">何時頃お迎えに来ますか？</h2>
              <div className="grid grid-cols-4 gap-2">
                {["12:00", "13:00", "14:00", "15:00", "16:00", "17:00"].map((time) => (
                  <button
                    key={time}
                    type="button"
                    onClick={() => onChange({ ...form, checkout_extension_until: time })}
                    className={`py-3 rounded-lg text-sm font-medium transition-all ${
                      form.checkout_extension_until === time
                        ? "bg-[#B87942] text-white border border-[#B87942]"
                        : "bg-white text-[#3C200F] border border-[#D9CFC6] active:bg-[#E5DDD8]"
                    }`}
                  >
                    {time}
                  </button>
                ))}
              </div>
              {form.checkout_extension_until && (() => {
                const ext = calcExtension("11:00", form.checkout_extension_until);
                return (
                  <>
                    <p className="mt-2 text-[14px] text-[#6B5B4E]">
                      延長料金目安: {ext.hours}時間 × ¥1,100 ＝ ¥{ext.fee.toLocaleString()}
                    </p>
                    {/* 15時以降のお迎えは、半日（〜15時）・1日（〜17時）の方が安くなる場合がある */}
                    {form.checkout_extension_until >= "15:00" && !coAddonBlockReason && (
                      <p className="mt-1 text-[14px] text-[#B87942] leading-relaxed">
                        15時まで／17時までなら、下の「半日・1日」（お部屋の枠を確保・固定料金）もお選びいただけます。
                      </p>
                    )}
                  </>
                );
              })()}
            </div>
          )}

          {/* チェックアウト後に半日・1日を付ける（2026-11-22〜 選んだ時点で CO日のお部屋の枠を確保して確定）。
              CO日が定休日・臨時休業・Web受付停止・満席なら押せない（理由と案内は lib/booking-rules.ts の文言） */}
          {CHECKOUT_ADDON_OPTIONS.map((option) => (
            <label
              key={option.plan}
              className={`flex items-start gap-3 p-4 rounded-xl bg-[#F8F5F0] ${coAddonBlockReason || coAddonStopped(option.plan) ? "opacity-60" : ""}`}
            >
              <input
                type="checkbox"
                disabled={(!!coAddonBlockReason || coAddonStopped(option.plan)) && form.checkout_addon !== option.plan}
                checked={form.checkout_addon === option.plan}
                onChange={(e) =>
                  onChange({
                    ...form,
                    checkout_addon: e.target.checked ? option.plan : "",
                    // 時間の延長と同時には選べない
                    ...(e.target.checked ? { checkout_extension: false, checkout_extension_until: "" } : {}),
                  })
                }
                className="w-5 h-5 rounded accent-[#B87942] mt-0.5"
              />
              <span className="text-sm font-medium">
                チェックアウト後に{option.name}を付ける（1頭あたり¥{checkoutAddonPrice(option.plan).toLocaleString()}・{option.untilLabel}）
              </span>
            </label>
          ))}
          {coAddonBlockReason ? (
            <p className="text-[14px] text-red-500 leading-relaxed">
              {checkoutAddonCustomerMessage(coAddonBlockReason, form.checkout_date)}
            </p>
          ) : coAddonStoppedAny ? (
            <p className="text-[14px] text-red-500 leading-relaxed">
              {checkoutAddonCustomerMessage("web_closed", form.checkout_date)}
            </p>
          ) : (
            <p className="text-[14px] text-[#6B5B4E] leading-relaxed">
              時間の延長（1時間 ¥1,100・1頭あたり）はお迎えの時刻に応じた料金で、お部屋の枠は確保しません。
              半日・1日を付けると、その時間のお部屋の枠をご予約と同時に確保します。固定料金のため、早めにお迎えの場合も同じ金額です。
            </p>
          )}
        </div>
      )}

      {/* お迎えの予定時刻（宿泊・2026-12-01〜）。延長・半日/1日を付けた方はその時刻がお迎えなので出さない。
          スタッフの「時間帯ごとのお部屋」図で、朝のお迎えが何時に重なるかを見るためのもの（料金には関係しない） */}
      {needsCheckoutTime && (
        <div>
          <h2 className="text-lg font-medium mb-2">お迎えの予定時刻（目安・任意）</h2>
          <p className="text-[14px] text-[#6B5B4E] mb-2">
            お迎えは9:00〜11:00です。お決まりでしたらお選びください（未定のままで大丈夫です）。<span className="text-[#B87942]">この時間の中なら、前後しても料金は変わりません</span>
          </p>
          <div className="grid grid-cols-4 gap-2">
            {CHECKOUT_TIME_OPTIONS.map((time) => (
              <button
                key={time}
                type="button"
                onClick={() => {
                  onChange({ ...form, checkout_time: time });
                  requestScroll("next");
                }}
                className={`py-3 rounded-lg text-sm font-medium transition-all ${
                  form.checkout_time === time
                    ? "bg-[#B87942] text-white border border-[#B87942]"
                    : "bg-white text-[#3C200F] border border-[#D9CFC6] active:bg-[#E5DDD8]"
                }`}
              >
                {time}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 仮予約案内（前日17時以降の翌日予約） */}
      {form.date && isLateBooking(form.date) && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm">
          <p className="font-medium text-amber-800 mb-1">仮予約としてお受けします</p>
          <p className="text-amber-700 text-[14px] leading-relaxed">
            前日17時以降のご予約のため、仮予約として受け付けます。翌朝9時までにスタッフが確認のうえ、メールにて確定のご連絡をいたします。空き状況によりお受けできない場合もございますので、ご了承ください。
          </p>
        </div>
      )}

      {/* 「次へ」が押せない理由の案内（離脱が最も多いステップのため明示する） */}
      <div ref={nextAreaRef} className="space-y-6">
      {proceedHint && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
          <p className="text-sm text-amber-800">{proceedHint}</p>
        </div>
      )}

      {/* 次へボタン */}
      <button
        type="button"
        disabled={!canProceed}
        onClick={onNext}
        className={`w-full py-4 rounded-xl text-base font-medium transition-all ${
          canProceed
            ? "bg-[#B87942] text-white active:bg-[#A06830]"
            : "bg-[#E5DDD8] text-[#6B5B4E] cursor-not-allowed"
        }`}
      >
        次へ：ワンちゃん情報
      </button>
      </div>
    </div>
  );
}
