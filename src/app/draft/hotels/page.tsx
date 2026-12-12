import { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/Header";
import { Reservation } from "@/components/reservation";
import { QuickNav } from "@/components/quick-nav";
import { Footer } from "@/components/Footer";
import { BreadcrumbJsonLd } from "@/components/breadcrumb-jsonld";
import Image from "next/image";
import { PLANS, EXTRA_HOUR_FEE } from "@/types/booking";

// 🔴 見本（下書き）＝/hotels の作り直し案（12-12 S105・CEO「作り始めて」）。noindex・サイトマップ外・サイト内リンクなし。
//    本番の /hotels に反映するのは 1/13 以降（転送5本の順位の見張り 12/15〜1/12 が明けてから・CEO の OK 後）。
//    正本＝docs/seihon/SITE_STRUCTURE.md（#10 宿泊の親は /hotels・#11 共通の説明・料金・予約ボタンを置いて1枚で完結・#7 宿は写真と短い説明だけ）。
//    今の /hotels から変えたところ：①ヒーローの下に「泊まる日の要点」（料金・時間・夜・予約ボタン）②1泊2日の流れと夜の過ごし方
//    ③入口のページ（/yumoto・/ryokan）を「あわせて読む」に足した ④予約ボタンを要点・共通の説明・最後の3か所に。宿のカードと3区分は変えない。
//    12-12 ユーザーテスト（marketing/reports/ad_landing_usertest_hotels_2026-12-12.md）を受けて：⑤（要点のお部屋の写真は 12-13 CEO「上の段で危なそう」で外し、候補から選び直す） ⑥「お部屋と夜のこと」を宿の一覧より前に（夜の書き方を1つの話に・夜間の急病・口コミ3件）
//    ⑦昼だけの入口ボタン ⑧「あわせて読む」はたたむ ⑨時間の書き方・灰色の字を濃く ⑩FAQ に薬・2頭・連泊・キャンセル。
//    🔴 書かない（12-12 CEO）：預かり中の写真・LINE の連絡／シニア・持病の受け入れ／お試しのスポット。飼い主がカメラを見られるとも書かない（正本 §4）。
// 「箱根の宿 × DogHub」まとめページ（親ページ）。
// 設計の正本＝marketing/reports/hotel_pet_ng_pages_design_2026-10-20.md
// 区分は検索の問い「そのホテルは犬と泊まれる？」の答えに合わせて3つ（10-20 CEO・カスタマージャーニー）＝
//   「泊まれない」（宿泊プラン）／「一部のお部屋なら泊まれる」（取れなければ宿泊・取れたら日中）／「泊まれる」（半日・1日）。
// 1つのホテルは1つの区分にだけ載せる（同じ中身の節を並べない）。
// DogHub の説明・料金・預け方の流れはこのページに1回だけ書き、ホテル別ページは固有の事実だけにする。

const title = "箱根の宿は犬と泊まれる？答えごとの愛犬の預け方｜DogHub箱根仙石原";
const description =
  "箱根の宿は犬と泊まれる？答えが「泊まれない」なら愛犬は夜DogHubへ（1泊¥7,700）。「一部のお部屋だけ」「泊まれる」宿の預け方も。半日¥3,300。";

const plan = (id: string) => PLANS.find((p) => p.id === id)!;
const stay = plan("stay");
const half = plan("4h");
const day = plan("8h");
const yen = (n: number) => `¥${n.toLocaleString()}`;

// 宿ごとのカード。🔴 このページは「写真と、ごく短い説明」だけ（12-01 CEO「宿はたくさん入ってくる＝重くしない」）。
// くわしい話（犬の条件・1泊2日の流れ・料金の組み合わせ）は、宿ごとの記事（読みもの /news/<slug>）に書く。ここには書かない。
// 載せるのは、記事があり、先方とお話ができている宿だけ。写真は記事と同じもの（public/images）を使う。
// 「提携」「公式」「おすすめ」と書かない。宿そのものに犬の預かりがある宿（天成園・ハイアット等）は入れない。
type HotelEntry = {
  name: string;
  group: "pet-ng" | "pet-partial" | "pet-ok";
  area: string;
  drive: string; // 例「車で約15分」（実測した値）
  lead: string; // 1行だけ。宿の種類が分かる言葉（評価は書かない）
  slug: string; // 記事（/news/<slug>）
  image: string; // 記事と同じ写真（public/images）
};
const hotels: HotelEntry[] = [
  { name: "箱根仙石原プリンスホテル", group: "pet-ng", area: "仙石原", drive: "車で約5分", lead: "大箱根カントリークラブに隣り合うホテル", slug: "hakone-sengokuhara-prince-dog-guide", image: "/images/prince-hakone-sengokuhara-exterior.jpg" },
  { name: "きたの風茶寮", group: "pet-ng", area: "仙石原", drive: "車で約1分", lead: "全10室の和のオーベルジュ", slug: "hakone-kitanokaze-saryou-dog-guide", image: "/images/kitanokaze-bath.jpg" },
  // 2026-12-08 記事公開（金乃竹 広報 渡邉様が確認・料理の写真は先方提供）。犬は利用規則で不可（補助犬を除く）
  { name: "金乃竹 仙石原", group: "pet-ng", area: "仙石原", drive: "車で約2分", lead: "竹林の中の全9室の温泉宿", slug: "hakone-kinnotake-sengokuhara-dog-guide", image: "/images/kinnotake-sengokuhara-room.jpg" },
  { name: "エクシブ箱根離宮", group: "pet-ng", area: "宮ノ下", drive: "車で約13分", lead: "宮ノ下の会員制リゾートホテル", slug: "hakone-miyanoshita-xiv-dog-guide", image: "/images/xiv-hakone-rikyu-exterior.jpg" },
  // 2026-12-03 掲載了承（オリックス・ホテルマネジメント 谷本様・本部広報確認済み）。専用の予約ページは作らない
  { name: "箱根・芦ノ湖 はなをり", group: "pet-ng", area: "湖尻", drive: "車で約10分", lead: "芦ノ湖のほとりの温泉旅館", slug: "hakone-hanaori-dog-guide", image: "/images/hanaori-terrace.jpg" },
  { name: "箱根・強羅 佳ら久", group: "pet-ng", area: "強羅", drive: "車で約12分", lead: "山と海を見わたす強羅の温泉旅館", slug: "hakone-gora-karaku-dog-guide", image: "/images/karaku-terrace.jpg" },
  // 2026-12-08 記事公開（プリンス 楊様が確認）。客室・レストランは補助犬を除き不可（公式 FAQ・楊様の校正）
  { name: "ザ・プリンス 箱根芦ノ湖", group: "pet-ng", area: "元箱根", drive: "車で約20分", lead: "芦ノ湖のほとりの森に建つホテル", slug: "hakone-the-prince-ashinoko-dog-guide", image: "/images/the-prince-hakone-interior.jpg" },
  // 2026-12-04 記事公開（プリンス 楊様が確認）。犬と泊まれない＝湯の花はじゃらん「よくあるお問合せ」で宿の回答「ペットを連れての宿泊は出来ません」、龍宮殿は公式の「ペットと一緒に泊まれるホテル」一覧（/pet/）に無い＋先方から口頭で不可（CEO）
  { name: "箱根湯の花プリンスホテル", group: "pet-ng", area: "湯の花沢", drive: "車で約26分", lead: "標高935mの森の中の温泉ホテル", slug: "hakone-yunohana-prince-dog-guide", image: "/images/yunohana-prince-exterior.jpg" },
  { name: "芦ノ湖畔 蛸川温泉 龍宮殿", group: "pet-ng", area: "元箱根", drive: "車で約20分", lead: "芦ノ湖のほとりの和風の宿と日帰り温泉", slug: "hakone-ryuguden-dog-guide", image: "/images/ryuguden-exterior.jpg" },
  // 2026-12-02 掲載了承（総支配人 岸原様・本社マーケティングチーム確認済み）。犬と泊まれるのは villa 1/f 14号棟「いぶき」の1室だけ
  { name: "箱根リトリート före & villa 1/f", group: "pet-partial", area: "仙石原", drive: "車で約4分", lead: "森の中のホテル棟と温泉付きの離れ", slug: "hakone-retreat-dog-guide", image: "/images/hakone-retreat-dogvilla.jpg" },
  // 2026-12-11 記事公開（瀧澤様が了承）。愛犬同伴専用客室は2室だけ（小型犬）
  { name: "川涌の湯 マウントビュー箱根", group: "pet-partial", area: "仙石原", drive: "車で約1分", lead: "乳白色の硫黄泉の温泉宿", slug: "hakone-mountview-dog-guide", image: "/images/mountview-hakone-onsen.jpg" },
  { name: "レジーナリゾート箱根仙石原", group: "pet-ok", area: "仙石原", drive: "車で約2分", lead: "愛犬と泊まれるリゾートホテル", slug: "hakone-regina-resort-dog-guide", image: "/images/regina-sengokuhara-exterior.jpg" },
  { name: "リトナ箱根", group: "pet-ok", area: "仙石原", drive: "車で約10分", lead: "愛犬と泊まれるホテル", slug: "hakone-retona-dog-guide", image: "/images/retona-hakone-exterior.jpg" },
  // 2026-11-25 掲載許可（販売促進マネージャー 大槻様）。12/1 グランドオープン
  { name: "THE SCENE hakone yumoto", group: "pet-ok", area: "箱根湯本", drive: "車で約30分", lead: "愛犬と同じお部屋に泊まるホテル（2026年12月1日開業）", slug: "hakone-the-scene-yumoto-dog-guide", image: "/images/thescene-hakone-yumoto-exterior-photo.jpg" },
];

// Google の口コミ（12-13 CEO「おすすめで入れて」・候補＝marketing/reports/ad_landing_photo_candidates_2026-12-13/C_review_candidates.md）。
// 本文の一部を抜き出し、省略は「…」。お名前は出さない。様子の連絡（SNS）・シニア犬に触れる声は載せない（12-12 CEO）。
const googleReviews = [
  { date: "2026年3月", text: "ザプリンス箱根芦ノ湖に宿泊するのに愛犬を預けましたが、とても優しくて、気さくなご夫婦が運営されており、安心して預けることができました。" },
  { date: "2026年4月", text: "犬を飼い始めてから20年以上、夫婦水入らず温泉にも行けずにいましたが、今回はDogHubさんの存在を知り、初めて思い切ってお預けしてみましたが、…翌日お迎えに行った瞬間に、嬉しそう〜な愛犬の顔を見て無駄な心配だった！と思い知りました。" },
  { date: "2026年7月", text: "初めて利用させて頂きましたが、人見知りな子で環境になれるか心配でしたが、スタッフの皆様が、とても温かく迎えて頂き、安心して預ける事ができました。" },
  { date: "2026年10月", text: "初めてのペットホテル利用で不安でしたが、とても可愛がっていただいてありがとうございました。…箱根旅行の際はまた絶対お願いしたいです。" },
];

// あわせて読む（宿ごとの記事はカードから開くので、ここには一般の読みものだけ）
type ArticleLink = { href: string; label: string };
const petNgLinks: ArticleLink[] = [
  { href: "/stay", label: "宿泊お預かりプランの詳細" },
  { href: "/ryokan", label: "ペット不可の高級旅館に泊まる日" },
  { href: "/yumoto", label: "箱根湯本の宿に泊まる日" },
  { href: "/news/hakone-dog-overnight-stay-guide", label: "愛犬を1泊預けて箱根に泊まる｜当日の流れと夜の過ごし方" },
  { href: "/news/hakone-pet-not-allowed-stay-guide", label: "保養所や会員制リゾートに泊まる日の愛犬" },
];
// 一部のお部屋だけ＝「取れなかったら預けて泊まる」と「取れたら日中だけ預ける」の両方につなぐ
const petPartialLinks: ArticleLink[] = [
  { href: "/news/hakone-dog-friendly-hotels", label: "箱根で犬と泊まれる宿｜犬を預けて泊まる、という選び方も" },
  { href: "/stay", label: "宿泊お預かりプランの詳細（お部屋が取れなかったとき）" },
  { href: "/pethotel", label: "ペット可の宿 × 日中だけ預ける（お部屋が取れたとき）" },
];
// 泊まれる＝預けるのは出かける間だけ＝行き先ごとのページへつなぐ
const petOkLinks: ArticleLink[] = [
  { href: "/pethotel", label: "ペット可の宿 × 日中だけ預ける" },
  { href: "/onsen", label: "日帰り温泉へ行く間に預ける" },
  { href: "/museum", label: "美術館をまわる間に預ける" },
  { href: "/golf", label: "ゴルフの間に預ける" },
  { href: "/news/hakone-dog-friendly-hotels", label: "箱根で犬と泊まれる宿｜犬を預けて泊まる、という選び方も" },
];

export const metadata: Metadata = {
  title: `【見本】${title}`,
  description,
  robots: { index: false, follow: false },
};

const faqs = [
  {
    q: "泊まる宿が犬と泊まれない宿です。愛犬はどうすればいいですか？",
    a: `DogHubの宿泊お預かり（1泊${yen(stay.basePrice)}）をご利用ください。チェックインは14:00〜17:00、翌朝のお迎えは9:00〜11:00です。宿へ向かう前に預けて、翌朝お迎えに来ていただく流れです。`,
  },
  {
    q: "犬と泊まれる宿に泊まります。それでも預ける場面はありますか？",
    a: `犬が入れない日帰り温泉・美術館・ゴルフなどの間や、宿のチェックイン前・チェックアウト後の数時間に、半日（4時間・${yen(half.basePrice)}）や1日（8時間・${yen(day.basePrice)}）でお預かりしています。`,
  },
  {
    q: "「犬と泊まれる」宿なのに、予約したお部屋は犬と泊まれませんでした。",
    a: `犬と泊まれるのは一部のお部屋だけ、という宿は少なくありません。そのお部屋が取れなかったときは、一般のお部屋にお泊まりいただき、ワンちゃんはDogHubの宿泊お預かり（1泊${yen(stay.basePrice)}）でお預かりします。`,
  },
  {
    q: "2泊したいです。間の日にお迎えに行く必要はありますか？",
    a: `ありません。続けてお預かりします。料金は1泊ごと（2泊なら${yen(stay.basePrice * 2)}・1頭あたり）です。`,
  },
  {
    q: "毎日飲んでいる薬があります。",
    a: "毎日の飲み薬は、お預かり中にスタッフがお飲ませします。1回分ずつ分けて、飲ませる時間を書いてお持ちください。ご予約フォームの注意事項欄にもお書きください。",
  },
  {
    q: "2頭いっしょに預けられますか？",
    a: "はい。同じご家族の仲の良いワンちゃんは、同じお部屋でお預かりすることもできます（料金は頭数分です）。",
  },
  {
    q: "キャンセルはできますか？",
    a: "キャンセルは可能です。前日のキャンセルはご予約の料金の50%、当日のキャンセルはご予約の料金の100%のキャンセル料を申し受けております。ただし、ペットの体調不良・ケガ・病気、飼い主様の病気、台風や大雪など事情のある場合は、基本的にいただいておりません。ご事情のある方は、お電話（0460-80-0290）でご相談ください。",
  },
  {
    q: "どんな犬を預けられますか？",
    a: "体重15kgまでのワンちゃんをお預かりしています。ワクチンなど、ご予約前にご確認いただきたいことはご利用ガイドにまとめています。",
  },
  {
    q: "定休日はありますか？",
    a: "水曜・木曜が定休日です。水曜・木曜からのご宿泊はお受けしておりませんが、火曜からのご宿泊はお受けしていて、水曜の朝にお迎えいただけます。",
  },
];

export default function HotelsDraftPage() {
  const ngHotels = hotels.filter((h) => h.group === "pet-ng");
  const partialHotels = hotels.filter((h) => h.group === "pet-partial");
  const okHotels = hotels.filter((h) => h.group === "pet-ok");

  return (
    <>
      <Header />
      <main className="pt-15 lg:pt-20">
        <BreadcrumbJsonLd items={[{ name: "ホーム", href: "/" }, { name: "箱根の宿 × 愛犬の預け方", href: "/hotels" }]} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "FAQPage",
              mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
            }),
          }}
        />

        {/* Hero（12-13：受付の写真＝お客様が抱くトイプードルとスタッフ。顔に文字を重ねないよう、題は写真の下に） */}
        <div>
          <Image src="/images/doghub-reception-poodle.jpg" alt="DogHub箱根仙石原の受付。飼い主さんに抱かれたトイプードルと、受付をするスタッフ" className="w-full object-cover" width={1200} height={760} priority sizes="100vw" style={{ height: "clamp(220px, 42vw, 460px)", objectPosition: "50% 40%" }} />
          <div className="bg-white px-6 pt-6 pb-2 text-center">
            <h1 className="text-[#3C200F]" style={{ fontSize: "clamp(22px, 4.5vw, 36px)", fontWeight: 400, lineHeight: 1.4 }}>箱根の宿に泊まる日の、<br />愛犬の預け方</h1>
          </div>
        </div>

        {/* 見本であることの帯（本番に出すときは消す） */}
        <div className="bg-[#FFF4E0] border-b border-[#E5C9A0] px-6 py-2 text-center text-[#8A5A1E]" style={{ fontSize: "13px" }}>
          これは /hotels の作り直しの見本です（検索には出ません）。本番の /hotels はまだ変わっていません。
        </div>

        {/* Breadcrumb */}
        <div className="bg-white px-6 py-3 border-b border-[#E5DDD8]">
          <p className="text-black max-w-7xl mx-auto" style={{ fontSize: "16px" }}>
            <Link href="/" className="hover:text-[#3C200F]">/</Link>
            <span className="mx-2"></span>
            <span>箱根の宿 × 愛犬の預け方</span>
          </p>
        </div>

        {/* 🆕 泊まる日の要点（SNS などで初めて来た方が、ここだけで分かるように） */}
        <section className="py-10 md:py-12 px-6 bg-[#F8F5F0] border-b border-[#E5DDD8]">
          <div className="max-w-4xl mx-auto">
            {/* 写真は CEO が候補から選ぶ（img-035 は上の段のお部屋で危なそうに見える＝外した・12-13 CEO） */}
            <p className="text-[#3C200F] mb-6 text-center" style={{ fontSize: "clamp(16px, 2.4vw, 20px)", lineHeight: 1.8 }}>
              泊まりたい宿が、犬と泊まれない宿でも大丈夫です。<br className="hidden sm:inline" />
              ワンちゃんは仙石原のDogHubに一晩泊まり、翌朝お迎えに来ていただけます。
            </p>
            <div className="grid grid-cols-3 gap-2 sm:gap-3 mb-6">
              <div className="bg-white border border-[#E5DDD8] px-1 py-3 sm:p-4 text-center">
                <p className="text-[#6E5C4A]" style={{ fontSize: "12px" }}>1泊（1頭・税込）</p>
                <p className="text-[#B87942] mt-1" style={{ fontSize: "clamp(17px, 4.5vw, 22px)" }}>{yen(stay.basePrice)}</p>
              </div>
              <div className="bg-white border border-[#E5DDD8] px-1 py-3 sm:p-4 text-center">
                <p className="text-[#6E5C4A]" style={{ fontSize: "12px" }}>お預け→お迎え</p>
                <p className="text-[#3C200F] mt-1" style={{ fontSize: "clamp(12px, 3.4vw, 16px)", lineHeight: 1.6 }}>{stay.checkinRange.start}〜{stay.checkinRange.end}<br />翌 9:00〜11:00</p>
              </div>
              <div className="bg-white border border-[#E5DDD8] px-1 py-3 sm:p-4 text-center">
                <p className="text-[#6E5C4A]" style={{ fontSize: "12px" }}>夜</p>
                <p className="text-[#3C200F] mt-1" style={{ fontSize: "clamp(12px, 3.4vw, 16px)", lineHeight: 1.6 }}>スタッフが<br />泊まり込み</p>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <a href="/booking" data-cta-id="hotels_summary_booking" className="inline-flex items-center justify-center bg-[#3C200F] text-white px-8 py-4 hover:opacity-90 transition-opacity" style={{ fontSize: "17px" }}>
                空きを見て予約する
              </a>
              <div className="grid grid-cols-2 gap-3 sm:contents">
                <a href="#flow" data-cta-id="hotels_summary_flow" className="inline-flex items-center justify-center border border-[#3C200F] text-[#3C200F] px-3 sm:px-6 py-3 bg-white hover:bg-[#F7F7F7] transition-colors text-center" style={{ fontSize: "15px", lineHeight: 1.5 }}>
                  1泊2日の流れ ↓
                </a>
                <a href="#pet-ok" data-cta-id="hotels_summary_daytime" className="inline-flex items-center justify-center border border-[#3C200F] text-[#3C200F] px-3 sm:px-6 py-3 bg-white hover:bg-[#F7F7F7] transition-colors text-center" style={{ fontSize: "15px", lineHeight: 1.5 }}>
                  昼だけ預ける<br className="sm:hidden" />（半日 {yen(half.basePrice)}〜）↓
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* 🆕 お部屋と夜のこと（初めて一晩預ける方の不安に、宿の一覧より先に答える） */}
        <section className="py-12 md:py-16 px-6 bg-white">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-[#3C200F] mb-6" style={{ fontSize: "clamp(22px, 3vw, 26px)", fontWeight: 400, lineHeight: 1.5 }}>お部屋と夜のこと</h2>
            <figure className="mb-8">
              <Image src="/images/img-036.jpg" alt="DogHub箱根仙石原のお部屋が並ぶ館内（木の壁）" width={1200} height={900} className="w-full h-auto rounded" sizes="(max-width: 768px) 100vw, 896px" />
              <figcaption className="text-[#6E5C4A] mt-2" style={{ fontSize: "12px" }}>お預かりのお部屋（1頭ずつ、または同じご家族で1部屋）</figcaption>
            </figure>
            <dl className="space-y-5 text-[#3C200F] mb-10" style={{ fontSize: "15px", lineHeight: "1.9" }}>
              <div>
                <dt className="text-[#B87942] mb-1" style={{ fontSize: "14px" }}>お部屋</dt>
                <dd>ケージではなく、壁に囲まれたお部屋でお預かりします。同じご家族の2頭は、同じお部屋でお預かりすることもできます。</dd>
              </div>
              <div>
                <dt className="text-[#B87942] mb-1" style={{ fontSize: "14px" }}>夜</dt>
                <dd>夜もスタッフが建物に泊まり込んでいます。寝る前に見回ってトイレをさせ、そのあとはスタッフがカメラで様子を見ています。</dd>
              </div>
              <div>
                <dt className="text-[#B87942] mb-1" style={{ fontSize: "14px" }}>体調を崩したとき</dt>
                <dd>すぐに飼い主様にご連絡し、ご相談しながら対応します。車で約4分のアニマルクリニック仙石原で、診療時間内であれば診ていただけます。</dd>
              </div>
            </dl>

            <h3 className="text-[#3C200F] mb-4" style={{ fontSize: "18px", fontWeight: 400 }}>ご利用いただいた方の声</h3>
            <div className="space-y-3">
              {googleReviews.map((r) => (
                <figure key={r.date} className="bg-[#F8F5F0] p-4">
                  <blockquote className="text-[#3C200F]" style={{ fontSize: "15px", lineHeight: 1.8 }}>「{r.text}」</blockquote>
                  <figcaption className="text-[#6E5C4A] mt-2" style={{ fontSize: "13px" }}>Google の口コミより（{r.date}）</figcaption>
                </figure>
              ))}
            </div>
            <p className="text-[#6E5C4A] mt-3" style={{ fontSize: "13px" }}>Google の口コミの評価は ★4.9 です（一部を抜き出して載せています）。</p>
          </div>
        </section>

        {/* Intro + 3つの区分への目次 */}
        <section className="py-12 md:py-16 px-6 bg-[#F7F7F7] border-t border-[#E5DDD8]">
          <div className="max-w-4xl mx-auto">
            <p className="text-[#3C200F] mb-8" style={{ fontSize: "16px", lineHeight: "2" }}>
              箱根で泊まる宿が決まったら、まず「その宿は犬と泊まれるか」を確かめてください。
              答えは「泊まれない」「一部のお部屋なら泊まれる」「泊まれる」の3つに分かれます。
              DogHub箱根仙石原は、そのどれにも使えるお預かりの施設です。答えごとに、使い方をまとめました。
              下に載せているのは、掲載をご了承いただいた宿です。
            </p>
            <div className="grid md:grid-cols-3 gap-4">
              <a href="#pet-ng" data-cta-id="hotels_toc_petng" className="block border border-[#3C200F] p-5 hover:bg-[#F7F7F7] transition-colors">
                <p className="text-[#B87942] mb-1" style={{ fontSize: "13px" }}>宿泊プラン {yen(stay.basePrice)}/泊</p>
                <p className="text-[#3C200F]" style={{ fontSize: "18px" }}>犬と泊まれない宿に泊まる ↓</p>
                <p className="text-[#6E5C4A] mt-1" style={{ fontSize: "14px", lineHeight: "1.7" }}>ワンちゃんは夜DogHubに泊まり、飼い主様はお好きな宿へ</p>
              </a>
              <a href="#pet-partial" data-cta-id="hotels_toc_petpartial" className="block border border-[#3C200F] p-5 hover:bg-[#F7F7F7] transition-colors">
                <p className="text-[#B87942] mb-1" style={{ fontSize: "13px" }}>宿泊プラン／半日・1日</p>
                <p className="text-[#3C200F]" style={{ fontSize: "18px" }}>一部のお部屋だけ犬と泊まれる宿 ↓</p>
                <p className="text-[#6E5C4A] mt-1" style={{ fontSize: "14px", lineHeight: "1.7" }}>そのお部屋が取れなかったときも、取れたときも</p>
              </a>
              <a href="#pet-ok" data-cta-id="hotels_toc_petok" className="block border border-[#3C200F] p-5 hover:bg-[#F7F7F7] transition-colors">
                <p className="text-[#B87942] mb-1" style={{ fontSize: "13px" }}>半日 {yen(half.basePrice)}・1日 {yen(day.basePrice)}</p>
                <p className="text-[#3C200F]" style={{ fontSize: "18px" }}>犬と泊まれる宿に泊まる ↓</p>
                <p className="text-[#6E5C4A] mt-1" style={{ fontSize: "14px", lineHeight: "1.7" }}>一緒に泊まり、温泉・観光・ゴルフの間だけ預ける</p>
              </a>
            </div>
          </div>
        </section>

        {/* 区分1: 犬と泊まれない宿 */}
        <section id="pet-ng" className="py-12 md:py-16 px-6 bg-[#F7F7F7] scroll-mt-20">
          <div className="max-w-4xl mx-auto">
            <p className="text-[#B87942] mb-2" style={{ fontSize: "14px" }}>宿泊プラン</p>
            <h2 className="text-[#3C200F] mb-6" style={{ fontSize: "clamp(22px, 3vw, 26px)", fontWeight: 400, lineHeight: 1.5 }}>犬と泊まれない宿に泊まる日</h2>
            <p className="text-[#3C200F] mb-6" style={{ fontSize: "16px", lineHeight: "2" }}>
              ワンちゃんは夜DogHubに泊まり、飼い主様はお好きな宿へ。宿へ向かう前に預けて、翌朝お迎えに来ていただきます（{yen(stay.basePrice)}/泊）。
            </p>
            <HotelCards hotels={ngHotels} />
            <ArticleList title="あわせて読む" links={petNgLinks} />
          </div>
        </section>

        {/* 区分2: 一部のお部屋だけ犬と泊まれる宿 */}
        <section id="pet-partial" className="py-12 md:py-16 px-6 bg-white scroll-mt-20">
          <div className="max-w-4xl mx-auto">
            <p className="text-[#B87942] mb-2" style={{ fontSize: "14px" }}>宿泊プラン／半日・1日お預かり</p>
            <h2 className="text-[#3C200F] mb-6" style={{ fontSize: "clamp(22px, 3vw, 26px)", fontWeight: 400, lineHeight: 1.5 }}>一部のお部屋だけ犬と泊まれる宿に泊まる日</h2>
            <p className="text-[#3C200F] mb-6" style={{ fontSize: "16px", lineHeight: "2" }}>
              犬と泊まれるお部屋が取れなかったときは、一般のお部屋に泊まってワンちゃんはDogHubへ（{yen(stay.basePrice)}/泊）。取れたときも、温泉や観光の間だけお預かりします（半日 {yen(half.basePrice)}・1日 {yen(day.basePrice)}）。
            </p>
            <HotelCards hotels={partialHotels} />
            <ArticleList title="あわせて読む" links={petPartialLinks} />
          </div>
        </section>

        {/* 区分3: 犬と泊まれる宿 */}
        <section id="pet-ok" className="py-12 md:py-16 px-6 bg-[#F7F7F7] scroll-mt-20">
          <div className="max-w-4xl mx-auto">
            <p className="text-[#B87942] mb-2" style={{ fontSize: "14px" }}>半日・1日お預かり</p>
            <h2 className="text-[#3C200F] mb-6" style={{ fontSize: "clamp(22px, 3vw, 26px)", fontWeight: 400, lineHeight: 1.5 }}>犬と泊まれる宿に泊まる日</h2>
            <p className="text-[#3C200F] mb-6" style={{ fontSize: "16px", lineHeight: "2" }}>
              一緒に泊まり、日帰り温泉・美術館・ゴルフなど犬が入れない場所へ出かける間だけお預かりします（半日 {yen(half.basePrice)}・1日 {yen(day.basePrice)}）。
            </p>
            <HotelCards hotels={okHotels} />
            <ArticleList title="出かける先ごとの預け方" links={petOkLinks} open />
          </div>
        </section>

        {/* 共通: DogHubとは・料金・預け方の流れ（このページに1回だけ） */}
        <section className="py-12 md:py-16 px-6 bg-white border-t border-[#E5DDD8]">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-[#3C200F] mb-6" style={{ fontSize: "clamp(22px, 3vw, 26px)", fontWeight: 400 }}>DogHub箱根仙石原について</h2>
            <ul className="space-y-3 text-[#3C200F] mb-8" style={{ fontSize: "15px", lineHeight: "1.9" }}>
              <li>・箱根町仙石原のワンちゃんのお預かり施設です。カフェとドッグランを併設しています。</li>
              <li>・ケージではなく、壁に囲まれたお部屋でお預かりします。夜もスタッフが建物に泊まり込んでいます。</li>
              <li>・お預かり中は、スタッフがドッグランに出します。</li>
              <li>・体重15kgまでのワンちゃんをお預かりしています。</li>
              <li>・定休日は水曜・木曜です。</li>
            </ul>

            <h3 className="text-[#3C200F] mb-4" style={{ fontSize: "20px", fontWeight: 400 }}>料金（税込）</h3>
            <div className="bg-white mb-8">
              {[
                { name: "宿泊", price: `${yen(stay.basePrice)}/泊`, time: `お預け ${stay.checkinRange.start}〜${stay.checkinRange.end}／お迎え 翌9:00〜11:00` },
                { name: "1日（8時間）", price: yen(day.basePrice), time: `お預けの受付 ${day.checkinRange.start}〜${day.checkinRange.end}（お預けから8時間）` },
                { name: "半日（4時間）", price: yen(half.basePrice), time: `お預けの受付 ${half.checkinRange.start}〜${half.checkinRange.end}（お預けから4時間）` },
              ].map((r) => (
                <div key={r.name} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-5 py-4 border-b border-[#E5DDD8] last:border-b-0">
                  <p className="text-[#3C200F]" style={{ fontSize: "16px" }}>{r.name}</p>
                  <p className="text-[#B87942]" style={{ fontSize: "18px" }}>{r.price}</p>
                  <p className="w-full text-[#6E5C4A]" style={{ fontSize: "13px" }}>{r.time}</p>
                </div>
              ))}
            </div>
            <p className="text-[#6E5C4A] -mt-5 mb-8" style={{ fontSize: "13px", lineHeight: "1.8" }}>
              ※ 料金は1頭あたり・税込。ご予約のお預け時刻からの時間（半日4時間・1日8時間）を過ぎた分や、宿泊で11時を過ぎるお迎えは、1時間ごとに{yen(EXTRA_HOUR_FEE)}（1頭あたり）です。
            </p>

            <h3 id="flow" className="text-[#3C200F] mb-4 scroll-mt-24" style={{ fontSize: "20px", fontWeight: 400 }}>泊まる日の流れ（1泊2日）</h3>
            <ol className="space-y-4 text-[#3C200F] mb-8" style={{ fontSize: "15px", lineHeight: "1.9" }}>
              <li><span className="text-[#B87942] mr-2">1日目 {stay.checkinRange.start}〜{stay.checkinRange.end}</span>DogHub（箱根町仙石原）でお預け。宿へ向かう前にお立ち寄りください</li>
              <li><span className="text-[#B87942] mr-2">夜</span>飼い主様は宿でお過ごしください。ワンちゃんはDogHubのお部屋で休みます</li>
              <li><span className="text-[#B87942] mr-2">2日目 9:00〜11:00</span>宿をチェックアウトして、お迎えに。11時を過ぎても預けたいときは、ご予約のときに半日（〜15時）か1日（〜17時）を付けられます</li>
            </ol>

                        <p className="text-[#6E5C4A] mb-8" style={{ fontSize: "13px", lineHeight: "1.8" }}>
              ※ お電話の受付は 9:00〜17:00（水曜・木曜は定休日）です。1泊お預けの詳しいご案内は<Link href="/stay" className="text-[#B87942] hover:underline">宿泊お預かりプランのページ</Link>にまとめています。
            </p>

            <div className="flex flex-col sm:flex-row gap-3">
              <a href="/booking" data-cta-id="hotels_booking" className="inline-flex items-center justify-center bg-[#3C200F] text-white px-8 py-4 hover:opacity-90 transition-opacity" style={{ fontSize: "17px" }}>
                ご予約はこちら
              </a>
              <Link href="/guide" className="inline-flex items-center justify-center border border-[#3C200F] text-[#3C200F] px-8 py-4 hover:bg-white transition-colors" style={{ fontSize: "16px" }}>
                ご利用ガイド・注意事項
              </Link>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="py-12 md:py-16 px-6 bg-[#F7F7F7]">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-[#3C200F] mb-6" style={{ fontSize: "clamp(22px, 3vw, 26px)", fontWeight: 400 }}>よくある質問</h2>
            <div className="space-y-6">
              {faqs.map((f) => (
                <div key={f.q} className="border-b border-[#E5DDD8] pb-5">
                  <p className="text-[#3C200F] mb-2" style={{ fontSize: "16px", lineHeight: "1.7" }}>Q. {f.q}</p>
                  <p className="text-[#6E5C4A]" style={{ fontSize: "15px", lineHeight: "1.9" }}>{f.a}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="px-6 py-6 bg-white border-t border-[#E5DDD8]">
          <div className="max-w-4xl mx-auto text-center">
            <Link href="/news/hakone-dog-trip-guide" className="text-[#B87942] hover:underline" style={{ fontSize: "15px" }}>
              箱根 犬連れ旅行ガイド トップへ →
            </Link>
          </div>
        </section>

        <Reservation />
        <QuickNav />
      </main>
      <Footer />
    </>
  );
}

function HotelCards({ hotels }: { hotels: HotelEntry[] }) {
  if (hotels.length === 0) return null;
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-8">
      {hotels.map((h) => (
        <Link key={h.slug} href={`/news/${h.slug}`} data-cta-id={`hotels_card_${h.slug}`} className="group block bg-white border border-[#E5DDD8] hover:border-[#B87942] transition-colors">
          <div className="overflow-hidden bg-[#EFE9E3] aspect-[4/3]">
            <Image src={h.image} alt={h.name} width={600} height={450} className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" sizes="(max-width: 768px) 50vw, 280px" />
          </div>
          <div className="p-3 md:p-4">
            <h3 className="text-[#3C200F]" style={{ fontSize: "15px", fontWeight: 400, lineHeight: 1.5 }}>{h.name}</h3>
            <p className="text-[#B87942] mt-1" style={{ fontSize: "12px" }}>{h.area}・{h.drive}</p>
            <p className="text-[#6E5C4A] mt-1" style={{ fontSize: "12px", lineHeight: 1.6 }}>{h.lead}</p>
          </div>
        </Link>
      ))}
    </div>
  );
}

function ArticleList({ title, links, open = false }: { title: string; links: ArticleLink[]; open?: boolean }) {
  // 12-12 テスト：「あわせて読む」が3回出て長い＝たたんでおく（リンクはページの中に残る）
  return (
    <details className="p-5 bg-[#F8F5F0]" open={open}>
      <summary className="text-[#3C200F] cursor-pointer" style={{ fontSize: "15px" }}>{title}（{links.length}本）</summary>
      <ul className="space-y-2 mt-3">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="text-[#B87942] hover:underline" style={{ fontSize: "14px", lineHeight: "1.7" }}>
              → {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </details>
  );
}
