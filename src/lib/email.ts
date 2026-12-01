import nodemailer from "nodemailer";
import type { BookingFormData } from "@/types/booking";
import { findCheckinAddon, findCheckoutAddon, formatAddonTime } from "@/types/booking";
import { calculateBookingBreakdown } from "@/lib/pricing";
import { currentAgeLabel } from "@/lib/dog-age";

/**
 * メールに出す年齢（2026-10-30 CEO「最近の予約で年齢が書かれていない」の是正）。
 * 9/21 からフォームは「生まれた年月」を聞くため、form.dogs[].age は空のまま届く
 * （年齢は保存時に route.ts の dogAgeFields で計算して DB に入れている）。
 * 生年月があればそこから計算し、無い子（「わからない」を選んだ方）は入力された年齢を使う。
 */
function dogAgeText(dog: { birth_month?: string; birth_unknown?: boolean; age?: string; age_months?: string }): string {
  if (!dog.birth_unknown && dog.birth_month) {
    const fromBirth = currentAgeLabel(dog.birth_month);
    if (fromBirth) return fromBirth;
  }
  if (dog.age === "0" && dog.age_months) return `${dog.age_months}ヶ月`;
  return dog.age ? `${dog.age}歳` : "";
}

// SMTP トランスポート設定を1箇所に集約（単発共有・一括専用の両方でこの設定を使う）。
function buildTransport() {
  return nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 587,
    secure: false,
    auth: {
      user: process.env.GMAIL_USER,
      pass: process.env.GMAIL_APP_PASSWORD,
    },
    // 一括送信対策（2026-07-18）: プーリング無しだと1通ごとに再ログインし、Gmailの
    // 「454-4.7.0 Too many login attempts」制限に当たる（200通送信で約87通目で発生）。
    // 接続を1本プールして使い回し、ログイン回数を最小化する。
    pool: true,
    maxConnections: 1,   // 並行ログインを避ける（1本を順に使い回す）
    maxMessages: 100,    // 1接続あたり最大100通で再接続（Gmailの接続あたり上限に合わせる）
    // Gmail SMTP がハングした際に予約処理が無限に待たされる/関数が生き続けるのを防ぐ。
    // 接続・挨拶・ソケットそれぞれに上限を設ける（feedback: 送信が固まる体感の主因対策）。
    connectionTimeout: 10000, // 接続確立まで最大10秒
    greetingTimeout: 10000,   // SMTP挨拶まで最大10秒
    socketTimeout: 20000,     // 応答待ち最大20秒
  });
}

// 予約確認・お礼・キャンセル・LINEアラート等の「単発送信」で共有するトランスポート。
const transporter = buildTransport();

// 一括送信で渡すトランスポートの型（sendWinbackEmail の任意引数用）。
export type MailTransport = ReturnType<typeof buildTransport>;

/**
 * 一括送信専用トランスポートを新規生成する（リクエストごとに作り、呼び出し側が finally で必ず close する）。
 *
 * 理由（2026-07-18 判明・断続的5分ハングの真因）:
 *   モジュール共有の `transporter` を一括送信に使うと、maxDuration(300s) で強制終了された前回リクエストが
 *   closeEmailPool() を呼べずに死に、ウォーム状態のサーバレスコンテナに「壊れた／半開きのプール接続」を残す。
 *   次に同じコンテナへ来たリクエスト（別の一括送信や、予約確認メールまで）がその接続を掴もうとして、
 *   socketTimeout も効かないまま（＝ソケット応答待ちではなくプール取得待ちのため）maxDuration まで固まる。
 *   汚染コンテナが強制終了のたびに増えるため「当たった時だけ固まる」断続症状になる。
 *   一括送信をリクエスト単位の専用トランスポートへ隔離し、共有トランスポートを一括送信の
 *   ライフサイクルから完全に切り離すことで、この汚染を根絶する（予約確認メールへの巻き込みも防ぐ）。
 */
export function createBulkTransport(): MailTransport {
  return buildTransport();
}

/**
 * 単発送信で共有するトランスポート（予約確認メールなどが使っているもの）。
 *
 * Fragrance EC の取引メール（注文確認・発送のご案内）も、予約確認メールと同じ経路で送るため
 * ここから取り出す。一括配信では使わないこと（必ず createBulkTransport() を使う。理由は上のコメント）。
 * ※ このファイルに Fragrance 用の文面は置かない（src/lib/fragrance-email.ts に分けてある）。
 */
export function getSharedTransport(): MailTransport {
  return transporter;
}

/** 一括送信の最後にプール接続を解放する（サーバレス関数が開いた接続を抱えて残らないように）。 */
export function closeEmailPool(): void {
  try {
    transporter.close();
  } catch {
    // 解放失敗は無視（関数終了時にランタイムが片付ける）
  }
}

const PLAN_NAMES: Record<string, string> = {
  spot: "スポットお預かり（1時間〜）",
  "4h": "半日お預かり（4時間）",
  "8h": "1日お預かり（8時間）",
  stay: "宿泊お預かり",
};

// 半日・1日の「基本料金の終わり」を確認メールに添える（ペルソナテスト C-7）。
// 半日＝お預け時刻から4時間・1日＝8時間。お迎えは17:00まで。
function baseEndText(plan: string, checkin?: string | null) {
  const hours = plan === "4h" ? 4 : plan === "8h" ? 8 : 0;
  const m = (checkin || "").match(/^(\d{1,2}):(\d{2})/);
  if (!hours || !m) return "";
  const endH = Number(m[1]) + hours;
  const endText = endH >= 17 ? "17:00" : `${endH}:${m[2]}`;
  return `（お迎え ${endText} まで基本料金）`;
}

function formatDate(d: string) {
  if (!d) return "";
  const date = new Date(d);
  const days = ["日", "月", "火", "水", "木", "金", "土"];
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日（${days[date.getDay()]}）`;
}

// メールHTMLに埋め込むユーザー入力をエスケープする（備考・犬名・氏名などの山括弧で本文が崩れるのを防ぐ）。
// sendCustomMessage / sendLineStaffAlert と同じ方針を共通化。
function escapeHtml(s: string | undefined | null): string {
  if (s == null) return "";
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// 複数行のユーザー入力（備考・アレルギー等）をエスケープ後に改行を<br>へ。
function escapeMultiline(s: string | undefined | null): string {
  return escapeHtml(s).replace(/\r?\n/g, "<br>");
}

// 宿泊に付ける半日・1日（2026-11-22〜 枠を確保して確定）の表示用の文言。
// 定義は types/booking.ts（CHECKIN/CHECKOUT_ADDON_OPTIONS）が正本。
function addonTexts(r: {
  plan: string;
  checkout_addon_plan?: string | null;
  checkin_addon_plan?: string | null;
  checkin_addon_from?: string | null;
}) {
  const co = r.plan === "stay" ? findCheckoutAddon(r.checkout_addon_plan) : null;
  const ci = r.plan === "stay" ? findCheckinAddon(r.checkin_addon_plan) : null;
  return {
    co,
    ci,
    /** 「7:00〜（チェックイン前の1日お預かり）」 */
    ciText: ci ? `${formatAddonTime(r.checkin_addon_from || ci.from)}〜（チェックイン前の${ci.name}）` : "",
    /** 「〜15:00（チェックアウト後の半日お預かり）」 */
    coText: co ? `〜${co.until}（チェックアウト後の${co.name}）` : "",
  };
}

// 予約確認メール（お客様宛）。
// lineLinkUrl は「まだLINEと紐付いていないお客様」にだけ呼び出し側から渡す
// （紐付け済みの方には渡さない＝案内が出ない）。null/undefined なら
// buildLineLinkSection が空文字を返すので、従来どおりの見た目のまま。
function buildCustomerEmailHtml(
  form: BookingFormData,
  reservationId: string,
  status: string,
  lineLinkUrl?: string | null,
): string {
  const isPending = status === "pending";
  // 料金は lib/pricing.ts が正本（式をここに書かない）。半日・1日・延長も含めた合計を出す。
  const price = calculateBookingBreakdown(form);
  const stayNights = price.stayNights;
  const addon = addonTexts({
    plan: form.plan,
    checkout_addon_plan: form.checkout_addon,
    checkin_addon_plan: form.checkin_addon,
    checkin_addon_from: form.checkin_addon_from,
  });
  const priceRow = (label: string, yen: number) => `
      <tr>
        <td style="padding:8px 0;border-bottom:1px solid #f0ebe5;color:#888;font-size:13px;">${label}</td>
        <td style="padding:8px 0;border-bottom:1px solid #f0ebe5;font-size:14px;">¥${yen.toLocaleString()}</td>
      </tr>`;

  const dogsHtml = form.dogs.map((dog) => {
    const ageStr = dogAgeText(dog);
    return `
    <tr>
      <td style="padding:6px 0;border-bottom:1px solid #f0ebe5;">
        <strong>${escapeHtml(dog.name)}</strong>（${escapeHtml(dog.breed)}）
        <span style="color:#888;font-size:13px;"> ${escapeHtml(dog.weight)}kg${ageStr ? ` / ${ageStr}` : ""}${dog.sex === "male" ? " / オス" : dog.sex === "female" ? " / メス" : ""}</span>
      </td>
    </tr>`;
  }).join("");

  return `<!DOCTYPE html>
<html lang="ja">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f7f5f0;font-family:-apple-system,sans-serif;">
<div style="max-width:560px;margin:0 auto;padding:24px 16px;">

  <!-- ヘッダー -->
  <div style="text-align:center;margin-bottom:24px;">
    <div style="display:inline-block;background:#3C200F;border-radius:10px;padding:10px 24px;">
      <span style="color:white;font-size:20px;font-weight:700;letter-spacing:2px;">DogHub</span>
    </div>
    <p style="color:#8F7B65;font-size:13px;margin:8px 0 0;">箱根仙石原</p>
  </div>

  <!-- メインカード -->
  <div style="background:white;border-radius:16px;padding:28px 24px;margin-bottom:16px;">
    ${isPending ? `
    <div style="background:#fff7ed;border:1px solid #fed7aa;border-radius:10px;padding:14px 16px;margin-bottom:20px;">
      <p style="margin:0;color:#c2410c;font-size:14px;font-weight:600;">&#9888; 仮予約（スタッフ確認中）</p>
      <p style="margin:6px 0 0;color:#c2410c;font-size:13px;">スタッフが確認後にご予約を確定いたします。翌朝9時までにメールにてご連絡いたします。</p>
    </div>` : `
    <div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:10px;padding:14px 16px;margin-bottom:20px;">
      <p style="margin:0;color:#15803d;font-size:14px;font-weight:600;">&#10003; ご予約を承りました</p>
    </div>`}

    <h1 style="font-size:18px;font-weight:600;color:#3C200F;margin:0 0 20px;">
      ${escapeHtml(form.customer.last_name)} ${escapeHtml(form.customer.first_name)} 様
    </h1>

    <table style="width:100%;border-collapse:collapse;">
      <tr>
        <td style="padding:8px 0;border-bottom:1px solid #f0ebe5;color:#888;font-size:13px;width:100px;">プラン</td>
        <td style="padding:8px 0;border-bottom:1px solid #f0ebe5;font-size:14px;">${PLAN_NAMES[form.plan] || form.plan}</td>
      </tr>
      <tr>
        <td style="padding:8px 0;border-bottom:1px solid #f0ebe5;color:#888;font-size:13px;">チェックイン</td>
        <td style="padding:8px 0;border-bottom:1px solid #f0ebe5;font-size:14px;">${formatDate(form.date)} ${addon.ci ? `お預け開始 ${addon.ciText}` : form.checkin_time}${baseEndText(form.plan, form.checkin_time)}</td>
      </tr>
      ${form.plan === "stay" && form.checkout_date ? `
      <tr>
        <td style="padding:8px 0;border-bottom:1px solid #f0ebe5;color:#888;font-size:13px;">チェックアウト</td>
        <td style="padding:8px 0;border-bottom:1px solid #f0ebe5;font-size:14px;">${formatDate(form.checkout_date)}（${stayNights}泊） / ${addon.co ? `お迎え ${addon.coText}` : !form.checkout_extension && form.checkout_time ? `9:00〜11:00（お迎え ${formatAddonTime(form.checkout_time)}ごろ）` : "9:00〜11:00"}</td>
      </tr>` : ""}
      ${priceRow("基本料金", price.baseFee)}
      ${price.ciAddonFee > 0 && addon.ci ? priceRow(`チェックイン前の${addon.ci.shortName}`, price.ciAddonFee) : ""}
      ${price.ciExtFee > 0 ? priceRow(`早預かり（${price.ciExtHours}時間）`, price.ciExtFee) : ""}
      ${price.coExtFee > 0 ? priceRow(`延長預かり（${price.coExtHours}時間）`, price.coExtFee) : ""}
      ${price.coAddonFee > 0 && addon.co ? priceRow(`チェックアウト後の${addon.co.shortName}`, price.coAddonFee) : ""}
      ${form.walk_option ? `
      <tr>
        <td style="padding:8px 0;border-bottom:1px solid #f0ebe5;color:#888;font-size:13px;">散歩オプション</td>
        <td style="padding:8px 0;border-bottom:1px solid #f0ebe5;font-size:14px;">あり（¥550/1回1頭）</td>
      </tr>` : ""}
      <tr>
        <td style="padding:8px 0;border-bottom:1px solid #f0ebe5;color:#888;font-size:13px;">合計（目安）</td>
        <td style="padding:8px 0;border-bottom:1px solid #f0ebe5;font-size:14px;font-weight:600;">¥${price.total.toLocaleString()}（税込）</td>
      </tr>
    </table>

    <h3 style="font-size:14px;color:#888;margin:20px 0 10px;">ワンちゃん情報</h3>
    <table style="width:100%;border-collapse:collapse;">
      ${dogsHtml}
    </table>

    <div style="margin-top:20px;background:#f7f5f0;border-radius:10px;padding:14px 16px;">
      <p style="margin:0 0 6px;font-size:13px;font-weight:600;color:#3C200F;">ご来店時のお願い</p>
      <ul style="margin:0;padding:0 0 0 18px;color:#888;font-size:13px;line-height:1.8;">
        <li>ワクチン証明書（狂犬病・混合）をご持参ください</li>
        <li>普段食べているご飯、リード・首輪、マナーパッドをお持ちください（食器・給水器、トイレトレー・トイレシートは当店でご用意しています）</li>
        <li>本人確認できるもの（免許証等）をご持参ください</li>
        <li>お支払いは現地にて（現金・カード・各種電子マネー・QR決済対応）</li>
        <li>基本の時間（半日はご予約のお預け時刻から4時間・1日は8時間・宿泊は翌朝11時まで）を過ぎた分は、1時間ごとに¥1,100（1頭あたり）となります。お迎えは17:00までです</li>
      </ul>
      <div style="margin-top:10px;display:flex;gap:16px;">
        <a href="https://dog-hub.shop/booking/modify/${reservationId}" style="color:#B87942;font-size:13px;">予約内容を変更する</a>
        <a href="https://dog-hub.shop/booking/cancel/${reservationId}" style="color:#888;font-size:13px;">予約をキャンセルする</a>
      </div>
    </div>

    <!-- LINE連携のご案内（まだ紐付いていないお客様のみ・紐付け済みなら空文字） -->
    ${buildLineLinkSection(lineLinkUrl)}

    <!-- 箱根での過ごし方 -->
    <div style="margin-top:16px;background:#f7f5f0;border-radius:10px;padding:14px 16px;">
      <p style="margin:0 0 4px;font-size:13px;font-weight:600;color:#3C200F;">箱根での過ごし方</p>
      <p style="margin:0 0 10px;font-size:12px;color:#888;">ご旅行の参考にどうぞ</p>
      <p style="margin:0 0 6px;font-size:13px;line-height:1.8;">
        <a href="https://dog-hub.shop/news/hakone-dog-trip-guide" style="color:#B87942;text-decoration:none;">▸ 犬連れ旅行ガイド</a>
      </p>
      <p style="margin:0 0 6px;font-size:13px;line-height:1.8;">
        <a href="https://dog-hub.shop/news/hakone-dog-lunch-guide" style="color:#B87942;text-decoration:none;">▸ 犬連れランチ情報</a>
      </p>
      <p style="margin:0;font-size:13px;line-height:1.8;">
        <a href="https://dog-hub.shop/spots" style="color:#B87942;text-decoration:none;">▸ 箱根の観光スポット</a>
      </p>
    </div>

    <!-- はじめてガイド -->
    <div style="margin-top:16px;text-align:center;">
      <a href="https://dog-hub.shop/guide" style="display:inline-block;padding:12px 24px;background:#B87942;color:white;border-radius:8px;text-decoration:none;font-size:14px;font-weight:600;">
        はじめてガイドを見る
      </a>
      <p style="margin:8px 0 0;font-size:12px;color:#888;">初めてのご利用の方はぜひご確認ください</p>
    </div>

    ${form.notes ? `
    <div style="margin-top:16px;padding:12px 14px;border:1px solid #f0ebe5;border-radius:8px;">
      <p style="margin:0 0 4px;font-size:12px;color:#888;">備考</p>
      <p style="margin:0;font-size:13px;color:#3C200F;">${escapeMultiline(form.notes)}</p>
    </div>` : ""}
  </div>

  <!-- フッター -->
  <div style="text-align:center;padding:16px 0;">
    <p style="margin:0 0 4px;font-size:13px;color:#3C200F;font-weight:600;">DogHub箱根仙石原</p>
    <p style="margin:0 0 4px;font-size:12px;color:#888;">神奈川県足柄下郡箱根町仙石原928-15</p>
    <p style="margin:0 0 4px;font-size:12px;color:#888;">TEL: <a href="tel:0460800290" style="color:#B87942;">0460-80-0290</a></p>
    <p style="margin:0;font-size:12px;color:#888;">営業時間: 金〜火 9:00〜17:00（水・木定休）</p>
    <p style="margin:12px 0 0;font-size:11px;color:#bbb;">予約番号: ${reservationId.slice(0, 8).toUpperCase()}</p>
  </div>
</div>
</body>
</html>`;
}

function buildStaffEmailHtml(form: BookingFormData, reservationId: string, status: string, duplicateWarnings?: string[]): string {
  const isPending = status === "pending";
  const staffAddon = addonTexts({
    plan: form.plan,
    checkout_addon_plan: form.checkout_addon,
    checkin_addon_plan: form.checkin_addon,
    checkin_addon_from: form.checkin_addon_from,
  });
  const stayNights =
    form.plan === "stay" && form.checkout_date && form.date
      ? Math.max(1, Math.round((new Date(form.checkout_date).getTime() - new Date(form.date).getTime()) / 86400000))
      : 0;
  const dupSection = duplicateWarnings && duplicateWarnings.length > 0
    ? `<div style="background:#fff7ed;border:1px solid #fed7aa;border-radius:8px;padding:12px;margin:16px 0;color:#c2410c;font-size:13px;">
    <strong>⚠️ 重複登録の自動統合</strong>
    <ul style="margin:8px 0 0;padding-left:20px;">
      ${duplicateWarnings.map((w) => `<li>${escapeHtml(w)}</li>`).join("")}
    </ul>
    <p style="margin:8px 0 0;font-size:12px;color:#9a3412;">既存の犬情報に予約が紐付けられました。問題があれば管理画面でご確認ください。</p>
  </div>`
    : "";

  return `<!DOCTYPE html>
<html lang="ja">
<head><meta charset="utf-8"></head>
<body style="font-family:-apple-system,sans-serif;padding:20px;background:#f7f5f0;">
<div style="max-width:560px;margin:0 auto;background:white;border-radius:12px;padding:24px;">

  <h2 style="margin:0 0 16px;font-size:18px;color:${isPending ? "#c2410c" : "#15803d"};">
    ${isPending ? "⚠️ 新規予約（要確認）" : "✅ 新規予約が入りました"}
  </h2>

  ${isPending ? `<div style="background:#fff7ed;border:1px solid #fed7aa;border-radius:8px;padding:12px;margin-bottom:16px;color:#c2410c;font-size:13px;">仮予約です。管理画面で確認し「確定」に変更してください。確定時にお客様へ自動でメールが送信されます。</div>` : ""}

  <table style="width:100%;border-collapse:collapse;font-size:14px;">
    <tr><td style="padding:6px 0;color:#888;width:110px;">予約番号</td><td style="padding:6px 0;">${reservationId.slice(0, 8).toUpperCase()}</td></tr>
    <tr><td style="padding:6px 0;color:#888;">プラン</td><td style="padding:6px 0;">${PLAN_NAMES[form.plan] || form.plan}</td></tr>
    <tr><td style="padding:6px 0;color:#888;">日付</td><td style="padding:6px 0;">${formatDate(form.date)} ${form.checkin_time}〜${form.plan === "stay" ? `（${stayNights}泊 / CO: ${formatDate(form.checkout_date || "")}）` : ""}</td></tr>
    ${staffAddon.ci ? `<tr><td style="padding:6px 0;color:#888;">CI前</td><td style="padding:6px 0;color:#B87942;font-weight:600;">${staffAddon.ci.shortName} ${staffAddon.ciText}</td></tr>` : ""}
    ${form.plan === "stay" && !staffAddon.co && !form.checkout_extension && form.checkout_time ? `<tr><td style="padding:6px 0;color:#888;">お迎え予定</td><td style="padding:6px 0;">${formatAddonTime(form.checkout_time)}ごろ</td></tr>` : ""}
    ${staffAddon.co ? `<tr><td style="padding:6px 0;color:#888;">CO後</td><td style="padding:6px 0;color:#B87942;font-weight:600;">${staffAddon.co.shortName} ${staffAddon.coText}・CO日の部屋数に計上済み</td></tr>` : ""}
    <tr><td style="padding:6px 0;color:#888;">お客様</td><td style="padding:6px 0;">${escapeHtml(form.customer.last_name)} ${escapeHtml(form.customer.first_name)}（${escapeHtml(form.customer.last_name_kana)} ${escapeHtml(form.customer.first_name_kana)}）</td></tr>
    <tr><td style="padding:6px 0;color:#888;">電話</td><td style="padding:6px 0;"><a href="tel:${encodeURIComponent(form.customer.phone)}" style="color:#B87942;">${escapeHtml(form.customer.phone)}</a></td></tr>
    <tr><td style="padding:6px 0;color:#888;">メール</td><td style="padding:6px 0;">${escapeHtml(form.customer.email)}</td></tr>
    <tr><td style="padding:6px 0;color:#888;">行き先</td><td style="padding:6px 0;">${escapeHtml(form.destination) || "—"}</td></tr>
    <tr><td style="padding:6px 0;color:#888;">きっかけ</td><td style="padding:6px 0;">${escapeHtml(form.referral_source) || "—"}</td></tr>
    ${form.walk_option ? `<tr><td style="padding:6px 0;color:#888;">散歩</td><td style="padding:6px 0;color:#B87942;">あり</td></tr>` : ""}
    ${form.notes ? `<tr><td style="padding:6px 0;color:#888;">備考</td><td style="padding:6px 0;">${escapeMultiline(form.notes)}</td></tr>` : ""}
  </table>

  ${dupSection}

  <h3 style="margin:20px 0 10px;font-size:14px;color:#888;">ワンちゃん</h3>
  ${form.dogs.map((dog) => `
  <div style="background:#f7f5f0;border-radius:8px;padding:12px;margin-bottom:8px;font-size:13px;">
    <strong>${escapeHtml(dog.name)}</strong>（${escapeHtml(dog.breed)}）
    ${parseFloat(dog.weight) > 15 ? `<span style="color:#c2410c;font-weight:600;"> ⚠️ ${escapeHtml(dog.weight)}kg</span>` : ` ${escapeHtml(dog.weight)}kg`}
    / ${escapeHtml(dogAgeText(dog)) || "年齢未記入"}${dog.sex === "male" ? " / オス" : dog.sex === "female" ? " / メス" : ""}
    / 狂犬病: ${dog.has_rabies_vaccine ? "接種済" : "未接種"} / 混合: ${dog.has_mixed_vaccine ? "接種済" : "未接種"}
    ${dog.allergies ? `<br><span style="color:#888;">アレルギー: ${escapeMultiline(dog.allergies)}</span>` : ""}
    ${dog.meal_notes ? `<br><span style="color:#888;">食事: ${escapeMultiline(dog.meal_notes)}</span>` : ""}
    ${dog.medication_notes ? `<br><span style="color:#888;">投薬: ${escapeMultiline(dog.medication_notes)}</span>` : ""}
  </div>`).join("")}

  <div style="margin-top:16px;text-align:center;">
    <a href="https://dog-hub.shop/admin/reservations/${reservationId}" style="display:inline-block;padding:12px 24px;background:#B87942;color:white;border-radius:8px;text-decoration:none;font-size:14px;font-weight:600;">管理画面で確認する</a>
  </div>
</div>
</body>
</html>`;
}

export async function sendBookingEmails(
  form: BookingFormData,
  reservationId: string,
  status: string,
  duplicateWarnings?: string[],
  // まだLINEと紐付いていないお客様にだけ渡す1タップ連携リンク
  // （lib/link-token.ts の buildLineLinkUrl で生成）。お客様メールにのみ載る。
  lineLinkUrl?: string | null,
  // 同じ内容を既にLINEで送り届けたので、お客様宛のメールは送らないでほしい、という指示。
  // 2026-08-30 総点検 #10「LINE連携済みならLINEのみ」の受け口。
  // ⚠️ 止まるのはお客様宛の1通だけで、スタッフ宛2通は必ず送る（新規予約に気づけなくなるため）。
  // ⚠️ 呼び出し側は「LINE push が成功した」ことを確かめてから true にすること。
  skipCustomerEmail = false,
) {
  if (!process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD) {
    console.warn("Email not configured: GMAIL_USER or GMAIL_APP_PASSWORD missing");
    return;
  }

  const isPending = status === "pending";
  const hasDup = duplicateWarnings && duplicateWarnings.length > 0;
  const customerSubject = isPending
    ? `【DogHub箱根】予約リクエストを受け付けました（${formatDate(form.date)}）`
    : `【DogHub箱根】ご予約ありがとうございます（${formatDate(form.date)}）`;

  const staffSubjectBase = isPending
    ? `【要確認】新規予約 ${form.customer.last_name}様 ${formatDate(form.date)}`
    : `【新規予約】${form.customer.last_name}様 ${formatDate(form.date)} ${form.checkin_time}`;
  const staffSubject = hasDup ? `${staffSubjectBase}[重複統合]` : staffSubjectBase;

  // LINE予約はメール任意のため、宛先が空のときはお客様メールを送らない。
  // 送ると nodemailer が「No recipients defined」で失敗し、誤って「メール送信に失敗」
  // 警告が表示される（実際にはLINEで確定通知済み）。スタッフ通知は常に送る。
  const hasCustomerEmail = !!(form.customer.email && form.customer.email.trim());
  // お客様宛のメールを実際に送るか。宛先が無いとき、またはLINEで送り届け済みのときは送らない。
  const sendToCustomer = hasCustomerEmail && !skipCustomerEmail;

  const results = await Promise.allSettled([
    // お客様への確認メール（メール未入力のLINE予約客・LINEで通知済みの方にはスキップ）
    sendToCustomer
      ? transporter.sendMail({
          from: `"DogHub箱根仙石原" <narisawa@dog-hub.shop>`,
          replyTo: "info@dog-hub.shop",
          to: form.customer.email,
          subject: customerSubject,
          html: buildCustomerEmailHtml(form, reservationId, status, lineLinkUrl),
        })
      : Promise.resolve(null),
    // スタッフへの通知メール（オーナー）
    transporter.sendMail({
      from: `"DogHub予約システム" <narisawa@dog-hub.shop>`,
      to: "narisawa@dog-hub.shop",
      subject: staffSubject,
      html: buildStaffEmailHtml(form, reservationId, status, duplicateWarnings),
    }),
    // スタッフへの通知メール（スタッフ）
    transporter.sendMail({
      from: `"DogHub予約システム" <narisawa@dog-hub.shop>`,
      to: "koi02121957@gmail.com",
      subject: staffSubject,
      html: buildStaffEmailHtml(form, reservationId, status, duplicateWarnings),
    }),
  ]);

  const destinations = [form.customer.email, "narisawa@dog-hub.shop", "koi02121957@gmail.com"];
  const labels = ["customer", "staff-owner", "staff-member"];
  results.forEach((result, i) => {
    const label = labels[i] || `mail-${i}`;
    // お客様宛を送らなかったときに「OK」と記録すると、後からログを見た人が
    // 「メールは届いたはず」と誤解する。理由が分かる形で残す。
    if (i === 0 && !sendToCustomer) {
      console.log(
        `[email] SKIP [customer] reservation=${reservationId} reason=${skipCustomerEmail ? "LINEで送信済み" : "メールアドレス未登録"}`,
      );
      return;
    }
    if (result.status === "rejected") {
      const err = result.reason as Error & { code?: string; responseCode?: number; response?: string };
      console.error(`[email] FAILED [${label}] to=${destinations[i]} reservation=${reservationId} code=${err.code} message=${err.message?.slice(0, 300)}`);
    } else {
      console.log(`[email] OK [${label}] to=${destinations[i]} reservation=${reservationId}`);
    }
  });

  // お客様向けメール（i=0）が失敗した場合は throw して呼び出し元に通知
  // スタッフメール失敗はログのみ（業務影響なし）
  const customerResult = results[0];
  if (customerResult.status === "rejected") {
    const err = customerResult.reason as Error;
    throw new Error(`お客様メール送信失敗: ${err.message?.slice(0, 200)}`);
  }
}

// ──────────────────────────────────────────
// お礼メール（利用完了後に送信）
// ──────────────────────────────────────────

export const GOOGLE_REVIEW_URL = "https://search.google.com/local/writereview?placeid=ChIJZ4GCMaOfGWAR9WTxcF0Jkpk";

// ──────────────────────────────────────────
// LINE連携のご案内（メール共通パーツ）
// ──────────────────────────────────────────
// メールは宛先が既知なので、署名付きトークン入りのLIFFリンク（lib/link-token.ts）を
// 載せておけば、LINEで開くだけで顧客情報と紐付く＝お客様の入力はゼロ。
// 呼び出し側は「まだ紐付いていない方」にだけ url を渡すこと（紐付け済みの方には出さない）。
export function buildLineLinkSection(url: string | null | undefined, compact = false): string {
  if (!url) return "";
  if (compact) {
    return `
    <div style="margin:16px 0 0;padding:12px 14px;background:#F0F7F0;border-radius:10px;">
      <p style="margin:0 0 6px;font-size:13px;color:#3C200F;font-weight:600;">LINEでもお知らせをお受け取りいただけます</p>
      <p style="margin:0;font-size:12px;color:#888;line-height:1.7;">
        <a href="${url}" style="color:#06C755;font-weight:600;">こちらをタップ</a>していただくと、ご予約の確認やお知らせをLINEでお送りできます（ご入力は不要です）。
      </p>
    </div>`;
  }
  return `
    <div style="margin:24px 0;padding:20px;background:#F0F7F0;border-radius:12px;text-align:center;">
      <p style="margin:0 0 8px;font-size:14px;color:#3C200F;font-weight:600;">LINEでもつながりませんか？</p>
      <p style="margin:0 0 16px;font-size:13px;color:#888;line-height:1.7;">ご予約の確認やお知らせを、LINEでお受け取りいただけます。<br>お問い合わせもLINEからそのままどうぞ。</p>
      <a href="${url}" style="display:inline-block;padding:12px 32px;background:#06C755;color:white;border-radius:8px;text-decoration:none;font-size:14px;font-weight:600;">LINEで受け取る</a>
      <p style="margin:8px 0 0;font-size:11px;color:#bbb;">タップするだけで完了します（ご入力は不要です）</p>
    </div>`;
}

export function buildThankYouEmailHtml(
  customerName: string,
  dogNames: string[],
  planName: string,
  isFirstVisit: boolean,
  lineLinkUrl?: string | null,
  memoriesUrl?: string | null,
): string {
  // 記念ショート動画（1段目・2026-11-28 S84）：動画・写真を載せた回だけ付く。無い回は今までと同じ本文
  const memoriesSection = memoriesUrl
    ? `
    <div style="margin:24px 0;padding:20px;background:#FFF8EE;border-radius:12px;text-align:center;">
      <p style="margin:0 0 8px;font-size:14px;color:#3C200F;font-weight:600;">${dogNames.length > 0 ? `${dogNames.join("・")}の` : ""}お預かり中の様子をお届けします</p>
      <p style="margin:0 0 16px;font-size:13px;color:#888;line-height:1.7;">スタッフが撮影した動画・写真をご覧いただけます。<br>ご予約のときの電話番号の下4桁でお開きください。</p>
      <a href="${memoriesUrl}" style="display:inline-block;padding:12px 32px;background:#B87942;color:white;border-radius:8px;text-decoration:none;font-size:14px;font-weight:600;">動画・写真を見る</a>
    </div>`
    : "";

  const reviewSection = isFirstVisit
    ? `
    <div style="margin:24px 0;padding:20px;background:#F8F5F0;border-radius:12px;text-align:center;">
      <p style="margin:0 0 8px;font-size:14px;color:#3C200F;font-weight:600;">よろしければ、ご感想をお聞かせください</p>
      <p style="margin:0 0 16px;font-size:13px;color:#888;">皆さまの声が私たちの励みになります</p>
      <a href="${GOOGLE_REVIEW_URL}" style="display:inline-block;padding:12px 32px;background:#B87942;color:white;border-radius:8px;text-decoration:none;font-size:14px;font-weight:500;">Googleで口コミを書く</a>
      <p style="margin:8px 0 0;font-size:11px;color:#bbb;">1分で完了します</p>
    </div>`
    : "";

  return `<!DOCTYPE html>
<html lang="ja">
<body style="margin:0;padding:0;background:#F7F7F7;font-family:'Helvetica Neue',Arial,'Hiragino Sans',sans-serif;">
<div style="max-width:480px;margin:0 auto;padding:24px 16px;">

  <!-- ヘッダー -->
  <div style="text-align:center;padding:24px 0 16px;">
    <p style="margin:0;font-size:20px;color:#3C200F;font-weight:600;">DogHub箱根仙石原</p>
  </div>

  <!-- メインカード -->
  <div style="background:white;border-radius:16px;padding:28px 24px;box-shadow:0 1px 3px rgba(0,0,0,0.06);">

    <p style="margin:0 0 24px;font-size:15px;color:#3C200F;line-height:2;">
      ${customerName} 様
    </p>

    <p style="margin:0 0 24px;font-size:15px;color:#3C200F;line-height:2;">
      先日はDogHub箱根仙石原にお越しいただき、ありがとうございました。わんちゃんとの箱根旅行はいかがでしたか？
    </p>

    <p style="margin:0 0 24px;font-size:15px;color:#3C200F;line-height:2;">
      看板犬のポロ・ぱんち・ムックともども、またお会いできるのを楽しみにしています。
    </p>

    ${memoriesSection}
    ${reviewSection}
    ${isFirstVisit ? "" : buildLineLinkSection(lineLinkUrl, !!memoriesUrl)}

    <!-- 次回予約 -->
    <div style="margin:20px 0;text-align:center;">
      <a href="https://dog-hub.shop/booking" style="display:inline-block;padding:12px 32px;border:1px solid #B87942;color:#B87942;border-radius:8px;text-decoration:none;font-size:14px;font-weight:500;">次回のご予約はこちら</a>
    </div>
  </div>

  <!-- フッター -->
  <div style="text-align:center;padding:20px 0;">
    <p style="margin:0 0 4px;font-size:13px;color:#3C200F;font-weight:600;">DogHub箱根仙石原</p>
    <p style="margin:0 0 4px;font-size:12px;color:#888;">神奈川県足柄下郡箱根町仙石原928-15</p>
    <p style="margin:0 0 4px;font-size:12px;color:#888;">TEL: <a href="tel:0460800290" style="color:#B87942;">0460-80-0290</a></p>
    <p style="margin:0 0 4px;font-size:12px;color:#888;">営業時間: 金〜火 9:00〜17:00（水・木定休）</p>
    <p style="margin:12px 0 0;">
      <a href="https://www.instagram.com/doghub.hakone__/" style="color:#B87942;font-size:12px;text-decoration:none;">Instagram: @doghub.hakone__</a>
    </p>
  </div>

</div>
</body>
</html>`;
}

export async function sendThankYouEmail(
  email: string,
  customerName: string,
  dogNames: string[],
  planName: string,
  isFirstVisit: boolean,
  // まだLINEと紐付いていない方にだけ渡す（lib/link-token.ts の buildLineLinkUrl で生成）。
  // 初回のお客様には口コミ依頼を優先するため、この案内は2回目以降にのみ表示される。
  lineLinkUrl?: string | null,
  // 記念ショート動画の受け取りページ（動画・写真を載せた回だけ・lib/memories.ts）
  memoriesUrl?: string | null,
) {
  if (!process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD) {
    console.warn("Email not configured");
    return;
  }

  const subject = "ご利用ありがとうございました｜DogHub箱根仙石原";

  try {
    await transporter.sendMail({
      from: `"DogHub箱根仙石原" <narisawa@dog-hub.shop>`,
      replyTo: "info@dog-hub.shop",
      to: email,
      subject,
      html: buildThankYouEmailHtml(customerName, dogNames, planName, isFirstVisit, lineLinkUrl, memoriesUrl),
    });
    console.log(`Thank-you email sent to ${email}`);
  } catch (err) {
    console.error("Thank-you email failed:", err);
  }
}

// ──────────────────────────────────────────
// 確認メール再送（DBの予約データから直接送信）
// ──────────────────────────────────────────
export async function resendConfirmationEmail(
  reservation: {
    id: string;
    plan: string;
    date: string;
    checkin_time: string;
    checkout_date: string | null;
    status: string;
    walk_option: boolean;
    destination: string | null;
    notes: string | null;
    checkout_addon_plan?: string | null;
    checkin_addon_plan?: string | null;
    checkin_addon_from?: string | null;
    checkin_extension_from?: string | null;
    checkout_extension_until?: string | null;
    checkout_time?: string | null;
  },
  customer: {
    last_name: string;
    first_name: string;
    email: string;
  },
  dogList: { name: string; breed: string; weight: number }[],
  // 新規送信時と同じ扱い。まだLINEと紐付いていないお客様にだけ呼び出し側から渡す。
  lineLinkUrl?: string | null,
) {
  if (!process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD) return;

  // BookingFormDataに変換してbuildCustomerEmailHtmlを再利用
  const form: BookingFormData = {
    plan: reservation.plan as "spot" | "4h" | "8h" | "stay",
    date: reservation.date,
    checkin_time: reservation.checkin_time?.slice(0, 5) || "",
    checkout_date: reservation.checkout_date || "",
    // 延長・半日/1日も新規送信時と同じ金額になるよう、DB の列から戻す
    checkin_extension: !!reservation.checkin_extension_from,
    checkin_extension_from: reservation.checkin_extension_from?.slice(0, 5) || "",
    checkout_extension: !!reservation.checkout_extension_until,
    checkout_extension_until: reservation.checkout_extension_until?.slice(0, 5) || "",
    checkout_time: reservation.checkout_time?.slice(0, 5) || "",
    checkout_addon: (reservation.checkout_addon_plan as "4h" | "8h" | null) || "",
    checkin_addon: (reservation.checkin_addon_plan as "4h" | "8h" | null) || "",
    checkin_addon_from: reservation.checkin_addon_from?.slice(0, 5) || "",
    early_morning: false,
    walk_option: reservation.walk_option,
    destination: reservation.destination || "",
    referral_source: "",
    agreed: true,
    notes: reservation.notes || "",
    dogs: dogList.map((d) => ({
      name: d.name,
      breed: d.breed,
      weight: String(d.weight),
      birth_month: "",
    birth_unknown: true,
    age: "",
      age_months: "",
      sex: "male" as const,
      has_rabies_vaccine: false,
      has_mixed_vaccine: false,
      allergies: "",
      meal_notes: "",
      medication_notes: "",
      rabies_vaccine_status: "" as const,
      mixed_vaccine_status: "" as const,
      vaccine_unable_reason: "",
    })),
    customer: {
      last_name: customer.last_name,
      first_name: customer.first_name || "",
      last_name_kana: "",
      first_name_kana: "",
      phone: "",
      email: customer.email,
      postal_code: "",
      address: "",
    },
  };

  const html = buildCustomerEmailHtml(form, reservation.id, reservation.status, lineLinkUrl);
  const dateStr = formatDate(reservation.date);
  const subject = reservation.status === "confirmed"
    ? `【DogHub箱根】ご予約確認（${dateStr}）`
    : `【DogHub箱根】予約リクエストを受け付けました（${dateStr}）`;

  await transporter.sendMail({
    from: `"DogHub箱根仙石原" <${process.env.GMAIL_USER}>`,
    replyTo: "info@dog-hub.shop",
    to: customer.email,
    subject,
    html,
  });
}

// ──────────────────────────────────────────
// カスタムメッセージ送信（管理画面から自由文で返信）
// ──────────────────────────────────────────
function buildCustomMessageHtml(
  customerName: string,
  bodyText: string,
  reservation: {
    id: string;
    plan: string;
    date: string;
    checkin_time: string;
    checkout_date: string | null;
  },
  dogNames: string[],
): string {
  // プレーンテキストの本文をHTMLに変換（改行を <br>、HTML特殊文字をエスケープ）
  const escaped = bodyText
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
  const bodyHtml = escaped.replace(/\r?\n/g, "<br>");

  const planName = PLAN_NAMES[reservation.plan] || reservation.plan;
  const stayNights =
    reservation.plan === "stay" && reservation.checkout_date && reservation.date
      ? Math.max(1, Math.round((new Date(reservation.checkout_date).getTime() - new Date(reservation.date).getTime()) / 86400000))
      : 0;
  const checkinTime = reservation.checkin_time?.slice(0, 5) || "";

  return `<!DOCTYPE html>
<html lang="ja">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f7f5f0;font-family:-apple-system,'Hiragino Sans',sans-serif;">
<div style="max-width:560px;margin:0 auto;padding:24px 16px;">

  <!-- ヘッダー -->
  <div style="text-align:center;margin-bottom:24px;">
    <div style="display:inline-block;background:#3C200F;border-radius:10px;padding:10px 24px;">
      <span style="color:white;font-size:20px;font-weight:700;letter-spacing:2px;">DogHub</span>
    </div>
    <p style="color:#8F7B65;font-size:13px;margin:8px 0 0;">箱根仙石原</p>
  </div>

  <!-- メッセージ本文 -->
  <div style="background:white;border-radius:16px;padding:28px 24px;margin-bottom:16px;">
    <p style="margin:0 0 20px;font-size:15px;color:#3C200F;line-height:1.9;">
      ${bodyHtml}
    </p>

    <!-- ご予約内容 -->
    <div style="margin-top:24px;padding:16px;background:#f7f5f0;border-radius:10px;">
      <p style="margin:0 0 10px;font-size:12px;color:#888;font-weight:600;">ご予約内容</p>
      <table style="width:100%;border-collapse:collapse;font-size:13px;">
        <tr>
          <td style="padding:4px 0;color:#888;width:90px;">プラン</td>
          <td style="padding:4px 0;color:#3C200F;">${planName}</td>
        </tr>
        <tr>
          <td style="padding:4px 0;color:#888;">日付</td>
          <td style="padding:4px 0;color:#3C200F;">${formatDate(reservation.date)}${checkinTime ? ` ${checkinTime}〜` : ""}</td>
        </tr>
        ${reservation.checkout_date ? `
        <tr>
          <td style="padding:4px 0;color:#888;">チェックアウト</td>
          <td style="padding:4px 0;color:#3C200F;">${formatDate(reservation.checkout_date)}${stayNights > 1 ? `（${stayNights}泊）` : ""}</td>
        </tr>` : ""}
        ${dogNames.length > 0 ? `
        <tr>
          <td style="padding:4px 0;color:#888;">ワンちゃん</td>
          <td style="padding:4px 0;color:#3C200F;">${dogNames.join("、")}</td>
        </tr>` : ""}
      </table>
    </div>

    <p style="margin:24px 0 0;font-size:13px;color:#888;line-height:1.8;">
      ご不明点がございましたら、このメールにそのまま返信いただくか、お電話（<a href="tel:0460800290" style="color:#B87942;text-decoration:none;">0460-80-0290</a>）までお気軽にお問い合わせください。
    </p>
  </div>

  <!-- フッター -->
  <div style="text-align:center;padding:16px 0;">
    <p style="margin:0 0 4px;font-size:13px;color:#3C200F;font-weight:600;">DogHub箱根仙石原</p>
    <p style="margin:0 0 4px;font-size:12px;color:#888;">神奈川県足柄下郡箱根町仙石原928-15</p>
    <p style="margin:0 0 4px;font-size:12px;color:#888;">TEL: <a href="tel:0460800290" style="color:#B87942;">0460-80-0290</a></p>
    <p style="margin:0;font-size:12px;color:#888;">営業時間: 金〜火 9:00〜17:00（水・木定休）</p>
    <p style="margin:12px 0 0;font-size:11px;color:#bbb;">予約番号: ${reservation.id.slice(0, 8).toUpperCase()}</p>
  </div>
</div>
</body>
</html>`;
}

export async function sendCustomMessage(params: {
  to: string;
  subject: string;
  body: string;
  customerName: string;
  reservation: {
    id: string;
    plan: string;
    date: string;
    checkin_time: string;
    checkout_date: string | null;
  };
  dogNames: string[];
}): Promise<void> {
  if (!process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD) {
    throw new Error("Gmailの設定がされていません");
  }

  const html = buildCustomMessageHtml(
    params.customerName,
    params.body,
    params.reservation,
    params.dogNames,
  );

  await transporter.sendMail({
    from: `"DogHub箱根仙石原" <${process.env.GMAIL_USER}>`,
    replyTo: "info@dog-hub.shop",
    to: params.to,
    subject: params.subject,
    html,
    text: params.body, // プレーンテキスト版も付与
  });
}

// ──────────────────────────────────────────
// キャンセル通知メール（お客様 + スタッフ）
// お客様からのキャンセル / スタッフからのキャンセル両方で使用
// ──────────────────────────────────────────
export async function sendCancellationEmails(params: {
  reservationId: string;
  reservation: {
    plan: string;
    date: string;
    checkin_time: string;
    checkout_date: string | null;
    checkout_addon_plan?: string | null;
    checkin_addon_plan?: string | null;
    checkin_addon_from?: string | null;
  };
  customer: {
    last_name: string;
    first_name: string;
    phone: string;
    email: string;
  } | null;
  dogCount: number;
  cancelReason: string | null;
  cancelledBy: "customer" | "staff";
  // 同じ内容を既にLINEで送り届けたので、お客様宛のメールは送らないでほしい、という指示。
  // 2026-08-30 総点検 #10「LINE連携済みならLINEのみ」の受け口。
  // ⚠️ 止まるのはお客様宛の1通だけで、スタッフ宛2通は必ず送る。
  skipCustomerEmail?: boolean;
  // 同じお客様に残っている今後のご予約の行（lib/remaining-bookings.ts）。お客様宛の1通にだけ載せる。
  // 空・未指定なら従来の文面のまま（2026-11-26）。
  remainingLines?: string[];
}) {
  if (!process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD) return;

  const PLAN_NAMES_LOCAL: Record<string, string> = {
    spot: "スポット利用", "4h": "半日お預かり", "8h": "1日お預かり", stay: "宿泊お預かり",
  };
  const days = ["日", "月", "火", "水", "木", "金", "土"];
  const d = new Date(params.reservation.date);
  const dateStr = `${d.getMonth() + 1}/${d.getDate()}（${days[d.getDay()]}）`;
  const checkinTime = params.reservation.checkin_time?.slice(0, 5) || "";
  const planName = PLAN_NAMES_LOCAL[params.reservation.plan] || params.reservation.plan;
  const { customer } = params;
  const cAddon = addonTexts(params.reservation);
  const addonRowsHtml =
    (cAddon.ci ? `<tr><td style="padding:4px 12px 4px 0;color:#888;">チェックイン前</td><td>${cAddon.ci.name} ${cAddon.ciText.split("（")[0]}</td></tr>` : "") +
    (cAddon.co ? `<tr><td style="padding:4px 12px 4px 0;color:#888;">チェックアウト後</td><td>${cAddon.co.name} ${cAddon.coText.split("（")[0]}</td></tr>` : "");

  const emails: Promise<unknown>[] = [];

  // 残っているご予約（取り直し・一部だけのキャンセルのあとに、残りがどうなったか分かるように）
  const remainingList = (params.remainingLines ?? []).filter(Boolean);
  const remainingHtml = remainingList.length
    ? `<div style="padding:16px;background:#F0F7EE;border-radius:10px;margin:0 0 20px;">
         ${remainingList.map((l) => `<p style="margin:0 0 4px;font-size:14px;color:#3C200F;line-height:1.7;">${escapeHtml(l)}</p>`).join("")}
       </div>`
    : "";

  // お客様へのキャンセル完了メール（LINEで送り届け済みのときは送らない）
  if (customer?.email && !params.skipCustomerEmail) {
    const staffNote = params.cancelledBy === "staff"
      ? `<p style="margin:0 0 16px;font-size:14px;color:#3C200F;line-height:1.7;">
           本予約はDogHub箱根仙石原のスタッフ操作によりキャンセルとなりました。<br>
           お心当たりがない場合はお手数ですがご連絡ください。
         </p>`
      : "";

    emails.push(
      transporter.sendMail({
        from: `"DogHub箱根仙石原" <narisawa@dog-hub.shop>`,
        replyTo: "info@dog-hub.shop",
        to: customer.email,
        subject: `【DogHub箱根】ご予約キャンセルのご確認（${formatDate(params.reservation.date)}）`,
        html: `<!DOCTYPE html>
<html lang="ja">
<body style="margin:0;padding:0;background:#F7F7F7;font-family:'Helvetica Neue',Arial,'Hiragino Sans',sans-serif;">
<div style="max-width:480px;margin:0 auto;padding:24px 16px;">
  <div style="text-align:center;padding:24px 0 16px;">
    <p style="margin:0;font-size:20px;color:#3C200F;font-weight:600;">DogHub箱根仙石原</p>
  </div>
  <div style="background:white;border-radius:16px;padding:28px 24px;box-shadow:0 1px 3px rgba(0,0,0,0.06);">
    <p style="margin:0 0 20px;font-size:15px;color:#3C200F;line-height:1.8;">
      ${customer.last_name} ${customer.first_name || ""} 様<br><br>
      以下のご予約のキャンセルを承りました。
    </p>
    <div style="padding:16px;background:#F8F5F0;border-radius:10px;margin:0 0 20px;">
      <table style="font-size:14px;color:#3C200F;border-collapse:collapse;width:100%;">
        <tr><td style="padding:4px 12px 4px 0;color:#888;">プラン</td><td>${planName}</td></tr>
        <tr><td style="padding:4px 12px 4px 0;color:#888;">日程</td><td>${formatDate(params.reservation.date)} ${checkinTime}</td></tr>
        ${params.reservation.checkout_date ? `<tr><td style="padding:4px 12px 4px 0;color:#888;">チェックアウト</td><td>${formatDate(params.reservation.checkout_date)}</td></tr>` : ""}
        ${addonRowsHtml}
      </table>
    </div>
    ${staffNote}
    ${remainingHtml}
    <p style="margin:0 0 20px;font-size:14px;color:#888;line-height:1.7;">
      ${remainingHtml ? "" : "またのご利用をお待ちしております。<br>\n      "}ご不明な点がございましたらお気軽にご連絡ください。
    </p>
    <div style="text-align:center;">
      <a href="https://dog-hub.shop/booking" style="display:inline-block;padding:12px 32px;border:1px solid #B87942;color:#B87942;border-radius:8px;text-decoration:none;font-size:14px;">再度ご予約はこちら</a>
    </div>
  </div>
  <div style="text-align:center;padding:20px 0;">
    <p style="margin:0 0 4px;font-size:13px;color:#3C200F;font-weight:600;">DogHub箱根仙石原</p>
    <p style="margin:0 0 4px;font-size:12px;color:#888;">神奈川県足柄下郡箱根町仙石原928-15</p>
    <p style="margin:0 0 4px;font-size:12px;color:#888;">TEL: <a href="tel:0460800290" style="color:#B87942;">0460-80-0290</a></p>
    <p style="margin:0;font-size:12px;color:#888;">営業時間: 金〜火 9:00〜17:00(水・木定休)</p>
  </div>
</div>
</body>
</html>`,
      })
    );
  }

  // スタッフへのキャンセル通知メール
  const sourceLabel = params.cancelledBy === "staff" ? "スタッフ操作" : "お客様";
  const cancelStaffSubject = `【キャンセル】${customer?.last_name || ""}様 ${dateStr} ${checkinTime} ${params.dogCount}頭`;
  const cancelStaffHtml = `<div style="font-family:sans-serif;max-width:500px;margin:0 auto;padding:20px;">
      <h2 style="color:#c2410c;">予約がキャンセルされました</h2>
      <table style="font-size:14px;border-collapse:collapse;">
        <tr><td style="padding:6px 12px 6px 0;color:#888;">操作元</td><td>${sourceLabel}</td></tr>
        <tr><td style="padding:6px 12px 6px 0;color:#888;">お客様</td><td>${customer?.last_name || ""} ${customer?.first_name || ""}</td></tr>
        <tr><td style="padding:6px 12px 6px 0;color:#888;">電話</td><td>${customer?.phone || ""}</td></tr>
        <tr><td style="padding:6px 12px 6px 0;color:#888;">プラン</td><td>${planName}</td></tr>
        <tr><td style="padding:6px 12px 6px 0;color:#888;">日程</td><td>${dateStr} ${checkinTime}</td></tr>
        <tr><td style="padding:6px 12px 6px 0;color:#888;">頭数</td><td>${params.dogCount}頭</td></tr>
        ${addonRowsHtml.replace(/padding:4px 12px 4px 0/g, "padding:6px 12px 6px 0")}
        ${params.cancelReason ? `<tr><td style="padding:6px 12px 6px 0;color:#888;">理由</td><td>${params.cancelReason}</td></tr>` : ""}
      </table>
      <p style="margin-top:16px;"><a href="https://dog-hub.shop/admin/reservations/${params.reservationId}" style="color:#B87942;">管理画面で確認する</a></p>
    </div>`;

  // オーナー
  emails.push(
    transporter.sendMail({
      from: `"DogHub予約システム" <narisawa@dog-hub.shop>`,
      to: "narisawa@dog-hub.shop",
      subject: cancelStaffSubject,
      html: cancelStaffHtml,
    })
  );
  // スタッフ
  emails.push(
    transporter.sendMail({
      from: `"DogHub予約システム" <narisawa@dog-hub.shop>`,
      to: "koi02121957@gmail.com",
      subject: cancelStaffSubject,
      html: cancelStaffHtml,
    })
  );

  await Promise.allSettled(emails);
}

// ──────────────────────────────────────────
// 予約内容の変更通知メール（お客様宛）
// スタッフ操作の日程変更（api/admin/reschedule）と、お客様ご自身の変更（api/booking/modify）の
// 両方から呼ぶ。従来はどちらもスタッフにしか通知が飛ばず、お客様の手元に変更後の記録が
// 一切残らなかった（2026-08-30 総点検 #2/#3）。
// 取引通知（予約者本人への連絡）なので email_opt_out（マーケ配信停止）は参照しない。
// 予約確認・リマインド・キャンセル通知と同じ扱い。
// 戻り値: お客様へメールを実際に送ったか（宛先なし・送信失敗のときは false）
// ──────────────────────────────────────────
export async function sendReservationChangeEmail(params: {
  reservationId: string;
  customer: { last_name: string; first_name: string | null; email: string | null } | null;
  reservation: {
    plan: string;
    date: string;
    checkin_time: string | null;
    checkout_date: string | null;
    checkout_addon_plan?: string | null;
    checkin_addon_plan?: string | null;
    checkin_addon_from?: string | null;
  };
  changes: string[];
  changedBy: "customer" | "staff";
}): Promise<boolean> {
  const { customer, reservation, changes } = params;
  if (!process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD) return false;
  if (!customer?.email || !customer.email.trim()) return false;
  if (changes.length === 0) return false;

  const planName = PLAN_NAMES[reservation.plan] || reservation.plan;
  const chAddon = addonTexts(reservation);
  const checkinTime = chAddon.ci ? `お預け開始 ${chAddon.ciText}` : reservation.checkin_time?.slice(0, 5) || "";
  const changesHtml = changes
    .map(
      (ch) =>
        `<li style="margin:0 0 6px;font-size:14px;color:#3C200F;line-height:1.7;">${escapeHtml(ch)}</li>`
    )
    .join("");

  // スタッフ操作のときは「お客様が操作していない変更」なので、心当たりがない場合の導線を必ず添える。
  const intro =
    params.changedBy === "staff"
      ? `ご予約の日程を変更いたしましたので、変更後の内容をお送りいたします。<br>
         お心当たりがない場合は、お手数ですがご連絡ください。`
      : `ご予約内容の変更を承りました。<br>
         変更後の内容は以下のとおりです。`;

  try {
    await transporter.sendMail({
      from: `"DogHub箱根仙石原" <narisawa@dog-hub.shop>`,
      replyTo: "info@dog-hub.shop",
      to: customer.email,
      subject: `【DogHub箱根】ご予約内容変更のご確認（${formatDate(reservation.date)}）`,
      html: `<!DOCTYPE html>
<html lang="ja">
<body style="margin:0;padding:0;background:#F7F7F7;font-family:'Helvetica Neue',Arial,'Hiragino Sans',sans-serif;">
<div style="max-width:480px;margin:0 auto;padding:24px 16px;">
  <div style="text-align:center;padding:24px 0 16px;">
    <p style="margin:0;font-size:20px;color:#3C200F;font-weight:600;">DogHub箱根仙石原</p>
  </div>
  <div style="background:white;border-radius:16px;padding:28px 24px;box-shadow:0 1px 3px rgba(0,0,0,0.06);">
    <p style="margin:0 0 20px;font-size:15px;color:#3C200F;line-height:1.8;">
      ${escapeHtml(customer.last_name)} ${escapeHtml(customer.first_name || "")} 様<br><br>
      ${intro}
    </p>
    <div style="padding:16px;background:#F8F5F0;border-radius:10px;margin:0 0 20px;">
      <p style="margin:0 0 10px;font-size:13px;color:#888;font-weight:600;">変更後のご予約</p>
      <table style="font-size:14px;color:#3C200F;border-collapse:collapse;width:100%;">
        <tr><td style="padding:4px 12px 4px 0;color:#888;white-space:nowrap;">プラン</td><td>${planName}</td></tr>
        <tr><td style="padding:4px 12px 4px 0;color:#888;white-space:nowrap;">日程</td><td>${formatDate(reservation.date)}${checkinTime ? ` ${checkinTime}` : ""}</td></tr>
        ${reservation.checkout_date ? `<tr><td style="padding:4px 12px 4px 0;color:#888;white-space:nowrap;">チェックアウト</td><td>${formatDate(reservation.checkout_date)}${chAddon.co ? ` / お迎え ${chAddon.coText}` : ""}</td></tr>` : ""}
      </table>
    </div>
    <div style="padding:16px;background:#FFF7ED;border-radius:10px;margin:0 0 20px;">
      <p style="margin:0 0 8px;font-size:13px;color:#9A3412;font-weight:600;">変更内容</p>
      <ul style="margin:0;padding-left:18px;">${changesHtml}</ul>
    </div>
    <div style="text-align:center;">
      <a href="https://dog-hub.shop/booking/modify/${params.reservationId}" style="display:inline-block;padding:12px 32px;border:1px solid #B87942;color:#B87942;border-radius:8px;text-decoration:none;font-size:14px;">ご予約内容を確認する</a>
    </div>
  </div>
  <div style="text-align:center;padding:20px 0;">
    <p style="margin:0 0 4px;font-size:13px;color:#3C200F;font-weight:600;">DogHub箱根仙石原</p>
    <p style="margin:0 0 4px;font-size:12px;color:#888;">神奈川県足柄下郡箱根町仙石原928-15</p>
    <p style="margin:0 0 4px;font-size:12px;color:#888;">TEL: <a href="tel:0460800290" style="color:#B87942;">0460-80-0290</a></p>
    <p style="margin:0;font-size:12px;color:#888;">営業時間: 金〜火 9:00〜17:00(水・木定休)</p>
  </div>
</div>
</body>
</html>`,
    });
    console.log(`[change-mail] OK reservation=${params.reservationId} by=${params.changedBy}`);
    return true;
  } catch (err) {
    const e = err as Error;
    console.error(`[change-mail] FAILED reservation=${params.reservationId} message=${e.message?.slice(0, 200)}`);
    return false;
  }
}

// ──────────────────────────────────────────
// 「お客様に予約成立が何も届かなかった」ときのスタッフ宛アラート
// LINE予約はメール任意のため、LINE push が失敗しメールも無いと予約が取れたことが
// お客様に一切伝わらない（完全無音）。その1件をスタッフが電話等でフォローできるようにする。
// （2026-08-30 総点検 #5）
// ──────────────────────────────────────────
export async function sendBookingNotifyFailureAlert(params: {
  reservationId: string;
  customerName: string;
  phone: string;
  plan: string;
  date: string;
  checkinTime: string;
}): Promise<void> {
  if (!process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD) return;

  const planName = PLAN_NAMES[params.plan] || params.plan;
  const rows = [
    ["お客様", params.customerName],
    ["電話", params.phone],
    ["プラン", planName],
    ["日程", `${formatDate(params.date)} ${params.checkinTime}`],
  ]
    .map(
      ([k, v]) =>
        `<tr><td style="padding:6px 12px 6px 0;color:#888;white-space:nowrap;">${k}</td><td style="color:#3C200F;">${escapeHtml(v)}</td></tr>`
    )
    .join("");

  const html = `<div style="font-family:sans-serif;max-width:520px;margin:0 auto;padding:20px;">
      <div style="background:#FFF7ED;border:1px solid #FED7AA;border-radius:10px;padding:12px 14px;margin-bottom:18px;">
        <p style="margin:0;color:#C2410C;font-size:15px;font-weight:700;">⚠️ お客様に予約完了の通知が届いていません</p>
        <p style="margin:6px 0 0;color:#9A3412;font-size:13px;">LINEへの送信に失敗し、メールアドレスのご登録もないため、ご予約が取れたことがお客様に伝わっていません。お手数ですがお電話でご連絡をお願いします。</p>
      </div>
      <table style="font-size:14px;border-collapse:collapse;">${rows}</table>
      <p style="margin-top:16px;"><a href="https://dog-hub.shop/admin/reservations/${params.reservationId}" style="color:#B87942;">管理画面で確認する</a></p>
    </div>`;

  const text = [
    "お客様に予約完了の通知が届いていません（LINE送信失敗＋メール未登録）。",
    "",
    `お客様: ${params.customerName}`,
    `電話: ${params.phone}`,
    `プラン: ${planName}`,
    `日程: ${formatDate(params.date)} ${params.checkinTime}`,
    "",
    `管理画面: https://dog-hub.shop/admin/reservations/${params.reservationId}`,
  ].join("\n");

  try {
    await transporter.sendMail({
      from: `"DogHub予約システム" <${process.env.GMAIL_USER}>`,
      to: LINE_ALERT_RECIPIENTS.join(", "),
      subject: `【要対応】${params.customerName}様に予約完了通知が届いていません（${formatDate(params.date)}）`,
      html,
      text,
    });
    console.log(`[notify-failure-alert] OK reservation=${params.reservationId}`);
  } catch (err) {
    const e = err as Error;
    console.error(`[notify-failure-alert] FAILED reservation=${params.reservationId} message=${e.message?.slice(0, 200)}`);
  }
}

// ──────────────────────────────────────────
// LINE要対応アラート（人間対応が必要なLINEメッセージを検知したらスタッフへ通知）
// 目的: 自動FAQで拾えない自由文・非テキスト・受入確認系などを「毎日見るメール」に流し、
//       "開かれないチャット受信箱"での放置を防ぐ。LINE管理画面チャットへの導線つき。
// ──────────────────────────────────────────
const LINE_ALERT_RECIPIENTS = ["narisawa@dog-hub.shop", "koi02121957@gmail.com"];
const LINE_CHAT_URL = "https://manager.line.biz/account/@794wdxyu/chat";

export async function sendLineStaffAlert(params: {
  customerName: string | null; // 顧客マスタと紐付け済みなら氏名、未登録なら null
  lineUserId: string | null;
  messageText: string; // 受信本文。非テキストは「（imageメッセージ）」等
  category: string; // 'フォールバック' | '非テキスト' | 'キャンセル/変更' | '受入確認' 等
}): Promise<void> {
  if (!process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD) {
    console.warn("[line-alert] Email not configured");
    return;
  }

  const who = params.customerName || "お客様（顧客マスタ未登録）";
  // JST表示（Vercelは UTC のため Intl で明示変換）
  const nowJst = new Intl.DateTimeFormat("ja-JP", {
    timeZone: "Asia/Tokyo",
    month: "long",
    day: "numeric",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date());

  const escaped = params.messageText
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  const bodyHtml = escaped.replace(/\r?\n/g, "<br>") || "（本文なし）";
  const uid = params.lineUserId ? `${params.lineUserId.slice(0, 12)}…` : "不明";

  const html = `<!DOCTYPE html>
<html lang="ja">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f7f5f0;font-family:-apple-system,'Hiragino Sans',sans-serif;">
<div style="max-width:560px;margin:0 auto;padding:24px 16px;">
  <div style="background:white;border-radius:16px;padding:24px;">
    <div style="background:#fff7ed;border:1px solid #fed7aa;border-radius:10px;padding:12px 14px;margin-bottom:18px;">
      <p style="margin:0;color:#c2410c;font-size:15px;font-weight:700;">📩 LINEで人間対応が必要なメッセージ</p>
      <p style="margin:6px 0 0;color:#9a3412;font-size:13px;">自動応答で完結しないため、スタッフの返信が必要です。</p>
    </div>

    <table style="width:100%;border-collapse:collapse;font-size:14px;">
      <tr><td style="padding:6px 0;color:#888;width:90px;">相手</td><td style="padding:6px 0;color:#3C200F;font-weight:600;">${who}</td></tr>
      <tr><td style="padding:6px 0;color:#888;">種別</td><td style="padding:6px 0;color:#3C200F;">${params.category}</td></tr>
      <tr><td style="padding:6px 0;color:#888;">受信</td><td style="padding:6px 0;color:#3C200F;">${nowJst}</td></tr>
      <tr><td style="padding:6px 0;color:#888;">LINE ID</td><td style="padding:6px 0;color:#888;font-size:12px;">${uid}</td></tr>
    </table>

    <div style="margin-top:16px;padding:14px 16px;background:#f7f5f0;border-radius:10px;">
      <p style="margin:0 0 6px;font-size:12px;color:#888;font-weight:600;">メッセージ内容</p>
      <p style="margin:0;font-size:15px;color:#3C200F;line-height:1.8;">${bodyHtml}</p>
    </div>

    <div style="margin-top:20px;text-align:center;">
      <a href="${LINE_CHAT_URL}" style="display:inline-block;padding:12px 28px;background:#06C755;color:white;border-radius:8px;text-decoration:none;font-size:14px;font-weight:600;">LINEで返信する</a>
      <p style="margin:8px 0 0;font-size:12px;color:#888;">LINE公式アカウント管理画面のチャットが開きます</p>
    </div>
  </div>
  <p style="text-align:center;margin:14px 0 0;font-size:11px;color:#bbb;">DogHub箱根仙石原 / LINE自動アラート</p>
</div>
</body>
</html>`;

  const text = [
    "LINEで人間対応が必要なメッセージが届きました。",
    "",
    `相手: ${who}`,
    `種別: ${params.category}`,
    `受信: ${nowJst}`,
    `LINE userId: ${params.lineUserId ?? "不明"}`,
    "",
    "メッセージ:",
    params.messageText || "（本文なし）",
    "",
    `LINEで返信（管理画面チャット）: ${LINE_CHAT_URL}`,
  ].join("\n");

  try {
    await transporter.sendMail({
      from: `"DogHub LINE" <${process.env.GMAIL_USER}>`,
      to: LINE_ALERT_RECIPIENTS.join(", "),
      subject: `【LINE要対応】${who}（${params.category}）`,
      html,
      text,
    });
    console.log(`[line-alert] OK category=${params.category} who=${who}`);
  } catch (err) {
    const e = err as Error;
    console.error(`[line-alert] FAILED category=${params.category} message=${e.message?.slice(0, 200)}`);
  }
}

// ──────────────────────────────────────────
// ウィンバック / 季節先行案内メール（リピートエンジン）
// 過去にご利用いただいた顧客への"取引関係に基づく"案内メール。
// 特定電子メール法に準拠し、送信者情報＋配信停止導線を必ず末尾に付与する。
// ──────────────────────────────────────────
const SITE_URL = "https://dog-hub.shop";

function esc(s: string): string {
  return (s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// ウィンバック文面テンプレート。
//  harvest   ＝ 夏の利用経験者向け「おかえり」型（もとのB-3）
//  discovery ＝ 他季節の利用者向け「夏の箱根という提案」型（星野トマム式＝夏に来る理由を売る）
export type WinbackTemplate = "harvest" | "discovery";

const WINBACK_SUBJECTS: Record<WinbackTemplate, string> = {
  harvest: "夏・連休のお預かり、承っています｜DogHub箱根仙石原",
  discovery: "犬と過ごす、夏の箱根・仙石原という選択｜DogHub箱根仙石原",
};

export function winbackSubject(template: WinbackTemplate): string {
  return WINBACK_SUBJECTS[template];
}

// 本文段落（テキスト用・宛名とフッターは共通シェルが付与）
function winbackBodyText(template: WinbackTemplate): string[] {
  if (template === "discovery") {
    return [
      "DogHub箱根仙石原です。以前はわんちゃんとご一緒にご利用いただき、ありがとうございました。",
      "今日は少し、“夏の箱根”のご提案です。仙石原は標高およそ700m。真夏でも朝晩はすずしく、日中もアスファルトの照り返しがきびしい街なかとはずいぶん違います。肉球への負担が気になる季節こそ、高原の風の通る場所で過ごす休日はいかがでしょうか。",
      "観光やお食事の間の数時間のお預かりから、ご宿泊まで。「預けている間に、飼い主さまだけでゆっくり観光」も、「涼しい高原で愛犬と一緒に」も、どちらもこの季節の箱根らしい過ごし方です。",
      "8月のお盆や9月の連休は例年混み合う時期です。お盆や連休のお預かりも承っておりますので、ご予定が決まりましたら、お早めにご予約いただけますと安心です。",
      "スタッフ一同、またお会いできるのを楽しみにしております。",
    ];
  }
  return [
    "DogHub箱根仙石原です。以前はわんちゃんとご一緒にご利用いただきありがとうございました。",
    "箱根はこれから夏本番。標高の高い仙石原は避暑地として過ごしやすく、わんちゃん連れの旅行にちょうど良い季節です。8月のお盆や9月の連休は例年混み合う時期ですので、ご予定が決まりましたら、お早めにご予約いただけますと安心です。",
    "観光やお食事の間の数時間のお預かりから、ご宿泊まで。「預けている間に、飼い主さまだけでゆっくり観光」という箱根の楽しみ方も、ぜひどうぞ。",
    "スタッフ一同、またお会いできるのを楽しみにしております。",
  ];
}

// 本文段落（HTML用・軽い<strong>強調を含む。ハードコード文字列なのでエスケープ不要）
function winbackBodyHtml(template: WinbackTemplate): string[] {
  if (template === "discovery") {
    return [
      "DogHub箱根仙石原です。以前はわんちゃんとご一緒にご利用いただき、ありがとうございました。",
      "今日は少し、“夏の箱根”のご提案です。仙石原は<strong>標高およそ700m</strong>。真夏でも朝晩はすずしく、日中もアスファルトの照り返しがきびしい街なかとはずいぶん違います。肉球への負担が気になる季節こそ、高原の風の通る場所で過ごす休日はいかがでしょうか。",
      "観光やお食事の間の<strong>数時間のお預かり</strong>から、<strong>ご宿泊</strong>まで。「預けている間に、飼い主さまだけでゆっくり観光」も、「涼しい高原で愛犬と一緒に」も、どちらもこの季節の箱根らしい過ごし方です。",
      "8月のお盆や9月の連休は例年混み合う時期です。お盆や連休のお預かりも承っておりますので、ご予定が決まりましたら、お早めにご予約いただけますと安心です。",
      "スタッフ一同、またお会いできるのを楽しみにしております。",
    ];
  }
  return [
    "DogHub箱根仙石原です。以前はわんちゃんとご一緒にご利用いただきありがとうございました。",
    "箱根はこれから夏本番。標高の高い仙石原は避暑地として過ごしやすく、わんちゃん連れの旅行にちょうど良い季節です。8月のお盆や9月の連休は例年混み合う時期ですので、ご予定が決まりましたら、お早めにご予約いただけますと安心です。",
    "観光やお食事の間の<strong>数時間のお預かり</strong>から、<strong>ご宿泊</strong>まで。「預けている間に、飼い主さまだけでゆっくり観光」という箱根の楽しみ方も、ぜひどうぞ。",
    "スタッフ一同、またお会いできるのを楽しみにしております。",
  ];
}

/** ウィンバック本文（プレーンテキスト・宛名＋本文＋特電法フッター＋配信停止） */
function buildWinbackText(template: WinbackTemplate, customerName: string, bookingUrl: string, unsubscribeUrl: string): string {
  const name = customerName ? `${customerName}様` : "お客様";
  const body = winbackBodyText(template).join("\n\n");
  return `${name}

${body}

▷ ご予約はこちら: ${bookingUrl}
▷ お電話でのご相談: 0460-80-0290

────────────────────
DogHub箱根仙石原
神奈川県足柄下郡箱根町仙石原928-15
TEL: 0460-80-0290 ／ 営業時間: 金〜火 9:00〜17:00（水・木定休）
Instagram: @doghub.hakone__

※このメールは、以前DogHubをご利用いただいた際にご登録のメールアドレスへお送りしています。
　今後のご案内が不要な場合は、下記よりお手続きください。
　配信停止: ${unsubscribeUrl}
────────────────────`;
}

/** ウィンバックHTML（ブランド体裁＋特電法フッター＋配信停止リンク・テンプレート差し替え式） */
function buildWinbackEmailHtml(template: WinbackTemplate, customerName: string, bookingUrl: string, unsubscribeUrl: string): string {
  const name = customerName ? `${esc(customerName)}様` : "お客様";
  const paras = winbackBodyHtml(template)
    .map(
      (p, i, arr) =>
        `    <p style="margin:0 0 ${i === arr.length - 1 ? 24 : 16}px;font-size:15px;color:#3C200F;line-height:1.9;">${p}</p>`,
    )
    .join("\n");
  return `<!DOCTYPE html>
<html lang="ja">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f7f5f0;font-family:-apple-system,'Hiragino Sans',sans-serif;">
<div style="max-width:560px;margin:0 auto;padding:24px 16px;">

  <!-- ヘッダー -->
  <div style="text-align:center;margin-bottom:24px;">
    <div style="display:inline-block;background:#3C200F;border-radius:10px;padding:10px 24px;">
      <span style="color:white;font-size:20px;font-weight:700;letter-spacing:2px;">DogHub</span>
    </div>
    <p style="color:#8F7B65;font-size:13px;margin:8px 0 0;">箱根仙石原</p>
  </div>

  <!-- 本文 -->
  <div style="background:white;border-radius:16px;padding:28px 24px;margin-bottom:16px;">
    <p style="margin:0 0 16px;font-size:15px;color:#3C200F;line-height:1.9;">${name}</p>
${paras}

    <div style="text-align:center;margin:24px 0 8px;">
      <a href="${bookingUrl}" style="display:inline-block;background:#B87942;color:white;text-decoration:none;font-size:15px;font-weight:600;padding:13px 32px;border-radius:10px;">ご予約はこちら</a>
    </div>
    <p style="margin:12px 0 0;font-size:13px;color:#888;line-height:1.8;text-align:center;">
      お電話でのご相談は <a href="tel:0460800290" style="color:#B87942;text-decoration:none;">0460-80-0290</a> まで
    </p>
  </div>

  <!-- フッター（特定電子メール法：送信者情報＋配信停止） -->
  <div style="text-align:center;padding:16px 8px;">
    <p style="margin:0 0 4px;font-size:13px;color:#3C200F;font-weight:600;">DogHub箱根仙石原</p>
    <p style="margin:0 0 4px;font-size:12px;color:#888;">神奈川県足柄下郡箱根町仙石原928-15</p>
    <p style="margin:0 0 4px;font-size:12px;color:#888;">TEL: <a href="tel:0460800290" style="color:#B87942;">0460-80-0290</a> ／ 営業時間: 金〜火 9:00〜17:00（水・木定休）</p>
    <p style="margin:0 0 12px;font-size:12px;color:#888;">Instagram: @doghub.hakone__</p>
    <p style="margin:0;font-size:11px;color:#aaa;line-height:1.7;">
      このメールは、以前DogHubをご利用いただいた際にご登録のメールアドレスへお送りしています。<br>
      今後のご案内が不要な場合は <a href="${unsubscribeUrl}" style="color:#999;text-decoration:underline;">配信停止</a> よりお手続きください。
    </p>
  </div>
</div>
</body>
</html>`;
}

/**
 * ウィンバックメール送信（1通）。
 * template で文面を出し分ける（harvest＝夏経験者向け／discovery＝他季節客向け「夏の提案」）。
 * 戻り値は成功可否（呼び出し側で送信ログに記録する）。
 */
export async function sendWinbackEmail(
  params: {
    to: string;
    customerName: string;
    unsubscribeToken: string;
    campaignKey: string;
    template?: WinbackTemplate;
  },
  // 一括送信時はリクエスト専用トランスポート（createBulkTransport）を渡す。
  // 省略時はモジュール共有トランスポート（テスト送信・単発用）。
  transport?: MailTransport,
): Promise<void> {
  if (!process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD) {
    throw new Error("Gmailの設定がされていません");
  }
  const mailer = transport ?? transporter;
  const template = params.template ?? "harvest";
  const token = encodeURIComponent(params.unsubscribeToken);
  const bookingUrl = `${SITE_URL}/booking?utm_source=email&utm_medium=crm&utm_campaign=${encodeURIComponent(params.campaignKey)}`;
  // 可視リンク＝確認ページ（人間向け）。ヘッダ＝POST受けAPI（メールクライアントのワンクリック用）。
  const unsubscribeUrl = `${SITE_URL}/unsubscribe?token=${token}`;
  const unsubscribeApiUrl = `${SITE_URL}/api/email/unsubscribe?token=${token}`;

  const subject = WINBACK_SUBJECTS[template];
  const html = buildWinbackEmailHtml(template, params.customerName, bookingUrl, unsubscribeUrl);
  const text = buildWinbackText(template, params.customerName, bookingUrl, unsubscribeUrl);

  await mailer.sendMail({
    from: `"DogHub箱根仙石原" <${process.env.GMAIL_USER}>`,
    replyTo: "info@dog-hub.shop",
    to: params.to,
    subject,
    html,
    text,
    // 配信停止をメールクライアントのUIからもワンクリックで行えるように（RFC 8058 / Gmail一括送信者要件）
    headers: {
      "List-Unsubscribe": `<${unsubscribeApiUrl}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    },
  });
}

// ──────────────────────────────────────────
// LINE連携の完了通知（お客様向け）
// 身に覚えのない連携（＝他人が電話番号を騙って紐付けた場合）に本人が気づけるようにするための
// セキュリティ通知。紐付け成立時に必ず送る。送信失敗は紐付け処理自体を妨げない設計。
// ──────────────────────────────────────────
export async function sendLineLinkNoticeEmail(params: {
  to: string;
  customerName: string;
}): Promise<void> {
  if (!process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD) {
    throw new Error("Gmailの設定がされていません");
  }

  const subject = "LINEアカウントを連携しました｜DogHub箱根仙石原";
  const text = `${params.customerName} 様

いつもDogHub箱根仙石原をご利用いただき、ありがとうございます。

お客様のLINEアカウントと、当店のお客様情報の連携が完了しました。
今後、ご予約の確認やお知らせをLINEでもお送りできるようになります。

※お心当たりのない場合は、お手数ですがこのメールへのご返信、
　またはお電話（0460-80-0290）にてお知らせください。すぐに解除いたします。

────────────────
DogHub箱根仙石原
神奈川県足柄下郡箱根町仙石原928-15
TEL: 0460-80-0290
${SITE_URL}
────────────────`;

  const html = `<!DOCTYPE html><html lang="ja"><body style="margin:0;padding:0;background:#f7f5f0;">
<div style="max-width:600px;margin:0 auto;padding:24px 16px;font-family:'Hiragino Sans','Yu Gothic UI',sans-serif;color:#3c200f;line-height:1.8;">
  <p style="font-size:16px;margin:0 0 20px;">${escapeHtml(params.customerName)} 様</p>
  <p style="margin:0 0 16px;">いつもDogHub箱根仙石原をご利用いただき、ありがとうございます。</p>
  <p style="margin:0 0 16px;">お客様のLINEアカウントと、当店のお客様情報の連携が完了しました。<br>
  今後、ご予約の確認やお知らせをLINEでもお送りできるようになります。</p>
  <div style="background:#f4ead3;border-radius:8px;padding:14px 16px;margin:24px 0;font-size:14px;">
    お心当たりのない場合は、お手数ですがこのメールへのご返信、またはお電話（0460-80-0290）にてお知らせください。すぐに解除いたします。
  </div>
  <hr style="border:none;border-top:1px solid #e5ddd8;margin:24px 0;">
  <p style="font-size:12px;color:#97826f;margin:0;">
    DogHub箱根仙石原<br>
    神奈川県足柄下郡箱根町仙石原928-15<br>
    TEL: 0460-80-0290<br>
    <a href="${SITE_URL}" style="color:#8a5426;">${SITE_URL}</a>
  </p>
</div></body></html>`;

  await transporter.sendMail({
    from: `"DogHub箱根仙石原" <${process.env.GMAIL_USER}>`,
    replyTo: "info@dog-hub.shop",
    to: params.to,
    subject,
    html,
    text,
  });
}
