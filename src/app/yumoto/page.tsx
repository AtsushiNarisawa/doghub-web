import { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/Header";
import { Reservation } from "@/components/reservation";
import { QuickNav } from "@/components/quick-nav";
import { Footer } from "@/components/Footer";
import { BreadcrumbJsonLd } from "@/components/breadcrumb-jsonld";
import Image from "next/image";

const TITLE = "箱根湯本の宿に泊まる日のペットホテル｜DogHub箱根仙石原";
const DESCRIPTION =
  "箱根湯本の宿に泊まる日に、愛犬を一晩お預かりします。昼は一緒に箱根を回って、夕方に仙石原で預けて湯本の宿へ。夜も宿直スタッフがいます。宿泊1泊¥7,700（1頭あたり・税込）。";

export const metadata: Metadata = {
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: "https://dog-hub.shop/yumoto",
    type: "website",
  },
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/yumoto" },
};

const day1 = [
  { time: "午前", text: "東名高速 御殿場IC → 乙女峠を越えて仙石原へ（約30分）" },
  { time: "昼", text: "ワンちゃんと一緒に、仙石原すすき草原や芦ノ湖のほとりをお散歩" },
  { time: "昼", text: "土日祝なら、DogHubのカフェでワンちゃんと一緒にランチ（11:00〜17:00）" },
  { time: "14:00〜17:00", text: "DogHubへお預け" },
  { time: "夕方", text: "車で約30分、湯本の宿へ。温泉と夕食をゆっくり" },
];

const day2 = [
  { time: "朝", text: "宿をチェックアウト" },
  { time: "9:00〜11:00", text: "仙石原へ上がって、DogHubでお迎え" },
  { time: "帰り", text: "そのまま御殿場ICから帰路へ" },
];

const faqs = [
  {
    q: "湯本の宿に泊まる日に、一晩だけ預けられますか？",
    a: "はい。宿泊（1泊 ¥7,700・1頭あたり・税込）でお預かりします。14:00〜17:00 にお預けいただき、翌朝 9:00〜11:00 にお迎えです。",
  },
  {
    q: "何時までに預ければいいですか？",
    a: "17:00 までにお越しください。湯本の宿のチェックインに間に合うよう、預けてから宿まで車で約30分を見ておいてください。",
  },
  {
    q: "夜は誰がいますか？",
    a: "宿直のスタッフが泊まっています。寝る前の見回りと、夜間のカメラでの見守りをしています。お電話の受付は 9:00〜17:00（水・木は定休）です。",
  },
  {
    q: "湯本から近いですか？",
    a: "車で約30分です（週末・連休は宮ノ下のあたりが混むと +10〜15分）。湯本の宿に泊まる日は、御殿場側から箱根に入って、先にDogHubへ寄るルートがおすすめです。",
  },
];

function Steps({ steps }: { steps: { time: string; text: string }[] }) {
  return (
    <div className="space-y-4">
      {steps.map((step) => (
        <div key={step.time + step.text} className="flex gap-4 items-start">
          <span className="text-[#B87942] shrink-0" style={{ fontSize: "15px", fontWeight: 500, minWidth: "110px" }}>{step.time}</span>
          <span className="text-[#3C200F]" style={{ fontSize: "15px", fontWeight: 400, lineHeight: "1.8" }}>{step.text}</span>
        </div>
      ))}
    </div>
  );
}

export default function YumotoPage() {
  return (
    <>
      <Header />
      <main className="pt-15 lg:pt-20">
        <BreadcrumbJsonLd items={[{ name: "ホーム", href: "/" }, { name: "箱根湯本の宿に泊まる日のお預かり", href: "/yumoto" }]} />
        {/* Hero */}
        <div className="relative">
          <Image src="/images/img-041.jpg" alt="DogHub箱根仙石原 犬のホテル外観" className="w-full object-cover" width={700} height={400} priority style={{ height: "clamp(180px, 30vw, 424px)" }} />
          <div className="absolute inset-0 bg-black/40 flex flex-col items-center justify-center text-white text-center px-4">
            <h1 style={{ fontSize: "clamp(24px, 4.5vw, 44px)", fontWeight: 400 }}>犬と箱根を満喫して、夜は湯本の温泉宿へ</h1>
            <p className="mt-2" style={{ fontSize: "clamp(14px, 2vw, 18px)", fontWeight: 400 }}>箱根湯本の宿に泊まる日のお預かり</p>
          </div>
        </div>

        {/* Breadcrumb */}
        <div className="bg-white px-6 py-3 border-b border-[#E5DDD8]">
          <p className="text-black max-w-7xl mx-auto" style={{ fontSize: "16px" }}>
            <Link href="/" className="hover:text-[#3C200F]">/</Link>
            <span className="mx-2"></span>
            <span>箱根湯本の宿に泊まる日のお預かり</span>
          </p>
        </div>

        {/* Intro */}
        <section className="py-16 px-6 bg-white">
          <div className="max-w-7xl mx-auto">
            <p className="text-[#3C200F] mb-4" style={{ fontSize: "16px", fontWeight: 400, lineHeight: "2" }}>
              昼はワンちゃんと一緒に、芦ノ湖や仙石原を思いきり歩く。夕方に仙石原のDogHubへ預けて、夜は湯本の温泉宿で、温泉と夕食をゆっくり味わう。翌朝お迎えに来て、また一緒に帰る。
            </p>
            <p className="text-[#3C200F] mb-4" style={{ fontSize: "16px", fontWeight: 400, lineHeight: "2" }}>
              箱根をまるごと楽しむ一泊二日のために、ワンちゃんを一晩お預かりしています。実際に、湯本の旅館や駅伝観戦の宿に泊まる日にご利用いただいています。
            </p>
            <p className="text-[#3C200F]" style={{ fontSize: "16px", fontWeight: 400, lineHeight: "2" }}>
              DogHubは箱根の中、仙石原にあります。湯本の宿からは車で約30分です。
            </p>
          </div>
        </section>

        {/* Route */}
        <section className="py-16 px-6 bg-[#F7F7F7]">
          <div className="max-w-7xl mx-auto">
            <h2 className="text-[#3C200F] mb-6" style={{ fontSize: "26px", fontWeight: 400 }}>おすすめは「御殿場から入って、箱根を一周」</h2>
            <p className="text-[#3C200F] mb-4" style={{ fontSize: "16px", fontWeight: 400, lineHeight: "2" }}>
              湯本の宿に泊まる日は、小田原側からではなく、御殿場側から箱根に入るのがおすすめです。
            </p>
            <p className="text-[#3C200F] mb-8" style={{ fontSize: "16px", fontWeight: 400, lineHeight: "2" }}>
              小田原から入ると、まず湯本を通り過ぎて仙石原まで上り、預けたあとにまた湯本まで下りることになります。御殿場から入れば、仙石原で預けてそのまま湯本へ下りるだけ。同じ道を行き来せずにすみます。
            </p>
            <div className="grid md:grid-cols-2 gap-6">
              <div className="bg-white p-6 rounded-xl">
                <h3 className="text-[#3C200F] mb-5" style={{ fontSize: "18px", fontWeight: 400 }}>1日目</h3>
                <Steps steps={day1} />
              </div>
              <div className="bg-white p-6 rounded-xl">
                <h3 className="text-[#3C200F] mb-5" style={{ fontSize: "18px", fontWeight: 400 }}>2日目</h3>
                <Steps steps={day2} />
              </div>
            </div>
            <div className="mt-6 space-y-2 text-[#8F7B65]" style={{ fontSize: "14px", fontWeight: 400, lineHeight: "1.8" }}>
              <p>※ 冬（12月〜3月ごろ）の乙女峠は、路面が凍ることがあります。冬タイヤでお越しください。</p>
              <p>
                ※ 1月2日・3日は箱根駅伝の交通規制があります。→{" "}
                <Link href="/news/hakone-ekiden-dog-guide" className="text-[#B87942] hover:underline">駅伝観戦の日の愛犬について</Link>
              </p>
            </div>
          </div>
        </section>

        {/* Night */}
        <section className="py-16 px-6 bg-white">
          <div className="max-w-7xl mx-auto">
            <h2 className="text-[#3C200F] mb-8" style={{ fontSize: "26px", fontWeight: 400 }}>夜も、スタッフがいます</h2>
            <div className="grid md:grid-cols-2 gap-8 items-start">
              <div>
                <Image src="/images/img-035.png" alt="DogHub箱根仙石原 個室のお部屋" className="w-full h-60 object-cover" width={700} height={400} />
              </div>
              <div>
                <p className="text-[#3C200F] mb-4" style={{ fontSize: "16px", fontWeight: 400, lineHeight: "2" }}>
                  お預かり中の夜は、宿直のスタッフが建物に泊まっています。寝る前には見回りとトイレ。夜のあいだもカメラで様子を見ています。
                </p>
                <p className="text-[#3C200F] mb-4" style={{ fontSize: "16px", fontWeight: 400, lineHeight: "2" }}>
                  お部屋は個室です。日中はドッグランで体を動かせるので、夜は落ち着いて休む子が多いですよ。
                </p>
                <p className="text-[#8F7B65]" style={{ fontSize: "14px", fontWeight: 400 }}>
                  お電話の受付は 9:00〜17:00（水・木は定休）です。
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Price */}
        <section className="py-16 px-6 bg-[#F7F7F7]">
          <div className="max-w-7xl mx-auto">
            <h2 className="text-[#3C200F] mb-8" style={{ fontSize: "26px", fontWeight: 400 }}>料金</h2>
            <div className="bg-white p-6 rounded-xl max-w-xl">
              <div className="flex justify-between items-baseline text-[#3C200F]">
                <span style={{ fontSize: "16px", fontWeight: 400 }}>宿泊（1泊）</span>
                <span className="text-[#B87942]" style={{ fontSize: "22px", fontWeight: 500 }}>¥7,700</span>
              </div>
              <p className="text-[#8F7B65] mt-1 text-right" style={{ fontSize: "13px" }}>1頭あたり・税込</p>
              <p className="text-[#3C200F] mt-4" style={{ fontSize: "14px", fontWeight: 400, lineHeight: "1.8" }}>
                お迎えが予定より遅れそうなときは、事前にお電話ください（受付は17時まで）。
              </p>
            </div>
            <div className="mt-6">
              <Link href="/booking" className="inline-block bg-[#B87942] text-white px-8 py-3 rounded-full hover:opacity-90" style={{ fontSize: "16px" }}>
                空きを見て予約する
              </Link>
            </div>
            {/* 12-13 正本 SITE_STRUCTURE §3・§7⑤：入口（ほかの切り口）から宿泊の親 /hotels・/stay へ本文でつなぐ */}
            <div className="mt-6 space-y-2" style={{ fontSize: "15px", fontWeight: 400 }}>
              <p><Link href="/stay" className="text-[#B87942] hover:underline">1泊お預かりの詳しいご案内は →</Link></p>
              <p><Link href="/hotels" className="text-[#B87942] hover:underline">箱根の宿と愛犬の預け方の一覧は →</Link></p>
            </div>
          </div>
        </section>

        {/* Day trip */}
        <section className="py-16 px-6 bg-white">
          <div className="max-w-7xl mx-auto">
            <h2 className="text-[#3C200F] mb-6" style={{ fontSize: "22px", fontWeight: 400 }}>日帰りで湯本を回る方へ</h2>
            <p className="text-[#3C200F] mb-4" style={{ fontSize: "16px", fontWeight: 400, lineHeight: "2" }}>
              温泉や美術館など、犬が入れない場所に行く間だけ預けたいときは、半日（4時間・受付 9:00〜13:00）のお預かりもあります。湯本から車で約30分なので、強羅や仙石原、芦ノ湖まで足をのばす日に向いています。
            </p>
            <Link href="/service" className="text-[#B87942] hover:underline" style={{ fontSize: "15px" }}>お預かりの料金とプラン →</Link>
          </div>
        </section>

        {/* FAQ */}
        <section className="py-16 px-6 bg-[#F7F7F7]">
          <div className="max-w-7xl mx-auto">
            <h2 className="text-[#3C200F] mb-8" style={{ fontSize: "26px", fontWeight: 400 }}>よくある質問</h2>
            <script
              type="application/ld+json"
              dangerouslySetInnerHTML={{ __html: JSON.stringify({
                "@context": "https://schema.org",
                "@type": "FAQPage",
                mainEntity: faqs.map((f) => ({
                  "@type": "Question",
                  name: f.q,
                  acceptedAnswer: { "@type": "Answer", text: f.a },
                })),
              }) }}
            />
            <div className="space-y-4">
              {faqs.map((faq) => (
                <details key={faq.q} className="border border-[#E5DDD8] bg-white group">
                  <summary className="flex items-center justify-between cursor-pointer p-6 text-[#3C200F] hover:bg-[#F7F7F7] transition-colors" style={{ fontSize: "16px", fontWeight: 400 }}>
                    <span>{faq.q}</span>
                    <span className="ml-4 text-[#B87942] group-open:rotate-45 transition-transform" style={{ fontSize: "24px" }}>+</span>
                  </summary>
                  <div className="px-6 pb-6 text-[#3C200F]" style={{ fontSize: "15px", fontWeight: 400, lineHeight: "2" }}>
                    {faq.a}
                  </div>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* 関連記事 */}
        <section className="px-6 py-8 bg-white">
          <div className="max-w-7xl mx-auto">
            <div className="p-6 bg-[#F8F5F0] rounded-xl">
              <p className="text-[#3C200F] font-medium mb-2" style={{ fontSize: "16px" }}>あわせて読みたい</p>
              <div className="space-y-2">
                <Link href="/news/hakone-dog-trip-guide" className="block text-[#B87942] hover:underline" style={{ fontSize: "14px" }}>
                  → 箱根 犬連れ旅行ガイド｜地元スタッフおすすめの1泊2日プラン
                </Link>
                <Link href="/news/hakone-dog-hotel-guide" className="block text-[#B87942] hover:underline" style={{ fontSize: "14px" }}>
                  → 箱根で犬のホテルを探している方へ｜預かり・宿泊・選び方のポイント
                </Link>
              </div>
            </div>
          </div>
        </section>

        <Reservation />
        <QuickNav />
      </main>
      <Footer />
    </>
  );
}
