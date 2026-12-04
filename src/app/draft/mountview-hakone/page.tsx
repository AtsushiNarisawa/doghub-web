import { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";

// 川涌（かわら）の湯 マウントビュー箱根 × DogHub の記事（下書き・先方確認用・12-04 S100）。
// 🔴 先方の確認が取れるまで非公開＝noindex・サイトマップ外・サイト内リンクなし。URL を知っている人だけが見られる。
// 区分＝「一部のお部屋だけ犬と泊まれる宿」（愛犬同伴専用客室 101・102 の2室・小型犬）。/hotels では före & villa 1/f と同じ段に入る想定。
// 写真＝犬部屋専用サイト hakone-dog-resort.com（12-04 取得）を仮に使用。差し替える場合は先方からいただく。
// 宿の事実（乳白色の硫黄泉・大涌谷の温泉・貸切露天3種・和食会席・IN 15:00／OUT 11:00・愛犬同伴専用客室2室・小型犬・食事処は犬不可）＝同サイト（12-04 確認）。
// 🔴 犬部屋の体重条件はサイト内で食い違う（5kg未満／合計10kg）＝記事では数字を書かず「宿にご確認ください」にした。
// 距離＝車で約1分（約500m・国土地理院の住所検索＋道のり計算・12-04）。2025-05 に瀧澤様からご連絡・リーフレット設置済み。memory project_partner_mountview_hakone_202612。
// 書かないこと:「提携」・組数・ほかの宿の名前・「公式サイトによると」。

export const metadata: Metadata = {
  title: "愛犬と泊まれる部屋が取れなかった日も、マウントビュー箱根に泊まる｜DogHub箱根仙石原",
  description: "川涌の湯 マウントビュー箱根から車で約1分。愛犬と泊まれるお部屋が取れなかった日の預け方と、温泉や観光の間だけのお預かりをご案内します。",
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
      <Image src={src} alt={alt} width={1152} height={768} className="w-full h-auto rounded" sizes="(max-width: 768px) 100vw, 720px" />
      {caption && <figcaption className="text-[#8F7B65] mt-2" style={{ fontSize: "12px" }}>{caption}</figcaption>}
    </figure>
  );
}
const Td = ({ children }: { children: React.ReactNode }) => <td className="p-2 border border-[#E5DDD8] align-top">{children}</td>;
const Th = ({ children }: { children: React.ReactNode }) => <th className="text-left p-2 bg-[#F8F5F0] border border-[#E5DDD8]">{children}</th>;

export default function MountviewHakoneDraftPage() {
  return (
    <>
      <Header />
      <main className="pt-15 lg:pt-20 bg-white">
        <div className="bg-[#FFF8DC] border-b border-[#E8D9A0] px-6 py-4">
          <div className="max-w-3xl mx-auto text-[#5A4A1E]" style={{ fontSize: "14px", lineHeight: "1.8" }}>
            <p className="font-medium">ご確認用の下書きです（公開前）</p>
            <p>このページは検索結果に表示されず、当店のホームページからもリンクしておりません。マウントビュー箱根様の写真は、貴館のものを仮に使わせていただいています。差し替える場合は、お写真をご提供いただけますと幸いです。直すべき点がございましたら、お知らせください。</p>
          </div>
        </div>
        <article className="max-w-3xl mx-auto px-6 py-10 md:py-12">
          <p className="text-[#8F7B65] mb-3" style={{ fontSize: "13px" }}>宿泊施設 ／ 仙石原</p>
          <h1 className="text-[#3C200F] mb-10" style={{ fontSize: "clamp(22px, 4vw, 32px)", fontWeight: 400, lineHeight: 1.5 }}>愛犬と泊まれる部屋が取れなかった日も、マウントビュー箱根に泊まる</h1>

          <Photo src="/images/mountview-hakone-onsen.jpg" alt="川涌の湯 マウントビュー箱根の露天風呂" caption="写真：川涌（かわら）の湯 マウントビュー箱根" />
          <P>仙石原に、乳白色の温泉の宿があります。川涌（かわら）の湯 マウントビュー箱根です。</P>
          <P>この宿には、愛犬といっしょに泊まれるお部屋があります。ただ、その数は2室だけ。行きたい日に空いていないこともありますし、お部屋は小型犬向けなので、条件が合わない子もいます。</P>
          <P>マウントビュー箱根は、当店から車で約1分のご近所です。「愛犬と泊まれるお部屋が取れなかった」「うちの子は条件に合わない」という日も、愛犬はすぐ近くに預けて、宿の温泉を楽しんでいただけます。時間の目安といっしょにご案内します。</P>

          <H2>大涌谷の湯と、和食の会席</H2>
          <P>お湯は、大涌谷の地中深くから届く、乳白色の硫黄泉です。男女別の大浴場と露天風呂のほかに、趣の違う貸切露天風呂が3つあり、チェックインのときに予約できます。</P>
          <Photo src="/images/mountview-hakone-meal.jpg" alt="マウントビュー箱根の会席料理" caption="写真：川涌（かわら）の湯 マウントビュー箱根" />
          <P>ご夕食は、箱根の近くでとれる旬の食材を中心にした和食の会席です。朝は御殿場のコシヒカリのごはん。温泉に入って、ゆっくり食べて、また温泉に入る。そういう過ごし方が似合う宿です。</P>

          <H2>愛犬と泊まれるお部屋のこと</H2>
          <Photo src="/images/mountview-hakone-dogroom.jpg" alt="マウントビュー箱根の愛犬同伴専用客室" caption="写真：川涌（かわら）の湯 マウントビュー箱根（愛犬同伴専用客室）" />
          <P>マウントビュー箱根の愛犬同伴専用客室は2室で、どちらにも小さなプライベートドッグランが付いています。お部屋は小型犬向けで、頭数や体重などの条件があります。くわしい条件は、ご予約の前に宿へご確認ください。</P>
          <P>お部屋が取れた日も、お食事処には愛犬はいっしょに入れません。温泉と夕食の時間は、お部屋のサークルかキャリーの中で待っていてもらうことになります。</P>

          <H2>当店がお役に立てるのは、こんな日です</H2>
          <div className="overflow-x-auto my-6"><table className="w-full text-[14px] text-[#3C200F] border-collapse">
            <thead><tr><Th>こんな日</Th><Th>預け方</Th><Th>料金（1頭あたり・税込）</Th></tr></thead>
            <tbody>
              <tr><Td>愛犬と泊まれるお部屋が埋まっていた</Td><Td>一般のお部屋に泊まり、愛犬は夜、当店に泊まる</Td><Td>宿泊お預かり 1泊¥7,700</Td></tr>
              <tr><Td>体の大きさなどで、お部屋の条件に合わない</Td><Td>同じく、愛犬は夜、当店に泊まる（当店は15kgまで）</Td><Td>宿泊お預かり 1泊¥7,700</Td></tr>
              <tr><Td>愛犬と同じお部屋に泊まる日、日中に美術館などへ出かけたい</Td><Td>出かける間だけ預ける</Td><Td>半日（4時間）¥3,300・1日（8時間）¥5,500</Td></tr>
            </tbody>
          </table></div>
          <P>当店の愛犬のお部屋は、鉄格子のケージではなく、木で仕切った完全個室です。お預かり中はスタッフがドッグランにも出します。夜は宿直スタッフが建物に泊まり、寝る前に見回りをして、そのあともカメラで様子を見ています。車で約1分の距離なので、何かあってもすぐに来られます。なお、当店は送迎をしておりません。</P>
          <Photo src="/images/doghub-hotel-room-full-01.jpg" alt="DogHub箱根仙石原のお部屋" />

          <H2>1泊2日の流れ（愛犬は当店に泊まる日）</H2>
          <P>マウントビュー箱根のチェックインは15時から、当店の宿泊のお預かりは14時から17時までです。先に当店へ寄って愛犬を預けてから宿へ向かうと、無理なくつながります。</P>
          <div className="overflow-x-auto my-6"><table className="w-full text-[14px] text-[#3C200F] border-collapse">
            <thead><tr><Th>いつ</Th><Th>どこで</Th><Th>すること</Th></tr></thead>
            <tbody>
              <tr><Td>1日目 14:00〜17:00</Td><Td>DogHub</Td><Td>愛犬をお預け（受付と持ち物の確認で10分ほど）</Td></tr>
              <tr><Td>1日目 15:00〜</Td><Td>マウントビュー箱根</Td><Td>車で約1分。チェックイン</Td></tr>
              <tr><Td>2日目 〜11:00</Td><Td>マウントビュー箱根</Td><Td>ご朝食のあと、チェックアウト</Td></tr>
              <tr><Td>2日目 〜11:00</Td><Td>DogHub</Td><Td>お迎え</Td></tr>
            </tbody>
          </table></div>
          <P>当店のお迎えは翌朝9時から11時までです。マウントビュー箱根のチェックアウトは11時まで。車で約1分なので、10時50分ごろに出発していただければ、延長なしで間に合います。</P>
          <P>チェックアウトの時刻ちょうどまで宿でゆっくりされる日は、ご予約フォームの「お迎えの延長」で12時をお選びください（1時間¥1,100・1頭あたり）。そのまま観光される日は「半日お預かり（4時間）」¥3,300、「1日お預かり（8時間）」¥5,500（どちらも1頭あたり）を続けてお預けいただけます。2泊以上のご滞在も承っています。</P>
          <P>水曜・木曜は当店の定休日のため、水曜・木曜からのご宿泊はお受けしておりません。火曜からのご宿泊はお受けしていて、水曜の朝にお迎えいただけます。</P>

          <H2>ご予約のこと</H2>
          <Photo src="/images/doghub-exterior-flowers-01.jpg" alt="DogHub箱根仙石原の外観" />
          <P>マウントビュー箱根のご予約はマウントビュー箱根へ、お預かりのご予約は当店へ、それぞれお願いします。宿が決まったら、お預かりも早めに押さえておくと安心です。</P>
          <P>Webのご予約は翌日以降の分を承っています。当日のご相談はお電話でどうぞ。</P>
          <P>お持ちいただくものは、狂犬病と混合ワクチンの証明書、普段のごはん、あればお気に入りのタオルやおもちゃです。体重はちょうど15kgまでの子はそのままご予約いただけて、15kgを超える子はスタッフが確認してからの確定になります。</P>
          <P>土日祝なら、当店併設のカフェでもおむすびとスープを召し上がれます（11時から17時まで）。犬連れで店内で召し上がれて、カフェをご利用の方はドッグランもお使いいただけます。平日（金・月・火）はお飲み物のテイクアウト販売のみで、店内とドッグランはご利用いただけません。</P>

          <div className="mt-12 p-6 bg-[#F8F5F0] border-l-4 border-[#B87942]">
            <p className="text-[#3C200F] mb-4" style={{ fontSize: "15px", lineHeight: 1.9 }}>マウントビュー箱根から車で約1分。宿泊のお預かりは1泊¥7,700（1頭あたり・税込）です。</p>
            <Link href="/stay" className="inline-block bg-[#B87942] text-white px-6 py-3 rounded" style={{ fontSize: "15px" }}>宿泊のお預かりを見る</Link>
          </div>
        </article>
      </main>
      <Footer />
    </>
  );
}
