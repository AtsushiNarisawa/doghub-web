import { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";

// ホテルグリーンプラザ箱根 × DogHub の記事（下書き・12-09 S101 作成・12-14 面談のあとにお送りする見本・12-15 S108 結婚式の段落を参列の方向けに直した）。窓口＝サービス部マネージャー 小森様。
// 🔴 先方の確認が取れるまで非公開＝noindex・サイトマップ外・サイト内リンクなし。
// 写真3枚＝公式サイト（12-09 取得）を仮に使用。差し替える場合は先方からいただく。
// 宿の事実（男女とも露天風呂から富士山・自家源泉・弱アルカリ性・大浴場は朝5時から・華の輪 18mのライブキッチン 約50種 17:30〜21:00 最終入店20:00・朝食 7:00〜9:30 フレンチトースト・箱根ロマンスのガーデン・箱根の森高原教会・IN 15:00／OUT 11:00・利用規則＝動物の持ち込み不可）＝公式サイト（12-09 確認）。
// 距離＝Google マップ 8分・4.0km（12-09）→サイトの表記にそろえて約10分。
// 書かないこと:「提携」・組数・先方が当店を紹介してくださっていたこと・リングドッグができるかどうか（先方に確認してから）。

export const metadata: Metadata = {
  title: "富士山の見える露天風呂へ。愛犬は車で約10分の仙石原でお預かり｜DogHub箱根仙石原",
  description: "ホテルグリーンプラザ箱根に泊まる日、愛犬は車で約10分の当店でお預かりします。1泊2日の流れと料金をご案内します。",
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


export default function GreenplazaHakoneDraftPage() {
  return (
    <>
      <Header />
      <main className="pt-15 lg:pt-20 bg-white">
        <div className="bg-[#FFF8DC] border-b border-[#E8D9A0] px-6 py-4">
          <div className="max-w-3xl mx-auto text-[#5A4A1E]" style={{ fontSize: "14px", lineHeight: "1.8" }}>
            <p className="font-medium">ご確認用の下書きです（公開前）</p>
            <p>このページは検索結果に表示されず、当店のホームページからもリンクしておりません。ホテルグリーンプラザ箱根様の写真は、貴館のものを仮に使わせていただいています。差し替える場合は、お写真をご提供いただけますと幸いです。直すべき点がございましたら、お知らせください。</p>
          </div>
        </div>
        <article className="max-w-3xl mx-auto px-6 py-10 md:py-12">
          <p className="text-[#8F7B65] mb-3" style={{ fontSize: "13px" }}>宿泊施設 ／ 仙石原</p>
          <h1 className="text-[#3C200F] mb-10" style={{ fontSize: "clamp(22px, 4vw, 32px)", fontWeight: 400, lineHeight: 1.5 }}>富士山の見える露天風呂へ。愛犬は車で約10分の仙石原でお預かり</h1>
          <Photo src="/images/greenplaza-hakone-bath.jpg" alt="富士山を望むホテルグリーンプラザ箱根の露天風呂" caption="写真：ホテルグリーンプラザ箱根" />
          <P>{"湯船の向こうに、富士山。ホテルグリーンプラザ箱根の露天風呂は、男湯からも女湯からも富士山を眺められます。"}</P>
          <P>{"「家族で行きたいけれど、犬を置いては出かけられない」"}</P>
          <P>{"そう思って宿選びの手が止まっている方へ。愛犬は同じ仙石原の当店に預けて、ご家族は富士山の見えるホテルへ。車で約10分の距離なので、行きも帰りも寄り道ひとつで済みます。"}</P>
          <H2>{"富士山を眺めて、好きなものを好きなだけ"}</H2>
          <P>{"お湯は、ホテルが持つ自家源泉から湧く仙石原温泉です。弱アルカリ性で、肌にやさしいお湯。富士山がくっきり見えるのは、空気の澄む秋から冬です。晴れた日は朝風呂もぜひ。大浴場は朝5時から開いています。"}</P>
          <Photo src="/images/greenplaza-hakone-buffet.jpg" alt="ホテルグリーンプラザ箱根のレストラン 華の輪" caption="写真：ホテルグリーンプラザ箱根" />
          <P>{"夕食は、長さ18mのライブキッチンが目の前に広がるビュッフェ。約50種類の料理が並び、ローストビーフも、お寿司も、天ぷらも、できたてをいただけます。食べたいものがそれぞれ違うご家族や、三世代の旅行にもうれしいですよね。朝は、卵液に24時間漬け込んだフレンチトーストが人気だそうです。"}</P>
          <Photo src="/images/greenplaza-hakone-garden.jpg" alt="ホテルグリーンプラザ箱根の庭 箱根ロマンスのガーデン" caption="写真：ホテルグリーンプラザ箱根" />
          <P>{"中庭の「箱根ロマンスのガーデン」は、富士山がよく見えるように背の低い草花を中心に植えた庭です。バラの季節は、朝食のあとのお散歩が楽しみになります。"}</P>
          <P>{"ホテルグリーンプラザ箱根は、愛犬とご一緒にはお泊まりいただけません（補助犬を除く）。お風呂もビュッフェもゆっくり楽しむ夜は、愛犬にも、落ち着いて眠れる場所を用意してあげてください。"}</P>
          <H2>{"その夜、愛犬は仙石原の個室で"}</H2>
          <Photo src="/images/doghub-hotel-interior-rooms-01.jpg" alt="DogHub箱根仙石原のお部屋が並ぶ館内" />
          <P>{"当店は、すすき草原の近くにある犬のホテルです。お部屋は1頭ずつの完全個室。木の壁で仕切った、自分だけの場所で休めます。日中はスタッフがドッグランに出して、夜は宿直のスタッフが同じ建物に泊まります。"}</P>
          <P>{"うちの看板犬でいちばん年上のぱんち（マルプー）を見ていても、静かな自分の場所があるほうが落ち着くように感じます。お気に入りのタオルやおもちゃがあれば、一緒にお持ちくださいね。"}</P>
          <H2>{"先に愛犬を預けて、それからホテルへ"}</H2>
          <P>{"ホテルのチェックインは15時、チェックアウトは11時です。当店の宿泊のお預かりは14時から17時まで、お迎えは翌朝9時から11時まで。行きに当店へ寄ってからホテルへ上がると、時間がきれいにつながります。"}</P>
          <div className="overflow-x-auto my-6"><table className="w-full text-[14px] text-[#3C200F] border-collapse"><thead><tr><th className="text-left p-2 bg-[#F8F5F0] border border-[#E5DDD8]">いつ</th><th className="text-left p-2 bg-[#F8F5F0] border border-[#E5DDD8]">どこで</th><th className="text-left p-2 bg-[#F8F5F0] border border-[#E5DDD8]">すること</th></tr></thead><tbody>
            <tr><td className="p-2 border border-[#E5DDD8] align-top">1日目 14:00〜17:00</td><td className="p-2 border border-[#E5DDD8] align-top">DogHub</td><td className="p-2 border border-[#E5DDD8] align-top">愛犬をお預け（受付と持ち物の確認で10分ほど）</td></tr>
            <tr><td className="p-2 border border-[#E5DDD8] align-top">1日目 15:00〜</td><td className="p-2 border border-[#E5DDD8] align-top">ホテルグリーンプラザ箱根</td><td className="p-2 border border-[#E5DDD8] align-top">車で約10分。チェックイン。明るいうちに露天風呂へ</td></tr>
            <tr><td className="p-2 border border-[#E5DDD8] align-top">1日目 17:30〜</td><td className="p-2 border border-[#E5DDD8] align-top">ホテルグリーンプラザ箱根</td><td className="p-2 border border-[#E5DDD8] align-top">夕食のビュッフェ（最終入店20:00）</td></tr>
            <tr><td className="p-2 border border-[#E5DDD8] align-top">2日目 7:00〜9:30</td><td className="p-2 border border-[#E5DDD8] align-top">ホテルグリーンプラザ箱根</td><td className="p-2 border border-[#E5DDD8] align-top">朝食。10時40分ごろまでに出発</td></tr>
            <tr><td className="p-2 border border-[#E5DDD8] align-top">2日目 〜11:00</td><td className="p-2 border border-[#E5DDD8] align-top">DogHub</td><td className="p-2 border border-[#E5DDD8] align-top">お迎え</td></tr>
          </tbody></table></div>
          <P>{"料金は、宿泊のお預かりが1泊¥7,700（1頭あたり・税込）です。当店は送迎をしていないので、お車でお越しください。"}</P>
          <P>{"チェックアウトの11時までホテルで過ごしたい日は、ご予約のときに「お迎えの延長」で12時をお選びください（1時間¥1,100・1頭あたり）。2日目に大涌谷や美術館もまわるなら、お預かりをそのまま半日（4時間・¥3,300）か1日（8時間・¥5,500）延ばすこともできます。どちらも1頭あたりの料金です。"}</P>
          <P>{"当店は水曜と木曜が定休日です。水曜・木曜から始まるご宿泊はお受けしていませんが、火曜からのご宿泊なら、水曜の朝にお迎えいただけます。"}</P>
          <H2>{"箱根の森高原教会の結婚式に招かれた方へ"}</H2>
          <P>{"ホテルの敷地には、森に囲まれた独立型のチャペル「箱根の森高原教会」があります。"}</P>
          <P>{"ご親族の式なら、家族そろってのお出かけです。家に残って愛犬を見てくれる人がいない、という方もいらっしゃると思います。式の間も、お泊まりの夜も、当店でお預かりできます。前の日の夜から預けて午前の式へ、当日の10時から預けて午後の式へ、どちらもご予約のときにお選びいただけます。お迎えは17時までです。"}</P>
          <H2>{"お迎えのあとは、芦ノ湖まで"}</H2>
          <P>{"2日目、愛犬と合流したら、芦ノ湖の北側にある桃源台まで車で約10分です。湖のそばを少し歩くだけでも、ひと晩待っていてくれた子にはうれしい時間になります。冬の湖畔は風が冷たいので、上着を1枚持っていってあげてください。"}</P>
          <P>{"土日祝なら、出発の前に当店のカフェでおむすびとスープをどうぞ（11時から17時まで）。わんちゃんも一緒に店内で過ごせて、カフェをご利用の方はドッグランもお使いいただけます。平日（金・月・火）はお飲み物のテイクアウト販売のみで、店内とドッグランはご利用いただけません。"}</P>
          <H2>{"ご予約と持ち物"}</H2>
          <Photo src="/images/doghub-exterior-entrance-02.jpg" alt="DogHub箱根仙石原の入口" />
          <P>{"ご宿泊のご予約はホテルグリーンプラザ箱根へ、愛犬のお預かりは当店へお願いします。当店のWeb予約は翌日以降の分を承っています。当日のご相談はお電話でどうぞ。"}</P>
          <P>{"お持ちいただくのは、狂犬病と混合ワクチンの証明書と、いつものごはんです。15kgを超える子は、スタッフが確認してからご予約の確定になります。"}</P>
          <P>{"朝の露天風呂で富士山を眺めたら、次は愛犬のお迎えです。どんな夜を過ごしたか、お迎えのときにお話しさせてくださいね。"}</P>
          <div className="mt-12 p-6 bg-[#F8F5F0] border-l-4 border-[#B87942]">
            <p className="text-[#3C200F] mb-4" style={{ fontSize: "15px", lineHeight: 1.9 }}>ホテルグリーンプラザ箱根から車で約10分。宿泊のお預かりは1泊¥7,700（1頭あたり・税込）です。</p>
            <Link href="/stay" className="inline-block bg-[#B87942] text-white px-6 py-3 rounded" style={{ fontSize: "15px" }}>宿泊のお預かりを見る</Link>
          </div>
        </article>
      </main>
      <Footer />
    </>
  );
}
