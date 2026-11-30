import { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";

// 箱根リトリート före & villa 1/f × DogHub の記事（下書き・先方確認用）。原稿＝marketing/drafts/hakone_retreat_article_rough_2026-11-30.md。
// 🔴 先方の確認が取れるまで非公開＝noindex・サイトマップ外・サイト内リンクなし。URL を知っている人だけが見られる。
// 写真＝公式サイト（hakone-retreat.com・11-30 取得）を仮に使用（ドッグフレンドリーヴィラ・大浴場・朝食）。差し替える場合は先方からいただく。
// 11-30 岸原総支配人と面談＝貴館の Q&A に当店を載せていただける・ほかの載せ方は先方で検討。当店は記事と専用の予約ページ（/partner/hakone-retreat）を用意。
// 犬と泊まれるのは villa 14号棟「いぶき」の1室だけ（公式FAQ・11-30 CEO）＝必ず「まずそのお部屋」を先に書く。ヴィラの料金と当店の料金を並べない。
// IN 15:00・OUT 11:00（公式FAQ）。所要＝Googleマップ実測 4分・1.5km（11-30）。書かないこと:「提携」・組数・他の宿の名前・「公式サイトによると」・「いつも満室」。
// 確認が取れたら: ご確認バナーを外し、/news の記事（CMS・slug hakone-retreat-dog-guide）として公開し直す。

export const metadata: Metadata = {
  title: "愛犬と、箱根リトリートに泊まる日のこと｜DogHub箱根仙石原",
  description: "箱根リトリート före & villa 1/f の愛犬と泊まれるお部屋が取れない日や före にお泊まりの日は、車で約4分の当店で愛犬をお預かりします。1泊2日の流れと料金をご案内します。",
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


export default function HakoneRetreatDraftPage() {
  return (
    <>
      <Header />
      <main className="pt-15 lg:pt-20 bg-white">
        <div className="bg-[#FFF8DC] border-b border-[#E8D9A0] px-6 py-4">
          <div className="max-w-3xl mx-auto text-[#5A4A1E]" style={{ fontSize: "14px", lineHeight: "1.8" }}>
            <p className="font-medium">ご確認用の下書きです（公開前）</p>
            <p>このページは検索結果に表示されず、当店のホームページからもリンクしておりません。箱根リトリート様の写真は、貴館のものを仮に使わせていただいています。差し替える場合は、お写真をご提供いただけますと幸いです。直すべき点がございましたら、お知らせください。</p>
          </div>
        </div>
        <article className="max-w-3xl mx-auto px-6 py-10 md:py-12">
          <p className="text-[#8F7B65] mb-3" style={{ fontSize: "13px" }}>宿泊施設 ／ 箱根・仙石原</p>
          <h1 className="text-[#3C200F] mb-10" style={{ fontSize: "clamp(22px, 4vw, 32px)", fontWeight: 400, lineHeight: 1.5 }}>{"愛犬と、箱根リトリートに泊まる日のこと"}</h1>
          <Photo src="/images/hakone-retreat-dogvilla.jpg" alt="箱根リトリート villa 1/f のドッグフレンドリーヴィラ" caption="写真：箱根リトリート före & villa 1/f" /><P>{"仙石原の森の中に、ガラスのハーフドームが目印のホテル棟「före」と、温泉付きの離れ「villa 1/f」が点在するリゾートがあります。箱根リトリート före & villa 1/f です。"}</P><P>{"ここには、愛犬とご一緒に泊まれるお部屋がひとつあります。villa 1/f の14号棟、温泉スイート「いぶき」です。愛犬と森の中で過ごしたい方は、まずこのお部屋をホテルへお問い合わせください。"}</P><P>{"一方で、愛犬と泊まれるのはこの1室だけ。ご希望の日に取れなかったり、ホテル棟の före に泊まりたかったりすることもあると思います。"}</P><P>{"そんなときは、同じ仙石原にある当店に愛犬を預けて泊まる、という方法があります。道のりと時間の目安といっしょにご案内します。"}</P><H2>{"愛犬と泊まれるお部屋「いぶき」"}</H2><P>{"14号棟「いぶき」は、プライベート温泉と薪ストーブのある90㎡の離れです。ドッグベッドやフードボウル、トイレシートなどの用意があり、ペット用のクレートやおむつも借りられます。愛犬と同じお部屋で、森の静けさの中で過ごせます。"}</P><P>{"愛犬とご一緒に泊まれるのはこのお部屋だけで、före のお部屋やほかのヴィラには、愛犬とご一緒にはお泊まりいただけません。"}</P><H2>{"森の中で過ごす、飼い主さんの時間"}</H2><P>{"大浴場は、敷地の奥の森に囲まれた場所にあります。露天風呂で外の空気を感じながら、四季の景色といっしょに温泉に浸かれます。villa 1/f のお部屋には、それぞれ温泉のお風呂が付いています。"}</P><Photo src="/images/hakone-retreat-onsen.jpg" alt="箱根リトリートの大浴場" caption="写真：箱根リトリート före & villa 1/f" /><P>{"食事は、薪火で焼き上げる「WOODSIDE dining」と、大正3年に開業した旅館「俵石閣」の建物を生かした料亭「俵石」。cafe & lounge では宿泊の方は無料でコーヒーや紅茶をいただけて、屋外の「free bird & terrace」では、焚き火を囲んだり、晴れた夜には星を眺めたりできます。お部屋にはテレビがなく、森の音を聞きながら過ごす宿です。"}</P><P>{"時計を気にせず、ゆっくり過ごすための宿ですよね。愛犬の時間とご自身の時間を分けて組むと、その時間を心おきなく楽しんでいただけます。"}</P><H2>{"愛犬が過ごすのは、車で約4分の当店"}</H2><P>{"当店から箱根リトリートまでは、車で約4分、1.5kmほどです。同じ仙石原の中なので、行き来に時間がかかりません。当店の案内看板が目印です。なお、当店は送迎をしておりません。お車でのご旅行に向いた方法です。"}</P><P>{"お預かりするのは、鉄格子のケージではなく、木で仕切った完全個室のお部屋です。お預かり中はスタッフがドッグランにも出します。夜は宿直スタッフが建物に泊まり、寝る前に見回りをして、そのあともカメラで様子を見ています。"}</P><P>{"うちで一番年長のぱんち（マルプー）を見ていると、年齢を重ねた子ほど、静かな自分だけの場所で過ごすほうが落ち着くように感じます。看板犬のムック（ミニチュアシュナウザー）はマイペースな性格で、はじめましての子にも、のんびり接してくれます。"}</P><Photo src="/images/doghub-hotel-room-full-01.jpg" alt="DogHub箱根仙石原のお部屋" /><H2>{"1泊2日の流れ"}</H2><Photo src="/images/hakone-retreat-breakfast.jpg" alt="箱根リトリートの朝食" caption="写真：箱根リトリート före & villa 1/f" /><P>{"箱根リトリートのチェックインは15時から、当店の宿泊のお預かりは14時から17時までです。先に当店へ寄って愛犬を預けてから宿へ向かうと、ちょうど無理なくつながります。"}</P><div className="overflow-x-auto my-6"><table className="w-full text-[14px] text-[#3C200F] border-collapse"><thead><tr><th className="text-left p-2 bg-[#F8F5F0] border border-[#E5DDD8]">{"いつ"}</th><th className="text-left p-2 bg-[#F8F5F0] border border-[#E5DDD8]">{"どこで"}</th><th className="text-left p-2 bg-[#F8F5F0] border border-[#E5DDD8]">{"すること"}</th></tr></thead><tbody><tr><td className="p-2 border border-[#E5DDD8] align-top">{"1日目 14:00〜17:00"}</td><td className="p-2 border border-[#E5DDD8] align-top">{"DogHub"}</td><td className="p-2 border border-[#E5DDD8] align-top">{"愛犬をお預け（受付と持ち物の確認で10分ほど）"}</td></tr><tr><td className="p-2 border border-[#E5DDD8] align-top">{"1日目 15:00〜"}</td><td className="p-2 border border-[#E5DDD8] align-top">{"箱根リトリート"}</td><td className="p-2 border border-[#E5DDD8] align-top">{"車で約4分。チェックイン"}</td></tr><tr><td className="p-2 border border-[#E5DDD8] align-top">{"2日目 〜11:00"}</td><td className="p-2 border border-[#E5DDD8] align-top">{"箱根リトリート"}</td><td className="p-2 border border-[#E5DDD8] align-top">{"朝風呂とご朝食のあと、チェックアウト"}</td></tr><tr><td className="p-2 border border-[#E5DDD8] align-top">{"2日目 〜12:00"}</td><td className="p-2 border border-[#E5DDD8] align-top">{"DogHub"}</td><td className="p-2 border border-[#E5DDD8] align-top">{"お迎え"}</td></tr></tbody></table></div><P>{"料金は、宿泊お預かりが1泊¥7,700（1頭あたり・税込）です。"}</P><P>{"当店のお迎えは翌朝9時から11時までが基本です。箱根リトリートのチェックアウトは11時なので、11時ちょうどに宿を出られるなら、12時のお迎えにしておくと慌てずに済みます。延長は1時間¥1,100（1頭あたり）で、ご予約フォームの「お迎えの延長」で時刻をお選びください。10時50分ごろに宿を出られるなら、延長なしで間に合います。"}</P><P>{"午後までゆっくりされるなら「半日お預かり（4時間）」¥3,300、美術館などをまわってから帰る日は「1日お預かり（8時間）」¥5,500（どちらも1頭あたり）を続けてお預けいただけます。ご予約フォームで「チェックアウト後に半日（1日）お預かりを付ける」をお選びください。2泊以上のご滞在も承っています。"}</P><P>{"お昼前に箱根へ着かれる日は、9時から先にお預けいただいて、身軽に観光されてから宿へ向かうこともできます（1時間¥1,100・1頭あたり）。"}</P><P>{"水曜・木曜は当店の定休日のため、水曜・木曜からのご宿泊はお受けしておりません。火曜からのご宿泊はお受けしていて、水曜の朝にお迎えいただけます。"}</P><H2>{"お迎えのあとは、愛犬と仙石原で"}</H2><P>{"お迎えのあとは、愛犬といっしょの時間です。"}</P><P>{"土日祝なら、当店併設のカフェでおむすびとスープをどうぞ（11時から17時まで）。犬連れで店内で召し上がれて、カフェをご利用の方はドッグランもお使いいただけます。平日（金・月・火）はお飲み物のテイクアウト販売のみで、店内とドッグランはご利用いただけません。"}</P><P>{"仙石原は朝晩が冷えるので、秋から冬は愛犬の上着があると安心です。"}</P><H2>{"ご予約のこと"}</H2><Photo src="/images/doghub-exterior-flowers-01.jpg" alt="DogHub箱根仙石原の外観" /><P>{"箱根リトリートのご予約は箱根リトリートへ、お預かりのご予約は当店へ、それぞれお願いします。宿が決まったら、お預かりも早めに押さえておくと安心です。ご予約フォームの「宿泊先」で「箱根リトリート före & villa 1/f」をお選びいただけます。"}</P><P>{"Webのご予約は翌日以降の分を承っています。当日のご相談はお電話でどうぞ。"}</P><P>{"お持ちいただくものは、狂犬病と混合ワクチンの証明書、普段のごはん、あればお気に入りのタオルやおもちゃです。体重はちょうど15kgまでの子はそのままご予約いただけて、15kgを超える子はスタッフが確認してからの確定になります。"}</P><H2>{"森の夜に"}</H2><P>{"free bird & terrace で焚き火を眺めているころ、愛犬は仙石原の自分のお部屋で、のんびり過ごしています。"}</P><P>{"お迎えのあと、愛犬とどこを歩こうか迷ったら、"}<a href="https://wanwalk.jp/hakone" className="underline" target="_blank" rel="noopener noreferrer">{"WanWalk の箱根 愛犬さんぽマップ"}</a>{"をのぞいてみてください。仙石原や芦ノ湖の散歩コースを、駐車場や犬連れで寄れる場所といっしょに紹介しています。"}</P>
          <div className="mt-12 p-6 bg-[#F8F5F0] border-l-4 border-[#B87942]">
            <p className="text-[#3C200F] mb-4" style={{ fontSize: "15px", lineHeight: 1.9 }}>箱根リトリートから車で約4分。宿泊のお預かりは1泊¥7,700（1頭あたり・税込）です。</p>
            <Link href="/stay" className="inline-block bg-[#B87942] text-white px-6 py-3 rounded" style={{ fontSize: "15px" }}>宿泊のお預かりを見る</Link>
          </div>
        </article>
      </main>
      <Footer />
    </>
  );
}
