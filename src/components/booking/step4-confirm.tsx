"use client";

import { useState } from "react";
import type { BookingFormData } from "@/types/booking";
import {
  PLANS,
  EXTRA_HOUR_FEE,
  WALK_OPTION_FEE,
  vaccineStatusLabel,
  findCheckoutAddon,
  findCheckinAddon,
  formatAddonTime,
} from "@/types/booking";
import { isLateBooking } from "@/lib/booking-rules";
import { calculateBookingBreakdown } from "@/lib/pricing";
import { currentAgeLabel } from "@/lib/dog-age";

interface Props {
  form: BookingFormData;
  onChange: (form: BookingFormData) => void;
  onSubmit: () => Promise<void>;
  onBack: () => void;
  onGoToStep?: (step: number) => void;
}

export function Step4Confirm({ form, onChange, onSubmit, onBack, onGoToStep }: Props) {
  const [submitting, setSubmitting] = useState(false);

  // 前日17時以降の翌日予約か判定。判定式は lib/booking-rules.ts の1箇所だけに置き、
  // step1 / この確認画面 / 完了画面 / サーバー(api/booking) が同じ関数を呼ぶ（総点検 #27）。
  const isLateBookingNow = isLateBooking(form.date);

  const plan = PLANS.find((p) => p.id === form.plan);
  const dogCount = form.dogs.length;
  const hasHeavyDog = form.dogs.some((d) => parseFloat(d.weight) > 15);
  // 宿泊に付ける半日・1日（2026-11-22〜 ご予約と同時にお部屋の枠を確保して確定）。料金は合計に含む
  const checkoutAddon =
    form.plan === "stay" && !form.checkout_extension ? findCheckoutAddon(form.checkout_addon) : null;
  const checkinAddon =
    form.plan === "stay" && !form.checkin_extension ? findCheckinAddon(form.checkin_addon) : null;

  // 料金は lib/pricing.ts が唯一の正本。この画面で式を再実装しない（総点検 #28）。
  // GA4 に送る booking_complete の value も同じ関数から出るため、表示金額と必ず一致する。
  const price = calculateBookingBreakdown(form);
  const stayNights = price.stayNights;

  const formatDate = (d: string) => {
    if (!d) return "";
    const date = new Date(d);
    return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日（${"日月火水木金土"[date.getDay()]}）`;
  };

  const handleSubmit = async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      await onSubmit();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* プラン・日程 */}
      <div className="p-4 rounded-xl border-2 border-[#E5DDD8] bg-white space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="font-medium text-sm text-[#6B5B4E]">プラン・日程</h3>
          {onGoToStep && <button type="button" onClick={() => onGoToStep(1)} className="text-[13px] text-[#B87942]">修正する</button>}
        </div>
        <p className="font-medium">{plan?.name}</p>
        <p className="text-sm">{formatDate(form.date)}</p>
        {checkinAddon ? (
          <p className="text-sm">
            お預け開始: {formatAddonTime(form.checkin_addon_from || checkinAddon.from)}（チェックイン前の{checkinAddon.name}）
          </p>
        ) : (
          <p className="text-sm">チェックイン: {form.checkin_time}</p>
        )}
        {form.plan === "stay" && form.checkout_date && (
          <>
            <p className="text-sm">
              チェックアウト: {formatDate(form.checkout_date)}（{stayNights}泊）/{" "}
              {checkoutAddon
                ? `お迎え 〜${checkoutAddon.until}（チェックアウト後の${checkoutAddon.name}）`
                : form.checkout_extension && form.checkout_extension_until
                  ? "9:00〜11:00"
                  : form.checkout_time
                    ? `お迎え ${formatAddonTime(form.checkout_time)}ごろ（9:00〜11:00）`
                    : "9:00〜11:00"}
            </p>
            {form.checkin_extension && form.checkin_extension_from && (
              <p className="text-[14px] text-[#B87942]">
                早預かり: {form.checkin_extension_from}〜チェックイン（¥1,100/時間）
              </p>
            )}
            {form.checkout_extension && form.checkout_extension_until && (
              <p className="text-[14px] text-[#B87942]">
                延長預かり: チェックアウト後〜{form.checkout_extension_until}（¥1,100/時間）
              </p>
            )}
            {(checkinAddon || checkoutAddon) && (
              <p className="text-[14px] text-[#B87942]">
                半日・1日のお預かりは、ご予約と同時にお部屋の枠を確保します（固定料金）
              </p>
            )}
          </>
        )}
      </div>

      {/* ワンちゃん情報 */}
      <div className="p-4 rounded-xl border-2 border-[#E5DDD8] bg-white space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-medium text-sm text-[#6B5B4E]">ワンちゃん情報</h3>
          {onGoToStep && <button type="button" onClick={() => onGoToStep(2)} className="text-[13px] text-[#B87942]">修正する</button>}
        </div>
        {form.dogs.map((dog, i) => (
          <div
            key={i}
            className={`space-y-1 ${i > 0 ? "pt-3 border-t border-[#E5DDD8]" : ""}`}
          >
            <p className="font-medium">
              {dog.name}（{dog.breed}）
            </p>
            <p className="text-sm text-[#6B5B4E]">
              {dog.weight}kg /
              {/* 生まれた年月をうかがえた場合は、そこから計算した「いまの年齢」を出す（lib/dog-age.ts） */}
              {dog.birth_month && currentAgeLabel(dog.birth_month)
                ? ` ${currentAgeLabel(dog.birth_month)}`
                : dog.age === "0" && dog.age_months
                  ? ` ${dog.age_months}ヶ月`
                  : ` ${dog.age}歳`} /
              {dog.sex === "male" ? " オス" : " メス"}
            </p>
            <p className="text-[14px] text-[#6B5B4E]">
              狂犬病ワクチン: {vaccineStatusLabel(dog.rabies_vaccine_status, dog.has_rabies_vaccine)} /
              混合ワクチン: {vaccineStatusLabel(dog.mixed_vaccine_status, dog.has_mixed_vaccine)}
            </p>
            {dog.allergies && (
              <p className="text-sm text-[#6B5B4E]">アレルギー: {dog.allergies}</p>
            )}
            {dog.meal_notes && (
              <p className="text-sm text-[#6B5B4E]">食事: {dog.meal_notes}</p>
            )}
            {dog.medication_notes && (
              <p className="text-sm text-[#6B5B4E]">投薬: {dog.medication_notes}</p>
            )}
          </div>
        ))}
      </div>

      {/* お客様情報 */}
      <div className="p-4 rounded-xl border-2 border-[#E5DDD8] bg-white space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="font-medium text-sm text-[#6B5B4E]">お客様情報</h3>
          {onGoToStep && <button type="button" onClick={() => onGoToStep(3)} className="text-[13px] text-[#B87942]">修正する</button>}
        </div>
        <p className="font-medium">
          {form.customer.last_name} {form.customer.first_name}
          <span className="text-sm text-[#6B5B4E] ml-2">
            （{form.customer.last_name_kana} {form.customer.first_name_kana}）
          </span>
        </p>
        <p className="text-sm">{form.customer.phone}</p>
        <p className="text-sm">{form.customer.email}</p>
        {form.customer.address && (
          <p className="text-sm">
            〒{form.customer.postal_code} {form.customer.address}
          </p>
        )}
        {form.referral_source && (
          <p className="text-sm text-[#6B5B4E]">きっかけ: {form.referral_source}</p>
        )}
        {form.destination && (
          <p className="text-sm text-[#6B5B4E]">行き先: {form.destination}</p>
        )}
      </div>

      {/* オプション・備考 */}
      <div className="space-y-3">
        {/* お散歩オプションは宿泊のお預かり限定（営業時間中に店を空けられないため） */}
        {form.plan === "stay" && (
          <label className="flex items-center gap-3 p-3 rounded-lg bg-[#F8F5F0]">
            <input
              type="checkbox"
              checked={form.walk_option}
              onChange={(e) => onChange({ ...form, walk_option: e.target.checked })}
              className="w-5 h-5 rounded accent-[#B87942]"
            />
            <div>
              <span className="text-sm">お散歩オプションを希望する（¥{WALK_OPTION_FEE.toLocaleString()}/1回1頭）</span>
              <p className="text-[13px] text-[#6B5B4E] mt-0.5">複数回ご希望の場合はチェックイン時にお伝えください</p>
            </div>
          </label>
        )}

        <div>
          <label className="text-sm text-[#6B5B4E] block mb-1">
            備考・ご要望
          </label>
          <p className="text-[14px] text-[#6B5B4E] mb-1">※ 特にない場合は空欄のままで大丈夫です</p>
          <textarea
            value={form.notes}
            onChange={(e) => onChange({ ...form, notes: e.target.value })}
            placeholder="到着が遅れる場合やお伝えしたいことがあればご記入ください"
            rows={3}
            className="w-full p-3 rounded-lg border border-[#E5DDD8] text-base bg-white focus:border-[#B87942] focus:outline-none resize-none"
          />
        </div>
      </div>

      {/* 料金の目安（計算は lib/pricing.ts。ここでは表示のみ） */}
      <div className="p-4 rounded-xl bg-[#F8F5F0] space-y-2">
        <h3 className="font-medium text-sm text-[#6B5B4E]">料金の目安</h3>
        <div className="flex justify-between text-sm">
          <span>
            {plan?.name} x {dogCount}頭
            {stayNights > 1 ? ` x ${stayNights}泊` : ""}
          </span>
          <span>¥{price.baseFee.toLocaleString()}</span>
        </div>
        {price.ciAddonFee > 0 && checkinAddon && (
          <div className="flex justify-between text-sm text-[#B87942]">
            <span>チェックイン前の{checkinAddon.shortName}（{dogCount}頭）</span>
            <span>¥{price.ciAddonFee.toLocaleString()}</span>
          </div>
        )}
        {price.ciExtFee > 0 && (
          <div className="flex justify-between text-sm text-[#B87942]">
            <span>早預かり（{price.ciExtHours}時間 x {dogCount}頭）</span>
            <span>¥{price.ciExtFee.toLocaleString()}</span>
          </div>
        )}
        {price.coExtFee > 0 && (
          <div className="flex justify-between text-sm text-[#B87942]">
            <span>延長預かり（{price.coExtHours}時間 x {dogCount}頭）</span>
            <span>¥{price.coExtFee.toLocaleString()}</span>
          </div>
        )}
        {price.coAddonFee > 0 && checkoutAddon && (
          <div className="flex justify-between text-sm text-[#B87942]">
            <span>チェックアウト後の{checkoutAddon.shortName}（{dogCount}頭）</span>
            <span>¥{price.coAddonFee.toLocaleString()}</span>
          </div>
        )}
        {price.walkFee > 0 && (
          <div className="flex justify-between text-sm text-[#B87942]">
            <span>お散歩オプション（{dogCount}頭）</span>
            <span>¥{price.walkFee.toLocaleString()}</span>
          </div>
        )}
        <div className="flex justify-between text-sm font-medium pt-2 border-t border-[#E5DDD8]">
          <span>合計（税込）</span>
          <span>¥{price.total.toLocaleString()}</span>
        </div>
        <p className="text-[14px] text-[#6B5B4E]">
          ※ お迎えがご予約の時間を過ぎた場合のみ、1時間ごとに¥{EXTRA_HOUR_FEE.toLocaleString()}（1頭あたり）が加わります。それ以外はこの金額です
        </p>
        <p className="text-[14px] text-[#6B5B4E]">
          ※ お支払いは現地にて（現金・カード・各種電子マネー・QR決済対応）
        </p>
      </div>

      {/* 15kg以上の注意 */}
      {hasHeavyDog && (
        <div className="p-4 rounded-xl bg-orange-50 border border-orange-200 text-sm text-orange-700">
          体重15kgを超えるワンちゃんがいるため、スタッフ確認後に予約確定となります。
          確認メールをお送りいたしますので、しばらくお待ちください。
        </div>
      )}

      {/* キャンセルポリシー */}
      <div className="p-4 rounded-xl border border-[#E5DDD8] text-sm space-y-2">
        <h3 className="font-medium">キャンセルポリシー</h3>
        <ul className="text-[#6B5B4E] space-y-1 text-[14px]">
          <li>前日キャンセル：予約日数の50%</li>
          <li>当日キャンセル：予約日数の100%</li>
        </ul>
        <p className="text-[#6B5B4E] text-[14px]">お部屋はご予約の時間に合わせてお取りしています。早めのお迎えや当日のプラン変更の場合も、ご予約の料金を申し受けております。</p>
        <p className="text-[#6B5B4E] text-[14px] mt-1">※ペットの体調不良・ケガ・病気、飼い主様の病気、台風や大雪などの場合はキャンセル料をいただかない場合もございます。</p>
        <p className="text-[#6B5B4E] text-[14px]">※キャンセル・変更の際はできるだけ速やかにご連絡ください。</p>
      </div>

      {/* 当日のご案内 */}
      <div className="p-4 rounded-xl border border-[#E5DDD8] text-sm space-y-2">
        <h3 className="font-medium">当日のご案内</h3>
        <div className="text-[14px] text-[#666] space-y-1.5">
          <p><span className="font-medium text-[#3C200F]">持ち物:</span> ワクチン証明書（狂犬病・混合）、リード、マナーパッド、普段の食事（宿泊の場合）</p>
          <p><span className="font-medium text-[#3C200F]">場所:</span> 神奈川県足柄下郡箱根町仙石原928-15（<a href="https://maps.google.com/?q=35.2547,139.0295" data-directions="booking_confirm" target="_blank" rel="noopener noreferrer" style={{color:"#B87942",textDecoration:"underline"}}>Googleマップ</a>）</p>
          <p><span className="font-medium text-[#3C200F]">駐車場:</span> 店舗横に無料駐車場あり（3台・案内看板あり。店舗前の駐車場は当店のものではありません）</p>
          <p><span className="font-medium text-[#3C200F]">お支払い:</span> 現地にて（現金・クレジットカード・電子マネー・QR決済対応）</p>
        </div>
      </div>

      {/* 同意チェック */}
      <label className="flex items-start gap-3 p-4 rounded-xl bg-[#F8F5F0]">
        <input
          type="checkbox"
          checked={form.agreed}
          onChange={(e) => onChange({ ...form, agreed: e.target.checked })}
          className="w-5 h-5 rounded accent-[#B87942] mt-0.5"
        />
        <span className="text-sm leading-relaxed">
          上記の内容とキャンセルポリシーに同意の上、予約を送信します
        </span>
      </label>

      {isLateBookingNow && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-[14px] text-amber-700">
          前日17時以降のため<strong>仮予約</strong>となります。翌朝9時までにメールで確定をご連絡します。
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
          disabled={!form.agreed || submitting}
          onClick={handleSubmit}
          className={`flex-[2] py-4 rounded-xl text-base font-medium transition-all ${
            form.agreed && !submitting
              ? "bg-[#B87942] text-white active:bg-[#A06830]"
              : "bg-[#E5DDD8] text-[#6B5B4E] cursor-not-allowed"
          }`}
        >
          {submitting ? "送信中..." : isLateBookingNow ? "仮予約を送信する" : "予約を送信する"}
        </button>
      </div>
    </div>
  );
}
