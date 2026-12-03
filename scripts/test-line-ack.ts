// LINE 受付返信（ACK）の決定論的テスト。実コード（src/lib/line-ack.ts）をそのまま実走する。
// 実行: node --import ./scripts/ts-resolve-hook.mjs scripts/test-line-ack.ts
//
// 検証するのは3つ:
//   A. 振り分け（自由文 → ①到着 / ②予約変更 / ③お礼 / ④その他）
//   B. 営業時間の判定が JST で行われ、サーバーのタイムゾーン設定に左右されないこと
//      （🔴 Vercel は UTC。memory: feedback_timezone_bug_jst_after_9am）
//   C. 文面の作り分け（お名前・営業時間外・①③は営業時間外でも差し替えない）
//
// ⚠️ 本文は実在のお客様のメッセージを写したものではなく、実データで見られた「言い回しの型」を
//    再現した合成ケース（個人情報をリポジトリに置かないため）。
import { matchFaqReply } from "../src/lib/line-faq.ts";
import {
  classifyAckKind,
  buildAckMessages,
  detectInfoTopics,
  impliesBooking,
  nonTextReply,
  getJstMoment,
  isWithinBusinessHours,
  type AckKind,
} from "../src/lib/line-ack.ts";

let pass = 0;
const fails: string[] = [];

function check(ok: boolean, label: string) {
  if (ok) pass++;
  else fails.push(`✗ ${label}`);
}

// ───── A. 振り分け ─────
type Case = { text: string; expect: AckKind; note?: string };

const CASES: Case[] = [
  // ① 当日の到着・遅刻
  { text: "今向かっています。道が混んでいて9:30到着予定です", expect: "arrival", note: "CEO指摘の実例型" },
  { text: "あと5分で着きそうです！", expect: "arrival" },
  { text: "本日9時から1日のお預けをお願いしている者です。申し訳ありません、9:30までには到着できるかと思いますが少し過ぎます。", expect: "arrival", note: "お預け＝予約語に見えるが到着連絡" },
  { text: "高速が大渋滞しており、到着が10時半になりそうです。スタート時刻を後ろ倒しにできますか", expect: "arrival" },
  { text: "15分ほど遅れます。申し訳ございません", expect: "arrival" },
  { text: "当日は7:30〜8:00に到着します。よろしくお願いします。", expect: "arrival", note: "早朝お預かりの事前連絡" },

  // ② 予約の変更・空き確認
  { text: "23日と24日の宿泊を利用したいのですが空いていますか", expect: "booking" },
  { text: "旅行の日程が変わったので、予約を来週に変更させてください", expect: "booking" },
  { text: "都合が悪くなり行けなくなってしまいました", expect: "booking", note: "キャンセルの言い換え" },
  { text: "2泊で予約しましたが1泊に変更したいです", expect: "booking" },
  { text: "空き部屋はありますでしょうか？", expect: "booking" },

  // ③ お礼・ご挨拶（用件語をひとつも含まない短文だけ）
  { text: "当日はよろしくお願いします。", expect: "thanks" },
  { text: "ありがとうございます！当日はよろしくお願いします。", expect: "thanks" },
  { text: "お預かりしてくださるとのことでありがとうございます。宜しくお願い致します", expect: "thanks" },
  { text: "承知しました", expect: "thanks" },

  // ③ に寄せてはいけないもの（用件が混ざったお礼は必ず④以降へ）
  { text: "ありがとうございます。ところで到着が30分ほど遅れます", expect: "arrival", note: "お礼＋用件は用件が勝つ" },
  { text: "ありがとうございます。キャンセルをお願いできますか", expect: "booking", note: "お礼＋用件は用件が勝つ" },
  { text: "ありがとうございます。ワクチンの証明書は当日で大丈夫でしょうか", expect: "general" },
  { text: "ありがとうございます。滞在中の写真を送っていただけますか", expect: "general", note: "写真の要望は人が対応する" },
  { text: "料金はいくらですか", expect: "general", note: "料金は自動応答で答えない" },

  // ④ その他（人の判断が要るもの）
  { text: "狂犬病は接種していますが混合ワクチンは今年打っていません。預けられますか", expect: "general", note: "ワクチン相談" },
  { text: "8/18に予約している者です。持病の薬があるのですが預けられますか", expect: "general", note: "受入確認" },
  { text: "夕食の間だけ2時間お預けできますか。お迎えは19時過ぎになりそうです", expect: "general" },
  { text: "二重で予約してしまったかもしれません。ご確認お願いいたします", expect: "general" },
  { text: "本日ピックアップが難しそうなので、引き続きお散歩よろしくお願いいたします", expect: "general", note: "送迎語に誤爆させない" },
  { text: "ノコとモカです。", expect: "general" },
  { text: "", expect: "general" },
  // ───── 2026-10-17 追加（実データで場面に合わない返事が出ていた型）─────
  // ⑤ 予約を入れた直後のご挨拶
  { text: "先ほど12月3日一泊で予約を入れた山田です。よろしくお願いいたします。", expect: "booked", note: "挨拶に「次の営業日に返信」を返していた" },
  { text: "本日予約させていただきました田中です。よろしくお願いします", expect: "booked" },
  { text: "予約いれましたが、2匹とも入っているか、ご確認お願いします。", expect: "general", note: "確認の依頼は人が答える" },
  { text: "予約しましたが、日程を変更したいです", expect: "booking", note: "変更の意思があれば②" },
  // ⑥ 押し間違い
  { text: "すみません、間違いです", expect: "mistake" },
  { text: "誤送信しました🙇", expect: "mistake" },
  // ③ 「確認できました」はお礼
  { text: "ありがとうございます！！確認でしました✨よろしくお願いします", expect: "thanks", note: "「確認」が用件語に当たっていた" },
  { text: "はい！合ってます！ご確認ありがとうございます", expect: "thanks" },
  // ① 「伺えるのが◯時」は到着連絡。ただし質問なら①にしない
  { text: "本日お世話になる佐藤です。伺えるのが10:00-11:00の間になると思います。", expect: "arrival" },
  { text: "何時に伺えばよいですか？", expect: "general" },
  // 先の日の「伺います」はご挨拶＝①にしない（2026-12-03 渡辺様）
  { text: "ありがとうございます😊\nよかったです！\n\nりあは上の子が亡くなってから、なぜか他のわんちゃんに吠えるようになってしまって…\nどうぞよろしくお願いします(よろしく)\n\n１３日、伺いますのでよろしくお願いします\n\n渡辺", expect: "general" },
  { text: "明日伺います。よろしくお願いします", expect: "general" },
  { text: "今日は11時ごろ伺います", expect: "arrival" },
  // 名乗りの「予約している」は②の根拠にしない
  { text: "11/7に予約をしている鈴木です。お部屋にトイレトレーはありますか？", expect: "general" },
  { text: "宿泊予約をしました。予約完了のメールが届いていないのですが予約はできていますでしょうか？確認をお願いします", expect: "general" },
  // 「利用したい」だけでは②にしない
  { text: "おにぎりカフェだけ利用したい", expect: "general" },

  // 2026-11-21: 予約の時間を忘れた・教えてほしい は①にしない
  { text: "本日予約している尾形です。予約している到着時間が分からなくなってしまいました。予約時間を教えてください。", expect: "general", note: "到着連絡の返事になっていた" },
  { text: "予約内容を確認したいです。早めにチェックインをお願いしたかと思うのですが、何時からだったか忘れてしまいました", expect: "general" },
  { text: "到着が10時頃になります。よろしくお願いします", expect: "arrival", note: "ふつうの到着連絡は①のまま" },

  // 2026-11-26: 「変更できましたか？」は②（その場で変更できます）にしない。予約内容を自動で答えられなかったときの受け＝④
  { text: "これで、28日9時の予約から、10時の予約に変更できましたか？", expect: "general", note: "実例の型・操作は済んでいる" },
  { text: "10時に変更してください", expect: "booking", note: "実例の型・依頼は②のまま" },
  { text: "予約を変更できますか？", expect: "booking", note: "可否の質問は②のまま" },

];

for (const c of CASES) {
  const kind = classifyAckKind(c.text, matchFaqReply(c.text).category);
  check(kind === c.expect, `"${c.text.slice(0, 28)}" → 期待=${c.expect} 実際=${kind}${c.note ? `  〈${c.note}〉` : ""}`);
}

// ───── B. 営業時間の判定（JST・タイムゾーン非依存）─────
// 2026-08-29(土) 09:17 JST = 2026-08-29T00:17Z → 営業時間内
const inHours = new Date("2026-08-29T00:17:00Z");
// 2026-08-28(金) 20:04 JST = 2026-08-28T11:04Z → 営業時間外（同じUTC日でもJSTでは夜）
const afterClose = new Date("2026-08-28T11:04:00Z");
// 2026-08-29(土) 00:30 JST = 2026-08-28T15:30Z → JSTでは日付が変わっている（UTC解釈だと前日昼）
const midnight = new Date("2026-08-28T15:30:00Z");

check(getJstMoment(inHours).date === "2026-08-29" && getJstMoment(inHours).minutes === 9 * 60 + 17, "JST変換 09:17");
check(getJstMoment(midnight).date === "2026-08-29" && getJstMoment(midnight).minutes === 30, "JST変換 深夜0:30（UTCでは前日15:30）");
check(getJstMoment(inHours).weekday === 6, "JST曜日 土曜");
check(isWithinBusinessHours(getJstMoment(inHours)) === true, "9:17は営業時間内");
check(isWithinBusinessHours(getJstMoment(afterClose)) === false, "20:04は営業時間外");
check(isWithinBusinessHours(getJstMoment(midnight)) === false, "深夜0:30は営業時間外");
// 境界: 9:00 は内、17:00 ちょうどは外
check(isWithinBusinessHours({ date: "2026-08-29", weekday: 6, minutes: 9 * 60 }) === true, "9:00ちょうどは営業時間内");
check(isWithinBusinessHours({ date: "2026-08-29", weekday: 6, minutes: 17 * 60 }) === false, "17:00ちょうどは営業時間外");
// 定休日（水・木）と、daily_capacity の上書き（臨時営業/臨時休業）
check(isWithinBusinessHours({ date: "2026-09-02", weekday: 3, minutes: 12 * 60 }) === false, "水曜の正午は定休日");
check(
  isWithinBusinessHours({ date: "2026-08-12", weekday: 3, minutes: 12 * 60 }, { closedOverride: false }) === true,
  "水曜でも臨時営業（closed=false の行あり）なら営業時間内"
);
check(
  isWithinBusinessHours({ date: "2026-08-29", weekday: 6, minutes: 12 * 60 }, { closedOverride: true }) === false,
  "土曜でも臨時休業（closed=true）なら営業時間外"
);

// ───── C. 文面 ─────
const arrival = buildAckMessages("arrival", { lastName: "成澤" })[0];
const general = buildAckMessages("general")[0];
const generalNight = buildAckMessages("general", { outsideBusinessHours: true })[0];
const arrivalNight = buildAckMessages("arrival", { outsideBusinessHours: true })[0];
const thanksNight = buildAckMessages("thanks", { outsideBusinessHours: true })[0];
const bookingNight = buildAckMessages("booking", { outsideBusinessHours: true })[0];
const noName = buildAckMessages("general", { lastName: "  " })[0];

check(arrival.type === "text" && arrival.text.startsWith("成澤様、承りました"), "連携済みは姓＋様で始まる");
check(noName.type === "text" && noName.text.startsWith("メッセージありがとうございます"), "姓が空なら名前なしにフォールバック");
check(general.type === "text" && !general.text.includes("必要に応じて"), "④から「必要に応じて」が消えている");
check(general.type === "text" && general.text.includes("お時間をいただくことがあります"), "④は返信に時間がかかることを正直に書く");
check(arrival.type === "text" && !/¥|円|料金/.test(arrival.text), "①に金額を書かない");
check(generalNight.type === "text" && generalNight.text.includes("次の営業日にご返信いたします"), "④は営業時間外の文面に差し替わる");
check(bookingNight.type === "text" && bookingNight.text.includes("次の営業日にご返信いたします"), "②は営業時間外の文面に差し替わる");
// 2026-11-25: ② は日付もその場で変えられる旨を添える（営業時間内・外とも）。時間外の汎用文は ② 以外で変えない
{
  const bookingDay = buildAckMessages("booking")[0] as { text: string };
  const bn = bookingNight as { text: string };
  check(bookingDay.text.includes("日付・到着予定時間・備考の変更は") && bookingDay.text.includes("前日17時以降"), "②（時間内）は日付をその場で変えられる旨と期限を書く");
  check(bn.text.includes("日付・到着予定時間・備考の変更は") && bn.text.includes("営業時間内にお電話"), "②（時間外）にも一文添え、電話は営業時間内と書く");
  check(!bn.text.includes("お急ぎの場合はお電話"), "②（時間外）で「お急ぎはお電話へ」と書かない");
  check(!(generalNight as { text: string }).text.includes("日付・到着予定時間"), "④（時間外）には日付変更の一文を付けない");
  check(![bookingDay.text, bn.text].some((t) => t.includes("必要に応じて") || t.includes("まもなく")), "②に「必要に応じて」「まもなく」を書かない");
}
check(
  generalNight.type === "text" && !generalNight.text.includes("お急ぎの場合はお電話"),
  "営業時間外に「お急ぎはお電話へ」と書かない"
);
check(arrivalNight.type === "text" && arrivalNight.text.startsWith("承りました🐾"), "①は営業時間外でも①のまま（早朝7時のお預かりがある）");
check(thanksNight.type === "text" && thanksNight.text.startsWith("ありがとうございます🐾"), "③は営業時間外でも③のまま（返信を約束していないため）");
check(
  buildAckMessages("thanks")[0].type === "text" &&
    !(buildAckMessages("thanks")[0] as { text: string }).text.includes("担当より"),
  "③で「担当より連絡します」と言わない"
);

// ───── D. 決まっている内容の案内・お礼の出し分け（2026-10-17）─────
const t = (m: unknown) => (m as { text: string }).text;
check(JSON.stringify(detectInfoTopics("おにぎりカフェだけ利用したい")) === '["cafe"]', "カフェの話題を拾う");
check(detectInfoTopics("お部屋にトイレトレーはありますか？お水は飲めますか").includes("room_supplies"), "お部屋の備品の話題を拾う");
check(detectInfoTopics("ワクチンの証明書は写真でなく原本が必要でしょうか？").includes("vaccine_photo"), "証明書は写真でよいかを拾う");
check(!detectInfoTopics("混合ワクチンは打っていません。昨年の証明書の写真をお送りします").includes("vaccine_photo"), "未接種の相談には「写真でも大丈夫」を出さない");
check(detectInfoTopics("15歳ですが宿泊は可能でしょうか").length === 0, "関係のない質問には案内を付けない");

const cafeDay = t(buildAckMessages("general", { infoTopics: ["cafe"] })[0]);
const cafeNight = t(buildAckMessages("general", { infoTopics: ["cafe"], outsideBusinessHours: true })[0]);
check(cafeDay.includes("土日祝 11:00〜17:00") && cafeDay.includes("テイクアウト販売のみ") && cafeDay.includes("ドッグラン"), "カフェは曜日ごとに店内・ドッグランの可否をセットで書く");
check(cafeDay.includes("スタッフが確認してご返信"), "案内を付けても受付文（スタッフが見ている）は外さない");
check(cafeNight.includes("次の営業日にご返信") && !cafeNight.includes("お急ぎの場合はお電話"), "案内付きでも営業時間外は時間外の受付文");
const supplies = t(buildAckMessages("general", { infoTopics: ["room_supplies"] })[0]);
check(supplies.includes("トイレトレー") && supplies.includes("マナーパッド") && supplies.includes("お持ちください"), "備品はトレー・シート用意／マナーパッド持参");
check(t(buildAckMessages("booking", { infoTopics: ["cafe"] })[0]).includes("カフェ") === false, "④以外には案内を付けない");

check(t(buildAckMessages("thanks", { hasUpcomingBooking: true })[0]).includes("当日お待ちしております"), "③ 予約ありなら「当日お待ちしております」");
check(t(buildAckMessages("thanks", { textImpliesBooking: impliesBooking("当日はよろしくお願いします") })[0]).includes("当日お待ちしております"), "③ 本文に「当日」があれば未連携でも「当日お待ちしております」");
check(!t(buildAckMessages("thanks", {})[0]).includes("当日"), "③ 予約が確かめられなければ「当日」と言わない");
check(t(buildAckMessages("booked", { outsideBusinessHours: true })[0]).startsWith("ご予約ありがとうございます"), "⑤は営業時間外でも差し替えない");
check(t(buildAckMessages("mistake", { outsideBusinessHours: true })[0]).includes("お気になさらない"), "⑥は営業時間外でも差し替えない");
check(t(nonTextReply({ outsideBusinessHours: true })[0]).includes("次の営業日") && !t(nonTextReply({ outsideBusinessHours: true })[0]).includes("お急ぎの場合はお電話"), "画像・スタンプも営業時間外は時間外の文面");
check(t(nonTextReply()[0]).includes("スタッフよりご返信"), "画像・スタンプは営業時間内は従来どおり");

// ───── 結果 ─────
const total = pass + fails.length;
console.log(`\nLINE 受付返信（ACK）テスト: ${pass}/${total} PASS\n`);
if (fails.length) {
  console.log(fails.join("\n"));
  console.log(`\n❌ ${fails.length} 件 FAIL`);
  process.exit(1);
}
console.log("✅ 全ケース PASS（振り分け・JST営業時間判定・文面）");
