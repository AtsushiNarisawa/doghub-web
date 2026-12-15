import { Metadata } from "next";
import { PartnerGuidePage, EARLY_DROP_NOTE, type PartnerGuide } from "@/components/partner/guide";

// ホテルグリーンプラザ箱根 様のお客様専用のご案内ページ（12-14 面談で小森様が快諾・12-15 S108 作成）。検索には出さない（noindex）・サイト内からリンクしない。
// IN 15:00／OUT 11:00・動物の持ち込み不可＝先方公式サイト（2026-12-09 確認）。
// 所要時間＝Googleマップ 8分・4.0km（2026-12-09）→ 紹介ページと同じ丸め（約10分）。
// 結婚式の方も同じホテル・敷地内の教会からの移動＝このページで受ける。🔴「提携」と書かない。

const GUIDE: PartnerGuide = {
  slug: "greenplaza-hakone",
  hotel: "ホテルグリーンプラザ箱根",
  drive: "約10分",
  distance: "約4km",
  routeOrigin: "ホテルグリーンプラザ箱根",
  routeSteps: [
    "ホテルを出て、仙石原の中心部方面へ",
    "お車で10分ほど。当店の案内看板を目印に到着",
  ],
  kind: "stay",
  flow: [
    { day: "1日目", time: "14:00〜17:00", place: "DogHub", text: "ワンちゃんをお預け（受付・持ち物の確認で10分ほど）" },
    { day: "", time: "15:00〜", place: "ホテル", text: "お車で約10分。そのままチェックイン" },
    { day: "2日目", time: "10:40ごろ", place: "ホテル", text: "ご朝食のあと、チェックアウトしてご出発" },
    { day: "", time: "〜11:00", place: "DogHub", text: "お迎え。ここから愛犬と仙石原の散策へ" },
  ],
  notes: [
    {
      title: "お迎えの時刻について",
      body: "当店の通常のお迎えは 9:00〜11:00 です。10:40ごろにご出発なら、延長なしで間に合います。チェックアウト（11:00）ちょうどにご出発の場合は、ご予約フォームの「お迎えの延長」で 12:00 をお選びください。延長は{fee}／1時間・ワンちゃん1頭あたりです。",
    },
    EARLY_DROP_NOTE,
    {
      title: "箱根の森高原教会の結婚式にご参列の方へ",
      body: "式の時間に合わせて、ご宿泊の前後に半日・1日のお預かりを付けられます（前は半日が10:00から・1日が7:00〜9:00から、後は半日が15:00まで・1日が17:00まで）。ご予約フォームでお選びいただけます。お迎えは17:00までです。",
    },
  ],
};

export const metadata: Metadata = {
  title: `${GUIDE.hotel} にご宿泊のお客様へ｜愛犬のお預かり｜DogHub箱根仙石原`,
  description: `${GUIDE.hotel} からお車で${GUIDE.drive}。ご滞在中の愛犬のお預かり（ご宿泊・日帰り）のご案内です。`,
  robots: { index: false, follow: false },
};

export default function GreenplazaHakonePartnerPage() {
  return <PartnerGuidePage guide={GUIDE} />;
}
