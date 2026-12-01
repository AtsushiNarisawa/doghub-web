import { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";

// 箱根仙石原温泉 きたの風茶寮 × DogHub の記事（下書き・先方確認用・12-01 S93）。
// 🔴 先方の確認が取れるまで非公開＝noindex・サイトマップ外・サイト内リンクなし。URL を知っている人だけが見られる。
// 写真＝竹林の客室露天風呂・懐石料理は公式サイト（12-01 取得）を仮に使用。ラウンジは 12-01 先方（予約担当 佐藤 翼様）からいただいた写真に差し替え（「ラウンジのみ新しい画像に」）。
// 宿の事実（全10室・源泉かけ流しの露天/展望風呂・大涌谷の湯・全席個室の食事処・小学生以下不可・IN 15:00／OUT 11:00・ペット同伴不可）＝先方公式サイト（12-01 確認）。
// 距離＝車で約1分（実測）／徒歩5分ほど（先方の公式サイトの表記）。
// 確認が取れたら: ご確認バナーを外し、/news の記事（CMS・slug hakone-kitanokaze-saryou-dog-guide）として公開し直す。記事のボタンは専用の予約ページへ。
// 書かないこと:「提携」・組数・他の宿の名前・「公式サイトによると」。

export const metadata: Metadata = {
  title: "愛犬はすぐ近くに預けて、箱根仙石原温泉 きたの風茶寮に泊まる｜DogHub箱根仙石原",
  description: "箱根仙石原温泉 きたの風茶寮に泊まる日、愛犬は車で約1分・歩いて5分ほどの当店でお預かりします。1泊2日の流れと料金をご案内します。",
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


export default function KitanokazeSaryouDraftPage() {
  return (
    <>
      <Header />
      <main className="pt-15 lg:pt-20 bg-white">
        <div className="bg-[#FFF8DC] border-b border-[#E8D9A0] px-6 py-4">
          <div className="max-w-3xl mx-auto text-[#5A4A1E]" style={{ fontSize: "14px", lineHeight: "1.8" }}>
            <p className="font-medium">ご確認用の下書きです（公開前）</p>
            <p>このページは検索結果に表示されず、当店のホームページからもリンクしておりません。きたの風茶寮様の写真は、貴館のものを仮に使わせていただいています。差し替える場合は、お写真をご提供いただけますと幸いです。直すべき点がございましたら、お知らせください。</p>
          </div>
        </div>
        <article className="max-w-3xl mx-auto px-6 py-10 md:py-12">
          <p className="text-[#8F7B65] mb-3" style={{ fontSize: "13px" }}>宿泊施設 ／ 仙石原</p>
          <h1 className="text-[#3C200F] mb-10" style={{ fontSize: "clamp(22px, 4vw, 32px)", fontWeight: 400, lineHeight: 1.5 }}>{"愛犬はすぐ近くに預けて、箱根仙石原温泉 きたの風茶寮に泊まる"}</h1>
          <Photo src="/images/kitanokaze-bath.jpg" alt="きたの風茶寮の竹林に囲まれた客室露天風呂" caption="写真：きたの風茶寮" /><P>{"仙石原の静かな一角に、全10室の小さな宿があります。箱根仙石原温泉 きたの風茶寮です。"}</P><P>{"「あの宿に泊まってみたいけれど、うちには犬がいて」"}</P><P>{"きたの風茶寮は、当店から車で約1分、歩いても5分ほどのご近所です。当店が開業した年から、お付き合いをいただいています。"}</P><P>{"愛犬はすぐ近くに預けて、飼い主さんはお部屋の温泉と懐石料理をゆっくり楽しむ。そんな旅の組み立て方を、時間の目安といっしょにご案内します。"}</P><H2>{"お部屋の温泉と懐石料理で過ごす、飼い主さんの時間"}</H2><P>{"きたの風茶寮は、10室すべてに源泉かけ流しの露天風呂か展望風呂が付いています。お湯は大涌谷から引いた、やや白く濁ったやわらかな温泉です。竹林に囲まれた露天風呂のお部屋、サウナの付いたお部屋など、お部屋ごとに趣が違います。"}</P><Photo src="/images/kitanokaze-meal.jpg" alt="きたの風茶寮の懐石料理" caption="写真：きたの風茶寮" /><P>{"宿が掲げるのは「和乃オーベルジュ」。北海道と箱根の食材を合わせた季節の懐石料理を、全席個室のお食事処でいただきます。ワインを合わせて楽しむこともできます。"}</P><P>{"到着したら、庭の緑を望むラウンジで一息。コーヒーやワインが用意されていて、完全予約制の貸切露天風呂もあります。大人が静かに過ごすための宿で、小学生以下のお子さまはお泊まりいただけません。"}</P><Photo src="/images/kitanokaze-lounge.jpg" alt="きたの風茶寮のラウンジ" caption="写真：きたの風茶寮" /><P>{"きたの風茶寮は、愛犬とご一緒にはお泊まりいただけません。"}</P><P>{"お部屋のお風呂に何度も入って、夕食はゆっくり時間をかけて。時計を気にせず過ごせるのが、こういう宿のいいところですよね。愛犬の時間とご自身の時間を分けて組むと、その時間を心おきなく楽しんでいただけます。"}</P><H2>{"愛犬が過ごすのは、車で約1分のすぐ近く"}</H2><P>{"当店からきたの風茶寮までは、同じ仙石原の中を車で約1分、歩いても5分ほどです。何かあってもすぐに来られる距離なので、はじめてお預けになる方にも安心していただけると思います。当店の案内看板が目印です。なお、当店は送迎をしておりません。"}</P><P>{"お預かりするのは、鉄格子のケージではなく、木で仕切った完全個室のお部屋です。お預かり中はスタッフがドッグランにも出します。夜は宿直スタッフが建物に泊まり、寝る前に見回りをして、そのあともカメラで様子を見ています。"}</P><P>{"うちで一番年長のぱんち（マルプー）を見ていると、年齢を重ねた子ほど、静かな自分だけの場所で過ごすほうが落ち着くように感じます。看板犬のムック（ミニチュアシュナウザー）はマイペースな性格で、はじめましての子にも、のんびり接してくれます。"}</P><Photo src="/images/doghub-hotel-room-full-01.jpg" alt="DogHub箱根仙石原のお部屋" /><H2>{"1泊2日の流れ"}</H2><P>{"きたの風茶寮のチェックインは15時から、当店の宿泊のお預かりは14時から17時までです。先に当店へ寄って愛犬を預けてから宿へ向かうと、ちょうど無理なくつながります。"}</P><div className="overflow-x-auto my-6"><table className="w-full text-[14px] text-[#3C200F] border-collapse"><thead><tr><th className="text-left p-2 bg-[#F8F5F0] border border-[#E5DDD8]">{"いつ"}</th><th className="text-left p-2 bg-[#F8F5F0] border border-[#E5DDD8]">{"どこで"}</th><th className="text-left p-2 bg-[#F8F5F0] border border-[#E5DDD8]">{"すること"}</th></tr></thead><tbody><tr><td className="p-2 border border-[#E5DDD8] align-top">{"1日目 14:00〜17:00"}</td><td className="p-2 border border-[#E5DDD8] align-top">{"DogHub"}</td><td className="p-2 border border-[#E5DDD8] align-top">{"愛犬をお預け（受付と持ち物の確認で10分ほど）"}</td></tr><tr><td className="p-2 border border-[#E5DDD8] align-top">{"1日目 15:00〜"}</td><td className="p-2 border border-[#E5DDD8] align-top">{"きたの風茶寮"}</td><td className="p-2 border border-[#E5DDD8] align-top">{"車で約1分。チェックイン"}</td></tr><tr><td className="p-2 border border-[#E5DDD8] align-top">{"2日目 〜11:00"}</td><td className="p-2 border border-[#E5DDD8] align-top">{"きたの風茶寮"}</td><td className="p-2 border border-[#E5DDD8] align-top">{"ご朝食のあと、チェックアウト"}</td></tr><tr><td className="p-2 border border-[#E5DDD8] align-top">{"2日目 〜11:00"}</td><td className="p-2 border border-[#E5DDD8] align-top">{"DogHub"}</td><td className="p-2 border border-[#E5DDD8] align-top">{"お迎え"}</td></tr></tbody></table></div><P>{"料金は、宿泊お預かりが1泊¥7,700（1頭あたり・税込）です。"}</P><P>{"当店のお迎えは翌朝9時から11時までです。きたの風茶寮のチェックアウトは11時。車で約1分なので、10時50分ごろに出発していただければ、延長なしで間に合います。"}</P><P>{"チェックアウトの時刻ちょうどまで宿でゆっくりされる日は、ご予約フォームの「お迎えの延長」で12時をお選びください（1時間¥1,100・1頭あたり）。午後までゆっくりされるなら「半日お預かり（4時間）」¥3,300、美術館などをまわってから帰る日は「1日お預かり（8時間）」¥5,500（どちらも1頭あたり）を続けてお預けいただけます。ご予約フォームで「チェックアウト後に半日（1日）お預かりを付ける」をお選びください。2泊以上のご滞在も承っています。"}</P><P>{"お昼前に箱根へ着かれる日は、9時から先にお預けいただいて、身軽に観光されてから宿へ向かうこともできます（1時間¥1,100・1頭あたり）。"}</P><P>{"水曜・木曜は当店の定休日のため、水曜・木曜からのご宿泊はお受けしておりません。火曜からのご宿泊はお受けしていて、水曜の朝にお迎えいただけます。"}</P><H2>{"お迎えのあとは、愛犬と仙石原で"}</H2><P>{"お迎えのあとは、愛犬といっしょの時間です。"}</P><P>{"土日祝なら、当店併設のカフェでおむすびとスープをどうぞ（11時から17時まで）。犬連れで店内で召し上がれて、カフェをご利用の方はドッグランもお使いいただけます。平日（金・月・火）はお飲み物のテイクアウト販売のみで、店内とドッグランはご利用いただけません。"}</P><P>{"仙石原は朝晩が冷えるので、秋から冬は愛犬の上着があると安心です。"}</P><H2>{"ご予約のこと"}</H2><Photo src="/images/doghub-exterior-flowers-01.jpg" alt="DogHub箱根仙石原の外観" /><P>{"きたの風茶寮のご予約はきたの風茶寮へ、お預かりのご予約は当店へ、それぞれお願いします。宿が決まったら、お預かりも早めに押さえておくと安心です。ご予約フォームの「宿泊先」で「きたの風茶寮」をお選びいただけます。"}</P><P>{"Webのご予約は翌日以降の分を承っています。当日のご相談はお電話でどうぞ。"}</P><P>{"お持ちいただくものは、狂犬病と混合ワクチンの証明書、普段のごはん、あればお気に入りのタオルやおもちゃです。体重はちょうど15kgまでの子はそのままご予約いただけて、15kgを超える子はスタッフが確認してからの確定になります。"}</P><H2>{"お部屋の湯けむりの向こうで"}</H2><P>{"お部屋の露天風呂で竹林を眺めているころ、愛犬は歩いて5分ほどの自分のお部屋で、のんびり過ごしています。"}</P><P>{"お迎えのあと、愛犬とどこを歩こうか迷ったら、"}<a href="https://wanwalk.jp/hakone" className="underline" target="_blank" rel="noopener noreferrer">{"WanWalk の箱根 愛犬さんぽマップ"}</a>{"をのぞいてみてください。仙石原や芦ノ湖の散歩コースを、駐車場や犬連れで寄れる場所といっしょに紹介しています。"}</P>
          <div className="mt-12 p-6 bg-[#F8F5F0] border-l-4 border-[#B87942]">
            <p className="text-[#3C200F] mb-4" style={{ fontSize: "15px", lineHeight: 1.9 }}>きたの風茶寮から車で約1分。宿泊のお預かりは1泊¥7,700（1頭あたり・税込）です。</p>
            <Link href="/partner/kitanokaze-saryou" className="inline-block bg-[#B87942] text-white px-6 py-3 rounded" style={{ fontSize: "15px" }}>きたの風茶寮にお泊まりの方のご予約</Link>
          </div>
        </article>
      </main>
      <Footer />
    </>
  );
}
