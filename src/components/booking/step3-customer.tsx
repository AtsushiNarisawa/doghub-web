"use client";

import { useEffect, useRef, useState } from "react";
import type { BookingFormData } from "@/types/booking";
import {
  REFERRAL_SOURCES,
  REFERRAL_OTHER,
  DAY_DESTINATIONS,
  DAY_DESTINATIONS_4H,
  STAY_DESTINATIONS,
  DESTINATION_SUGGESTIONS,
} from "@/types/booking";

interface Props {
  form: BookingFormData;
  onChange: (form: BookingFormData) => void;
  onNext: () => void;
  onBack: () => void;
}

// サーバー側検証（api/booking/route.ts）と同一条件。正規化も揃えることで、
// ハイフン入りや全角入力など「サーバーは通すがクライアントで弾く」過剰ブロックを防ぐ。
function isValidPhone(raw: string): boolean {
  const normalized = (raw || "")
    .replace(/[０-９]/g, (s) => String.fromCharCode(s.charCodeAt(0) - 0xfee0))
    .replace(/[-\s‐ー－]/g, "")
    .replace(/^\+81/, "0");
  return /^0\d{9,10}$/.test(normalized);
}

function isValidEmail(raw: string): boolean {
  const normalized = (raw || "")
    .replace(/＠/g, "@")
    .replace(/．/g, ".")
    .replace(/[Ａ-Ｚａ-ｚ０-９]/g, (s) => String.fromCharCode(s.charCodeAt(0) - 0xfee0))
    .trim()
    .toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized);
}

export function Step3Customer({ form, onChange, onNext, onBack }: Props) {
  // リピーター判定：犬情報がDBから読み込まれている（idがある）場合
  const isReturning = form.dogs.some((d) => !!d.id);

  // 「その他」は自由記入を「その他：…」の形で referral_source に入れる（DB列は増やさない）
  const isReferralOther = form.referral_source.startsWith(REFERRAL_OTHER);
  const referralOtherText = isReferralOther
    ? form.referral_source.slice(REFERRAL_OTHER.length).replace(/^：/, "")
    : "";

  // 住所を自動入力部分と手入力部分に分離して管理
  const [autoAddress, setAutoAddress] = useState(() => {
    // 既存の住所がある場合、都道府県〜町名部分を推定
    return "";
  });
  const [detailAddress, setDetailAddress] = useState(() => {
    // 既存の住所から番地以降を取得
    return form.customer.address || "";
  });

  const [zipError, setZipError] = useState("");

  // 常に「今この瞬間の」入力内容を参照するための箱。
  // 郵便番号の検索は入力から少し待ってから走るため、関数を作った時点の古い内容を
  // そのまま書き戻すと、待っている間に入力された文字が消えてしまう。
  const latestRef = useRef({ form, detailAddress });
  useEffect(() => {
    latestRef.current = { form, detailAddress };
  });

  // 郵便番号の自動検索まわり。以前は入力のたびに検索を投げていたため、
  // 7桁そろった状態で1文字直すたびに外部APIを叩き、さらに古い応答が後から届いて
  // 新しい住所を上書きし得た（総点検 #30）。入力が落ち着いてから1回だけ、
  // かつ最後に始めた検索の結果しか採用しない。
  const zipTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const zipSeqRef = useRef(0);
  const lastLookedUpRef = useRef("");
  useEffect(() => () => {
    if (zipTimerRef.current) clearTimeout(zipTimerRef.current);
  }, []);

  const ZIP_DEBOUNCE_MS = 400;

  /** 入力が止まってから郵便番号検索を1回だけ走らせる */
  const scheduleFetchAddress = (postalCode: string) => {
    if (zipTimerRef.current) clearTimeout(zipTimerRef.current);
    const code = postalCode.replace(/-/g, "");
    if (code.length !== 7) return;
    if (code === lastLookedUpRef.current) return; // 同じ番号は引き直さない
    zipTimerRef.current = setTimeout(() => {
      void fetchAddress(postalCode);
    }, ZIP_DEBOUNCE_MS);
  };

  // 郵便番号から住所自動入力
  const fetchAddress = async (postalCode: string) => {
    const code = postalCode.replace(/-/g, "");
    if (code.length !== 7) return;
    const seq = ++zipSeqRef.current;
    setZipError("");
    try {
      const res = await fetch(`https://zipcloud.ibsnet.co.jp/api/search?zipcode=${code}`);
      if (seq !== zipSeqRef.current) return; // 後から始めた検索がある＝この結果は捨てる
      if (!res.ok) {
        setZipError("住所の自動入力ができませんでした。手動で入力してください。");
        return;
      }
      const json = await res.json();
      if (seq !== zipSeqRef.current) return;
      if (json.results?.[0]) {
        const { form: latestForm, detailAddress: latestDetail } = latestRef.current;
        // 待っている間に郵便番号が書き換わっていたら、その住所は当てない
        if (latestForm.customer.postal_code.replace(/-/g, "") !== code) return;
        lastLookedUpRef.current = code;
        const r = json.results[0];
        const base = `${r.address1}${r.address2}${r.address3}`;
        setAutoAddress(base);
        // 手入力部分が空、または前の自動入力部分だけだった場合はクリア
        if (!latestDetail || latestDetail === latestForm.customer.address) {
          setDetailAddress("");
        }
        onChange({
          ...latestForm,
          customer: { ...latestForm.customer, address: base },
        });
      } else {
        setZipError("該当する住所が見つかりませんでした。手動で入力してください。");
      }
    } catch {
      if (seq !== zipSeqRef.current) return;
      setZipError("住所の自動入力ができませんでした。手動で入力してください。");
    }
  };

  // 番地・建物名の変更時に結合してaddressを更新
  const handleDetailChange = (val: string) => {
    setDetailAddress(val);
    const combined = autoAddress ? `${autoAddress}${val}` : val;
    onChange({
      ...form,
      customer: { ...form.customer, address: combined },
    });
  };

  const c = form.customer;

  const isLineBooking = !!form.line_id;

  // 電話は必須かつ形式必須。メールはLINE予約のみ任意（入力時は形式必須）、それ以外は必須。
  const phoneOk = isValidPhone(c.phone);
  const emailOk = isLineBooking ? !c.email || isValidEmail(c.email) : isValidEmail(c.email);

  const isValid =
    c.last_name && c.first_name &&
    c.last_name_kana && c.first_name_kana &&
    phoneOk && emailOk &&
    (isReturning || form.referral_source);

  // 「次へ」が押せないとき、何をすれば進めるかを具体的に伝える。
  // 形式エラー（電話・メール）は各入力欄の直下にも表示済み。
  const customerHint: string | null = (() => {
    if (isValid) return null;
    const need: string[] = [];
    if (!c.last_name || !c.first_name) need.push("お名前");
    if (!c.last_name_kana || !c.first_name_kana) need.push("ふりがな");
    if (!phoneOk) need.push("電話番号");
    if (!emailOk) need.push("メールアドレス");
    if (!isReturning && !form.referral_source) need.push("ご利用のきっかけ");
    if (need.length > 0) return `あと「${need.join("」「")}」をご入力ください`;
    return null;
  })();

  return (
    <div className="space-y-6">
      {/* 入力フォーム */}
      <div className="space-y-4">
          {isReturning && (
            <p className="text-[14px] text-[#3C200F] bg-[#F8F5F0] rounded-lg p-3">
              いつもありがとうございます。お客様情報を守るため、お名前・メールアドレスなどはお手数ですがもう一度ご入力ください。
            </p>
          )}

          {/* 氏名 */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-sm text-[#6B5B4E] block mb-1">
                姓 <span className="text-red-400">*</span>
              </label>
              <input
                type="text"
                value={c.last_name}
                onChange={(e) =>
                  onChange({ ...form, customer: { ...c, last_name: e.target.value } })
                }
                placeholder="山田"
                className="w-full p-3 rounded-lg border border-[#E5DDD8] text-base bg-white focus:border-[#B87942] focus:outline-none"
              />
            </div>
            <div>
              <label className="text-sm text-[#6B5B4E] block mb-1">
                名 <span className="text-red-400">*</span>
              </label>
              <input
                type="text"
                value={c.first_name}
                onChange={(e) =>
                  onChange({ ...form, customer: { ...c, first_name: e.target.value } })
                }
                placeholder="花子"
                className="w-full p-3 rounded-lg border border-[#E5DDD8] text-base bg-white focus:border-[#B87942] focus:outline-none"
              />
            </div>
          </div>

          {/* ふりがな */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-sm text-[#6B5B4E] block mb-1">
                せい <span className="text-red-400">*</span>
              </label>
              <input
                type="text"
                value={c.last_name_kana}
                onChange={(e) =>
                  onChange({ ...form, customer: { ...c, last_name_kana: e.target.value } })
                }
                placeholder="やまだ"
                className="w-full p-3 rounded-lg border border-[#E5DDD8] text-base bg-white focus:border-[#B87942] focus:outline-none"
              />
            </div>
            <div>
              <label className="text-sm text-[#6B5B4E] block mb-1">
                めい <span className="text-red-400">*</span>
              </label>
              <input
                type="text"
                value={c.first_name_kana}
                onChange={(e) =>
                  onChange({ ...form, customer: { ...c, first_name_kana: e.target.value } })
                }
                placeholder="はなこ"
                className="w-full p-3 rounded-lg border border-[#E5DDD8] text-base bg-white focus:border-[#B87942] focus:outline-none"
              />
            </div>
          </div>

          {/* 電話番号 */}
          <div>
            <label className="text-sm text-[#6B5B4E] block mb-1">
              電話番号 <span className="text-red-400">*</span>
            </label>
            <input
              type="tel"
              inputMode="tel"
              value={c.phone}
              onChange={(e) =>
                onChange({ ...form, customer: { ...c, phone: e.target.value } })
              }
              placeholder="09012345678"
              className="w-full p-3 rounded-lg border border-[#E5DDD8] text-base bg-white focus:border-[#B87942] focus:outline-none"
            />
            {c.phone && !phoneOk && (
              <p className="text-orange-500 text-[13px] mt-1">電話番号は10〜11桁の数字でご入力ください（ハイフンは入れても大丈夫です）</p>
            )}
          </div>

          {/* メール */}
          <div>
            <label className="text-sm text-[#6B5B4E] block mb-1">
              メールアドレス {isLineBooking ? <span className="text-[#6B5B4E]">（任意）</span> : <span className="text-red-400">*</span>}
            </label>
            <input
              type="email"
              inputMode="email"
              value={c.email}
              onChange={(e) =>
                onChange({ ...form, customer: { ...c, email: e.target.value } })
              }
              placeholder="hanako@example.com"
              className="w-full p-3 rounded-lg border border-[#E5DDD8] text-base bg-white focus:border-[#B87942] focus:outline-none"
            />
            {c.email && !isValidEmail(c.email) && (
              <p className="text-orange-500 text-[13px] mt-1">メールアドレスの形式をご確認ください</p>
            )}
          </div>

          {/* 郵便番号 */}
          <div>
            <label className="text-sm text-[#6B5B4E] block mb-1">郵便番号</label>
            <input
              type="text"
              inputMode="numeric"
              value={c.postal_code}
              onChange={(e) => {
                const val = e.target.value;
                onChange({ ...form, customer: { ...c, postal_code: val } });
                scheduleFetchAddress(val);
              }}
              placeholder="250-0631"
              className="w-full p-3 rounded-lg border border-[#E5DDD8] text-base bg-white focus:border-[#B87942] focus:outline-none"
            />
            {zipError && <p className="text-orange-500 text-[13px] mt-1">{zipError}</p>}
          </div>

          {/* 住所（自動入力部分） */}
          {autoAddress && (
            <div>
              <label className="text-sm text-[#6B5B4E] block mb-1">都道府県・市区町村</label>
              <div className="w-full p-3 rounded-lg border border-[#E5DDD8] text-base bg-[#F8F5F0] text-[#666]">
                {autoAddress}
              </div>
            </div>
          )}

          {/* 住所（手入力部分：番地・建物名） */}
          <div>
            <label className="text-sm text-[#6B5B4E] block mb-1">
              {autoAddress ? "番地・建物名" : "住所"}
            </label>
            <input
              type="text"
              value={detailAddress}
              onChange={(e) => handleDetailChange(e.target.value)}
              placeholder={autoAddress ? "928-15 ○○マンション102号" : "自動入力されます"}
              className="w-full p-3 rounded-lg border border-[#E5DDD8] text-base bg-white focus:border-[#B87942] focus:outline-none"
            />
            {autoAddress && !detailAddress && (
              <p className="text-[14px] text-orange-500 mt-1">
                番地・建物名をご入力ください
              </p>
            )}
          </div>
      </div>

      {/* きっかけ（初回のみ） */}
      {!isReturning && (
        <div>
          <label className="text-sm text-[#6B5B4E] block mb-2">ご利用のきっかけ <span className="text-red-400">*</span></label>
          <div className="grid grid-cols-2 gap-2">
            {REFERRAL_SOURCES.map((src) => (
              <button
                key={src}
                type="button"
                onClick={() =>
                  onChange({
                    ...form,
                    referral_source: src === REFERRAL_OTHER && isReferralOther ? form.referral_source : src,
                  })
                }
                className={`py-2.5 px-3 rounded-lg text-[14px] transition-all text-left ${
                  (src === REFERRAL_OTHER ? isReferralOther : form.referral_source === src)
                    ? "bg-[#B87942] text-white border border-[#B87942]"
                    : "bg-white text-[#3C200F] border border-[#D9CFC6] active:bg-[#E5DDD8]"
                }`}
              >
                {src}
              </button>
            ))}
          </div>
          {isReferralOther && (
            <input
              type="text"
              value={referralOtherText}
              maxLength={100}
              onChange={(e) => {
                const t = e.target.value.replace(/^\s+/, "");
                onChange({ ...form, referral_source: t ? `${REFERRAL_OTHER}：${t}` : REFERRAL_OTHER });
              }}
              placeholder="よろしければ、どちらでお知りになったか教えてください（任意）"
              className="mt-2 w-full p-3 rounded-lg border border-[#E5DDD8] text-base bg-white focus:border-[#B87942] focus:outline-none"
            />
          )}
        </div>
      )}

      {/* 行き先（毎回・任意） */}
      <div>
        <label className="text-sm text-[#6B5B4E] block mb-2">
          お預かり中の行き先 <span className="text-[#6B5B4E]">（任意）</span>
        </label>
        <p className="text-[14px] text-[#6B5B4E] mb-3">
          未定でもOK。当日の変更もOKです
        </p>
        {(() => {
          const quickButtons =
            form.plan === "stay" ? STAY_DESTINATIONS.filter(d => d !== "未定" && d !== "その他（自由記入）") :
            form.plan === "4h" ? DAY_DESTINATIONS_4H.filter(d => d !== "その他") :
            DAY_DESTINATIONS.filter(d => d !== "その他");

          const allSuggestions = [
            ...DESTINATION_SUGGESTIONS,
            ...(form.plan === "stay" ? STAY_DESTINATIONS.filter(d => d !== "未定" && d !== "その他（自由記入）") : []),
          ];

          return (
            <>
              <input
                type="text"
                list="destination-suggestions"
                value={form.destination}
                onChange={(e) => onChange({ ...form, destination: e.target.value })}
                placeholder="施設名を入力（候補が表示されます）"
                className="w-full p-3 rounded-lg border border-[#E5DDD8] text-base bg-white focus:border-[#B87942] focus:outline-none"
              />
              <datalist id="destination-suggestions">
                {allSuggestions.map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
              <div className="flex flex-wrap gap-2 mt-3">
                {quickButtons.map((dest) => (
                  <button
                    key={dest}
                    type="button"
                    onClick={() => onChange({ ...form, destination: dest })}
                    className={`px-3 py-1.5 rounded-full text-[14px] border transition-all ${
                      form.destination === dest
                        ? "bg-[#B87942] text-white border-[#B87942]"
                        : "bg-white text-[#3C200F] border-[#E5DDD8] active:border-[#B87942]"
                    }`}
                  >
                    {dest}
                  </button>
                ))}
              </div>
            </>
          );
        })()}
      </div>

      {/* 「次へ」が押せない理由の案内 */}
      {customerHint && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
          <p className="text-sm text-amber-800">{customerHint}</p>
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
          次へ：確認
        </button>
      </div>
    </div>
  );
}
