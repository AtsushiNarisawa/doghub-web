"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import {
  PLANS,
  REFERRAL_SOURCES,
  REFERRAL_OTHER,
  REFERRAL_PHONE_UNKNOWN,
  CHECKOUT_ADDON_OPTIONS,
  CHECKIN_ADDON_OPTIONS,
  CHECKIN_ADDON_8H_FROM_OPTIONS,
  CHECKOUT_TIME_OPTIONS,
  normalizeCheckinAddonFrom,
  formatAddonTime,
  type CheckoutAddonPlan,
} from "@/types/booking";
import { isDefaultClosedWeekday } from "@/lib/business-days";
import { dogAgeDisplay } from "@/lib/dog-age";
import {
  afternoonOnlyDatesToCheck,
  findAfternoonOnlyViolation,
  afternoonOnlyStaffWarning,
  findWebStopViolation,
  webStopDatesToCheck,
  webStopStaffWarning,
  type WebStopRow,
  checkoutAddonBlockReason,
  checkoutAddonStaffMessage,
  type CheckoutDayRow,
} from "@/lib/booking-rules";
import { PHYSICAL_ROOM_LIMIT } from "@/lib/capacity";
import { DestinationPicker } from "@/components/admin/destination-picker";
import { EmailStatusBadge } from "@/components/admin/email-status-badge";

// 顧客＋犬の取得列。ここ1箇所だけで管理する（以前は5箇所にコピーがあった）。
// 🔴 フリガナ・郵便番号・住所は この画面に入力欄が無いが、予約APIへ「今の値」を
//    送り返すために必ず取得する（2026-08-30 Batch1 の顧客マスタ消失バグ対策）。列を減らさないこと。
// dogs.updated_at は「前回の体重・年齢がいつのものか」を参考表示するために使う。
const CUSTOMER_SELECT =
  "id, last_name, first_name, last_name_kana, first_name_kana, postal_code, address, phone, email, email_bounced, email_opt_out, dogs(id, name, breed, weight, age, age_months, birth_date, sex, has_rabies_vaccine, has_mixed_vaccine, allergies, meal_notes, medication_notes, updated_at)";

// DBに登録済みの犬。weight/age/ワクチンは「前回の登録値」であって今の値とは限らない。
interface DogRecord {
  id: string;
  name: string;
  breed: string;
  weight: number;
  age: number | null;
  // 生まれた年月があれば年齢はそこから計算する（申告値は時間が経つと古くなる・lib/dog-age.ts）
  age_months?: number | null;
  birth_date?: string | null;
  sex: string;
  has_rabies_vaccine: boolean;
  has_mixed_vaccine: boolean;
  allergies: string | null;
  meal_notes: string | null;
  medication_notes: string | null;
  updated_at: string | null;
}

// 電話受付でその都度うかがう項目（総点検 #16）。
// 前回の値は自動で入れず、必ず空欄から入力してもらう。
// ワクチンは "" = 未選択（送信できない）、"unknown" = 未確認（選んで送れる）で区別する。
type VaccineChoice = "" | "yes" | "no" | "unknown";
interface DogFreshInput {
  weight: string;
  age: string;
  rabies: VaccineChoice;
  mixed: VaccineChoice;
}
const EMPTY_DOG_INPUT: DogFreshInput = { weight: "", age: "", rabies: "", mixed: "" };
const VACCINE_OPTIONS: { v: Exclude<VaccineChoice, "">; label: string }[] = [
  { v: "yes", label: "接種済み" },
  { v: "no", label: "未接種" },
  { v: "unknown", label: "未確認" },
];
function vaccineToBool(choice: VaccineChoice): boolean | null {
  if (choice === "yes") return true;
  if (choice === "no") return false;
  return null; // 未確認・未選択は「わからない」としてDBに残す（古い値を上書きで残さない）
}

interface CustomerResult {
  id: string;
  last_name: string;
  first_name: string;
  // フリガナ・郵便番号・住所はこの画面に入力欄が無いが、予約APIへ「今の値」を送り返すために保持する。
  // 空文字を送ると顧客マスタが上書きで消える事故があったため（2026-08-30 修正・API側にもガードあり）。
  last_name_kana: string | null;
  first_name_kana: string | null;
  postal_code: string | null;
  address: string | null;
  phone: string;
  email: string;
  email_bounced: boolean;
  email_opt_out: boolean;
  dogs: DogRecord[];
}

type Step = "search" | "form";

interface SearchResult {
  id: string;
  last_name: string;
  first_name: string;
  last_name_kana: string | null;
  first_name_kana: string | null;
  postal_code: string | null;
  address: string | null;
  phone: string;
  email: string;
  email_bounced: boolean;
  email_opt_out: boolean;
  dogs: DogRecord[];
}

interface NewDogInput {
  name: string;
  breed: string;
  weight: string;
  age: string;
  sex: "male" | "female" | "";
  has_rabies_vaccine: boolean | null;
  has_mixed_vaccine: boolean | null;
}

const CHECKIN_TIMES: Record<string, string[]> = {
  "4h":   ["09:00","09:30","10:00","10:30","11:00","11:30","12:00","12:30","13:00"],
  "8h":   ["07:00","08:00","09:00"],
  stay:   ["14:00","15:00","16:00","17:00"],
  spot:   ["09:00","10:00","11:00","12:00","13:00","14:00","15:00","16:00"],
};

function NewBookingForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const prefilledCustomerId = searchParams.get("customer_id");

  const [step, setStep] = useState<Step>(prefilledCustomerId ? "form" : "search");
  const [queryText, setQueryText] = useState("");
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [customer, setCustomer] = useState<CustomerResult | null>(null);
  const [notFound, setNotFound] = useState(false);

  // 新規顧客フォーム
  const [newCustomer, setNewCustomer] = useState({ last_name: "", first_name: "", phone: "" });
  const [isNewCustomer, setIsNewCustomer] = useState(false);
  const [newDogs, setNewDogs] = useState<NewDogInput[]>([{ name: "", breed: "", weight: "", age: "", sex: "", has_rabies_vaccine: null, has_mixed_vaccine: null }]);
  const [dupCandidates, setDupCandidates] = useState<SearchResult[]>([]);

  // 予約フォーム
  const [plan, setPlan] = useState("");
  const [date, setDate] = useState("");
  const [checkinTime, setCheckinTime] = useState("");
  const [checkoutDate, setCheckoutDate] = useState("");
  const [selectedDogIds, setSelectedDogIds] = useState<string[]>([]);
  // 既存の犬について、この電話でうかがった体重・年齢・ワクチン（総点検 #16）。
  // 前回の値はここに入れない＝空欄から入力してもらう。キーは犬ID。
  const [dogInputs, setDogInputs] = useState<Record<string, DogFreshInput>>({});
  // 宿泊に付ける半日・1日（2026-11-22 第2段）。予約APIが枠を確保して確定する（スタッフ上限19・
  // Web受付停止の日も可・定休日／臨時休業のチェックアウト日は不可＝11-22 CEO 決定）。
  const [coAddon, setCoAddon] = useState<CheckoutAddonPlan | "">("");
  const [ciAddon, setCiAddon] = useState<CheckoutAddonPlan | "">("");
  const [ciAddonFrom, setCiAddonFrom] = useState("");
  // お迎えの予定時刻（宿泊・任意・2026-12-01〜）。"" は未定
  const [coTime, setCoTime] = useState("");
  const [walkOption, setWalkOption] = useState(false);
  const [destination, setDestination] = useState("");
  const [notes, setNotes] = useState("");
  // スタッフ専用メモ（reservations.admin_notes）。notes（備考）はお客様の確認メールに載るため別枠にする
  const [adminNotes, setAdminNotes] = useState("");
  // 新規のお客様のご利用のきっかけ（電話口で「どちらでお知りになりましたか」と伺う）。
  // 以前は一律「電話受付」＝きっかけが空白と同じだった（2026-10-20 改定）。既存のお客様には聞かない＝保存しない。
  const [phoneReferral, setPhoneReferral] = useState<string>(REFERRAL_PHONE_UNKNOWN);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState("");

  // 午後から営業（宿泊のみ）の日。お客様のWeb予約では止めているルールに触れていないかを、
  // スタッフ入力では止めずに警告として出す（判定式は lib/booking-rules.ts が正本）。
  const [afternoonOnlyDates, setAfternoonOnlyDates] = useState<Set<string>>(new Set());
  useEffect(() => {
    const dates = afternoonOnlyDatesToCheck({ plan, date, checkoutDate });
    if (dates.length === 0) {
      setAfternoonOnlyDates(new Set());
      return;
    }
    let cancelled = false;
    supabase
      .from("daily_capacity")
      .select("date")
      .in("date", dates)
      .eq("afternoon_only", true)
      .then(({ data }) => {
        if (!cancelled) setAfternoonOnlyDates(new Set((data || []).map((r) => r.date)));
      });
    return () => {
      cancelled = true;
    };
  }, [plan, date, checkoutDate]);
  // 種類ごとのWeb受付停止（宿泊だけ・1日だけ・半日だけ・2026-11-29）。お客様のWeb予約では止めている日を、
  // スタッフ入力では止めずに警告として出す（判定式は lib/booking-rules.ts が正本）。
  const [webStopRows, setWebStopRows] = useState<Record<string, WebStopRow>>({});
  useEffect(() => {
    // 日付ごとの値なので、日付を選び直しても古い日の値は判定に使われない（空にし直さない）
    const dates = webStopDatesToCheck({ plan, date, checkoutDate });
    if (dates.length === 0) return;
    let cancelled = false;
    supabase
      .from("daily_capacity")
      .select("date, web_stop_stay, web_stop_8h, web_stop_4h")
      .in("date", dates)
      .then(({ data }) => {
        if (cancelled) return;
        // 行のない日は「止めていない」と明示して上書きする（前に読んだ値が残らないように）
        const m: Record<string, WebStopRow> = {};
        dates.forEach((d) => { m[d] = {}; });
        (data || []).forEach((r) => { m[r.date] = r; });
        setWebStopRows((prev) => ({ ...prev, ...m }));
      });
    return () => {
      cancelled = true;
    };
  }, [plan, date, checkoutDate]);

  // チェックイン日の営業状態（daily_capacity の臨時休業／臨時営業を反映する）。
  // 以前は曜日だけで判定しており、臨時営業日（例: 2026-09-23 秋分の日）でも
  // 「⚠ この日は定休日です」と出て、電話を受けたスタッフが休みの日だと誤解しかねなかった。
  // 予約APIと同じ作法＝行があればその closed 値、無ければ（または読めなければ）曜日で判定。
  const [dateCap, setDateCap] = useState<{ date: string; closed: boolean | null } | null>(null);
  useEffect(() => {
    if (!date) return;
    let cancelled = false;
    supabase
      .from("daily_capacity")
      .select("closed")
      .eq("date", date)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!cancelled) setDateCap({ date, closed: error || !data ? null : data.closed });
      });
    return () => {
      cancelled = true;
    };
  }, [date]);
  const dateBusinessStatus: "unknown" | "open" | "regular_closed" | "temp_open" | "temp_closed" = (() => {
    if (!date || dateCap?.date !== date) return "unknown"; // 読み込み中は何も出さない（誤った警告を一瞬でも出さない）
    const regularClosed = isDefaultClosedWeekday(date);
    if (dateCap.closed === null) return regularClosed ? "regular_closed" : "open";
    if (regularClosed && !dateCap.closed) return "temp_open";
    if (!regularClosed && dateCap.closed) return "temp_closed";
    return regularClosed ? "regular_closed" : "open";
  })();

  // チェックアウト日の受付状態（半日・1日を付けられるか）。判定は lib/booking-rules.ts が正本。
  // 読み込み中（coCap.date が違う）は判定しない＝一瞬でも誤った案内を出さない。
  const [coCap, setCoCap] = useState<{ date: string; row: CheckoutDayRow | null } | null>(null);
  useEffect(() => {
    if (plan !== "stay" || !checkoutDate) return;
    let cancelled = false;
    supabase
      .from("daily_capacity")
      .select("closed, web_closed, day_booked, stay_booked")
      .eq("date", checkoutDate)
      .maybeSingle()
      .then(({ data, error }) => {
        // 読めなければ行なし扱い（＝曜日で判定）。最終判定は予約APIが行う。
        if (!cancelled) setCoCap({ date: checkoutDate, row: error ? null : (data as CheckoutDayRow | null) });
      });
    return () => {
      cancelled = true;
    };
  }, [plan, checkoutDate]);

  const ciAddonFromNorm = ciAddon ? normalizeCheckinAddonFrom(ciAddon, ciAddonFrom) : null;

  const afternoonOnlyViolation = findAfternoonOnlyViolation(
    // チェックイン前の半日・1日も「14時より前のお預け」なので早預かりと同じに扱う（予約APIと同じ）
    { plan, date, checkoutDate, checkinTime, checkinExtensionFrom: ciAddonFromNorm },
    (d) => afternoonOnlyDates.has(d)
  );
  const webStopViolation = findWebStopViolation(
    { plan, date, checkoutDate, checkoutAddon: coAddon || null },
    (d) => webStopRows[d] ?? null
  );

  // 既存顧客IDで直接開いた場合
  useEffect(() => {
    if (prefilledCustomerId) {
      loadCustomerById(prefilledCustomerId);
    }
  }, [prefilledCustomerId]);

  const loadCustomerById = async (customerId: string) => {
    const { data } = await supabase
      .from("customers")
      .select(CUSTOMER_SELECT)
      .eq("id", customerId)
      .single();
    if (data) {
      setCustomer(data as unknown as CustomerResult);
      setStep("form");
    }
  };

  // 再発防止: 新規入力中に「同姓 or 同じ犬名」の既存客を自動検出して重複を警告
  useEffect(() => {
    if (!isNewCustomer) { setDupCandidates([]); return; }
    const ln = newCustomer.last_name.trim();
    const dogName = newDogs.map((d) => d.name.trim()).find((n) => n.length >= 1) || "";
    if (ln.length < 1 && dogName.length < 1) { setDupCandidates([]); return; }
    let cancelled = false;
    const t = setTimeout(async () => {
      const found: Record<string, SearchResult> = {};
      if (ln.length >= 1) {
        const { data } = await supabase.from("customers").select(CUSTOMER_SELECT).ilike("last_name", `%${ln}%`).limit(8);
        for (const c of (data as unknown as SearchResult[]) || []) found[c.id] = c;
      }
      if (dogName.length >= 1) {
        const { data: dogHits } = await supabase.from("dogs").select("customer_id").ilike("name", `%${dogName}%`).limit(8);
        const cids = (dogHits || []).map((d) => d.customer_id).filter((id) => !(id in found));
        if (cids.length) {
          const { data: extra } = await supabase.from("customers").select(CUSTOMER_SELECT).in("id", cids).limit(8);
          for (const c of (extra as unknown as SearchResult[]) || []) found[c.id] = c;
        }
      }
      if (!cancelled) setDupCandidates(Object.values(found).slice(0, 5));
    }, 300);
    return () => { cancelled = true; clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isNewCustomer, newCustomer.last_name, newDogs]);

  const searchCustomer = async () => {
    const q = queryText.trim();
    if (!q) return;
    setSearching(true);
    setHasSearched(true);
    setSearchResults([]);

    // 数字が含まれていたら電話番号検索、それ以外は名前検索
    const isPhone = /\d/.test(q);

    let results: SearchResult[] = [];

    if (isPhone) {
      const normalized = q.replace(/[-\s]/g, "");
      const { data } = await supabase
        .from("customers")
        .select(CUSTOMER_SELECT)
        .ilike("phone", `%${normalized}%`)
        .limit(10);
      results = (data as unknown as SearchResult[]) || [];
    } else {
      // 名前・カナ検索
      const { data } = await supabase
        .from("customers")
        .select(CUSTOMER_SELECT)
        .or(`last_name.ilike.%${q}%,first_name.ilike.%${q}%,last_name_kana.ilike.%${q}%,first_name_kana.ilike.%${q}%`)
        .limit(10);
      results = (data as unknown as SearchResult[]) || [];

      // 犬の名前でも検索（結果をマージ）
      if (results.length < 10) {
        const { data: dogHits } = await supabase
          .from("dogs")
          .select("customer_id")
          .ilike("name", `%${q}%`)
          .limit(5);
        if (dogHits && dogHits.length > 0) {
          const cids = dogHits.map(d => d.customer_id).filter(id => !results.some(r => r.id === id));
          if (cids.length > 0) {
            const { data: extra } = await supabase
              .from("customers")
              .select(CUSTOMER_SELECT)
              .in("id", cids)
              .limit(5);
            if (extra) results = [...results, ...(extra as unknown as SearchResult[])];
          }
        }
      }
    }

    setSearchResults(results);
    setSearching(false);
  };

  const selectCustomer = (c: SearchResult) => {
    setCustomer(c as unknown as CustomerResult);
    setIsNewCustomer(false);
    setStep("form");
  };

  const handleNewCustomer = () => {
    setIsNewCustomer(true);
    setCustomer(null);
    const q = queryText.trim();
    const isPhone = /\d/.test(q);
    if (isPhone) {
      setNewCustomer({ last_name: "", first_name: "", phone: q.replace(/[-\s]/g, "") });
    } else {
      setNewCustomer({ last_name: q, first_name: "", phone: "" });
    }
    setNewDogs([{ name: "", breed: "", weight: "", age: "", sex: "", has_rabies_vaccine: null, has_mixed_vaccine: null }]);
    setStep("form");
  };

  const toggleDog = (dogId: string) => {
    setSelectedDogIds((prev) =>
      prev.includes(dogId) ? prev.filter((id) => id !== dogId) : [...prev, dogId]
    );
    // 選んだ時点では必ず空欄から。前回の値は参考表示するだけで、入力欄には入れない。
    setDogInputs((prev) => (prev[dogId] ? prev : { ...prev, [dogId]: { ...EMPTY_DOG_INPUT } }));
  };

  const setDogInput = (dogId: string, patch: Partial<DogFreshInput>) => {
    setDogInputs((prev) => ({ ...prev, [dogId]: { ...EMPTY_DOG_INPUT, ...prev[dogId], ...patch } }));
  };

  // 「前回のご登録: 8.2kg / 5歳（2026-03-12 時点）」の文言を作る。
  // updated_at はその犬の情報を最後に保存した日＝この値がいつのものかの手掛かり。
  const prevDogSummary = (dog: DogRecord) => {
    const parts: string[] = [];
    if (dog.weight != null) parts.push(`${dog.weight}kg`);
    // 生まれた年月がある子は、そこから計算した「いまの年齢」を出す（申告値は古くなるため）
    const ageLabel = dogAgeDisplay(dog);
    if (ageLabel) parts.push(ageLabel);
    const vac = [
      dog.has_rabies_vaccine ? "狂犬病あり" : null,
      dog.has_mixed_vaccine ? "混合あり" : null,
    ].filter(Boolean).join("・");
    if (vac) parts.push(vac);
    if (parts.length === 0) return "";
    const when = dog.updated_at ? `（${dog.updated_at.slice(0, 10)} 時点）` : "";
    return `前回のご登録: ${parts.join(" / ")}${when}`;
  };

  const submit = async () => {
    if (!plan || !date || !checkinTime) return;
    if (!customer && !isNewCustomer) return;
    if (isNewCustomer && (!newCustomer.last_name || !newCustomer.phone)) return;
    if (isNewCustomer && !newDogs.some((d) => d.name)) return;
    // 午後から営業の日のルールに触れる予約は、確認のうえで登録できる（例外対応の余地を残す）
    if (
      afternoonOnlyViolation &&
      !confirm(`${afternoonOnlyStaffWarning(afternoonOnlyViolation)}\n\nこのまま予約を登録しますか？`)
    ) {
      return;
    }
    // Web受付を種類ごとに止めている日も、確認のうえで登録できる（電話で受ける前提の設定）
    if (webStopViolation && !confirm(`${webStopStaffWarning(webStopViolation)}\n\nこのまま予約を登録しますか？`)) {
      return;
    }

    setSubmitting(true);
    setSubmitError("");
    try {
      // 既存顧客の犬:
      //   名前・犬種・性別・アレルギー等は DBの情報をそのまま使う（上書きしない）。
      //   🔴 体重・年齢・ワクチンだけは「この電話でうかがった値」を送る（総点検 #16）。
      //      以前は前回の登録値をそのまま送り返していたため、1年前の体重・年齢が
      //      「今日確認した値」として保存され、しかも更新日時だけ新しくなっていた。
      // 新規顧客の犬: フォーム入力値を使う
      const selectedDogs = customer && (customer.dogs || []).length > 0
        ? (customer.dogs || [])
            .filter((d) => selectedDogIds.includes(d.id))
            .map((d) => {
              const input = dogInputs[d.id] ?? EMPTY_DOG_INPUT;
              return {
                id: d.id,
                name: d.name,
                breed: d.breed || "不明",
                weight: input.weight.trim(),
                age: input.age.trim(),
                age_months: "",
                sex: (d.sex || "") as "male" | "female" | "",
                has_rabies_vaccine: vaccineToBool(input.rabies),
                has_mixed_vaccine: vaccineToBool(input.mixed),
                allergies: d.allergies || "",
                meal_notes: d.meal_notes || "",
                medication_notes: d.medication_notes || "",
              };
            })
        : newDogs.filter((d) => d.name).map((d) => ({
              name: d.name,
              breed: d.breed || "不明",
              weight: d.weight || "5",
              age: d.age || "",
              age_months: "",
              sex: d.sex,
              has_rabies_vaccine: d.has_rabies_vaccine,
              has_mixed_vaccine: d.has_mixed_vaccine,
              allergies: "",
              meal_notes: "",
              medication_notes: "",
            }));
      const body = {
        plan,
        date,
        checkin_time: checkinTime,
        checkout_date: plan === "stay" ? checkoutDate : undefined,
        checkout_addon: plan === "stay" ? coAddon : "",
        checkin_addon: plan === "stay" ? ciAddon : "",
        checkin_addon_from: plan === "stay" && ciAddonFromNorm ? ciAddonFromNorm : "",
        checkout_time: plan === "stay" && !coAddon ? coTime : "",
        walk_option: walkOption,
        notes,
        admin_notes: adminNotes,
        destination,
        dogs: selectedDogs,
        customer: customer
          ? {
              id: customer.id,
              last_name: customer.last_name,
              first_name: customer.first_name,
              // この画面にフリガナ・郵便番号・住所の入力欄は無いため、DBの「今の値」をそのまま送り返す。
              // 以前は空文字を送っており、電話予約のたびに顧客マスタのカナ・住所が消えていた
              // （2026-08-30 修正。API側も空値を無視するので二重ガード）。
              last_name_kana: customer.last_name_kana || "",
              first_name_kana: customer.first_name_kana || "",
              phone: customer.phone,
              email: customer.email,
              postal_code: customer.postal_code || "",
              address: customer.address || "",
            }
          : {
              last_name: newCustomer.last_name,
              first_name: newCustomer.first_name,
              last_name_kana: "",
              first_name_kana: "",
              phone: newCustomer.phone,
              email: "",
              postal_code: "",
              address: "",
            },
        referral_source: isNewCustomer ? phoneReferral : null,
        source: "phone",
      };

      const res = await fetch("/api/booking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (res.ok) {
        setSubmitted(true);
        setTimeout(() => router.push("/admin"), 2000);
      } else {
        const json = await res.json().catch(() => ({}));
        setSubmitError(json.error || "予約登録に失敗しました。もう一度お試しください。");
      }
    } catch (err) {
      console.error(err);
      setSubmitError("通信エラーが発生しました。");
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="py-20 text-center space-y-3">
        <div className="text-4xl">✅</div>
        <p className="font-medium text-gray-800">予約を登録しました</p>
        <p className="text-base text-gray-500">ホームに戻ります...</p>
      </div>
    );
  }

  // ── STEP: 顧客検索 ──
  if (step === "search") {
    return (
      <div className="space-y-4">
        <h2 className="font-medium text-gray-800">顧客を検索</h2>
        <div className="bg-white rounded-xl p-4 space-y-3">
          <div className="relative">
            <svg className="w-4 h-4 text-gray-500 absolute left-3 top-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
            </svg>
            <input
              type="text"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && searchCustomer()}
              placeholder="名前 or 電話番号"
              className="w-full pl-9 pr-4 py-3 text-base border border-gray-200 rounded-xl focus:border-[#B87942] focus:outline-none"
            />
          </div>
          <button
            onClick={searchCustomer}
            disabled={!queryText.trim() || searching}
            className="w-full py-3 bg-[#B87942] text-white rounded-xl font-medium disabled:opacity-50"
          >
            {searching ? "検索中..." : "検索する"}
          </button>
        </div>

        {/* 検索結果 */}
        {searchResults.length > 0 && (
          <div className="bg-white rounded-xl divide-y divide-gray-100">
            {searchResults.map((c) => (
              <button
                key={c.id}
                onClick={() => selectCustomer(c)}
                className="w-full p-4 text-left active:bg-gray-50 flex items-center justify-between"
              >
                <div>
                  <p className="text-base font-medium text-gray-800 flex items-center gap-2 flex-wrap">
                    <span>{c.last_name} {c.first_name}</span>
                    <EmailStatusBadge bounced={c.email_bounced} optedOut={c.email_opt_out} />
                  </p>
                  <p className="text-sm text-gray-500 mt-0.5">
                    {c.phone}
                    {c.dogs && c.dogs.length > 0 && (
                      <span className="ml-2">
                        {c.dogs.map((d) => d.name).join("・")}
                      </span>
                    )}
                  </p>
                </div>
                <svg className="w-4 h-4 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                </svg>
              </button>
            ))}
          </div>
        )}

        {/* 該当なし */}
        {hasSearched && searchResults.length === 0 && !searching && (
          <div className="bg-white rounded-xl p-4 text-center">
            <p className="text-base text-gray-500">該当するお客様が見つかりません</p>
          </div>
        )}

        {/* 新規顧客ボタン（常時表示） */}
        <button
          onClick={handleNewCustomer}
          className="w-full py-3 border border-[#B87942] text-[#B87942] rounded-xl text-sm font-medium active:bg-orange-50"
        >
          新規のお客様として予約する
        </button>
      </div>
    );
  }

  // ── STEP: 予約フォーム ──
  const availableTimes = CHECKIN_TIMES[plan] || [];
  const hasDogs = customer && customer.dogs && customer.dogs.length > 0;

  // 送信に必要なのに未入力の項目を洗い出す（ボタンが押せない/押しても無反応の原因を可視化）
  const missingFields: string[] = [];
  if (!customer && !isNewCustomer) {
    missingFields.push("お客様情報");
  } else if (isNewCustomer && !customer) {
    if (!newCustomer.last_name.trim()) missingFields.push("お客様の姓（せい）");
    if (!newCustomer.phone.trim()) missingFields.push("電話番号");
  }
  if (customer) {
    if (hasDogs && selectedDogIds.length === 0) missingFields.push("ワンちゃんの選択");
    // 総点検 #16: 前回値の自動流用をやめたので、選んだ犬ごとに今日の値が必要。
    // 空欄のまま送ると年齢が消える・体重が誤って保存されるため、ここで止める。
    for (const dog of customer.dogs || []) {
      if (!selectedDogIds.includes(dog.id)) continue;
      const input = dogInputs[dog.id] ?? EMPTY_DOG_INPUT;
      if (!input.weight.trim()) missingFields.push(`${dog.name}の体重`);
      if (!input.age.trim()) missingFields.push(`${dog.name}の年齢`);
      if (!input.rabies) missingFields.push(`${dog.name}の狂犬病ワクチン`);
      if (!input.mixed) missingFields.push(`${dog.name}の混合ワクチン`);
    }
  } else if (isNewCustomer) {
    if (!newDogs.some((d) => d.name.trim())) missingFields.push("ワンちゃんのお名前");
  }
  if (!plan) missingFields.push("プラン");
  if (!date) missingFields.push("チェックイン日");
  if (!checkinTime) missingFields.push("チェックイン時間");
  if (plan === "stay" && !checkoutDate) missingFields.push("チェックアウト日");
  if (plan === "stay" && ciAddon && !ciAddonFromNorm) missingFields.push("チェックイン前の1日の開始時刻");

  // チェックアウト後の半日・1日を付けられるか（スタッフ＝上限19・Web受付停止の日も可）
  const capDogCount = customer && hasDogs
    ? selectedDogIds.length
    : newDogs.filter((d) => d.name.trim()).length;
  const coCapLoaded = plan === "stay" && !!checkoutDate && checkoutDate > date && coCap?.date === checkoutDate;
  const coAddonBlock = coCapLoaded
    ? checkoutAddonBlockReason(checkoutDate, coCap!.row, {
        isStaff: true,
        addDogs: Math.max(1, capDogCount),
        limit: PHYSICAL_ROOM_LIMIT,
      })
    : null;
  const coIsWebClosed = coCapLoaded && coCap!.row?.web_closed === true;
  if (coAddon && coAddonBlock) missingFields.push("チェックアウト後の半日・1日（この日は付けられません）");

  const canSubmit = missingFields.length === 0;

  return (
    <div className="space-y-4">
      {/* 戻るボタン */}
      <button
        onClick={() => { setStep("search"); setCustomer(null); setNotFound(false); }}
        className="text-sm text-gray-500 flex items-center gap-1 -ml-1"
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
        </svg>
        {prefilledCustomerId ? "顧客詳細に戻る" : "検索に戻る"}
      </button>

      {/* 顧客情報 */}
      {customer ? (
        <div className="bg-white rounded-xl p-4">
          <p className="text-sm text-gray-500 mb-1">お客様</p>
          <div className="flex items-center gap-2 flex-wrap">
            <p className="font-medium">{customer.last_name} {customer.first_name} 様</p>
            <EmailStatusBadge bounced={customer.email_bounced} optedOut={customer.email_opt_out} />
          </div>
          <a href={`tel:${customer.phone}`} className="text-sm text-[#B87942]">{customer.phone}</a>
          {(customer.email_bounced || customer.email_opt_out) && (
            <p className="text-xs text-red-600 mt-1.5">
              {customer.email_bounced
                ? "⚠ このお客様のメールは過去に不達（宛先不明）です。予約完了メールが届かない可能性が高いため、お電話等でご確認ください。"
                : "⚠ このお客様はメール配信を停止しています。予約完了メールの扱いにご注意ください。"}
            </p>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-xl p-4 space-y-3">
          <p className="text-sm font-medium text-gray-500">新規お客様情報</p>
          {dupCandidates.length > 0 && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 space-y-2">
              <p className="text-sm font-medium text-amber-800">⚠️ 既存のお客様かもしれません（重複登録にご注意）</p>
              {dupCandidates.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => selectCustomer(c)}
                  className="w-full text-left bg-white rounded-lg border border-amber-200 px-3 py-2 active:bg-amber-100"
                >
                  <span className="text-sm font-medium text-gray-800">{c.last_name} {c.first_name} 様</span>
                  <span className="text-xs text-gray-500 ml-2">{c.phone}</span>
                  {c.dogs && c.dogs.length > 0 && (
                    <span className="text-xs text-gray-500 ml-2">🐶 {c.dogs.map((d) => d.name).join("・")}</span>
                  )}
                  {(c.email_bounced || c.email_opt_out) && (
                    <span className="ml-2 inline-flex align-middle">
                      <EmailStatusBadge bounced={c.email_bounced} optedOut={c.email_opt_out} />
                    </span>
                  )}
                  <span className="block text-xs text-[#B87942] mt-0.5">→ この方を選ぶ</span>
                </button>
              ))}
              <p className="text-[11px] text-amber-700">同じ方なら上を選んでください。別の方なら、そのまま新規登録で進めてOKです。</p>
            </div>
          )}
          <div className="grid grid-cols-2 gap-2">
            <input
              value={newCustomer.last_name}
              onChange={(e) => setNewCustomer({ ...newCustomer, last_name: e.target.value })}
              placeholder="せい（必須）"
              className="px-3 py-2 text-base border border-gray-200 rounded-xl focus:border-[#B87942] focus:outline-none"
            />
            <input
              value={newCustomer.first_name}
              onChange={(e) => setNewCustomer({ ...newCustomer, first_name: e.target.value })}
              placeholder="めい"
              className="px-3 py-2 text-base border border-gray-200 rounded-xl focus:border-[#B87942] focus:outline-none"
            />
          </div>
          <input
            type="tel"
            value={newCustomer.phone}
            onChange={(e) => setNewCustomer({ ...newCustomer, phone: e.target.value })}
            placeholder="電話番号（必須）"
            className="w-full px-3 py-2 text-base border border-gray-200 rounded-xl focus:border-[#B87942] focus:outline-none"
          />
        </div>
      )}

      {/* ワンちゃん情報 */}
      {customer && customer.dogs && customer.dogs.length > 0 ? (
        <div className="bg-white rounded-xl p-4">
          <p className="text-sm font-medium text-gray-500 mb-3">ワンちゃん選択（複数可）</p>
          <div className="space-y-2">
            {customer.dogs.map((dog) => {
              const selected = selectedDogIds.includes(dog.id);
              const input = dogInputs[dog.id] ?? EMPTY_DOG_INPUT;
              const prev = prevDogSummary(dog);
              return (
                <div key={dog.id}>
                  <button
                    onClick={() => toggleDog(dog.id)}
                    className={`w-full flex items-center justify-between p-3 rounded-xl border transition-colors ${
                      selected
                        ? "border-[#B87942] bg-orange-50"
                        : "border-gray-200 bg-gray-50"
                    }`}
                  >
                    <div className="text-left">
                      <p className="text-sm font-medium">{dog.name}</p>
                      {/* 前回の登録内容。入力欄には入れず、目安として見せるだけ（総点検 #16） */}
                      <p className="text-xs text-gray-500">
                        {dog.breed}{prev ? ` / ${prev}` : ""}
                      </p>
                    </div>
                    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                      selected ? "border-[#B87942] bg-[#B87942]" : "border-gray-300"
                    }`}>
                      {selected && (
                        <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                      )}
                    </div>
                  </button>

                  {/* 🔴 総点検 #16: 体重・年齢・ワクチンは前回値を自動で入れない。
                      お電話でうかがった今の値を、空欄から入力してもらう。 */}
                  {selected && (
                    <div className="mt-2 ml-1 p-3 rounded-xl border border-[#E5DDD8] bg-[#F7F5F0] space-y-3">
                      <div>
                        <p className="text-xs font-medium text-gray-700">
                          {dog.name}ちゃんの今の情報をおうかがいしてください
                        </p>
                        <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">
                          {prev ? `${prev} … 変わっていないか必ずご確認ください` : "前回のご登録はありません"}
                        </p>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <p className="text-xs text-gray-500 mb-1">体重(kg)</p>
                          <input
                            type="number"
                            inputMode="decimal"
                            step="0.5"
                            min="0"
                            value={input.weight}
                            onChange={(e) => { const v = e.target.value; if (v === "" || parseFloat(v) >= 0) setDogInput(dog.id, { weight: v }); }}
                            placeholder="今の体重"
                            className="w-full px-3 py-2 text-base bg-white border border-gray-200 rounded-xl focus:border-[#B87942] focus:outline-none"
                          />
                        </div>
                        <div>
                          <p className="text-xs text-gray-500 mb-1">年齢(歳)</p>
                          <input
                            type="number"
                            inputMode="numeric"
                            min="0"
                            value={input.age}
                            onChange={(e) => { const v = e.target.value; if (v === "" || parseInt(v) >= 0) setDogInput(dog.id, { age: v }); }}
                            placeholder="今の年齢"
                            className="w-full px-3 py-2 text-base bg-white border border-gray-200 rounded-xl focus:border-[#B87942] focus:outline-none"
                          />
                        </div>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 mb-1.5">ワクチン（当日、証明書でご確認ください）</p>
                        {([
                          { key: "rabies" as const, label: "狂犬病" },
                          { key: "mixed" as const, label: "混合" },
                        ]).map((vac) => (
                          <div key={vac.key} className="mb-2 last:mb-0">
                            <p className="text-xs text-gray-500 mb-1">{vac.label}ワクチン</p>
                            <div className="grid grid-cols-3 gap-2">
                              {VACCINE_OPTIONS.map((opt) => (
                                <button
                                  key={opt.v}
                                  type="button"
                                  onClick={() => setDogInput(dog.id, { [vac.key]: opt.v })}
                                  className={`py-2 rounded-lg text-sm font-medium transition-colors ${
                                    input[vac.key] === opt.v
                                      ? "bg-[#B87942] text-white"
                                      : "bg-white text-gray-600 border border-gray-200 active:bg-gray-100"
                                  }`}
                                >
                                  {opt.label}
                                </button>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : isNewCustomer && (
        <div className="bg-white rounded-xl p-4 space-y-3">
          <p className="text-sm font-medium text-gray-500">ワンちゃん情報</p>
          {newDogs.map((dog, i) => (
            <div key={i} className="space-y-2 pb-3 border-b border-gray-100 last:border-0 last:pb-0">
              {newDogs.length > 1 && (
                <div className="flex justify-between items-center">
                  <p className="text-sm text-gray-500">{i + 1}頭目</p>
                  <button
                    onClick={() => setNewDogs(newDogs.filter((_, j) => j !== i))}
                    className="text-sm text-red-500"
                  >
                    削除
                  </button>
                </div>
              )}
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={dog.name}
                  onChange={(e) => { const d = [...newDogs]; d[i] = { ...d[i], name: e.target.value }; setNewDogs(d); }}
                  placeholder="名前（必須）"
                  className="px-3 py-2 text-base border border-gray-200 rounded-xl focus:border-[#B87942] focus:outline-none"
                />
                <input
                  value={dog.breed}
                  onChange={(e) => { const d = [...newDogs]; d[i] = { ...d[i], breed: e.target.value }; setNewDogs(d); }}
                  placeholder="犬種"
                  className="px-3 py-2 text-base border border-gray-200 rounded-xl focus:border-[#B87942] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.5"
                  min="0"
                  value={dog.weight}
                  onChange={(e) => { const v = e.target.value; if (v === "" || parseFloat(v) >= 0) { const d = [...newDogs]; d[i] = { ...d[i], weight: v }; setNewDogs(d); } }}
                  placeholder="体重(kg)"
                  className="px-3 py-2 text-base border border-gray-200 rounded-xl focus:border-[#B87942] focus:outline-none"
                />
                <input
                  type="number"
                  inputMode="numeric"
                  min="0"
                  value={dog.age}
                  onChange={(e) => { const v = e.target.value; if (v === "" || parseInt(v) >= 0) { const d = [...newDogs]; d[i] = { ...d[i], age: v }; setNewDogs(d); } }}
                  placeholder="年齢"
                  className="px-3 py-2 text-base border border-gray-200 rounded-xl focus:border-[#B87942] focus:outline-none"
                />
              </div>
              <div>
                <p className="text-xs text-gray-500 mb-1">性別（任意）</p>
                <div className="grid grid-cols-3 gap-2">
                  {([
                    { v: "male" as const, label: "オス" },
                    { v: "female" as const, label: "メス" },
                    { v: "" as const, label: "未確認" },
                  ]).map((opt) => (
                    <button
                      key={opt.v || "unknown"}
                      type="button"
                      onClick={() => { const d = [...newDogs]; d[i] = { ...d[i], sex: opt.v }; setNewDogs(d); }}
                      className={`py-2 rounded-lg text-sm font-medium transition-colors ${
                        dog.sex === opt.v
                          ? "bg-[#B87942] text-white"
                          : "bg-gray-50 text-gray-600 active:bg-gray-100"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-xs text-gray-500 mb-1">ワクチン接種（任意）</p>
                <p className="text-[11px] text-gray-400 mb-2">当日、証明書（スマホ写真可）でご確認ください</p>
                {([
                  { key: "has_rabies_vaccine" as const, label: "狂犬病" },
                  { key: "has_mixed_vaccine" as const, label: "混合" },
                ]).map((vac) => (
                  <div key={vac.key} className="mb-2 last:mb-0">
                    <p className="text-xs text-gray-500 mb-1">{vac.label}ワクチン</p>
                    <div className="grid grid-cols-3 gap-2">
                      {([
                        { v: true, label: "接種済み" },
                        { v: false, label: "未接種" },
                        { v: null, label: "未確認" },
                      ]).map((opt) => (
                        <button
                          key={String(opt.v)}
                          type="button"
                          onClick={() => { const d = [...newDogs]; d[i] = { ...d[i], [vac.key]: opt.v }; setNewDogs(d); }}
                          className={`py-2 rounded-lg text-sm font-medium transition-colors ${
                            dog[vac.key] === opt.v
                              ? "bg-[#B87942] text-white"
                              : "bg-gray-50 text-gray-600 active:bg-gray-100"
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
          <button
            onClick={() => setNewDogs([...newDogs, { name: "", breed: "", weight: "", age: "", sex: "", has_rabies_vaccine: null, has_mixed_vaccine: null }])}
            className="w-full py-2 border border-dashed border-gray-300 rounded-xl text-sm text-gray-500 active:bg-gray-50"
          >
            + もう1頭追加
          </button>
        </div>
      )}

      {/* プラン選択 */}
      <div className="bg-white rounded-xl p-4">
        <p className="text-sm font-medium text-gray-500 mb-3">プラン</p>
        <div className="grid grid-cols-2 gap-2">
          {PLANS.map((p) => (
            <button
              key={p.id}
              onClick={() => {
                setPlan(p.id);
                setCheckinTime("");
                if (p.id !== "stay") {
                  setWalkOption(false);
                  setCoAddon("");
                  setCiAddon("");
                  setCiAddonFrom("");
                }
              }}
              className={`py-3 px-2 rounded-xl border text-sm font-medium transition-colors ${
                plan === p.id
                  ? "border-[#B87942] bg-orange-50 text-[#B87942]"
                  : "border-gray-200 text-gray-600"
              }`}
            >
              {p.name.split("（")[0]}
            </button>
          ))}
        </div>
      </div>

      {/* 日程 */}
      <div className="bg-white rounded-xl p-4 space-y-3">
        <p className="text-sm font-medium text-gray-500">日程</p>
        <div>
          <label className="text-sm text-gray-500">チェックイン日</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full mt-1 px-3 py-2.5 text-base border border-gray-200 rounded-xl focus:border-[#B87942] focus:outline-none"
          />
          {dateBusinessStatus === "regular_closed" && (
            <p className="text-xs text-orange-600 mt-1">⚠ この日は定休日（水・木）です</p>
          )}
          {dateBusinessStatus === "temp_closed" && (
            <p className="text-xs text-red-600 mt-1">⚠ この日は臨時休業です（予約は登録できません）</p>
          )}
          {dateBusinessStatus === "temp_open" && (
            <p className="text-xs text-green-700 mt-1">この日は臨時営業日です（通常は定休日の曜日です）</p>
          )}
          {date && afternoonOnlyDates.has(date) && (
            <p className="text-xs text-orange-600 mt-1">⚠ この日は「午後から営業（宿泊のみ）」の日です（午前は無人）</p>
          )}
        </div>
        {plan && (
          <div>
            <label className="text-sm text-gray-500">チェックイン時間</label>
            <div className="grid grid-cols-3 gap-2 mt-1">
              {availableTimes.map((t) => (
                <button
                  key={t}
                  onClick={() => setCheckinTime(t)}
                  className={`py-2 rounded-xl text-sm border font-dm transition-colors ${
                    checkinTime === t
                      ? "border-[#B87942] bg-orange-50 text-[#B87942]"
                      : "border-gray-200 text-gray-600"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        )}
        {plan === "stay" && (
          <div>
            <label className="text-sm text-gray-500">チェックアウト日</label>
            <input
              type="date"
              value={checkoutDate}
              onChange={(e) => setCheckoutDate(e.target.value)}
              min={date || new Date().toISOString().split("T")[0]}
              className="w-full mt-1 px-3 py-2.5 text-base border border-gray-200 rounded-xl focus:border-[#B87942] focus:outline-none"
            />
          </div>
        )}
        {/* お迎えの予定時刻（2026-12-01〜・任意）。チェックアウト後の半日・1日を付けたらその終わりがお迎え＝出さない */}
        {plan === "stay" && !coAddon && (
          <div>
            <label className="text-sm text-gray-500">お迎えの予定時刻（わかれば）</label>
            <div className="grid grid-cols-4 gap-2 mt-1">
              {["", ...CHECKOUT_TIME_OPTIONS].map((t) => (
                <button
                  key={t || "none"}
                  type="button"
                  onClick={() => setCoTime(t)}
                  className={`py-2 rounded-xl text-sm border font-dm transition-colors ${
                    coTime === t ? "border-[#B87942] bg-orange-50 text-[#B87942]" : "border-gray-200 text-gray-600"
                  }`}
                >
                  {t ? formatAddonTime(t) : "未定"}
                </button>
              ))}
            </div>
            <p className="text-xs text-gray-400 mt-1">9:00〜11:00の中で。あとから予約詳細でも入れられます。</p>
          </div>
        )}
        {plan === "stay" && (
          <div className="space-y-3 border-t border-gray-100 pt-3">
            <p className="text-sm text-gray-500">
              半日・1日を付ける（お部屋を確保・1頭あたりの固定料金）
            </p>
            {/* チェックイン前（部屋数は動かない。半日10時固定・1日は7/8/9時から） */}
            <div>
              <p className="text-xs text-gray-500 mb-1">チェックイン前</p>
              <div className="grid grid-cols-3 gap-2">
                {[{ plan: "" as const, label: "なし" }, ...CHECKIN_ADDON_OPTIONS.map((o) => ({ plan: o.plan, label: `${o.shortName}（${o.fromLabel}）` }))].map((o) => (
                  <button
                    key={o.plan || "none"}
                    type="button"
                    onClick={() => {
                      setCiAddon(o.plan);
                      setCiAddonFrom(""); // 1日は開始時刻を毎回選び直してもらう（既定値で入れない）
                      // 到着時刻は14:00に揃えて保存される（予約APIと同じ・計画書 §1-2）
                      if (o.plan) setCheckinTime("14:00");
                    }}
                    className={`py-2 rounded-xl text-sm border transition-colors ${
                      ciAddon === o.plan
                        ? "border-[#B87942] bg-orange-50 text-[#B87942]"
                        : "border-gray-200 text-gray-600"
                    }`}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
              {ciAddon === "8h" && (
                <div className="grid grid-cols-3 gap-2 mt-2">
                  {CHECKIN_ADDON_8H_FROM_OPTIONS.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setCiAddonFrom(t)}
                      className={`py-2 rounded-xl text-sm border font-dm transition-colors ${
                        ciAddonFrom === t
                          ? "border-[#B87942] bg-orange-50 text-[#B87942]"
                          : "border-gray-200 text-gray-600"
                      }`}
                    >
                      {formatAddonTime(t)}から
                    </button>
                  ))}
                </div>
              )}
              {ciAddon && (
                <p className="text-xs text-gray-500 mt-1">
                  お預け開始は{ciAddonFromNorm ? ` ${formatAddonTime(ciAddonFromNorm)} ` : "（開始時刻を選んでください）"}。チェックイン時間は 14:00 として保存されます。
                </p>
              )}
            </div>
            {/* チェックアウト後（CO日の部屋数に頭数分を数える） */}
            <div>
              <p className="text-xs text-gray-500 mb-1">チェックアウト後</p>
              <div className="grid grid-cols-3 gap-2">
                {[{ plan: "" as const, label: "なし" }, ...CHECKOUT_ADDON_OPTIONS.map((o) => ({ plan: o.plan, label: `${o.shortName}（〜${o.until}）` }))].map((o) => {
                  const disabled = !!o.plan && !!coAddonBlock;
                  return (
                    <button
                      key={o.plan || "none"}
                      type="button"
                      disabled={disabled}
                      onClick={() => setCoAddon(o.plan)}
                      className={`py-2 rounded-xl text-sm border transition-colors ${
                        disabled
                          ? "border-gray-100 text-gray-300"
                          : coAddon === o.plan
                            ? "border-[#B87942] bg-orange-50 text-[#B87942]"
                            : "border-gray-200 text-gray-600"
                      }`}
                    >
                      {o.label}
                    </button>
                  );
                })}
              </div>
              {coAddonBlock && (
                <p className="text-xs text-red-600 mt-1">⚠ {checkoutAddonStaffMessage(coAddonBlock, checkoutDate)}</p>
              )}
              {!coAddonBlock && coIsWebClosed && (
                <p className="text-xs text-orange-600 mt-1">
                  ⚠ チェックアウト日はWeb受付停止の日です（スタッフは付けられます）
                </p>
              )}
            </div>
          </div>
        )}
        {webStopViolation && (
          <p className="text-xs text-orange-700 bg-orange-50 rounded-lg px-3 py-2 whitespace-pre-line leading-relaxed">
            ⚠ {webStopStaffWarning(webStopViolation)}
            {"\n"}登録ボタンを押すと確認が出ます（登録はできます）。
          </p>
        )}
        {afternoonOnlyViolation && (
          <p className="text-xs text-orange-700 bg-orange-50 rounded-lg px-3 py-2 whitespace-pre-line leading-relaxed">
            ⚠ {afternoonOnlyStaffWarning(afternoonOnlyViolation)}
            {"\n"}登録ボタンを押すと確認が出ます（登録はできます）。
          </p>
        )}
      </div>

      {/* 行き先（任意・マーケティング用） */}
      <div className="bg-white rounded-xl p-4 space-y-3">
        <p className="text-sm font-medium text-gray-500">行き先（任意）</p>
        <DestinationPicker plan={plan} value={destination} onChange={setDestination} />
      </div>

      {/* オプション（お散歩は宿泊のお預かりのみ） */}
      {plan === "stay" && (
        <div className="bg-white rounded-xl p-4 space-y-3">
          <p className="text-sm font-medium text-gray-500">オプション</p>
          <label className="flex items-center gap-3 py-2">
            <input
              type="checkbox"
              checked={walkOption}
              onChange={(e) => setWalkOption(e.target.checked)}
              className="w-5 h-5 rounded border-gray-300"
            />
            <span className="text-sm text-gray-700">お散歩オプション（¥550/回・1頭）</span>
          </label>
        </div>
      )}

      {/* ご利用のきっかけ（新規のお客様のみ） */}
      {isNewCustomer && (
        <div className="bg-white rounded-xl p-4 space-y-3">
          <div>
            <p className="text-sm font-medium text-gray-500">ご利用のきっかけ</p>
            <p className="text-xs text-gray-400 mt-0.5">「どちらでお知りになりましたか」と伺ってください。聞けなかったときは「未確認」のままで大丈夫です</p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {[...REFERRAL_SOURCES, REFERRAL_PHONE_UNKNOWN].map((src) => {
              const active = src === REFERRAL_OTHER ? phoneReferral.startsWith(REFERRAL_OTHER) : phoneReferral === src;
              return (
                <button
                  key={src}
                  type="button"
                  onClick={() => setPhoneReferral(src === REFERRAL_OTHER && active ? phoneReferral : src)}
                  className={`py-2 px-3 rounded-lg text-xs text-left ${active ? "bg-[#B87942] text-white" : "bg-gray-50 text-gray-700 border border-gray-200"}`}
                >
                  {src}
                </button>
              );
            })}
          </div>
          {phoneReferral.startsWith(REFERRAL_OTHER) && (
            <input
              type="text"
              maxLength={100}
              value={phoneReferral.slice(REFERRAL_OTHER.length).replace(/^：/, "")}
              onChange={(e) => {
                const t = e.target.value.replace(/^\s+/, "");
                setPhoneReferral(t ? `${REFERRAL_OTHER}：${t}` : REFERRAL_OTHER);
              }}
              placeholder="伺った内容（任意）"
              className="w-full px-3 py-2 text-base bg-gray-50 border border-gray-200 rounded-xl focus:border-[#B87942] focus:outline-none"
            />
          )}
        </div>
      )}

      {/* スタッフメモ（お客様には一切表示されない・reservations.admin_notes に保存） */}
      <div className="bg-white rounded-xl p-4 space-y-3">
        <div>
          <p className="text-sm font-medium text-gray-500">スタッフメモ</p>
          <p className="text-xs text-gray-400 mt-0.5">お客様には表示されません（メールにも載りません）</p>
        </div>
        <textarea
          value={adminNotes}
          onChange={(e) => setAdminNotes(e.target.value)}
          placeholder="スタッフ間で共有したいこと..."
          rows={3}
          className="w-full px-3 py-2 text-base bg-gray-50 border border-gray-200 rounded-xl focus:border-[#B87942] focus:outline-none resize-none"
        />
      </div>

      {/* メモ */}
      <div className="bg-white rounded-xl p-4 space-y-3">
        <div>
          <p className="text-sm font-medium text-gray-500">備考</p>
          <p className="text-xs text-gray-400 mt-0.5">お客様の予約確認メールにも表示されます</p>
        </div>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="備考・特記事項..."
          rows={3}
          className="w-full px-3 py-2 text-base border border-gray-200 rounded-xl focus:border-[#B87942] focus:outline-none resize-none"
        />
      </div>

      {/* エラー表示 */}
      {submitError && (
        <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-700">
          {submitError}
        </div>
      )}

      {/* 未入力項目のお知らせ */}
      {!canSubmit && missingFields.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
          <p className="text-sm font-medium text-amber-800 mb-1">あと少しです。次の項目をご入力ください：</p>
          <ul className="text-sm text-amber-700 list-disc list-inside space-y-0.5">
            {missingFields.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        </div>
      )}

      {/* 送信 */}
      <button
        onClick={submit}
        disabled={!canSubmit || submitting}
        className="w-full py-4 bg-[#B87942] text-white rounded-xl font-medium text-base disabled:opacity-40 active:bg-[#a06535]"
      >
        {submitting ? "登録中..." : "予約を登録する"}
      </button>
    </div>
  );
}

export default function NewBookingPage() {
  return (
    <Suspense fallback={
      <div className="py-20 text-center">
        <div className="animate-spin w-6 h-6 border-2 border-[#B87942] border-t-transparent rounded-full mx-auto" />
      </div>
    }>
      <NewBookingForm />
    </Suspense>
  );
}
