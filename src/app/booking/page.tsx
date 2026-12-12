"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import liff from "@line/liff";
import type { BookingStep, BookingFormData, Plan } from "@/types/booking";
import { INITIAL_FORM, PLANS, bookingAddonParam } from "@/types/booking";
import { StepIndicator } from "@/components/booking/step-indicator";
import { Step1Plan } from "@/components/booking/step1-plan";
import { Step2Dogs } from "@/components/booking/step2-dogs";
import { Step3Customer } from "@/components/booking/step3-customer";
import { Step4Confirm } from "@/components/booking/step4-confirm";
import { LineAddFriendBanner } from "@/components/line-cta";
import { LineLinkForm } from "@/components/line-link-form";
import { calculateBookingTotal } from "@/lib/pricing";
import { isLateBooking } from "@/lib/booking-rules";
import { getPartner, PARTNER_STORAGE_KEY } from "@/lib/partners";
import { readAttribution } from "@/lib/attribution";

const LIFF_ID = process.env.NEXT_PUBLIC_LIFF_ID || "";

/**
 * 料金ページの「◯◯プランを予約する」から渡されるプラン（?plan=4h|8h|stay）。
 * Webで選べるプランだけを受け付ける＝スポット（電話・現地枠・意図的にWeb不可）や不正値は無視して、
 * いつもどおりプラン未選択の画面を出す。URLにはプラン名以外を載せない。
 */
const WEB_PLAN_IDS: Plan[] = PLANS.filter((p) => p.id !== "spot").map((p) => p.id);
function parsePlanParam(value: string | null): Plan | null {
  return value && (WEB_PLAN_IDS as string[]).includes(value) ? (value as Plan) : null;
}

function pushEvent(event: string, params?: Record<string, unknown>) {
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event, ...params });
}

export default function BookingPage() {
  const [step, setStep] = useState<BookingStep>(1);
  const [form, setForm] = useState<BookingFormData>({ ...INITIAL_FORM });
  const [result, setResult] = useState<"success" | "success_no_email" | "error" | null>(null);
  const [isLiff, setIsLiff] = useState(false);
  const [editingFromConfirm, setEditingFromConfirm] = useState(false);
  // ?mode=link のときは予約フォームではなく「お客様情報のご登録」を出す。
  // LIFF のエンドポイントURLが /booking のため、専用LIFFを増やさずここで出し分けている
  // （将来 LIFF を分けるのが本来の形。marketing/reports/line_linking_implementation_plan_2026-07-21.md §3）
  const [linkMode, setLinkMode] = useState(false);
  // メールの「1タップ連携」リンクに乗ってくる署名付きトークン（?t=...）。
  // あればお電話番号の入力なしで顧客を特定できる。
  const [linkToken, setLinkToken] = useState<string | undefined>(undefined);
  // LIFFで開けても「友だち」とは限らない。友だちでないと push が送れず、
  // 連携だけ済んで通知が届かない状態になるため、連携完了画面で友だち追加を促す。
  // null = 未判定（判定できないときは促さない＝余計な案内を出さない）
  const [isLineFriend, setIsLineFriend] = useState<boolean | null>(null);
  // ?plan= でプランを受け取って開いたか（ステップ①でプラン一覧を畳む・計測の prefilled に使う）
  const [planPrefilled, setPlanPrefilled] = useState(false);

  // LIFF初期化 + LINE ID取得
  useEffect(() => {
    let isLinkMode = false;
    let prefilledPlan: Plan | null = null;
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const mode = params.get("mode");
      if (mode === "link") {
        isLinkMode = true;
        setLinkMode(true);
        const t = params.get("t");
        if (t) setLinkToken(t);
      }
      // 提携先専用ページ（/partner/<slug>）から来たときは、行き先ときっかけを先に埋める。
      // どちらもお客様が後から変えられる（強制はしない）。
      // ?partner= が無くても、同じタブで専用ページを見ていれば sessionStorage から拾う。
      let storedPartner: string | null = null;
      try {
        storedPartner = sessionStorage.getItem(PARTNER_STORAGE_KEY);
      } catch {
        /* sessionStorage 利用不可時は ?partner= だけで判定 */
      }
      // 料金ページからのプラン引き継ぎ。INITIAL_FORM は日付・時間・延長が空なので、
      // ステップ①でプランを押したときと同じ状態（プランだけ選ばれている）になる。
      prefilledPlan = isLinkMode ? null : parsePlanParam(params.get("plan"));
      if (prefilledPlan) {
        const plan = prefilledPlan;
        setForm((prev) => (prev.plan ? prev : { ...prev, plan }));
        setPlanPrefilled(true);
      }
      const partner = getPartner(params.get("partner") ?? storedPartner);
      if (partner) {
        setForm((prev) => ({
          ...prev,
          destination: prev.destination || partner.destination,
          referral_source: prev.referral_source || partner.referralSource,
        }));
      } else {
        // 宿の記事（検索で来た方）からは ?dest=<slug> で行き先だけ埋める。
        // きっかけは埋めない＝先方サイト経由（?partner=）の件数と混ざらないようにする。
        const dest = getPartner(params.get("dest"));
        if (dest) {
          setForm((prev) => ({ ...prev, destination: prev.destination || dest.destination }));
        }
      }
    }

    // 紐付け画面は「予約の開始」ではないので begin_booking を発火させない（CV計測を汚さない）
    // plan_prefilled: 料金ページからプランを持って来たか（ステップ①の通過率を分けて見るため）
    if (!isLinkMode) pushEvent("begin_booking", { plan_prefilled: !!prefilledPlan });

    if (!LIFF_ID) return;

    liff.init({ liffId: LIFF_ID }).then(() => {
      if (liff.isInClient() || liff.isLoggedIn()) {
        setIsLiff(true);
        liff.getFriendship()
          .then((f) => setIsLineFriend(!!f.friendFlag))
          .catch(() => setIsLineFriend(null));
        liff.getProfile().then((profile) => {
          setForm((prev) => ({
            ...prev,
            line_id: profile.userId,
            source: "line" as const,
          }));
        }).catch((e) => {
          console.error("LIFF getProfile error:", e);
          // プロフィール取得に失敗してもLINE内であることは認識
          setIsLiff(true);
        });
      }
    }).catch((e) => {
      console.error("LIFF init error:", e);
    });
  }, []);

  // ステップ移動はすべてこの関数を通す。以前は「次へ」だけが booking_step を発火し、
  // 確認画面の「修正する」/「確認画面に戻る」経由の移動が GA4 から丸ごと抜けていた（総点検 #25）。
  // dataLayer に積む形は従来どおり { event: "booking_step", booking_step: 2|3|4 }。
  // ステップ1は従来も発火していないため、値の範囲（2,3,4）は変えない。
  const goToStep = (next: BookingStep) => {
    if (next >= 2) pushEvent("booking_step", { booking_step: next });
    setStep(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const goNext = () => goToStep(Math.min(step + 1, 4) as BookingStep);

  const goBack = () => goToStep(Math.max(step - 1, 1) as BookingStep);

  /** 確認画面の「修正する」で各ステップへ移動する */
  const goEditFromConfirm = (target: number) => {
    setEditingFromConfirm(true);
    goToStep(target as BookingStep);
  };

  /** 修正後に確認画面（ステップ4）へ戻る */
  const backToConfirm = () => {
    setEditingFromConfirm(false);
    goToStep(4);
  };

  const [errorDetail, setErrorDetail] = useState("");

  const handleSubmit = async () => {
    pushEvent("booking_submit", { plan: form.plan, dog_count: form.dogs.length });
    setErrorDetail("");
    try {
      // 必ず「今表示しているデプロイ自身の」APIへ送る。
      // 以前は hostname が dog-hub.shop でないとき本番URLへ投げていたため、
      // プレビュー環境や localhost での試し送信が本番の予約として登録され得た（総点検 #26）。
      // 本番環境では従来どおり同一オリジンの /api/booking を叩くため挙動は変わらない。
      const res = await fetch("/api/booking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // 流入元（広告の目印）を一緒に送る＝広告からの予約数を数える（2026-12-12）
        body: JSON.stringify({ ...form, attribution: readAttribution() }),
      });
      if (res.ok) {
        const data = await res.json();
        // 二重送信で既存予約が返ったとき(already_booked)は予約成立済み＝完了画面は出すが、
        // booking_complete(コンバージョン)は再発火しない（CVの二重計上を防ぐ）。
        if (!data.already_booked) {
          pushEvent("booking_complete", {
            plan: form.plan,
            dog_count: form.dogs.length,
            date: form.date,
            value: calculateBookingTotal(form),
            currency: "JPY",
            // 行き先カテゴリ（GA4「広告ソース×行き先」分析用）。サーバーが destination_master 辞書を
            // 引いて返す（空=「なし」/辞書外=「未分類」）。レスポンス欠落時は安全側で「なし」。
            destination_category: data.destination_category ?? "なし",
            // 宿泊に付けた半日・1日（none / ci_4h / ci_8h / co_4h / co_8h。前後両方は "ci_8h,co_4h"）。
            // 2026-11-22 第2段で追加。GTM 側でパラメータとして拾うまでは GA4 には届かない（既存タグは壊さない）
            addon: bookingAddonParam(form),
          });
        }
        setResult(data.email_failed ? "success_no_email" : "success");
      } else {
        const errData = await res.json().catch(() => ({}));
        pushEvent("booking_error", { error_type: "api_error" });
        setErrorDetail(errData.error || `エラー（${res.status}）`);
        setResult("error");
      }
    } catch (e) {
      pushEvent("booking_error", { error_type: "network_error" });
      setErrorDetail((e as Error).message || "通信エラー");
      setResult("error");
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // 「お客様情報のご登録」画面（LINEのあいさつメッセージ／メニューから ?mode=link で来る）
  if (linkMode) {
    return (
      <div className="min-h-dvh bg-[#F8F5F0]">
        <LineLinkForm
          lineId={form.line_id ?? ""}
          isLiff={isLiff}
          token={linkToken}
          isFriend={isLineFriend}
        />
      </div>
    );
  }

  // 送信完了画面
  if (result === "success" || result === "success_no_email") {
    const hasHeavyDog = form.dogs.some((d) => parseFloat(d.weight) >= 15);
    // 仮予約(前日17時以降の翌日予約)の判定は lib/booking-rules.ts の1箇所に集約し、
    // step1・確認画面・サーバー(api/booking)と必ず同じ結果になるようにする（総点検 #27）。
    const isLate = isLateBooking(form.date);
    const isPending = hasHeavyDog || isLate;
    return (
      <div className="min-h-dvh bg-[#F8F5F0] flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl p-8 max-w-md w-full text-center space-y-4">
          <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto ${isPending ? "bg-amber-100" : "bg-green-100"}`}>
            <svg className={`w-8 h-8 ${isPending ? "text-amber-600" : "text-green-600"}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h1 className="text-xl font-medium">
            {isPending ? "仮予約を受け付けました" : "ご予約ありがとうございます"}
          </h1>
          <p className="text-sm text-[#6B5B4E] leading-relaxed">
            {isLate
              ? "前日17時以降のため、仮予約としてお受けしました。翌朝9時までにスタッフが確認のうえ、メールにて確定のご連絡をいたします。"
              : hasHeavyDog
                ? "スタッフが確認後、メールにてご連絡いたします。しばらくお待ちください。"
                : "確認メールをお送りしました。当日お気をつけてお越しください。"}
          </p>
          {result === "success_no_email" && (
            <p className="text-sm text-orange-600 bg-orange-50 p-3 rounded-lg leading-relaxed">
              予約は完了しましたが、確認メールの送信がうまくいきませんでした。スタッフから折り返しご連絡いたしますので、しばらくお待ちください。
            </p>
          )}
          <div className="text-sm text-[#6B5B4E] text-left space-y-1">
            <p>ワクチン証明書（狂犬病・混合）を当日ご持参ください。</p>
            <p>住所: 箱根町仙石原928-15</p>
            <p>TEL: <a href="tel:0460800290" data-phone-location="booking_complete" className="text-[#B87942]">0460-80-0290</a></p>
          </div>
          <div className="text-sm text-[#6B5B4E] text-left bg-[#F8F5F0] p-3 rounded-lg leading-relaxed">
            <p>翌日も預けたい場合や、宿泊＋日中預かりなど複数日のご利用は「続けて予約する」から追加できます。お客さま・ワンちゃんの情報は入力不要です。</p>
          </div>
          <div className="flex flex-col gap-3 mt-4">
            <button
              onClick={() => {
                setResult(null);
                setStep(1);
                setPlanPrefilled(false);
                // 顧客情報・犬情報は保持し、予約内容のみリセット。
                // LINE連携(line_id/source)も引き継ぐ（INITIAL_FORMには無いため明示しないと
                // 2件目以降がweb扱いになりLINE確定通知が飛ばなくなる）。
                setForm((prev) => ({
                  ...INITIAL_FORM,
                  customer: prev.customer,
                  dogs: prev.dogs,
                  line_id: prev.line_id,
                  source: prev.source,
                }));
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className="w-full px-8 py-3 bg-[#B87942] text-white rounded-xl text-sm font-medium"
            >
              続けて予約する（翌日の預かり追加など）
            </button>
            <Link
              href="/"
              className="w-full px-8 py-3 border border-[#E5DDD8] text-[#6B5B4E] rounded-xl text-sm font-medium text-center"
            >
              ホームページへ戻る
            </Link>
            {!isLiff && <LineAddFriendBanner />}
          </div>
        </div>
      </div>
    );
  }

  // エラー画面
  if (result === "error") {
    return (
      <div className="min-h-dvh bg-[#F8F5F0] flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl p-8 max-w-md w-full text-center space-y-4">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto">
            <svg className="w-8 h-8 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </div>
          <h1 className="text-xl font-medium">送信に失敗しました</h1>
          <p className="text-sm text-[#6B5B4E] leading-relaxed">
            {errorDetail || "通信エラーが発生しました。"}もう一度お試しいただくか、お電話にてご予約ください。
          </p>
          <p className="text-sm font-medium">TEL: <a href="tel:0460800290" data-phone-location="booking_error" className="text-[#B87942]">0460-80-0290</a></p>
          <button
            onClick={() => setResult(null)}
            className="inline-block mt-4 px-8 py-3 bg-[#B87942] text-white rounded-xl text-sm font-medium"
          >
            戻って再試行
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-[#F8F5F0]">
      {/* ヘッダー */}
      <header className="bg-white border-b border-[#E5DDD8] sticky top-0 z-10">
        <div className="max-w-lg md:max-w-2xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link href="/" className="text-sm text-[#6B5B4E]">
            ← トップへ
          </Link>
          <h1 className="font-medium text-[15px]">ご予約</h1>
          {isLiff && (
            <span className="text-[12px] bg-green-100 text-green-700 px-2 py-0.5 rounded-full">LINE連携中</span>
          )}
          {!isLiff && <div className="w-16" />}
        </div>
      </header>

      {/* GW告知（期間限定） */}
      {(() => {
        const now = new Date();
        if (now >= new Date("2026-04-06") && now < new Date("2026-05-12")) {
          return (
            <div className="max-w-lg md:max-w-2xl mx-auto px-4 pt-3">
              <div style={{ background: "#F0FDF4", borderLeft: "3px solid #15803d", padding: "12px 16px", borderRadius: "8px", fontSize: "13px", color: "#15803d" }}>
                GW期間（4/30〜5/10）はペットホテルを休まず営業しています。ご予約はお早めに。5/11（月）・5/12（火）は臨時休業です。
              </div>
            </div>
          );
        }
        return null;
      })()}

      {/* 当日予約の案内 */}
      <div className="max-w-lg md:max-w-2xl mx-auto px-4 pt-3">
        <div className="bg-white border border-[#E5DDD8] rounded-xl px-4 py-3 flex items-start gap-3">
          <span className="text-lg leading-none mt-0.5">📞</span>
          <div>
            <p className="text-[14px] text-[#3C200F] font-medium">当日のご予約・お問い合わせはお電話で</p>
            <a href="tel:0460800290" data-phone-location="booking_form" className="text-[14px] text-[#B87942] font-medium">0460-80-0290</a>
            <p className="text-[13px] text-[#6B5B4E] mt-0.5">Web予約は前日まで（17時以降は仮予約）</p>
          </div>
        </div>
      </div>

      {/* ステップインジケーター */}
      <div className="max-w-lg md:max-w-2xl mx-auto px-4">
        <StepIndicator current={step} />
      </div>

      {/* フォーム */}
      <main className="max-w-lg md:max-w-2xl mx-auto px-4 pb-8">
        {step === 1 && (<>
          <Step1Plan
            form={form}
            onChange={setForm}
            onNext={() => { if (editingFromConfirm) { backToConfirm(); } else { goNext(); } }}
            prefilledPlan={planPrefilled}
            autoAdvance={!editingFromConfirm}
          />
          {editingFromConfirm && (
            <button type="button" onClick={backToConfirm}
              className="w-full py-3 mt-3 rounded-xl border-2 border-[#B87942] text-[#B87942] text-sm font-medium">
              確認画面に戻る
            </button>
          )}
        </>)}
        {step === 2 && (<>
          <Step2Dogs form={form} onChange={setForm} onNext={() => { if (editingFromConfirm) { backToConfirm(); } else { goNext(); } }} onBack={goBack} />
          {editingFromConfirm && (
            <button type="button" onClick={backToConfirm}
              className="w-full py-3 mt-3 rounded-xl border-2 border-[#B87942] text-[#B87942] text-sm font-medium">
              確認画面に戻る
            </button>
          )}
        </>)}
        {step === 3 && (<>
          <Step3Customer form={form} onChange={setForm} onNext={() => { if (editingFromConfirm) { backToConfirm(); } else { goNext(); } }} onBack={goBack} />
          {editingFromConfirm && (
            <button type="button" onClick={backToConfirm}
              className="w-full py-3 mt-3 rounded-xl border-2 border-[#B87942] text-[#B87942] text-sm font-medium">
              確認画面に戻る
            </button>
          )}
        </>)}
        {step === 4 && (
          <Step4Confirm form={form} onChange={setForm} onSubmit={handleSubmit} onBack={goBack} onGoToStep={goEditFromConfirm} />
        )}
      </main>
    </div>
  );
}
