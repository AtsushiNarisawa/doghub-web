import { Metadata } from "next";
import { PartnerGuidePage, EARLY_DROP_NOTE, type PartnerGuide } from "@/components/partner/guide";

// 箱根リトリート före & villa 1/f 様のお客様専用のご案内ページ（11-30 岸原総支配人と面談＝貴館の Q&A に当店を載せていただける・ほかの載せ方は先方で検討）。
// 検索には出さない（noindex）。先方に確認いただいてから、先方の案内にリンクしていただく。サイト内からのリンクは先方の了解後。
// 犬と泊まれるのは villa 1/f 14号棟「いぶき」の1室だけ（公式FAQ /news/2521/・11-30 CEO 確認）＝「まずそのお部屋→取れない日・före の方は当店」の順で書く。ヴィラの売上を取りに来たと読まれないこと。
// ホテル側の時刻（IN 15:00／OUT 11:00・före と villa とも）＝公式FAQ（2026-11-30 確認）。
// 所要時間・距離＝Googleマップ実測（2026-11-30・ホテル→当店）＝県道75号経由 4分・1.5km。
// 🔴「提携」と書かない。

const GUIDE: PartnerGuide = {
  slug: "hakone-retreat",
  hotel: "箱根リトリート före & villa 1/f",
  drive: "約4分",
  distance: "約1.5km",
  routeOrigin: "箱根リトリート före & villa 1/f 神奈川県足柄下郡箱根町仙石原1286-116",
  routeSteps: [
    "ホテルの入口ゲート（駐車場）を出て、県道75号へ",
    "同じ仙石原の中を、お車で約4分（約1.5km）",
    "当店の案内看板を目印に到着",
  ],
  kind: "stay",
  flow: [
    { day: "1日目", time: "14:00〜17:00", place: "DogHub", text: "ワンちゃんをお預け（受付・持ち物の確認で10分ほど）" },
    { day: "", time: "15:00〜", place: "ホテル", text: "お車で約4分。そのままチェックイン" },
    { day: "2日目", time: "〜11:00", place: "ホテル", text: "ご朝食のあと、チェックアウト" },
    { day: "", time: "〜12:00", place: "DogHub", text: "お迎え。ここから愛犬と仙石原の散策へ" },
  ],
  notes: [
    {
      title: "愛犬とご一緒に泊まれるお部屋について",
      body: "箱根リトリートには、愛犬とご一緒にお泊まりいただけるお部屋（villa 1/f 14号棟「いぶき」）が1室あります。まずはそちらをホテルへお問い合わせください。ご希望の日に取れない場合や、före にお泊まりの場合に、当店でお預かりします。",
    },
    {
      title: "お迎えの時刻について",
      body: "当店の通常のお迎えは 9:00〜11:00 です。ホテルのチェックアウト（11:00）ちょうどにご出発の場合は、ご予約フォームの「お迎えの延長」で 12:00 をお選びください。10:50ごろにご出発なら、延長なしで間に合います。延長は{fee}／1時間・ワンちゃん1頭あたりです。",
    },
    EARLY_DROP_NOTE,
  ],
};

export const metadata: Metadata = {
  title: `${GUIDE.hotel} にご宿泊のお客様へ｜愛犬のお預かり｜DogHub箱根仙石原`,
  description: `${GUIDE.hotel} からお車で${GUIDE.drive}。ご滞在中の愛犬のお預かり（ご宿泊・日帰り）のご案内です。`,
  robots: { index: false, follow: false },
};

export default function HakoneRetreatPartnerPage() {
  return <PartnerGuidePage guide={GUIDE} />;
}
