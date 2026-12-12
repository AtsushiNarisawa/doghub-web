import { NextRequest, NextResponse } from "next/server";
import { after } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "crypto";
import type { BookingFormData } from "@/types/booking";
import { sanitizeAttribution } from "@/lib/attribution";
import { findCheckoutAddon, findCheckinAddon, normalizeCheckinAddonFrom, normalizeCheckoutTime } from "@/types/booking";
import { sendBookingEmails, sendBookingNotifyFailureAlert } from "@/lib/email";
import { buildBookingConfirmMessage } from "@/lib/line";
import { sendLinePushAndRecord } from "@/lib/line-store";
import { buildLineLinkUrl } from "@/lib/link-token";
import { exceedsRoomLimit, WEB_ROOM_LIMIT, PHYSICAL_ROOM_LIMIT } from "@/lib/capacity";
import { getJstToday, getJstHour } from "@/lib/datetime";
import {
  isLateBooking,
  afternoonOnlyDatesToCheck,
  findAfternoonOnlyViolation,
  afternoonOnlyCustomerMessage,
  capacityFootprint,
  diffFootprint,
  checkoutAddonBlockReason,
  findWebStopViolation,
  webStopDatesToCheck,
  webStopCustomerMessage,
  checkoutAddonCustomerMessage,
  checkoutAddonStaffMessage,
  checkoutExtensionBlockReason,
  checkoutExtensionCustomerMessage,
} from "@/lib/booking-rules";
import { applyCapacityDelta } from "@/lib/capacity-server";
import { isDefaultClosedWeekday } from "@/lib/business-days";
import { ageFromBirthDate } from "@/lib/dog-age";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

// 本番以外（プレビュー環境・ローカル開発）からの予約書き込みを止める安全弁。
//
// 予約データベースは本番もプレビューも同じ1つを見ているため、プレビューでの試し送信が
// そのまま本当の予約として登録され、確認メールやLINE通知まで飛んでしまう状態だった（総点検 #26）。
//
// 設計方針は「本番は絶対に止めない（fail-open）」。
// 止めるのは「ここは本番ではない」と積極的に分かったときだけで、判定材料が取れないときは通す。
// そのため、環境変数が何かの拍子に読めなくなっても本番の予約が止まることはない。
// ローカルで書き込みまで通して試したいときは .env.local に ALLOW_NONPROD_BOOKING_WRITE=1 を置く。
function blockedNonProductionEnv(): string | null {
  if (process.env.ALLOW_NONPROD_BOOKING_WRITE === "1") return null;
  // Vercel のプレビューデプロイ（本番以外のデプロイ）
  const vercelEnv = process.env.VERCEL_ENV;
  if (vercelEnv === "preview" || vercelEnv === "development") return vercelEnv;
  // ローカルの開発サーバー（npm run dev）
  const nodeEnv = process.env.NODE_ENV;
  if (nodeEnv === "development" || nodeEnv === "test") return "development";
  return null;
}

// ワンちゃんの生年月（"YYYY-MM"）から、DBに書く値を作る。
// 🔴 年齢を数値で持つと時間が経っても増えない（2026-09-21 CEO指摘）。生年月があれば
//    それを正本にし、age/age_months は「いま何歳か」を計算して入れる（既存の画面・
//    15kg判定などが age を読むため、空にはしない）。判定式は lib/dog-age.ts が正本。
//    生年月が分からない方（保護犬など）は従来どおり申告された年齢をそのまま保存する。
function dogAgeFields(dog: { birth_month?: string; birth_unknown?: boolean; age?: string; age_months?: string }) {
  const birth = !dog.birth_unknown && dog.birth_month ? `${dog.birth_month}-01` : null;
  const computed = ageFromBirthDate(birth);
  if (birth && computed) {
    return { birth_date: birth, age: computed.years, age_months: computed.years === 0 ? computed.months : null };
  }
  return {
    birth_date: null,
    age: dog.age ? parseInt(dog.age) : null,
    age_months: dog.age === "0" && dog.age_months ? parseInt(dog.age_months) : null,
  };
}

// 直近の送信を追跡（二重送信防止）
const recentSubmissions = new Map<string, number>();

function isDuplicate(body: BookingFormData): boolean {
  const key = `${body.customer.phone}-${body.date}-${body.plan}`;
  const now = Date.now();
  const last = recentSubmissions.get(key);
  if (last && now - last < 30000) return true; // 30秒以内の同一予約をブロック
  recentSubmissions.set(key, now);
  // 古いエントリを掃除（5分以上前）
  for (const [k, t] of recentSubmissions) {
    if (now - t > 300000) recentSubmissions.delete(k);
  }
  return false;
}

export async function POST(req: NextRequest) {
  try {
    const nonProdEnv = blockedNonProductionEnv();
    if (nonProdEnv) {
      console.warn(`[booking] 本番以外の環境(${nonProdEnv})からの予約送信をブロックしました`);
      return NextResponse.json(
        {
          error:
            "こちらは動作確認用の環境のため、ご予約は登録されません。お手数ですが https://dog-hub.shop/booking からご予約ください。",
        },
        { status: 403 }
      );
    }

    const body: BookingFormData = await req.json();

    // バリデーション（重複チェックの前に実行）
    if (!body.plan || !body.date || !body.checkin_time) {
      return NextResponse.json({ error: "プラン・日程情報が不足しています" }, { status: 400 });
    }

    // stayプランはチェックアウト日が必須かつチェックイン日の翌日以降であること。
    // CO<=CI（空・同日・逆転）だと宿泊期間ループ(while d<end)が0回になり、休業日チェック・
    // 容量チェック・daily_capacity更新を全てすり抜け、容量ゼロの宿泊予約が成立してしまうため
    // ここで弾く（body.date/checkout_date は "YYYY-MM-DD" 文字列なので辞書順比較で日付の大小を判定）。
    if (body.plan === "stay" && (!body.checkout_date || body.checkout_date <= body.date)) {
      return NextResponse.json({ error: "チェックアウト日はチェックイン日の翌日以降を選択してください" }, { status: 400 });
    }

    // 宿泊に付ける半日・1日（2026-11-22〜 選んだ時点で枠を確保して確定する）。
    // 11-22 より前のフォームを開いたままのお客様は *_request の項目名で送ってくるので読み替える。
    const rawCoAddon = body.checkout_addon || body.checkout_addon_request || "";
    const rawCiAddon = body.checkin_addon || body.checkin_addon_request || "";
    // 宿泊以外で送られてきた値は無視する（プランを切り替えたときの残り。フォームでは消している）
    const checkoutAddon = body.plan === "stay" ? findCheckoutAddon(rawCoAddon) : null;
    const checkinAddon = body.plan === "stay" ? findCheckinAddon(rawCiAddon) : null;
    if (body.plan === "stay" && ((rawCoAddon && !checkoutAddon) || (rawCiAddon && !checkinAddon))) {
      return NextResponse.json({ error: "半日・1日のお預かりの内容が正しくありません" }, { status: 400 });
    }
    // 同じ側で「時間の延長（早預かり）」と同時には持たない（DB の制約でも止めている）
    if ((checkoutAddon && body.checkout_extension) || (checkinAddon && body.checkin_extension)) {
      return NextResponse.json(
        { error: "半日・1日のお預かりと時間の延長は、同じ側では一緒に選べません" },
        { status: 400 },
      );
    }
    // チェックイン前の開始時刻: 半日は10:00固定・1日は 07:00/08:00/09:00。
    // 古いフォーム（開始時刻の欄が無い）からの1日は、従来の 9:00 として受ける。
    const checkinAddonFrom = checkinAddon
      ? normalizeCheckinAddonFrom(
          checkinAddon.plan,
          body.checkin_addon_from || (body.checkin_addon_request && !body.checkin_addon ? "09:00" : ""),
        )
      : null;
    if (checkinAddon && !checkinAddonFrom) {
      return NextResponse.json({ error: "チェックイン前の1日お預かりの開始時刻をお選びください" }, { status: 400 });
    }
    // チェックイン前の半日・1日があるときの到着時刻は 14:00 に揃えて保存する。
    // 実際のお預けは checkin_addon_from から。checkin_time に早い時刻を入れると
    // 午後から営業の判定や一意制約が別の意味で動いてしまうため（計画書 §1-2）。
    if (checkinAddon) body.checkin_time = "14:00";

    // サーバー側：前日17時まで受付（当日予約不可）— スタッフ入力（source: phone）は制限なし
    // Vercel サーバーは UTC で動くため、JST 9時以降に new Date() からローカル日付を作ると
    // 1日ズレて「翌日予約が当日扱い」になるバグがあった（2026-05-03 修正）。
    // body.date は "YYYY-MM-DD" 文字列なので、JST 基準の今日も文字列で取得して直接比較する。
    const isStaffBooking = body.source === "phone";
    const todayJST = getJstToday();
    const jstHour = getJstHour();

    // 当日予約: お客様はブロック、スタッフはOK
    if (!isStaffBooking && body.date <= todayJST) {
      return NextResponse.json({ error: "当日のご予約はお電話（0460-80-0290）にてお願いいたします" }, { status: 400 });
    }
    // 前日17時以降の翌日予約: 仮予約として受付（フラグを立てる）。
    // 判定式は lib/booking-rules.ts が正本で、お客様側の3画面もこれと同じ関数を呼ぶ（総点検 #27）。
    const isLateBookingFlag = !isStaffBooking && isLateBooking(body.date, todayJST, jstHour);

    // サーバー側：定休日チェック（水=3, 木=4）。曜日の値と JST 曜日の求め方は
    // lib/business-days.ts が正本（総点検 #29 で8箇所のハードコードを集約）。
    // CI日の営業日チェック（定休日 + 臨時休業/臨時営業をdaily_capacityで判定）
    const isRegularClosed = isDefaultClosedWeekday(body.date);
    const { data: ciCap } = await supabase
      .from("daily_capacity")
      .select("closed, web_closed")
      .eq("date", body.date)
      .maybeSingle();

    const isClosed = ciCap ? ciCap.closed : isRegularClosed;
    if (isClosed) {
      return NextResponse.json({ error: isRegularClosed ? "チェックイン日が定休日です" : `${body.date}は臨時休業です` }, { status: 400 });
    }

    // Web受付停止（web_closed）: お客様のWeb/LINE予約だけ止め、電話のお問い合わせで受ける運用フラグ。
    // closed（臨時休業）と違い店は開いているので、スタッフ入力(source=phone)はここを通す。
    // フェイルセーフ: 値が取れない/列が無い場合は止めない（誤ブロックで予約を失う損失の方が大きい）。
    if (!isStaffBooking && ciCap?.web_closed === true) {
      return NextResponse.json(
        { error: `${body.date}は満席です。お手数ですがお電話（0460-80-0290）でお問い合わせください` },
        { status: 400 },
      );
    }

    // サーバー側：宿泊期間中の休業日チェック（CI日〜CO前日。CO日は除外）
    // 定休日 + 臨時休業の両方を考慮
    if (body.plan === "stay" && body.checkout_date) {
      // CO日を除外した泊まる各日（footprint の stay_booked と同じ日）
      const datesToCheck = capacityFootprint({ plan: "stay", date: body.date, checkout_date: body.checkout_date })
        .map((it) => it.date);

      if (datesToCheck.length > 0) {
        const { data: capData } = await supabase
          .from("daily_capacity")
          .select("date, closed, web_closed")
          .in("date", datesToCheck);

        const closedDates = datesToCheck.filter((date) => {
          const cap = capData?.find((r) => r.date === date);
          // daily_capacityにレコードがあればそのclosed値を使う、なければ曜日で判定
          return cap ? cap.closed : isDefaultClosedWeekday(date);
        });

        if (closedDates.length > 0) {
          return NextResponse.json({ error: "お預かり期間中に休業日が含まれています" }, { status: 400 });
        }

        // 滞在期間に1日でもWeb受付停止日が含まれるなら、その滞在はWebで取らない
        // （その日の頭数が増えるため。スタッフ入力は上と同じくここも通す）
        if (!isStaffBooking) {
          const webClosedDates = datesToCheck.filter(
            (date) => capData?.find((r) => r.date === date)?.web_closed === true,
          );
          if (webClosedDates.length > 0) {
            return NextResponse.json(
              { error: `お預かり期間中の${webClosedDates.join("・")}が満席です。お手数ですがお電話（0460-80-0290）でお問い合わせください` },
              { status: 400 },
            );
          }
        }
      }
    }

    // 午後から営業（宿泊のみ）の日: お客様の日帰り・14時前のお預け・前夜からの宿泊を止める。
    // 判定式は lib/booking-rules.ts が正本（予約フォームも同じ関数を呼ぶ）。
    // スタッフ入力(source=phone)は管理画面で警告を見たうえで入れるので、ここでは止めない。
    // afternoon_only は他の列と別の問い合わせにしている＝この列が読めなくても
    // 上の休業判定は巻き込まれない。読めなければ止めない（web_closed と同じフェイルセーフ）。
    if (!isStaffBooking) {
      const aoInput = {
        plan: body.plan,
        date: body.date,
        checkoutDate: body.checkout_date,
        checkinTime: body.checkin_time,
        // チェックイン前の半日・1日も「14時より前のお預け」なので早預かりと同じに扱う
        checkinExtensionFrom: body.checkin_extension ? body.checkin_extension_from : checkinAddonFrom,
      };
      const { data: aoRows } = await supabase
        .from("daily_capacity")
        .select("date")
        .in("date", afternoonOnlyDatesToCheck(aoInput))
        .eq("afternoon_only", true);
      const aoDates = new Set((aoRows || []).map((r) => r.date));
      const aoViolation = findAfternoonOnlyViolation(aoInput, (d) => aoDates.has(d));
      if (aoViolation) {
        return NextResponse.json({ error: afternoonOnlyCustomerMessage(aoViolation) }, { status: 400 });
      }

      // 種類ごとのWeb受付停止（宿泊だけ・1日だけ・半日だけ・2026-11-29）。判定式は lib/booking-rules.ts が正本。
      // 読めなければ止めない（web_closed・afternoon_only と同じフェイルセーフ）。
      const wsInput = {
        plan: body.plan,
        date: body.date,
        checkoutDate: body.checkout_date,
        checkoutAddon: checkoutAddon?.plan ?? null,
      };
      const { data: wsRows } = await supabase
        .from("daily_capacity")
        .select("date, web_stop_stay, web_stop_8h, web_stop_4h")
        .in("date", webStopDatesToCheck(wsInput));
      const wsViolation = findWebStopViolation(wsInput, (d) => wsRows?.find((r) => r.date === d) ?? null);
      if (wsViolation) {
        return NextResponse.json({ error: webStopCustomerMessage(wsViolation) }, { status: 400 });
      }
    }

    // sex はお客様フォームでは必須、スタッフ入力（source: phone）では任意（既存犬の上書き防止）
    const sexRequired = !isStaffBooking;
    if (!body.dogs.length || body.dogs.some((d) => !d.name?.trim() || !d.breed?.trim() || !d.weight?.trim() || (sexRequired && !d.sex))) {
      return NextResponse.json({ error: "ワンちゃん情報が不足しています" }, { status: 400 });
    }
    // 体重が数値であること
    if (body.dogs.some((d) => isNaN(parseFloat(d.weight)) || parseFloat(d.weight) <= 0 || parseFloat(d.weight) > 100)) {
      return NextResponse.json({ error: "ワンちゃんの体重を正しく入力してください" }, { status: 400 });
    }
    const c = body.customer;
    if (!c.last_name?.trim() || !c.phone?.trim()) {
      return NextResponse.json({ error: "お客様情報が不足しています" }, { status: 400 });
    }
    // 名前のtrim（前後空白除去）
    c.last_name = c.last_name.trim();
    c.first_name = (c.first_name || "").trim();
    c.last_name_kana = (c.last_name_kana || "").trim();
    c.first_name_kana = (c.first_name_kana || "").trim();
    body.dogs.forEach((d) => {
      d.name = d.name.trim();
      d.breed = d.breed.trim();
      d.weight = d.weight.trim();
    });

    // 電話番号正規化（全角→半角、ハイフン・スペース除去、+81→0）
    c.phone = c.phone
      .replace(/[０-９]/g, (s) => String.fromCharCode(s.charCodeAt(0) - 0xfee0))
      .replace(/[-\s‐ー－]/g, "")
      .replace(/^\+81/, "0");
    if (!/^0\d{9,10}$/.test(c.phone)) {
      return NextResponse.json({ error: "電話番号は10〜11桁の半角数字でご入力ください" }, { status: 400 });
    }

    // メールアドレスの全角→半角変換 + 形式チェック
    if (c.email) {
      c.email = c.email
        .replace(/＠/g, "@")
        .replace(/．/g, ".")
        .replace(/[Ａ-Ｚａ-ｚ０-９]/g, (s) => String.fromCharCode(s.charCodeAt(0) - 0xfee0))
        .trim()
        .toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email)) {
        return NextResponse.json({ error: "メールアドレスの形式が正しくありません" }, { status: 400 });
      }
    }

    // 二重送信チェック（DB書き込み前に実行）
    // インメモリのため複数Vercelインスタンス間では完璧ではないが、
    // 同一インスタンス内の連続送信は防げる
    if (isDuplicate(body)) {
      return NextResponse.json({ error: "同じ内容の予約が直前に送信されています。しばらくお待ちください。" }, { status: 429 });
    }

    // サーバー側：容量チェック（頭数=部屋の物理プールで判定）
    // Web客は運用上限15で満席とし、スタッフ入力(source=phone)は物理上限19まで受付可能にする
    // （満席のお問い合わせをスタッフが手動で受けられるようにするソフト上限。2026-07-13 CEO決定）。
    // 対象の日は lib/booking-rules.ts の capacityFootprint が正本（宿泊＝CI日〜CO前日、
    // チェックアウト後の半日・1日があれば CO日も）。ここは事前の案内用で、最終の判定は
    // 予約作成後の apply_capacity_delta（DB 関数）が原子的に行う。
    const dogCount = body.dogs.length;
    const roomLimit = isStaffBooking ? PHYSICAL_ROOM_LIMIT : WEB_ROOM_LIMIT;
    const footprint = capacityFootprint({
      plan: body.plan,
      date: body.date,
      checkout_date: body.plan === "stay" ? body.checkout_date : null,
      dog_count: dogCount,
      checkout_addon_plan: checkoutAddon?.plan ?? null,
    });

    // チェックアウト日に半日・1日を付けられるか（定休日・臨時休業はスタッフも不可／
    // Web受付停止・満席はお客様のみ不可。11-22 CEO 決定）
    if (checkoutAddon && body.checkout_date) {
      const { data: coRow } = await supabase
        .from("daily_capacity")
        .select("closed, web_closed, day_booked, stay_booked")
        .eq("date", body.checkout_date)
        .maybeSingle();
      const reason = checkoutAddonBlockReason(body.checkout_date, coRow, {
        isStaff: isStaffBooking,
        addDogs: dogCount,
        limit: roomLimit,
      });
      if (reason) {
        return NextResponse.json(
          {
            error: isStaffBooking
              ? checkoutAddonStaffMessage(reason, body.checkout_date)
              : checkoutAddonCustomerMessage(reason, body.checkout_date),
          },
          { status: 400 },
        );
      }
    }

    // チェックアウト後の時間の延長: チェックアウト日が定休日・臨時休業なら付けられない
    // （お引き取りは 9:00〜11:00 だけ・2026-11-27 CEO）。判定は半日・1日と同じ正本。
    // お客様の経路だけで止める（スタッフ入力 source=phone は例外対応の余地を残す）。
    // 延長は枠を押さえないので Web受付停止・満席は対象外。
    // フェイルセーフ: その日の行が読めないとき（エラー）は止めない（誤ブロックで予約を失う方が大きい）。
    if (!isStaffBooking && body.plan === "stay" && body.checkout_date && body.checkout_extension && body.checkout_extension_until) {
      const { data: coRow, error: coErr } = await supabase
        .from("daily_capacity")
        .select("closed")
        .eq("date", body.checkout_date)
        .maybeSingle();
      const reason = coErr ? null : checkoutExtensionBlockReason(body.checkout_date, coRow);
      if (reason) {
        return NextResponse.json(
          { error: checkoutExtensionCustomerMessage(reason, body.checkout_date) },
          { status: 400 },
        );
      }
    }

    {
      const datesToCheck = [...new Set(footprint.map((it) => it.date))];
      // 各日の合計使用部屋数（day_booked + stay_booked）+ 追加頭数 が上限を超えないこと
      // （Web=15 / スタッフ=19）
      for (const date of datesToCheck) {
        const { data: cap } = await supabase
          .from("daily_capacity")
          .select("day_booked, stay_booked, closed")
          .eq("date", date)
          .maybeSingle();

        if (cap) {
          if (cap.closed) {
            return NextResponse.json({ error: `${date}は臨時休業です` }, { status: 400 });
          }
          if (exceedsRoomLimit(cap, dogCount, roomLimit)) {
            return NextResponse.json(
              { error: `${date}は満席です。お問い合わせください（TEL 0460-80-0290）` },
              { status: 400 },
            );
          }
        }
      }
    }

    // 電話番号正規化
    const normalizedPhone = c.phone.replace(/[-\s]/g, "");

    // 1. 顧客の upsert（電話番号で既存チェック）
    // line_id も取るのは、予約確認メールにLINE連携リンクを載せるかの判定に使うため
    // （既に紐付いている方には案内を出さない。2026-08-30 総点検 #6）。
    const { data: existingCustomer } = await supabase
      .from("customers")
      .select("id, line_id")
      .eq("phone", normalizedPhone)
      .maybeSingle();

    // 既にLINEと紐付いている（DBに line_id がある、またはこの予約自体がLIFF経由）
    const alreadyLinkedToLine = !!(existingCustomer?.line_id || body.line_id);

    let customerId: string;

    if (existingCustomer) {
      // 既存顧客：入力があった項目だけを更新する（空値では既存値を上書きしない）。
      //
      // 2026-08-30 発見のデータ消失バグの本丸。従来はここで無条件UPDATEしていたため、
      // 管理画面の電話予約（フリガナ・郵便番号・住所の入力欄を持たず空文字を送る）を入れるたびに
      // 常連さんの last_name_kana / postal_code / address が消えていた。
      //
      // 「空＝消したい」ではないと言い切れる根拠（全経路を確認済み）:
      //   - 管理画面（source:phone）: そもそも入力欄が無い＝スタッフに消す意図はない
      //   - お客様のWebフォーム: リピーターでも個人情報をプリフィルしない
      //     （lookup-customer は電話照合では犬情報しか返さない）＝画面に出ていない値は消せない
      //   - LIFF（LINE）予約: 既存値をプリフィルするので理屈上は「消す」操作が可能だが、
      //     予約フォームは登録情報の編集画面ではなく、住所を空にする導線も案内もない。
      //     値の「変更」は非空を入力すれば従来どおり反映されるため、実害は生じない。
      // よって全経路で「空値は無視」が正しい挙動。
      customerId = existingCustomer.id;
      const filled = (v: unknown): v is string => typeof v === "string" && v.trim() !== "";
      const customerUpdates: Record<string, unknown> = {};
      if (filled(c.email)) customerUpdates.email = c.email;
      if (filled(c.last_name)) customerUpdates.last_name = c.last_name;
      if (filled(c.first_name)) customerUpdates.first_name = c.first_name;
      if (filled(c.last_name_kana)) customerUpdates.last_name_kana = c.last_name_kana;
      if (filled(c.first_name_kana)) customerUpdates.first_name_kana = c.first_name_kana;
      if (filled(c.postal_code)) customerUpdates.postal_code = c.postal_code;
      if (filled(c.address)) customerUpdates.address = c.address;
      if (body.line_id) customerUpdates.line_id = body.line_id;
      if (Object.keys(customerUpdates).length > 0) {
        await supabase.from("customers").update(customerUpdates).eq("id", customerId);
      }
    } else {
      // 新規顧客（UUIDを事前生成してSELECT不要にする）
      const newCustomerId = randomUUID();
      const { error: customerError } = await supabase
        .from("customers")
        .insert({
          id: newCustomerId,
          phone: normalizedPhone,
          email: c.email,
          last_name: c.last_name,
          first_name: c.first_name,
          last_name_kana: c.last_name_kana,
          first_name_kana: c.first_name_kana,
          postal_code: c.postal_code || null,
          address: c.address || null,
          source: body.line_id ? "line" : "web",
          ...(body.line_id ? { line_id: body.line_id } : {}),
        });

      if (customerError) {
        return NextResponse.json({ error: "顧客登録に失敗しました" }, { status: 500 });
      }
      customerId = newCustomerId;
    }

    // 2. 犬の upsert
    // 重複自動検出のため既存犬リストを取得（同 customer_id 配下）
    const { data: existingDogsForDup } = await supabase
      .from("dogs")
      .select("id, name, weight")
      .eq("customer_id", customerId);
    const existingDogs: Array<{ id: string; name: string; weight: number }> = existingDogsForDup || [];

    const dogIds: string[] = [];
    const duplicateWarnings: string[] = [];

    for (const dog of body.dogs) {
      if (dog.id) {
        // 既存の犬：フォーム入力を信頼してすべて更新（移行データの「不明」上書き対応）
        // ただし sex は空の場合に既存値を上書きしない（スタッフが性別未入力で誤って "male" 等にならないため）
        await supabase
          .from("dogs")
          .update({
            name: dog.name,
            breed: dog.breed,
            ...(dog.sex ? { sex: dog.sex as "male" | "female" } : {}),
            weight: parseFloat(dog.weight),
            ...dogAgeFields(dog),
            has_rabies_vaccine: dog.has_rabies_vaccine,
            has_mixed_vaccine: dog.has_mixed_vaccine,
            allergies: dog.allergies || null,
            meal_notes: dog.meal_notes || null,
            medication_notes: dog.medication_notes || null,
          })
          .eq("id", dog.id);
        if (!dogIds.includes(dog.id)) dogIds.push(dog.id);
      } else {
        // 新規の犬：まず重複検出（name完全一致 && weight±2kg以内）
        const inputName = dog.name.trim();
        const inputWeight = parseFloat(dog.weight);
        const matched = existingDogs.find(
          (ed) => ed.name.trim() === inputName && Math.abs((ed.weight || 0) - inputWeight) <= 2
        );

        if (matched) {
          // 既存犬を再利用 + 情報を最新フォーム入力で更新
          await supabase
            .from("dogs")
            .update({
              name: inputName,
              breed: dog.breed,
              ...(dog.sex ? { sex: dog.sex as "male" | "female" } : {}),
              weight: inputWeight,
              ...dogAgeFields(dog),
              has_rabies_vaccine: dog.has_rabies_vaccine,
              has_mixed_vaccine: dog.has_mixed_vaccine,
              allergies: dog.allergies || null,
              meal_notes: dog.meal_notes || null,
              medication_notes: dog.medication_notes || null,
            })
            .eq("id", matched.id);
          if (!dogIds.includes(matched.id)) dogIds.push(matched.id);
          duplicateWarnings.push(
            `「${inputName}」(${inputWeight}kg) を既存登録(${matched.weight}kg)に統合しました`
          );
        } else {
          // 新規の犬として insert（UUIDを事前生成してSELECT不要にする）
          const dogId = randomUUID();
          const { error: dogError } = await supabase
            .from("dogs")
            .insert({
              id: dogId,
              customer_id: customerId,
              name: inputName,
              breed: dog.breed,
              weight: inputWeight,
              ...dogAgeFields(dog),
              sex: dog.sex ? (dog.sex as "male" | "female") : null,
              has_rabies_vaccine: dog.has_rabies_vaccine,
              has_mixed_vaccine: dog.has_mixed_vaccine,
              allergies: dog.allergies || null,
              meal_notes: dog.meal_notes || null,
              medication_notes: dog.medication_notes || null,
            });

          if (dogError) {
            return NextResponse.json({ error: "犬情報の登録に失敗しました" }, { status: 500 });
          }
          // 同送信内の後続犬とのマッチも防ぐため existingDogs にも追加
          existingDogs.push({ id: dogId, name: inputName, weight: inputWeight });
          if (!dogIds.includes(dogId)) dogIds.push(dogId);
        }
      }
    }

    // 3. ステータス決定（15kgを超える or 前日17時以降の翌日予約 → 仮予約。スタッフ入力は常に確定）
    const hasHeavyDog = body.dogs.some((d) => parseFloat(d.weight) > 15);
    const status = isStaffBooking ? "confirmed" : (hasHeavyDog || isLateBookingFlag) ? "pending" : "confirmed";

    // ワクチン未接種(事情あり)の理由を備考に取り込む。従来はフォームで収集してもサーバーで破棄され、
    // スタッフが理由を把握できなかった（データ消失）。備考に保存することで、管理画面の予約詳細と
    // 確認メールの両方に残す（reservations.notes は admin 予約詳細・メールの「備考」に表示される）。
    const vaccineReasonNotes = body.dogs
      .filter((d) => (d.rabies_vaccine_status === "unable" || d.mixed_vaccine_status === "unable") && d.vaccine_unable_reason?.trim())
      .map((d) => `【${d.name?.trim() || "ワンちゃん"} ワクチン未接種理由】${d.vaccine_unable_reason.trim()}`)
      .join("\n");
    if (vaccineReasonNotes) {
      body.notes = [body.notes?.trim(), vaccineReasonNotes].filter(Boolean).join("\n");
    }

    // 宿泊に付ける半日・1日は 2026-11-22 から専用の列に保存する（以前は備考に【…を付ける希望】と追記）。

    // お迎えの予定時刻（2026-12-01〜）。延長・半日/1日が付いていれば空（その時刻がお迎え）
    const checkoutTime = normalizeCheckoutTime(
      {
        plan: body.plan,
        checkout_extension_until: body.checkout_extension ? body.checkout_extension_until : null,
        checkout_addon_plan: checkoutAddon?.plan ?? null,
      },
      body.checkout_time,
    );

    // 4. 予約作成（UUIDを事前生成してSELECT不要にする）
    const reservationId = randomUUID();
    const { error: reservationError } = await supabase
      .from("reservations")
      .insert({
        id: reservationId,
        customer_id: customerId,
        plan: body.plan as "spot" | "4h" | "8h" | "stay",
        date: body.date,
        checkin_time: body.checkin_time,
        checkout_date: body.plan === "stay" ? body.checkout_date || null : null,
        status,
        dog_count: dogCount,
        // お散歩オプションは宿泊のお預かりのみ受付（日帰りは営業時間中に店を空けられないため）。
        // 古い画面/LINE/直POSTからの回避を封じるためサーバー側で強制する。
        walk_option: body.plan === "stay" ? body.walk_option : false,
        destination: body.destination || null,
        early_morning: body.early_morning || false,
        referral_source: body.referral_source || null,
        // 流入元（広告の目印）。お客様の Web/LINE 予約だけ（スタッフ入力は電話した人の端末と無関係なので入れない）
        attribution: isStaffBooking ? null : sanitizeAttribution((body as { attribution?: unknown }).attribution),
        checkin_extension_from: body.checkin_extension && body.checkin_extension_from
          ? body.checkin_extension_from
          : null,
        checkout_extension_until: body.checkout_extension && body.checkout_extension_until
          ? body.checkout_extension_until
          : null,
        checkout_addon_plan: checkoutAddon?.plan ?? null,
        checkin_addon_plan: checkinAddon?.plan ?? null,
        checkin_addon_from: checkinAddonFrom,
        checkout_time: checkoutTime,
        notes: [
          body.notes || "",
          body.checkin_extension && body.checkin_extension_from
            ? `【早預かり】${body.checkin_extension_from}〜チェックイン`
            : "",
          body.checkout_extension && body.checkout_extension_until
            ? `【延長預かり】チェックアウト後〜${body.checkout_extension_until}`
            : "",
        ]
          .filter(Boolean)
          .join("\n") || null,
        // スタッフメモ。お客様のフォームには無い項目なので、スタッフ入力(source:"phone")のときだけ
        // 保存する（公開APIから任意のテキストを書き込まれないようにするため）。
        admin_notes: isStaffBooking && body.admin_notes?.trim()
          ? body.admin_notes.trim().slice(0, 2000)
          : null,
        source: (["web", "line", "phone", "walk_in"].includes(body.source as string) ? body.source : "web") as "web" | "line" | "phone" | "walk_in",
      });

    if (reservationError) {
      // ユニーク制約違反(23505) = 同一顧客・日時・プランの予約が既に存在（≒二重送信）。
      // これは「失敗」ではなく「既に予約が取れている」状態。お客様/スタッフを不安にさせる
      // エラー画面ではなく、完了として扱い既存予約を返す。フロントは already_booked=true の時
      // booking_complete(コンバージョン)を再発火しないため、CVの二重計上も起きない。
      if (reservationError.code === "23505") {
        const { data: existing } = await supabase
          .from("reservations")
          .select("id, status")
          .eq("customer_id", customerId)
          .eq("date", body.date)
          .eq("plan", body.plan)
          .eq("checkin_time", body.checkin_time)
          .neq("status", "cancelled")
          .maybeSingle();
        return NextResponse.json({
          success: true,
          already_booked: true,
          reservation_id: existing?.id ?? null,
          status: existing?.status ?? status,
        });
      }
      return NextResponse.json({ error: "予約登録に失敗しました" }, { status: 500 });
    }
    const reservation = { id: reservationId };

    // 5. reservation_dogs 中間テーブル
    const rdInserts = dogIds.map((dogId) => ({
      reservation_id: reservation.id,
      dog_id: dogId,
    }));
    await supabase.from("reservation_dogs").insert(rdInserts);

    // 6. daily_capacity 更新（footprint＝宿泊は全泊日分＋CO後の半日・1日はCO日、日帰りはその日）。
    // DB 関数 apply_capacity_delta が対象日を日付順にロック→休業・上限（Web15/スタッフ19）を確認→
    // 1トランザクションで加算する。従来の reserve_capacity は1列しか足せず、上限は19固定だった。
    const capResult = await applyCapacityDelta(supabase, diffFootprint([], footprint), roomLimit);
    if (!capResult.ok) {
      // 休業・満室のレース → 直前に作成した予約を取り消す（オーバーブック防止）。
      await supabase.from("reservation_dogs").delete().eq("reservation_id", reservation.id);
      await supabase.from("reservations").delete().eq("id", reservation.id);
      const isCoDay = !!checkoutAddon && capResult.date === body.checkout_date;
      let error: string;
      if (isCoDay) {
        const reason = capResult.kind === "closed" ? "closed" : "full";
        error = isStaffBooking
          ? checkoutAddonStaffMessage(reason, capResult.date)
          : checkoutAddonCustomerMessage(reason, capResult.date);
      } else if (capResult.kind === "closed") {
        error = `${capResult.date}は休業日です`;
      } else {
        error = `${capResult.date}は満席です。お問い合わせください（TEL 0460-80-0290）`;
      }
      return NextResponse.json({ error }, { status: 400 });
    }

    // 7. 利用回数は「legacy_visit_count + 確定/完了予約数」で都度導出するため、
    //    累積カウンタ increment_total_visits は廃止（キャンセルで減算されず初回客が
    //    常連表示される不具合の元だった）。算定ロジックは web/src/lib/visit-count.ts。

    // 8. メール送信 + LINE通知はレスポンス送出後にバックグラウンド実行する（after）。
    // 予約本体(1〜7)はここまでで確定済み。Gmail SMTP の遅延/ハングで「送信が固まった」体感を
    // 与え、お客様/スタッフが再送信→重複に陥るのを防ぐため、完了レスポンスを先に返す。
    // after はレスポンス後も関数を生かし続けるので、過去の fire-and-forget（関数終了で
    // メール未送信、2026-03-14）を再発させない。SMTP 側にもタイムアウトを設定済み（email.ts）。
    after(async () => {
      // このお客様にLINEで送れるか。
      // ⚠️ 判定は「この予約がLINE（LIFF）経由か」ではなく「このお客様がLINEと紐付いているか」。
      // 前者だけを見ていたため、LINE連携済みの方がWebから予約するとLINEに何も届かなかった
      // （2026-08-30 総点検 #10 の是正）。
      const lineUserId = body.line_id || existingCustomer?.line_id || null;

      // LINE友だち登録済みのお客様はLINEを優先し、同じ内容のメールは送らない
      // （開封率が高く、二重連絡を避けるため）。お礼・リマインドの自動送信と同じ方針。
      // 送れたかどうかを先に確かめてからメールの要否を決めるので、push を先に実行する。
      let lineDelivered = false;
      if (lineUserId) {
        lineDelivered = await sendLinePushAndRecord(
          lineUserId,
          buildBookingConfirmMessage({
            customerName: `${c.last_name} ${c.first_name}`,
            plan: body.plan,
            date: body.date,
            checkinTime: body.checkin_time,
            reservationId: reservationId,
            status,
            // 確認メールに載っている事実をLINEにも載せる（メールを送らなくなったため）
            checkoutDate: body.checkout_date,
            dogs: (body.dogs || []).map((d) => d.name).filter(Boolean),
            checkoutAddonPlan: checkoutAddon?.plan ?? null,
            checkinAddonPlan: checkinAddon?.plan ?? null,
            checkinAddonFrom: checkinAddonFrom,
            checkoutTime,
          }),
          "booking_confirm"
        ).catch((err) => {
          console.error("LINE push error (background):", err);
          return false;
        });
      }

      try {
        // 予約確認メールに「1タップでLINE連携」を同梱する（2026-08-30 総点検 #6）。
        // 一番確実に開封されるメールなので紐付けの入口として最も効く。
        // 既に紐付いている方には null を渡す＝案内は表示されない。
        const lineLinkUrl = alreadyLinkedToLine ? null : buildLineLinkUrl(customerId);
        // 友だち解除・ブロック後は push が失敗する。そのときはメールに切り替える
        // （LINE優先のまま黙ると予約の控えが丸ごと消えるため）。
        // スタッフ宛2通は skipCustomerEmail に関係なく必ず送られる。
        await sendBookingEmails(
          {
            ...body,
            checkout_addon: checkoutAddon?.plan ?? "",
            checkin_addon: checkinAddon?.plan ?? "",
            checkin_addon_from: checkinAddonFrom ?? "",
            checkout_time: checkoutTime ?? "",
          },
          reservation.id,
          status,
          duplicateWarnings.length > 0 ? duplicateWarnings : undefined,
          lineLinkUrl,
          lineDelivered,
        );
      } catch (err) {
        console.error("Email send error (background):", err);
      }

      // LINE予約はメール任意（step3-customer）。push が失敗し、かつメールも未登録だと
      // 「予約は取れているのにお客様には何も届いていない」完全無音になる。
      // その1件をスタッフが電話でフォローできるようアラートを飛ばす（2026-08-30 総点検 #5）。
      if (lineUserId && !lineDelivered && !c.email?.trim()) {
        try {
          await sendBookingNotifyFailureAlert({
            reservationId,
            customerName: `${c.last_name} ${c.first_name}`.trim(),
            phone: normalizedPhone,
            plan: body.plan,
            date: body.date,
            checkinTime: body.checkin_time,
          });
        } catch (alertErr) {
          console.error("Booking notify failure alert error:", alertErr);
        }
      }
    });

    // 行き先カテゴリ（GA4 booking_complete 用）を辞書から解決してレスポンスに含める。
    // destination_master が唯一の正準ソース（分析ビュー v_reservation_destination と同一辞書）。
    // クライアントにカテゴリ判定を複製すると辞書とドリフトするためサーバーで引く。
    // 空（未入力）=「なし」/ 辞書に一致=そのカテゴリ / 非空だが辞書外（新施設）=「未分類」。
    let destinationCategory = "なし";
    const destRaw = (body.destination || "").trim();
    if (destRaw) {
      const { data: dm } = await supabase
        .from("destination_master")
        .select("category")
        .eq("alias", destRaw)
        .maybeSingle();
      destinationCategory = dm?.category ?? "未分類";
    }

    return NextResponse.json({
      success: true,
      reservation_id: reservation.id,
      status,
      destination_category: destinationCategory,
    });
  } catch (error) {
    console.error("Booking error:", error);
    return NextResponse.json({ error: "予約処理中にエラーが発生しました" }, { status: 500 });
  }
}
