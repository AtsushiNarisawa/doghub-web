import { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";

// 金乃竹 仙石原 × DogHub の記事（下書き・先方確認用・12-01 S93）。金乃竹グループ全体のご相談（八幡社長あて）の「見本」として1館ぶんだけ先に作った。
// 🔴 先方の確認が取れるまで非公開＝noindex・サイトマップ外・サイト内リンクなし。URL を知っている人だけが見られる。
// 写真＝金乃竹リゾート 公式サイト（kinnotake-resorts.com・12-01 取得）を仮に使用（客室・京懐石・Bar Bamboo）。差し替える場合は先方からいただく。
// 宿の事実（全9室・全室露天風呂・大涌谷の白濁湯・京懐石の部屋食・IN 15:00／OUT 11:00・ペット不可＝利用規則／補助犬を除く・LÜDERA の犬同伴席と営業時間）＝公式サイト（12-01 確認）。
// 距離＝車で約2分（実測・memory reference_distances_from_doghub）。
// 専用の予約ページはまだ作っていない（最初のご連絡では求めない）＝ボタンは /stay。
// 書かないこと:「提携」・組数・グループ外の宿の名前・「公式サイトによると」。memory project_partner_kinnotake_202612。

export const metadata: Metadata = {
  title: "愛犬はすぐ近くに預けて、金乃竹 仙石原に泊まる｜DogHub箱根仙石原",
  description: "金乃竹 仙石原に泊まる日、愛犬は車で約2分の当店でお預かりします。1泊2日の流れと料金をご案内します。",
  robots: { index: false, follow: false },
};

const H2 = ({ children }: { children: React.ReactNode }) => (
  <h2 className="text-[#3C200F] mt-14 mb-5 pb-2 border-b border-[#E5DDD8]" style={{ fontSize: "clamp(20px, 3vw, 24px)", fontWeight: 400, lineHeight: 1.5 }}>{children}</h2>
);
const P = ({ children }: { children: React.ReactNode }) => (
  <p className="text-[#3C200F] mb-5" style={{ fontSize: "16px", lineHeight: "2" }}>{children}</p>
);
function Photo({ src, alt, caption }: { src: string; alt: string; caption?: string }) {
  return (
    <figure className="my-7">
      <Image src={src} alt={alt} width={1400} height={835} className="w-full h-auto rounded" sizes="(max-width: 768px) 100vw, 720px" />
      {caption && <figcaption className="text-[#8F7B65] mt-2" style={{ fontSize: "12px" }}>{caption}</figcaption>}
    </figure>
  );
}


export default function KinnotakeSengokuharaDraftPage() {
  return (
    <>
      <Header />
      <main className="pt-15 lg:pt-20 bg-white">
        <div className="bg-[#FFF8DC] border-b border-[#E8D9A0] px-6 py-4">
          <div className="max-w-3xl mx-auto text-[#5A4A1E]" style={{ fontSize: "14px", lineHeight: "1.8" }}>
            <p className="font-medium">ご確認用の下書きです（公開前）</p>
            <p>このページは検索結果に表示されず、当店のホームページからもリンクしておりません。金乃竹 仙石原様の写真は、貴館のものを仮に使わせていただいています。差し替える場合は、お写真をご提供いただけますと幸いです。直すべき点がございましたら、お知らせください。</p>
          </div>
        </div>
        <article className="max-w-3xl mx-auto px-6 py-10 md:py-12">
          <p className="text-[#8F7B65] mb-3" style={{ fontSize: "13px" }}>宿泊施設 ／ 仙石原</p>
          <h1 className="text-[#3C200F] mb-10" style={{ fontSize: "clamp(22px, 4vw, 32px)", fontWeight: 400, lineHeight: 1.5 }}>{"愛犬はすぐ近くに預けて、金乃竹 仙石原に泊まる"}</h1>
          <Photo src="/images/kinnotake-sengokuhara-room.jpg" alt="金乃竹 仙石原の露天風呂付き客室" caption="写真：金乃竹 仙石原" /><P>{"仙石原の竹林の中に、9室だけの宿があります。金乃竹 仙石原です。"}</P><P>{"「あの宿に泊まってみたいけれど、うちには犬がいて」"}</P><P>{"金乃竹 仙石原は、当店から車で約2分のご近所です。"}</P><P>{"愛犬はすぐ近くに預けて、飼い主さんはお部屋の露天風呂と京懐石をゆっくり楽しむ。そんな旅の組み立て方を、時間の目安といっしょにご案内します。"}</P><H2>{"竹林の宿で過ごす、飼い主さんの時間"}</H2><P>{"金乃竹 仙石原は、「竹取物語」をコンセプトにした大人の隠れ宿です。お部屋は意匠の異なる9室で、すべてに露天風呂が付いています。お湯は大涌谷から引いた白濁の湯。源泉かけ流しで、湯船の底に湯の花が沈んでいます。"}</P><Photo src="/images/kinnotake-sengokuhara-cuisine.jpg" alt="金乃竹 仙石原の京懐石" caption="写真：金乃竹 仙石原" /><P>{"ご夕食は、四季の食材を使った京懐石。一品ずつ、お部屋に運ばれてきます。館内では、ほかのお客さまと顔を合わせることがないように案内してくれるので、着いてから帰るまで、ふたりだけの時間が続きます。"}</P><P>{"夜は、水盤の灯りを眺めるバーで一杯。秋にはすすき草原まで歩いて行けます。"}</P><Photo src="/images/kinnotake-sengokuhara-bar.jpg" alt="金乃竹 仙石原の Bar Bamboo" caption="写真：金乃竹 仙石原" /><P>{"金乃竹 仙石原は、愛犬とご一緒にはお泊まりいただけません（補助犬を除く）。"}</P><P>{"お部屋の露天風呂に何度も入って、夕食はゆっくり時間をかけて。時計を気にせず過ごせるのが、こういう宿のいいところですよね。愛犬の時間とご自身の時間を分けて組むと、その時間を心おきなく楽しんでいただけます。"}</P><H2>{"愛犬が過ごすのは、車で約2分のすぐ近く"}</H2><P>{"当店から金乃竹 仙石原までは、同じ仙石原の中を車で約2分です。何かあってもすぐに来られる距離なので、はじめてお預けになる方にも安心していただけると思います。当店の案内看板が目印です。なお、当店は送迎をしておりません。"}</P><P>{"お預かりするのは、鉄格子のケージではなく、木で仕切った完全個室のお部屋です。お預かり中はスタッフがドッグランにも出します。夜は宿直スタッフが建物に泊まり、寝る前に見回りをして、そのあともカメラで様子を見ています。"}</P><P>{"うちで一番年長のぱんち（マルプー）を見ていると、年齢を重ねた子ほど、静かな自分だけの場所で過ごすほうが落ち着くように感じます。看板犬のムック（ミニチュアシュナウザー）はマイペースな性格で、はじめましての子にも、のんびり接してくれます。"}</P><Photo src="/images/doghub-hotel-room-full-01.jpg" alt="DogHub箱根仙石原のお部屋" /><H2>{"1泊2日の流れ"}</H2><P>{"金乃竹 仙石原のチェックインは15時から、当店の宿泊のお預かりは14時から17時までです。先に当店へ寄って愛犬を預けてから宿へ向かうと、ちょうど無理なくつながります。"}</P><div className="overflow-x-auto my-6"><table className="w-full text-[14px] text-[#3C200F] border-collapse"><thead><tr><th className="text-left p-2 bg-[#F8F5F0] border border-[#E5DDD8]">{"いつ"}</th><th className="text-left p-2 bg-[#F8F5F0] border border-[#E5DDD8]">{"どこで"}</th><th className="text-left p-2 bg-[#F8F5F0] border border-[#E5DDD8]">{"すること"}</th></tr></thead><tbody><tr><td className="p-2 border border-[#E5DDD8] align-top">{"1日目 14:00〜17:00"}</td><td className="p-2 border border-[#E5DDD8] align-top">{"DogHub"}</td><td className="p-2 border border-[#E5DDD8] align-top">{"愛犬をお預け（受付と持ち物の確認で10分ほど）"}</td></tr><tr><td className="p-2 border border-[#E5DDD8] align-top">{"1日目 15:00〜"}</td><td className="p-2 border border-[#E5DDD8] align-top">{"金乃竹 仙石原"}</td><td className="p-2 border border-[#E5DDD8] align-top">{"車で約2分。チェックイン"}</td></tr><tr><td className="p-2 border border-[#E5DDD8] align-top">{"2日目 〜11:00"}</td><td className="p-2 border border-[#E5DDD8] align-top">{"金乃竹 仙石原"}</td><td className="p-2 border border-[#E5DDD8] align-top">{"ご朝食のあと、チェックアウト"}</td></tr><tr><td className="p-2 border border-[#E5DDD8] align-top">{"2日目 〜11:00"}</td><td className="p-2 border border-[#E5DDD8] align-top">{"DogHub"}</td><td className="p-2 border border-[#E5DDD8] align-top">{"お迎え"}</td></tr></tbody></table></div><P>{"料金は、宿泊お預かりが1泊¥7,700（1頭あたり・税込）です。"}</P><P>{"当店のお迎えは翌朝9時から11時までです。金乃竹 仙石原のチェックアウトは11時。車で約2分なので、10時50分ごろに出発していただければ、延長なしで間に合います。"}</P><P>{"チェックアウトの時刻ちょうどまで宿でゆっくりされる日は、ご予約フォームの「お迎えの延長」で12時をお選びください（1時間¥1,100・1頭あたり）。午後までゆっくりされるなら「半日お預かり（4時間）」¥3,300、美術館などをまわってから帰る日は「1日お預かり（8時間）」¥5,500（どちらも1頭あたり）を続けてお預けいただけます。ご予約フォームで「チェックアウト後に半日（1日）お預かりを付ける」をお選びください。2泊以上のご滞在も承っています。"}</P><P>{"お昼前に箱根へ着かれる日は、9時から先にお預けいただいて、身軽に観光されてから宿へ向かうこともできます（1時間¥1,100・1頭あたり）。"}</P><P>{"水曜・木曜は当店の定休日のため、水曜・木曜からのご宿泊はお受けしておりません。火曜からのご宿泊はお受けしていて、水曜の朝にお迎えいただけます。"}</P><H2>{"お迎えのあとは、愛犬と仙石原で"}</H2><P>{"お迎えのあとは、愛犬といっしょの時間です。"}</P><P>{"同じ金乃竹グループの Cafe Dining LÜDERA（ルデラ）は、仙石原にあるカフェダイニングです。1階の店内とテラス席は、愛犬といっしょに利用できます（12時から19時まで・火曜と水曜は定休）。宿の余韻のまま、愛犬とお昼をどうぞ。"}</P><P>{"土日祝なら、当店併設のカフェでもおむすびとスープを召し上がれます（11時から17時まで）。犬連れで店内で召し上がれて、カフェをご利用の方はドッグランもお使いいただけます。平日（金・月・火）はお飲み物のテイクアウト販売のみで、店内とドッグランはご利用いただけません。"}</P><P>{"仙石原は朝晩が冷えるので、秋から冬は愛犬の上着があると安心です。"}</P><H2>{"ご予約のこと"}</H2><Photo src="/images/doghub-exterior-flowers-01.jpg" alt="DogHub箱根仙石原の外観" /><P>{"金乃竹 仙石原のご予約は金乃竹 仙石原へ、お預かりのご予約は当店へ、それぞれお願いします。宿が決まったら、お預かりも早めに押さえておくと安心です。ご予約フォームの「宿泊先」で「金乃竹 仙石原」をお選びいただけます。"}</P><P>{"Webのご予約は翌日以降の分を承っています。当日のご相談はお電話でどうぞ。"}</P><P>{"お持ちいただくものは、狂犬病と混合ワクチンの証明書、普段のごはん、あればお気に入りのタオルやおもちゃです。体重はちょうど15kgまでの子はそのままご予約いただけて、15kgを超える子はスタッフが確認してからの確定になります。"}</P><H2>{"竹林の灯りの向こうで"}</H2><P>{"お部屋の露天風呂から竹林を眺めているころ、愛犬は車で約2分の自分のお部屋で、のんびり過ごしています。"}</P><P>{"お迎えのあと、愛犬とどこを歩こうか迷ったら、"}<a href="https://wanwalk.jp/hakone" className="underline" target="_blank" rel="noopener noreferrer">{"WanWalk の箱根 愛犬さんぽマップ"}</a>{"をのぞいてみてください。仙石原や芦ノ湖の散歩コースを、駐車場や犬連れで寄れる場所といっしょに紹介しています。"}</P>
          <div className="mt-12 p-6 bg-[#F8F5F0] border-l-4 border-[#B87942]">
            <p className="text-[#3C200F] mb-4" style={{ fontSize: "15px", lineHeight: 1.9 }}>金乃竹 仙石原から車で約2分。宿泊のお預かりは1泊¥7,700（1頭あたり・税込）です。</p>
            <Link href="/stay" className="inline-block bg-[#B87942] text-white px-6 py-3 rounded" style={{ fontSize: "15px" }}>宿泊のお預かりを見る</Link>
          </div>
        </article>
      </main>
      <Footer />
    </>
  );
}
