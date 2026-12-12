"use client";

import { useState, useEffect } from "react";
import type { BookingFormData, DogFormData } from "@/types/booking";
import { INITIAL_DOG, VACCINE_STATUS_OPTIONS } from "@/types/booking";
import { currentAgeLabel } from "@/lib/dog-age";
import { getJstToday } from "@/lib/datetime";
// 顧客/犬の照合は anon 直読みを廃し /api/booking/lookup-customer（service_role）経由に統一。
type DbDog = {
  id: string; name: string; breed: string; weight: number | string;
  age: number | null; age_months: number | null; birth_date: string | null; sex: string;
  has_rabies_vaccine: boolean | null; has_mixed_vaccine: boolean | null;
  rabies_vaccine_status: "" | "within_1year" | "multi_year" | "unable" | null;
  mixed_vaccine_status: "" | "within_1year" | "multi_year" | "unable" | null;
  vaccine_unable_reason: string | null; allergies: string | null;
  meal_notes: string | null; medication_notes: string | null;
};
type DbCustomer = {
  id: string; last_name: string; first_name: string;
  last_name_kana: string; first_name_kana: string;
  phone: string; email: string; postal_code: string | null; address: string | null;
};

// リピーターの「前回登録値」。鮮度依存項目(年齢/体重/ワクチン)は空欄化して毎回入力させるため、
// 旧値は参考表示用にだけ保持する（フォームには載せない＝送信されない）。
type PrevDog = {
  age: number | null; age_months: number | null; weight: number | string;
  has_rabies_vaccine: boolean | null; has_mixed_vaccine: boolean | null;
};

// DbDog → 「鮮度依存項目を空欄化した」フォーム初期値。
// 引き継ぐ: 名前/犬種/性別/注意事項/**生まれた年月**。毎回入力: 体重/ワクチン状況
// （古い値を無編集のまま再保存して体重・ワクチンが固定化するのを防ぐ）。
// 🔴 生まれた年月は時間が経っても変わらない事実なので、引き継いで聞き直さない
//    （年齢は生年月から毎回計算される＝古くならない。2026-09-21）。
//    生年月が無い子は従来どおり年齢を空欄にして毎回入力してもらう。
function blankFormFromDbDog(d: DbDog): DogFormData {
  return {
    id: d.id,
    name: d.name,
    breed: d.breed,
    sex: d.sex === "male" || d.sex === "female" ? d.sex : "",
    weight: "",
    birth_month: d.birth_date ? d.birth_date.slice(0, 7) : "",
    birth_unknown: false,
    age: "",
    age_months: "",
    has_rabies_vaccine: false,
    has_mixed_vaccine: false,
    rabies_vaccine_status: "",
    mixed_vaccine_status: "",
    vaccine_unable_reason: "",
    allergies: d.allergies || "",
    meal_notes: d.meal_notes || "",
    medication_notes: d.medication_notes || "",
  };
}

function prevFromDbDog(d: DbDog): PrevDog {
  return {
    age: d.age, age_months: d.age_months, weight: d.weight,
    has_rabies_vaccine: d.has_rabies_vaccine, has_mixed_vaccine: d.has_mixed_vaccine,
  };
}

interface Props {
  form: BookingFormData;
  onChange: (form: BookingFormData) => void;
  onNext: () => void;
  onBack: () => void;
}

function DogForm({
  dog,
  index,
  onUpdate,
  onRemove,
  canRemove,
  prevDog,
}: {
  dog: DogFormData;
  index: number;
  onUpdate: (d: DogFormData) => void;
  onRemove: () => void;
  canRemove: boolean;
  prevDog?: PrevDog | null;
}) {
  return (
    <div className="p-4 rounded-xl border-2 border-[#E5DDD8] bg-white space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="font-medium">
          {index === 0 ? "ワンちゃん情報" : `${index + 1}頭目`}
        </h3>
        {canRemove && (
          <button
            type="button"
            onClick={onRemove}
            className="text-sm text-red-400 active:text-red-600"
          >
            削除
          </button>
        )}
      </div>

      {/* リピーター: 前回登録値を参考表示。年齢/体重/ワクチンは空欄化しているため最新値の入力を促す。 */}
      {prevDog && (
        <p className="text-[14px] text-[#6B5B4E] bg-[#F8F5F0] rounded-lg px-3 py-2 leading-relaxed">
          前回のご登録：
          {prevDog.age != null
            ? prevDog.age === 0
              ? `${prevDog.age_months ?? 0}ヶ月`
              : `${prevDog.age}歳`
            : "年齢未登録"}
          {" ・ "}
          {prevDog.weight}kg{" ／ "}狂犬病 {prevDog.has_rabies_vaccine ? "接種済" : "未登録"}・混合{" "}
          {prevDog.has_mixed_vaccine ? "接種済" : "未登録"}
          <br />
          <span className="text-[#B87942]">最新の体重・ワクチン状況をご入力ください。</span>
        </p>
      )}

      {/* 名前 */}
      <div>
        <label className="text-sm text-[#6B5B4E] block mb-1">
          お名前 <span className="text-red-400">*</span>
        </label>
        <input
          type="text"
          value={dog.name}
          onChange={(e) => onUpdate({ ...dog, name: e.target.value })}
          placeholder="ポロ"
          className="w-full p-3 rounded-lg border border-[#E5DDD8] text-base bg-white focus:border-[#B87942] focus:outline-none"
        />
      </div>

      {/* 犬種・体重 */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-sm text-[#6B5B4E] block mb-1">
            犬種 <span className="text-red-400">*</span>
          </label>
          <input
            type="text"
            value={dog.breed}
            onChange={(e) => onUpdate({ ...dog, breed: e.target.value })}
            placeholder="トイプードル"
            className="w-full p-3 rounded-lg border border-[#E5DDD8] text-base bg-white focus:border-[#B87942] focus:outline-none"
          />
        </div>
        <div>
          <label className="text-sm text-[#6B5B4E] block mb-1">
            体重 (kg) <span className="text-red-400">*</span>
          </label>
          <input
            type="number"
            inputMode="decimal"
            step="0.5"
            min="0"
            value={dog.weight}
            onChange={(e) => onUpdate({ ...dog, weight: e.target.value })}
            placeholder="3.5"
            className="w-full p-3 rounded-lg border border-[#E5DDD8] text-base bg-white focus:border-[#B87942] focus:outline-none"
          />
        </div>
      </div>

      {parseFloat(dog.weight) > 15 && (
        <p className="text-orange-500 text-sm bg-orange-50 p-3 rounded-lg">
          体重15kgを超えるワンちゃんは、スタッフ確認後に予約確定となります。
        </p>
      )}

      {/* 生まれた年月・性別 */}
      {/* 🔴 年齢そのものではなく「生まれた年月」を聞く（2026-09-21）。
          年齢は時間とともに変わるため、数値で持つと次のご予約のときに古いままになる。
          生年月なら一度うかがえば、以後はこちらで自動計算できる。
          分からない方（保護犬など）は「わからない」を選び、従来どおり年齢を入力していただく。 */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-sm text-[#6B5B4E] block mb-1">
            {dog.birth_unknown ? "年齢" : "生まれた年月"} <span className="text-red-400">*</span>
          </label>
          {!dog.birth_unknown ? (
            <>
              <input
                type="month"
                value={dog.birth_month}
                max={getJstToday().slice(0, 7)}
                onChange={(e) => onUpdate({ ...dog, birth_month: e.target.value })}
                className="w-full p-3 rounded-lg border border-[#E5DDD8] text-base bg-white focus:border-[#B87942] focus:outline-none"
              />
              {currentAgeLabel(dog.birth_month) && (
                <p className="text-[14px] text-[#6B5B4E] mt-1">いまの年齢: {currentAgeLabel(dog.birth_month)}</p>
              )}
            </>
          ) : (
            <>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  inputMode="numeric"
                  min="0"
                  value={dog.age}
                  onChange={(e) => onUpdate({ ...dog, age: e.target.value, age_months: "" })}
                  placeholder="3"
                  className="w-full p-3 rounded-lg border border-[#E5DDD8] text-base bg-white focus:border-[#B87942] focus:outline-none"
                />
                <span className="text-sm text-[#6B5B4E] whitespace-nowrap">歳</span>
              </div>
              {dog.age === "0" && (
                <div className="mt-2 flex items-center gap-2">
                  <input
                    type="number"
                    inputMode="numeric"
                    min="0"
                    max="11"
                    value={dog.age_months}
                    onChange={(e) => onUpdate({ ...dog, age_months: e.target.value })}
                    placeholder="6"
                    className="w-full p-3 rounded-lg border border-[#E5DDD8] text-base bg-white focus:border-[#B87942] focus:outline-none"
                  />
                  <span className="text-sm text-[#6B5B4E] whitespace-nowrap">ヶ月</span>
                </div>
              )}
            </>
          )}
          <label className="flex items-center gap-2 mt-2">
            <input
              type="checkbox"
              checked={dog.birth_unknown}
              onChange={(e) =>
                onUpdate(
                  e.target.checked
                    ? { ...dog, birth_unknown: true, birth_month: "" }
                    : { ...dog, birth_unknown: false, age: "", age_months: "" },
                )
              }
              className="w-4 h-4 rounded accent-[#B87942]"
            />
            <span className="text-[14px] text-[#6B5B4E]">生まれた年月がわからない</span>
          </label>
        </div>
        <div>
          <label className="text-sm text-[#6B5B4E] block mb-1">
            性別 <span className="text-red-400">*</span>
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onUpdate({ ...dog, sex: "male" })}
              className={`py-3 rounded-lg text-sm font-medium transition-all ${
                dog.sex === "male"
                  ? "bg-[#B87942] text-white border border-[#B87942]"
                  : "bg-white text-[#3C200F] border border-[#D9CFC6] active:bg-[#E5DDD8]"
              }`}
            >
              オス
            </button>
            <button
              type="button"
              onClick={() => onUpdate({ ...dog, sex: "female" })}
              className={`py-3 rounded-lg text-sm font-medium transition-all ${
                dog.sex === "female"
                  ? "bg-[#B87942] text-white border border-[#B87942]"
                  : "bg-white text-[#3C200F] border border-[#D9CFC6] active:bg-[#E5DDD8]"
              }`}
            >
              メス
            </button>
          </div>
        </div>
      </div>

      {/* ワクチン接種確認 */}
      <div className="space-y-3">
        <p className="text-sm text-[#6B5B4E]">
          ワクチン接種
          <span className="text-[14px] block mt-0.5 text-orange-600 font-medium">当日、狂犬病・混合ワクチンの証明書をお持ちください（スマホの写真でもOK）。複数年有効ワクチンの方、獣医師の判断で接種が難しい方は、下記で該当の項目をお選びください。期限が少し切れている場合は、注意事項の欄に最後に接種した時期をお書きください（ご相談のうえお受けします）。</span>
        </p>

        {/* 狂犬病ワクチン */}
        <div className="space-y-1">
          <p className="text-sm font-medium text-[#3C200F]">狂犬病ワクチン</p>
          <div className="space-y-1">
            {VACCINE_STATUS_OPTIONS.map((opt) => (
              <label key={opt.value} className="flex items-center gap-3 p-2.5 rounded-lg bg-[#F8F5F0] cursor-pointer">
                <input
                  type="radio"
                  name={`rabies-${index}`}
                  checked={dog.rabies_vaccine_status === opt.value}
                  onChange={() => onUpdate({
                    ...dog,
                    rabies_vaccine_status: opt.value,
                    has_rabies_vaccine: opt.value !== "unable",
                  })}
                  className="w-4 h-4 accent-[#B87942]"
                />
                <span className="text-sm">{opt.label}</span>
              </label>
            ))}
          </div>
        </div>

        {/* 混合ワクチン */}
        <div className="space-y-1">
          <p className="text-sm font-medium text-[#3C200F]">混合ワクチン</p>
          <div className="space-y-1">
            {VACCINE_STATUS_OPTIONS.map((opt) => (
              <label key={opt.value} className="flex items-center gap-3 p-2.5 rounded-lg bg-[#F8F5F0] cursor-pointer">
                <input
                  type="radio"
                  name={`mixed-${index}`}
                  checked={dog.mixed_vaccine_status === opt.value}
                  onChange={() => onUpdate({
                    ...dog,
                    mixed_vaccine_status: opt.value,
                    has_mixed_vaccine: opt.value !== "unable",
                  })}
                  className="w-4 h-4 accent-[#B87942]"
                />
                <span className="text-sm">{opt.label}</span>
              </label>
            ))}
          </div>
        </div>

        {/* 事情により未接種の場合の理由入力 */}
        {(dog.rabies_vaccine_status === "unable" || dog.mixed_vaccine_status === "unable") && (
          <div>
            <label className="text-sm text-[#6B5B4E] block mb-1">
              未接種の事情をお聞かせください <span className="text-red-400">*</span>
            </label>
            <textarea
              value={dog.vaccine_unable_reason}
              onChange={(e) => onUpdate({ ...dog, vaccine_unable_reason: e.target.value })}
              placeholder="例: 持病（心臓病）のため獣医師の判断で接種を見合わせています"
              rows={2}
              className="w-full px-3 py-2 border border-[#E5DDD8] rounded-lg text-sm focus:outline-none focus:border-[#B87942]"
            />
          </div>
        )}
      </div>

      {/* 注意事項（アレルギー・食事・投薬） */}
      <div>
        <label className="text-sm text-[#6B5B4E] block mb-1">注意事項（アレルギー・食事・投薬など）</label>
        <p className="text-[14px] text-[#6B5B4E] mb-1">※ 特にない場合は空欄のままで大丈夫です</p>
        <textarea
          value={dog.allergies}
          onChange={(e) => onUpdate({ ...dog, allergies: e.target.value })}
          placeholder="例: 鶏肉アレルギーあり、持参フード80g×2回、朝食後に心臓の薬1錠"
          rows={3}
          className="w-full p-3 rounded-lg border border-[#E5DDD8] text-base bg-white focus:border-[#B87942] focus:outline-none resize-none"
        />
      </div>
    </div>
  );
}

export function Step2Dogs({ form, onChange, onNext, onBack }: Props) {
  const [visitType, setVisitType] = useState<"" | "first" | "returning">(
    form.customer.id ? "returning" : ""
  );
  const [lookupState, setLookupState] = useState<"idle" | "loading" | "found" | "not_found">(
    form.customer.id ? "found" : "idle"
  );
  const [phoneInput, setPhoneInput] = useState(form.customer.phone || "");
  const [lineAutoLooked, setLineAutoLooked] = useState(false);
  // リピーターの前回登録値（dog.id をキーに参考表示用に保持）。
  const [prevDogs, setPrevDogs] = useState<Record<string, PrevDog>>({});

  // LINE IDがある場合に自動で顧客検索
  useEffect(() => {
    if (!form.line_id || lineAutoLooked || form.customer.id) return;
    setLineAutoLooked(true);

    (async () => {
      setLookupState("loading");
      let customer: DbCustomer | null = null;
      let dogs: DbDog[] = [];
      try {
        const res = await fetch("/api/booking/lookup-customer", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ line_id: form.line_id }),
        });
        const result = await res.json();
        if (result.found) {
          customer = result.customer as DbCustomer;
          dogs = (result.dogs || []) as DbDog[];
        }
      } catch {
        // 照合失敗時は新規入力扱い
      }

      if (customer) {
        // 鮮度依存項目(年齢/体重/ワクチン)は空欄化し毎回入力させる。旧値は参考表示用に保持。
        const dogData: DogFormData[] = dogs.length > 0 ? dogs.map(blankFormFromDbDog) : [{ ...INITIAL_DOG }];
        const prevMap: Record<string, PrevDog> = {};
        dogs.forEach((d) => { prevMap[d.id] = prevFromDbDog(d); });
        setPrevDogs(prevMap);

        onChange({
          ...form,
          customer: {
            id: customer.id, last_name: customer.last_name, first_name: customer.first_name,
            last_name_kana: customer.last_name_kana, first_name_kana: customer.first_name_kana,
            phone: customer.phone, email: customer.email,
            postal_code: customer.postal_code || "", address: customer.address || "",
          },
          dogs: dogData,
        });
        setVisitType("returning");
        setLookupState("found");
      } else {
        setVisitType("");
        setLookupState("idle");
      }
    })();
  }, [form.line_id]);

  // リピーター検索（STEP2の最上部で実行）
  const lookupCustomer = async () => {
    if (!phoneInput || phoneInput.length < 10) return;
    setLookupState("loading");

    const normalized = phoneInput.replace(/[-\s]/g, "");

    let found = false;
    let dogs: DbDog[] = [];
    try {
      const res = await fetch("/api/booking/lookup-customer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: normalized }),
      });
      const result = await res.json();
      found = !!result.found;
      dogs = (result.dogs || []) as DbDog[];
    } catch (e) {
      console.error("Customer lookup error:", e);
      setLookupState("not_found");
      return;
    }

    if (found) {
      // 犬情報のみセット（個人情報はStep3でお客様が入力）
      // 鮮度依存項目(年齢/体重/ワクチン)は空欄化し毎回入力させる。旧値は参考表示用に保持。
      const dogData: DogFormData[] =
        dogs.length > 0 ? dogs.map(blankFormFromDbDog) : [{ ...INITIAL_DOG }];
      const prevMap: Record<string, PrevDog> = {};
      dogs.forEach((d) => { prevMap[d.id] = prevFromDbDog(d); });
      setPrevDogs(prevMap);

      // 電話番号のみ保持（Step3で名前等を入力してもらう）
      onChange({
        ...form,
        customer: { ...form.customer, phone: normalized },
        dogs: dogData,
      });
      setLookupState("found");
    } else {
      onChange({
        ...form,
        customer: { ...form.customer, phone: normalized },
      });
      setLookupState("not_found");
    }
  };

  // 検索をリセットして新規入力に切り替え
  const resetLookup = () => {
    setPhoneInput("");
    setLookupState("idle");
    onChange({ ...form, customer: { last_name: "", first_name: "", last_name_kana: "", first_name_kana: "", phone: "", email: "", postal_code: "", address: "" }, dogs: [{ ...INITIAL_DOG }] });
  };

  const updateDog = (index: number, dog: DogFormData) => {
    const dogs = [...form.dogs];
    dogs[index] = dog;
    onChange({ ...form, dogs });
  };

  const addDog = () => {
    const lastDog = form.dogs[form.dogs.length - 1];
    onChange({
      ...form,
      dogs: [...form.dogs, { ...INITIAL_DOG, breed: lastDog?.breed || "" }],
    });
  };

  const removeDog = (index: number) => {
    onChange({ ...form, dogs: form.dogs.filter((_, i) => i !== index) });
  };

  const isValid = form.dogs.every(
    (d) =>
      d.name && d.breed && d.weight && d.sex &&
      // 年齢は「生まれた年月」か、分からない場合の「年齢」のどちらかが必要（2026-09-21）
      (d.birth_unknown ? !!d.age : !!d.birth_month) &&
      // ワクチン状況は「未選択(空欄)」を不可にする（空欄送信で has_*=false=未接種に化けるのを防ぐ）。
      // 「事情により未接種」は理由を書けば従来どおり受け付ける。
      d.rabies_vaccine_status && d.mixed_vaccine_status &&
      ((d.rabies_vaccine_status !== "unable" && d.mixed_vaccine_status !== "unable") || d.vaccine_unable_reason.trim())
  );

  // 「次へ」が押せないとき、何をすれば進めるかを具体的に伝える。
  const dogHint: string | null = (() => {
    if (isValid) return null;
    if (!visitType) return "「初めて」か「2回目以降」をお選びください";
    if (visitType === "returning" && lookupState !== "found" && lookupState !== "not_found")
      return "ご登録の電話番号で検索してください";
    for (let i = 0; i < form.dogs.length; i++) {
      const d = form.dogs[i];
      const need: string[] = [];
      if (!d.name) need.push("お名前");
      if (!d.breed) need.push("犬種");
      if (!d.weight) need.push("体重");
      if (d.birth_unknown ? !d.age : !d.birth_month) need.push(d.birth_unknown ? "年齢" : "生まれた年月");
      if (!d.sex) need.push("性別");
      if (!d.rabies_vaccine_status || !d.mixed_vaccine_status) need.push("ワクチン接種状況");
      if ((d.rabies_vaccine_status === "unable" || d.mixed_vaccine_status === "unable") && !d.vaccine_unable_reason.trim())
        need.push("ワクチン未接種の理由");
      if (need.length > 0) {
        const label = form.dogs.length > 1 ? `${i + 1}頭目の` : "";
        return `${label}「${need.join("」「")}」をご入力ください`;
      }
    }
    return null;
  })();

  return (
    <div className="space-y-4">
      {/* 初めて / 2回目以降 の選択 */}
      {!visitType && (
        <div className="p-5 rounded-xl bg-white border-2 border-[#E5DDD8] space-y-4">
          <p className="text-base font-medium text-[#3C200F]">DogHubのご利用は初めてですか？</p>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setVisitType("first")}
              className="py-4 rounded-xl border-2 border-[#E5DDD8] text-[#3C200F] text-sm font-medium active:bg-[#F8F5F0] transition-all"
            >
              初めて
            </button>
            <button
              type="button"
              onClick={() => setVisitType("returning")}
              className="py-4 rounded-xl border-2 border-[#B87942] bg-[#FFF8F0] text-[#B87942] text-sm font-medium active:bg-orange-50 transition-all"
            >
              2回目以降
            </button>
          </div>
        </div>
      )}

      {/* 2回目以降: 電話番号検索 */}
      {visitType === "returning" && lookupState !== "found" && (
        <div className="p-4 rounded-xl bg-[#F8F5F0] space-y-3">
          <p className="text-sm font-medium text-[#3C200F]">ご登録の電話番号で検索</p>
          <p className="text-[14px] text-[#6B5B4E]">
            前回ご利用時の電話番号を入力してください
          </p>
          <div className="flex gap-2">
            <input
              type="tel"
              inputMode="tel"
              value={phoneInput}
              onChange={(e) => setPhoneInput(e.target.value)}
              placeholder="090-1234-5678"
              className="flex-1 p-3 rounded-lg border border-[#E5DDD8] text-base bg-white focus:border-[#B87942] focus:outline-none"
            />
            <button
              type="button"
              onClick={lookupCustomer}
              disabled={!phoneInput || phoneInput.length < 10 || lookupState === "loading"}
              className="px-5 py-3 rounded-lg bg-[#B87942] text-white text-sm font-medium active:bg-[#A06830] disabled:bg-[#E5DDD8] disabled:text-[#6B5B4E] whitespace-nowrap"
            >
              {lookupState === "loading" ? "..." : "検索"}
            </button>
          </div>
          {lookupState === "not_found" && (
            <div className="text-sm text-[#6B5B4E] bg-white p-3 rounded-lg border border-[#E5DDD8]">
              <p>お客様情報が見つかりませんでした。</p>
              <p className="text-[14px] mt-1">恐れ入りますが、以下にワンちゃんの情報をご入力ください。</p>
            </div>
          )}
          <button
            type="button"
            onClick={() => { setVisitType(""); setLookupState("idle"); setPhoneInput(""); resetLookup(); }}
            className="text-[14px] text-[#6B5B4E] underline"
          >
            戻る
          </button>
        </div>
      )}

      {/* 2回目以降: 検索成功 */}
      {visitType === "returning" && lookupState === "found" && (
        <div className="p-4 rounded-xl bg-green-50 border border-green-200 space-y-3">
          <p className="text-sm font-medium text-green-700">おかえりなさい！</p>
          {form.dogs.some((d) => d.name && d.name !== "") ? (
            <>
              <div className="flex flex-wrap gap-1.5">
                {form.dogs.filter((d) => d.name).map((d, i) => (
                  <span key={i} className="bg-white text-green-700 px-2 py-0.5 rounded text-[13px] font-medium">
                    {d.name}（{d.breed}）
                  </span>
                ))}
              </div>
              <p className="text-[14px] text-green-600">
                体重・年齢をご確認のうえ必要があれば修正してください。
              </p>
            </>
          ) : (
            <p className="text-[14px] text-green-600">
              ワンちゃん情報を下記にご入力ください。
            </p>
          )}
          <button
            type="button"
            onClick={() => { setVisitType(""); setLookupState("idle"); setPhoneInput(""); resetLookup(); }}
            className="text-[14px] text-green-600 underline"
          >
            別のお客様として入力する
          </button>
        </div>
      )}

      {/* 初めて: メッセージ */}
      {visitType === "first" && (
        <div className="p-4 rounded-xl bg-[#F8F5F0] space-y-2">
          <p className="text-sm font-medium text-[#3C200F]">ようこそDogHubへ！</p>
          <p className="text-[14px] text-[#6B5B4E]">ワンちゃんの情報を入力してください。</p>
          <button
            type="button"
            onClick={() => setVisitType("")}
            className="text-[14px] text-[#6B5B4E] underline"
          >
            戻る
          </button>
        </div>
      )}

      {/* 犬フォーム（初めて or 2回目以降で検索完了/not_found の場合のみ表示） */}
      {(visitType === "first" || (visitType === "returning" && (lookupState === "found" || lookupState === "not_found"))) && form.dogs.map((dog, i) => (
        <DogForm
          key={i}
          dog={dog}
          index={i}
          onUpdate={(d) => updateDog(i, d)}
          onRemove={() => removeDog(i)}
          canRemove={form.dogs.length > 1}
          prevDog={dog.id ? prevDogs[dog.id] : undefined}
        />
      ))}

      {/* もう1頭追加 */}
      {(visitType === "first" || (visitType === "returning" && (lookupState === "found" || lookupState === "not_found"))) && (
        <button
          type="button"
          onClick={addDog}
          className="w-full py-3 rounded-xl border-2 border-dashed border-[#E5DDD8] text-[#6B5B4E] text-sm font-medium active:bg-[#F8F5F0] transition-all"
        >
          + もう1頭追加
        </button>
      )}

      {/* 「次へ」が押せない理由の案内 */}
      {dogHint && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
          <p className="text-sm text-amber-800">{dogHint}</p>
        </div>
      )}

      {/* ナビゲーション */}
      <div className="flex gap-3">
        <button
          type="button"
          onClick={onBack}
          className="flex-1 py-4 rounded-xl border-2 border-[#E5DDD8] text-[#3C200F] text-base font-medium active:bg-[#F8F5F0]"
        >
          戻る
        </button>
        <button
          type="button"
          disabled={!isValid}
          onClick={onNext}
          className={`flex-[2] py-4 rounded-xl text-base font-medium transition-all ${
            isValid
              ? "bg-[#B87942] text-white active:bg-[#A06830]"
              : "bg-[#E5DDD8] text-[#6B5B4E] cursor-not-allowed"
          }`}
        >
          次へ：お客様情報
        </button>
      </div>
    </div>
  );
}
