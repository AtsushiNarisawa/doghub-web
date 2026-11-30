// ── 1日の時間帯ごとの混み具合（管理画面の日ごとの画面に出す図の計算） ──────────
// 2026-11-29 CEO「どの時間がどのくらい忙しいのか・枠が埋まっているのかがわからない」。
// 日ごとの見出しの「19頭」はその日にお店を出入りする子の合計（お帰り＋日帰り＋今夜の宿泊）で、
// 同じ時間に19室が埋まるわけではない。そこで1時間ごとに
//   ① お部屋の使用数（頭数＝1頭1室。部屋数の上限 day+stay≤19 と同じ数え方）
//   ② 受付の数（お預け・お迎えの組数）
// を出す。
//
// 数え方の決まり（判断に効くので変えるときは CEO に確認）:
//   - 宿泊のお帰りは、お迎えの予定時刻（checkout_time・2026-12-01〜）があればその時刻までいて、その時間に「迎」を数える。
//     予定時刻が無い（以前の予約・電話で未定）お帰りは 9〜11時のどこかなので、
//     お部屋は「11時までいる」と見なし（多めに数える側に倒す）、受付は「時刻未定のお迎え」として別に数える。
//   - お帰りの延長（checkout_extension_until）・チェックアウト後の半日/1日は、その時刻までいる。
//   - 今夜の宿泊は、早預かり（checkin_extension_from）・チェックイン前の半日/1日があればその時刻から。
//   - 日帰りは checkin_time からプランの時間（半日4h・1日8h・スポット1h）。延長があればその時刻まで。
//   - キャンセル・無断キャンセルは数えない。
// 判定は「その1時間のうちに少しでもいれば数える」。11:00 にお帰りなら 11時台には数えない。

import { PLANS, findCheckinAddon, findCheckoutAddon } from "@/types/booking";

/** 図に出す時間（7時台〜17時台）。1日お預かりの受付が7時から・営業は17時まで */
export const TIMELINE_START_HOUR = 7;
export const TIMELINE_END_HOUR = 17;

/** 宿泊のお帰りの受付時間（時刻が記録されていないので、この時間いっぱいいると見なす） */
const STAY_CHECKOUT_FROM = 9 * 60;
const STAY_CHECKOUT_UNTIL = 11 * 60;

export interface TimelineReservation {
  plan: string;
  date: string;
  checkout_date: string | null;
  checkin_time: string | null;
  status: string;
  dog_count: number | null;
  checkin_extension_from?: string | null;
  checkout_extension_until?: string | null;
  checkin_addon_plan?: string | null;
  checkin_addon_from?: string | null;
  checkout_addon_plan?: string | null;
  /** 宿泊のお迎え予定時刻（2026-12-01〜）。延長・半日/1日が無いときだけ使う */
  checkout_time?: string | null;
}

/** お部屋の使用の種類（図の色分け） */
export type OccupancyKind = "checkout" | "day" | "stay";

export interface HourSlot {
  hour: number;
  /** お帰り待ち（前の晩から泊まっていて今日帰る子）＋連泊中 */
  checkout: number;
  /** 日帰り */
  day: number;
  /** 今夜泊まる子（今日チェックイン） */
  stay: number;
  total: number;
  /** この時間に来る組数（時刻がわかっている分） */
  dropOffs: number;
  /** この時間に来る頭数（組数と並べて出す・12-01 CEO「迎5なのにお部屋が8減る」） */
  dropOffDogs: number;
  /** この時間にお迎えの組数（時刻がわかっている分） */
  pickUps: number;
  /** この時間にお迎えの頭数（お部屋の減り方と一致する） */
  pickUpDogs: number;
}

export interface DayTimeline {
  slots: HourSlot[];
  /** いちばん埋まる時間のお部屋の数 */
  peak: number;
  /** いちばん埋まる時間（同じ数が続く時間をまとめた「9〜11時」の形） */
  peakLabel: string;
  /** 時刻が決まっていない宿泊のお帰りの組数（9〜11時） */
  unscheduledCheckouts: number;
  /** 連泊中（今日は出入りしない）の頭数。checkout に含めて数えている */
  stayingOverDogs: number;
}

const ACTIVE = new Set(["confirmed", "pending", "completed"]);

function toMin(t: string | null | undefined): number | null {
  const m = /^(\d{1,2}):(\d{2})/.exec(t || "");
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

function planHours(plan: string): number {
  if (plan === "spot") return 1;
  return PLANS.find((p) => p.id === plan)?.maxHours ?? 1;
}

interface Presence {
  kind: OccupancyKind;
  dogs: number;
  /** 分。null＝1日のはじめから */
  from: number | null;
  /** 分。null＝1日の終わりまで */
  until: number | null;
}

/**
 * その日の混み具合を出す。
 * @param date "YYYY-MM-DD"
 * @param rows その日に関わる予約（その日が日帰り・チェックイン・チェックアウト・連泊中のもの）
 */
export function buildDayTimeline(date: string, rows: TimelineReservation[]): DayTimeline {
  const presences: Presence[] = [];
  const dropOffs = new Map<number, number>();
  const pickUps = new Map<number, number>();
  const dropOffDogs = new Map<number, number>();
  const pickUpDogs = new Map<number, number>();
  let unscheduledCheckouts = 0;
  let stayingOverDogs = 0;
  // 組数（1件で1）と頭数を同じ時間に数える
  const bump = (m: Map<number, number>, md: Map<number, number>, min: number, dogs: number) => {
    const h = Math.floor(min / 60);
    m.set(h, (m.get(h) || 0) + 1);
    md.set(h, (md.get(h) || 0) + dogs);
  };

  for (const r of rows) {
    if (!ACTIVE.has(r.status)) continue;
    const dogs = Math.max(1, r.dog_count || 1);

    if (r.plan !== "stay") {
      if (r.date !== date) continue;
      const from = toMin(r.checkin_time);
      if (from === null) continue;
      const ext = toMin(r.checkout_extension_until);
      const until = ext !== null && ext > from ? ext : from + planHours(r.plan) * 60;
      presences.push({ kind: "day", dogs, from, until });
      bump(dropOffs, dropOffDogs, from, dogs);
      bump(pickUps, pickUpDogs, until, dogs);
      continue;
    }

    const co = r.checkout_date || "";
    if (r.date === date) {
      // 今日チェックイン（今夜泊まる）
      const ciAddon = findCheckinAddon(r.checkin_addon_plan);
      const from =
        (ciAddon ? toMin(r.checkin_addon_from || ciAddon.from) : null) ??
        toMin(r.checkin_extension_from) ??
        toMin(r.checkin_time);
      if (from === null) continue;
      presences.push({ kind: "stay", dogs, from, until: null });
      bump(dropOffs, dropOffDogs, from, dogs);
    } else if (r.date < date && co === date) {
      // 今日お帰り
      const coAddon = findCheckoutAddon(r.checkout_addon_plan);
      const ext = toMin(r.checkout_extension_until);
      // お迎えの時刻: 延長 → 半日/1日の終わり → お迎えの予定時刻（9〜11時・2026-12-01〜）の順
      const known = ext ?? (coAddon ? toMin(coAddon.until) : null) ?? toMin(r.checkout_time);
      if (known !== null) {
        presences.push({ kind: "checkout", dogs, from: null, until: known });
        bump(pickUps, pickUpDogs, known, dogs);
      } else {
        presences.push({ kind: "checkout", dogs, from: null, until: STAY_CHECKOUT_UNTIL });
        unscheduledCheckouts += 1;
      }
    } else if (r.date < date && co > date) {
      // 連泊中（1日中いる）
      presences.push({ kind: "checkout", dogs, from: null, until: null });
      stayingOverDogs += dogs;
    }
  }

  const slots: HourSlot[] = [];
  for (let h = TIMELINE_START_HOUR; h <= TIMELINE_END_HOUR; h++) {
    const s = h * 60, e = s + 60;
    const slot: HourSlot = { hour: h, checkout: 0, day: 0, stay: 0, total: 0, dropOffs: dropOffs.get(h) || 0, dropOffDogs: dropOffDogs.get(h) || 0, pickUps: pickUps.get(h) || 0, pickUpDogs: pickUpDogs.get(h) || 0 };
    for (const p of presences) {
      const from = p.from ?? -Infinity;
      const until = p.until ?? Infinity;
      if (from < e && until > s) slot[p.kind] += p.dogs;
    }
    slot.total = slot.checkout + slot.day + slot.stay;
    slots.push(slot);
  }

  const peak = Math.max(0, ...slots.map((s) => s.total));
  const peakLabel = peak > 0 ? hourRangeLabel(slots.filter((s) => s.total === peak).map((s) => s.hour)) : "";
  return { slots, peak, peakLabel, unscheduledCheckouts, stayingOverDogs };
}

/** [9,10,14] → "9〜11時・14時台"（続いている時間はまとめる。終わりは「その時間の終わり」） */
function hourRangeLabel(hours: number[]): string {
  const parts: string[] = [];
  let i = 0;
  while (i < hours.length) {
    let j = i;
    while (j + 1 < hours.length && hours[j + 1] === hours[j] + 1) j++;
    parts.push(i === j ? `${hours[i]}時台` : `${hours[i]}〜${hours[j] + 1}時`);
    i = j + 1;
  }
  return parts.join("・");
}

/** お帰りの受付時間（表示用） */
export const STAY_CHECKOUT_WINDOW_LABEL = `${STAY_CHECKOUT_FROM / 60}〜${STAY_CHECKOUT_UNTIL / 60}時`;
