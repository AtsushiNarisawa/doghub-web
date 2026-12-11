export type Plan = "spot" | "4h" | "8h" | "stay";

export type BookingStep = 1 | 2 | 3 | 4;

export interface PlanInfo {
  id: Plan;
  name: string;
  description: string;
  basePrice: number;
  priceUnit: string;
  checkinRange: { start: string; end: string };
  checkoutInfo?: string;
  maxHours: number | null;
}

export interface DogFormData {
  id?: string;
  name: string;
  breed: string;
  weight: string;
  // 🔴 年齢の持ち方（2026-09-21 CEO指摘「犬はずっと年齢が固定ではない」）:
  //   birth_month（生まれた年月 "YYYY-MM"）を聞ければ、以後は時間が経っても自動で正しい年齢になる。
  //   分からない方（保護犬など）は birth_unknown を立て、従来どおり age/age_months を入力する。
  //   計算・表示は lib/dog-age.ts が正本。
  birth_month: string;      // "YYYY-MM"（わからない場合は空）
  birth_unknown: boolean;   // true = 生まれた年月がわからない → age/age_months を使う
  age: string;        // 年齢（0歳の場合はage_monthsを使用）
  age_months: string; // 月齢（age="0"の時のみ使用）
  sex: "male" | "female" | "";
  has_rabies_vaccine: boolean; // 狂犬病ワクチン接種済み（後方互換）
  has_mixed_vaccine: boolean;  // 混合ワクチン接種済み（後方互換）
  rabies_vaccine_status: "" | "within_1year" | "multi_year" | "unable"; // 狂犬病ワクチン状況
  mixed_vaccine_status: "" | "within_1year" | "multi_year" | "unable";  // 混合ワクチン状況
  vaccine_unable_reason: string; // 接種できない事情
  allergies: string;
  meal_notes: string;
  medication_notes: string;
}

export interface CustomerFormData {
  id?: string;
  last_name: string;
  first_name: string;
  last_name_kana: string;
  first_name_kana: string;
  phone: string;
  email: string;
  postal_code: string;
  address: string;
}

export interface BookingFormData {
  // STEP1
  plan: Plan | "";
  date: string;
  checkin_time: string;
  checkout_date: string;
  checkin_extension: boolean;        // 宿泊チェックイン前の早預かり
  checkin_extension_from: string;    // 早預かり開始時間
  checkout_extension: boolean;       // 宿泊チェックアウト後の延長預かり
  checkout_extension_until: string;  // 延長終了時間
  // 宿泊のお迎え予定時刻（目安・9:00〜11:00・2026-12-01〜）。延長・半日/1日を付けたときは使わない
  checkout_time?: string;
  // 宿泊に付ける半日・1日（2026-11-22 改修＝選んだ時点で空きを見て確定）。
  // チェックアウト後: CO日の部屋数（day_booked）に頭数分を足す。時間の延長とは同時に選べない。
  checkout_addon?: CheckoutAddonPlan | "";
  // チェックイン前: 部屋数は足さない（CI日はすでに宿泊で数えている）。早預かりとは同時に選べない。
  checkin_addon?: CheckoutAddonPlan | "";
  // チェックイン前の開始時刻 "HH:mm"。1日は 07:00/08:00/09:00 から選ぶ・半日は 10:00 固定
  checkin_addon_from?: string;
  /** @deprecated 11-22 以前のフォームの項目名。開いたままの古い画面からの送信だけ読み替える（〜2026-12 末で削除） */
  checkout_addon_request?: CheckoutAddonPlan | "";
  /** @deprecated 同上 */
  checkin_addon_request?: CheckoutAddonPlan | "";
  early_morning: boolean; // 早朝プラン希望
  destination: string;    // お客様の行き先（マーケティング用）
  // STEP2
  dogs: DogFormData[];
  // STEP3
  customer: CustomerFormData;
  referral_source: string;
  // STEP4
  walk_option: boolean;
  notes: string;
  // スタッフ専用メモ。お客様のフォームには存在せず、管理画面の新規予約からのみ送られる。
  // notes（備考）と違いお客様のメールには一切載らない（サーバー側で source:"phone" のときだけ保存）。
  admin_notes?: string;
  agreed: boolean;
  // LINE連携（LIFFから取得）
  line_id?: string;
  // 受付チャネル（省略時はweb）
  source?: "web" | "line" | "phone" | "walk_in";
}

export const PLANS: PlanInfo[] = [
  {
    id: "4h",
    name: "半日お預かり（4時間）",
    description: "美術館や日帰り温泉の間にちょうどいい。",
    basePrice: 3300,
    priceUnit: "",
    checkinRange: { start: "09:00", end: "13:00" },
    maxHours: 4,
  },
  {
    id: "8h",
    name: "1日お預かり（8時間）",
    description: "ユネッサンを満喫、またゴルフにちょうどいい。",
    basePrice: 5500,
    priceUnit: "",
    checkinRange: { start: "07:00", end: "09:00" },
    maxHours: 8,
  },
  {
    id: "stay",
    name: "宿泊お預かり",
    description: "ワンちゃんと泊まれるホテルに空きがない時や、ワンちゃんNGのホテルに泊まる時に。",
    basePrice: 7700,
    priceUnit: "/泊",
    checkinRange: { start: "14:00", end: "17:00" },
    checkoutInfo: "チェックアウト 9:00〜11:00",
    maxHours: null,
  },
];

export const EXTRA_HOUR_FEE = 1100;

// チェックアウト後に付ける半日・1日。フォーム・確認画面・メール・管理画面で同じ定義を使う。
// 金額はここに書かず、呼ぶ側が PLANS から読む（checkoutAddonPrice）。
export type CheckoutAddonPlan = "4h" | "8h";

export const CHECKOUT_ADDON_OPTIONS: {
  plan: CheckoutAddonPlan;
  /** 「半日」「1日」 */
  shortName: string;
  /** 「半日お預かり」「1日お預かり」 */
  name: string;
  /** お迎えの最終時刻 "HH:mm" */
  until: string;
  /** フォームに出す「15時まで」 */
  untilLabel: string;
}[] = [
  { plan: "4h", shortName: "半日", name: "半日お預かり", until: "15:00", untilLabel: "15時まで" },
  { plan: "8h", shortName: "1日", name: "1日お預かり", until: "17:00", untilLabel: "17時まで" },
];

// チェックイン前に付ける半日・1日。半日は10時から固定。
// 1日は 7:00／8:00／9:00 から選ぶ（11-22 CEO 決定＝1日お預かりの受付 7〜9時と同じ）。from は既定値。
export const CHECKIN_ADDON_OPTIONS: {
  plan: CheckoutAddonPlan;
  shortName: string;
  name: string;
  /** お預けの開始時刻 "HH:mm" */
  from: string;
  /** フォームに出す「10時から」 */
  fromLabel: string;
}[] = [
  { plan: "4h", shortName: "半日", name: "半日お預かり", from: "10:00", fromLabel: "10時から" },
  { plan: "8h", shortName: "1日", name: "1日お預かり", from: "07:00", fromLabel: "7〜9時から" },
];

/** チェックイン前の1日の開始時刻の選択肢 */
export const CHECKIN_ADDON_8H_FROM_OPTIONS = ["07:00", "08:00", "09:00"] as const;

/**
 * チェックイン前の半日・1日の開始時刻を正規化する。
 * 半日は 10:00 固定。1日は選択肢にある値だけ受ける（不正・未選択は null）。
 */
export function normalizeCheckinAddonFrom(plan: string | null | undefined, from: string | null | undefined): string | null {
  const opt = findCheckinAddon(plan);
  if (!opt) return null;
  if (opt.plan === "4h") return opt.from;
  const v = (from || "").slice(0, 5);
  return (CHECKIN_ADDON_8H_FROM_OPTIONS as readonly string[]).includes(v) ? v : null;
}

/**
 * 宿泊のお迎え予定時刻の選択肢（2026-12-01 CEO「受付が混む時間を見たい」）。
 * チェックアウトの受付 9:00〜11:00 の1時間刻み（12-01 CEO＝30分刻みはこれまでの選択肢に無い。到着・延長と同じ1時間刻み）。
 * 目安で、この中なら前後しても料金は変わらない。図も1時間ごとなので細かくしても見え方は変わらない。
 * 延長を付けた方は延長の時刻、半日・1日を付けた方はその終わりの時刻がお迎え＝この選択は出さない・保存しない。
 */
export const CHECKOUT_TIME_OPTIONS = ["09:00", "10:00", "11:00"] as const;

/**
 * お迎え予定時刻を正規化する。延長・半日/1日が付いている／宿泊でない／選択肢にない値は null。
 * フォーム・予約API・管理画面で同じ判定を使う。
 */
export function normalizeCheckoutTime(
  r: { plan?: string | null; checkout_extension_until?: string | null; checkout_addon_plan?: string | null },
  t: string | null | undefined,
): string | null {
  if (r.plan !== "stay") return null;
  if (r.checkout_extension_until || findCheckoutAddon(r.checkout_addon_plan)) return null;
  const v = (t || "").slice(0, 5);
  return (CHECKOUT_TIME_OPTIONS as readonly string[]).includes(v) ? v : null;
}

/** "07:00" → "7:00" */
export function formatAddonTime(t: string | null | undefined): string {
  const v = (t || "").slice(0, 5);
  return v.startsWith("0") ? v.slice(1) : v;
}

/** 表示用「チェックアウト後 半日お預かり（〜15:00）」。付いていなければ null */
export function checkoutAddonLabel(plan: string | null | undefined): string | null {
  const o = findCheckoutAddon(plan);
  return o ? `チェックアウト後 ${o.name}（〜${o.until}）` : null;
}

/** 表示用「チェックイン前 1日お預かり（7:00〜）」。付いていなければ null */
export function checkinAddonLabel(plan: string | null | undefined, from: string | null | undefined): string | null {
  const o = findCheckinAddon(plan);
  if (!o) return null;
  return `チェックイン前 ${o.name}（${formatAddonTime(from || o.from)}〜）`;
}

/** チェックイン前の半日・1日の定義を返す（未選択・不正な値は null） */
export function findCheckinAddon(plan: string | null | undefined) {
  return CHECKIN_ADDON_OPTIONS.find((o) => o.plan === plan) ?? null;
}

/** チェックアウト後の半日・1日の定義を返す（未選択・不正な値は null） */
export function findCheckoutAddon(plan: string | null | undefined) {
  return CHECKOUT_ADDON_OPTIONS.find((o) => o.plan === plan) ?? null;
}

/**
 * GA4 の booking_complete に載せる addon の値（2026-11-22 第2段）。
 * "none" / "ci_4h" / "ci_8h" / "co_4h" / "co_8h"。前後両方なら "ci_8h,co_4h"（チェックイン前→後の順・カンマ区切り）。
 * 宿泊以外は常に "none"。
 */
export function bookingAddonParam(f: {
  plan: string;
  checkin_addon?: string | null;
  checkout_addon?: string | null;
}): string {
  if (f.plan !== "stay") return "none";
  const parts: string[] = [];
  const ci = findCheckinAddon(f.checkin_addon);
  const co = findCheckoutAddon(f.checkout_addon);
  if (ci) parts.push(`ci_${ci.plan}`);
  if (co) parts.push(`co_${co.plan}`);
  return parts.length ? parts.join(",") : "none";
}

/** 半日・1日の1頭あたりの金額（PLANS が正本） */
export function checkoutAddonPrice(plan: CheckoutAddonPlan): number {
  return PLANS.find((p) => p.id === plan)?.basePrice ?? 0;
}
export const WALK_OPTION_FEE = 550;

// ワクチン接種状況の3択。入力画面（step2-dogs）と確認画面（step4-confirm）で
// 同じ文言を出すための唯一の定義。以前は確認画面が3択を「接種済み/未接種」の2つに
// 丸めて表示していたため、「複数年有効ワクチン」「事情により未接種（獣医師の判断）」を
// 選んだ方に、ご自身が選んだ内容と違う表示が出ていた（総点検 #23）。
export const VACCINE_STATUS_OPTIONS = [
  { value: "within_1year", label: "接種済み（1年以内）" },
  { value: "multi_year", label: "接種済み（複数年有効ワクチン）" },
  { value: "unable", label: "事情により未接種" },
] as const;

/**
 * ワクチン接種状況を表示用の文言にする。
 * status が未設定（古いデータ等）のときだけ、後方互換の boolean にフォールバックする。
 */
export function vaccineStatusLabel(
  status: string | null | undefined,
  legacyHasVaccine: boolean
): string {
  const hit = VACCINE_STATUS_OPTIONS.find((o) => o.value === status);
  if (hit) return hit.label;
  return legacyHasVaccine ? "接種済み" : "未接種";
}

// 1日お預かり（8h）向け行き先
export const DAY_DESTINATIONS = [
  "ゴルフ（大箱根CC）",
  "ゴルフ（箱根湖畔GC）",
  "ゴルフ（箱根園GF）",
  "ユネッサン",
  "ポーラ美術館",
  "ガラスの森美術館",
  "天山湯治郷",
  "箱根の外へお出かけ",
  "その他",
] as const;

// 半日お預かり（4h）向け行き先
export const DAY_DESTINATIONS_4H = [
  "ポーラ美術館",
  "ガラスの森美術館",
  "天山湯治郷",
  "箱根の外へお出かけ",
  "その他",
] as const;

// 「その他」選択時のサジェスト候補
export const DESTINATION_SUGGESTIONS = [
  // ゴルフ
  "大箱根カントリークラブ", "箱根湖畔ゴルフコース", "箱根園ゴルフ場",
  "箱根カントリー仙石", "箱根湯の花ゴルフ場", "大箱根カントリークラブ西コース",
  // 美術館
  "彫刻の森美術館", "岡田美術館", "成川美術館", "ラリック美術館",
  "星の王子さまミュージアム",
  // 温泉
  "箱根湯寮", "かっぱ天国", "箱根小涌園 元湯 森の湯",
  // 観光
  "大涌谷", "芦ノ湖遊覧船", "箱根関所", "箱根神社",
  "御殿場プレミアム・アウトレット",
  // 宿泊施設（日帰り利用）
  "強羅花壇", "箱根吟遊", "富士屋ホテル", "THE SCENE hakone yumoto",
] as const;

// 宿泊預かり（stay）向け行き先
export const STAY_DESTINATIONS = [
  // 仙石原・強羅エリア
  "仙石原プリンスホテル",
  "ホテルグリーンプラザ箱根",
  "エクシブ箱根離宮",
  "箱根リトリート före & villa 1/f",
  "マウントビュー箱根",
  "強羅花壇",
  "界箱根 / 界仙石原",
  "東急ハーヴェスト箱根",
  "箱根翡翠",
  "金乃竹 仙石原",
  "雲外荘",
  "ゆるり箱根",
  "きたの風茶寮",
  "モリトソラ",
  "箱根・強羅 佳ら久",
  // その他箱根エリア
  "富士屋ホテル（宮ノ下）",
  "箱根吟遊",
  "はつはな",
  "白檀",
  "金乃竹 塔ノ澤",
  "ザ・プリンス箱根芦ノ湖",
  "箱根湯の花プリンスホテル",
  "水の音",
  "龍宮殿",
  "箱根・芦ノ湖 はなをり",
  "エクシブ湯河原離宮",
  "THE SCENE hakone yumoto",
  "箱根湯本の旅館",
  // その他
  "未定",
  "その他（自由記入）",
] as const;

// ご利用のきっかけ（初回のWeb予約のみ必須・2回目以降は聞かない）。
// 2026-10-20 改定: 検索の中身（名前検索か・記事経由か）はお客様に聞かず GSC/GA4 で見る。
// 聞くのは他のデータで見えない経路（AI・宿泊先・お店とチラシ）だけ。並びは多そうな順。
// 旧値（〜10-20）: Googleで検索した／ホテル・ゴルフ場で紹介された／知人・友人の紹介／福利厚生（リロクラブ等）
// ＝集計は改定日の前後で分けること。「その他」は自由記入を「その他：…」の形で保存する。
// 2026-12-02 改定: AIの選択肢を「ChatGPTなどのAIに聞いた」→ Google の AIによる概要も含む文言へ（CEO 承認）。
// Google の AI概要で知った人が「検索」を選んでしまい AI の分が見えないため。集計は 12-02 の前後で分ける（旧値は DB に残る）。
export const REFERRAL_SOURCES = [
  "Google・Yahoo!などで検索",
  "Googleマップで見つけた",
  "Instagramで見つけた",
  "ChatGPT・GoogleのAIの答えなどで知った",
  "宿泊先・ゴルフ場で知った",
  "知人・ご家族の紹介",
  "お店・チラシで知った",
  "その他",
] as const;

export const REFERRAL_OTHER = "その他";
// 電話予約でスタッフがきっかけを聞けなかったとき
export const REFERRAL_PHONE_UNKNOWN = "電話（きっかけ未確認）";

export const INITIAL_DOG: DogFormData = {
  name: "",
  breed: "",
  weight: "",
  birth_month: "",
  birth_unknown: false,
  age: "",
  age_months: "",
  sex: "",
  has_rabies_vaccine: false,
  has_mixed_vaccine: false,
  rabies_vaccine_status: "",
  mixed_vaccine_status: "",
  vaccine_unable_reason: "",
  allergies: "",
  meal_notes: "",
  medication_notes: "",
};

export const INITIAL_CUSTOMER: CustomerFormData = {
  last_name: "",
  first_name: "",
  last_name_kana: "",
  first_name_kana: "",
  phone: "",
  email: "",
  postal_code: "",
  address: "",
};

export const INITIAL_FORM: BookingFormData = {
  plan: "",
  date: "",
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
  destination: "",
  dogs: [{ ...INITIAL_DOG }],
  customer: { ...INITIAL_CUSTOMER },
  referral_source: "",
  walk_option: false,
  notes: "",
  agreed: false,
};
