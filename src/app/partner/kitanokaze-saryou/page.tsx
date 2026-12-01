import { Metadata } from "next";
import { PartnerGuidePage, EARLY_DROP_NOTE, type PartnerGuide } from "@/components/partner/guide";

// 箱根仙石原温泉 きたの風茶寮 様のお客様専用のご案内ページ（2024-12 から先方の公式トップで当店をご案内いただいている・12-01 S93 作成）。
// 検索には出さない（noindex）。先方に確認いただいてから、先方の公式サイトのリンク先をこのページに差し替えていただく。サイト内からのリンクは先方の了解後。
// ホテル側の時刻（IN 15:00／OUT 11:00）＝先方公式サイトのよくあるお問い合わせ（2026-12-01 確認）。
// 所要時間＝車で約1分（memory reference_distances_from_doghub・実測1分）／徒歩5分＝先方の公式サイトの表記。距離(km)と道の名前は未実測＝書かない。
// 🔴「提携」と書かない。

const GUIDE: PartnerGuide = {
  slug: "kitanokaze-saryou",
  hotel: "きたの風茶寮",
  drive: "約1分",
  routeOrigin: "きたの風茶寮 神奈川県足柄下郡箱根町仙石原934-29",
  routeSteps: [
    "きたの風茶寮を出て、同じ仙石原の中をお車で約1分",
    "歩いても5分ほどの距離です",
    "当店の案内看板を目印に到着",
  ],
  kind: "stay",
  flow: [
    { day: "1日目", time: "14:00〜17:00", place: "DogHub", text: "ワンちゃんをお預け（受付・持ち物の確認で10分ほど）" },
    { day: "", time: "15:00〜", place: "ホテル", text: "お車で約1分。そのままチェックイン" },
    { day: "2日目", time: "〜11:00", place: "ホテル", text: "ご朝食のあと、チェックアウト" },
    { day: "", time: "〜11:00", place: "DogHub", text: "お迎え。ここから愛犬と仙石原の散策へ" },
  ],
  notes: [
    {
      title: "お迎えの時刻について",
      body: "当店の通常のお迎えは 9:00〜11:00 です。きたの風茶寮からはお車で約1分ですので、10:50ごろにご出発いただければ、延長なしで間に合います。チェックアウト（11:00）ちょうどまでゆっくりされる場合は、ご予約フォームの「お迎えの延長」で 12:00 をお選びください。延長は{fee}／1時間・ワンちゃん1頭あたりです。",
    },
    EARLY_DROP_NOTE,
  ],
};

export const metadata: Metadata = {
  title: `${GUIDE.hotel} にご宿泊のお客様へ｜愛犬のお預かり｜DogHub箱根仙石原`,
  description: `${GUIDE.hotel} からお車で${GUIDE.drive}。ご滞在中の愛犬のお預かり（ご宿泊・日帰り）のご案内です。`,
  robots: { index: false, follow: false },
};

export default function KitanokazeSaryouPartnerPage() {
  return <PartnerGuidePage guide={GUIDE} />;
}
