import { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/Header";
import { Reservation } from "@/components/reservation";
import { QuickNav } from "@/components/quick-nav";
import { Footer } from "@/components/Footer";
import { BreadcrumbJsonLd } from "@/components/breadcrumb-jsonld";
import Image from "next/image";
import { EmergencyCare } from "@/components/emergency-care";

export const metadata: Metadata = {
  openGraph: {
    title: "箱根のペットホテル｜DogHub箱根仙石原 完全個室・ドッグラン併設｜半日¥3,300",
    description: "箱根のペットホテルならDogHub箱根仙石原。完全個室・24時間スタッフ常駐・ドッグラン併設。半日¥3,300、1日¥5,500、宿泊¥7,700。観光中の数時間から、ペット不可の宿に泊まる夜まで。",
    url: "https://dog-hub.shop/pethotel",
    type: "website",
  },
  title: "箱根のペットホテル｜DogHub箱根仙石原 完全個室・ドッグラン併設｜半日¥3,300",
  description: "箱根のペットホテルならDogHub箱根仙石原。完全個室・24時間スタッフ常駐・ドッグラン併設。半日¥3,300、1日¥5,500、宿泊¥7,700。観光中の数時間から、ペット不可の宿に泊まる夜まで。",
  alternates: { canonical: "/pethotel" },
};

const petHotels = [
  { name: "レジーナリゾート箱根仙石原", area: "仙石原", distance: "車で約2分" },
  { name: "森の風 箱根仙石原", area: "仙石原", distance: "車で約1分" },
  { name: "リトナ箱根", area: "仙石原", distance: "車で約10分" },
  { name: "強羅グアムドッグ", area: "強羅", distance: "車で約15分" },
  { name: "ゆるり箱根", area: "強羅", distance: "車で約15分" },
  { name: "ドッグレストプレイス", area: "二ノ平", distance: "車で約15分" },
  { name: "モリトソラ", area: "小涌谷", distance: "車で約15分" },
  { name: "箱根園コテージ", area: "芦ノ湖", distance: "車で約20分" },
  { name: "カーロ・フォレスタ箱根", area: "元箱根", distance: "車で約25分" },
];

export default function PetHotelPage() {
  return (
    <>
      <Header />
      <main className="pt-15 lg:pt-20">
        <BreadcrumbJsonLd items={[{name:"ホーム",href:"/"},{name:"ペット可ホテル × 日中預かり",href:"/pethotel"}]} />
        {/* Hero */}
        <div className="relative">
          <Image src="/images/img-006.jpg" alt="箱根ペットホテル DogHub箱根仙石原 完全個室とドッグラン併設" className="w-full object-cover" width={700} height={400} priority style={{ height: "clamp(180px, 30vw, 424px)" }} />
          <div className="absolute inset-0 bg-black/40 flex flex-col items-center justify-center text-white text-center px-4">
            <h1 style={{ fontSize: "clamp(20px, 4.2vw, 38px)", fontWeight: 400, lineHeight: 1.4 }}>
              箱根のペットホテル DogHub箱根仙石原
            </h1>
            <p className="mt-3 opacity-90" style={{ fontSize: "clamp(13px, 2vw, 16px)", fontWeight: 400, lineHeight: 1.7 }}>
              完全個室・ドッグラン併設・24時間スタッフ常駐。半日¥3,300、宿泊¥7,700。
            </p>
          </div>
        </div>

        {/* Breadcrumb */}
        <div className="bg-white px-6 py-3 border-b border-[#E5DDD8]">
          <p className="text-black max-w-7xl mx-auto" style={{ fontSize: "16px" }}>
            <Link href="/" className="hover:text-[#3C200F]">/</Link>
            <span className="mx-2"></span>
            <span>ペット可ホテル × 日中預かり</span>
          </p>
        </div>

        {/* ペットホテルをお探しの方へ（広く受ける冒頭） */}
        <section className="py-12 px-6 bg-[#F7F5F0]">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-[#3C200F] mb-6" style={{ fontSize: "clamp(20px, 3vw, 26px)", fontWeight: 400, lineHeight: "1.5" }}>
              箱根でペットホテルをお探しの方へ
            </h2>
            <p className="text-[#3C200F] mb-4" style={{ fontSize: "16px", fontWeight: 400, lineHeight: "2" }}>
              DogHub箱根仙石原は、仙石原の中心にある犬専門のペットホテルです。<b>完全個室・ドッグラン併設・24時間スタッフ常駐</b>で、箱根観光中の預かりから、ご旅行中の宿泊までフレキシブルに対応します。
            </p>
            <p className="text-[#3C200F] mb-4" style={{ fontSize: "16px", fontWeight: 400, lineHeight: "2" }}>
              プランは3種類。<b>半日預かり（4時間 ¥3,300）</b>、<b>1日預かり（8時間 ¥5,500）</b>、<b>宿泊預かり（1泊 ¥7,700）</b>。1時間¥1,100のスポット利用もあり、「ちょっとだけ預けたい」にも対応します。
            </p>
            <p className="text-[#3C200F]" style={{ fontSize: "16px", fontWeight: 400, lineHeight: "2" }}>
              下記の3パターンでご利用される方が多いです。どのシーンにも合わせやすいのが当店の特徴です。
            </p>
          </div>
        </section>

        {/* 宿泊分離型の3択ナビ（泊まりたい宿のタイプから、愛犬の預け方を選ぶ） */}
        <section className="py-12 px-6 bg-white">
          <div className="max-w-7xl mx-auto">
            <h2 className="text-[#3C200F] mb-2 text-center" style={{ fontSize: "clamp(20px, 3vw, 26px)", fontWeight: 400 }}>
              あなたが泊まりたいのは、どんな宿ですか？
            </h2>
            <p className="text-[#8F7B65] mb-8 text-center" style={{ fontSize: "15px", fontWeight: 400, lineHeight: "1.8" }}>
              泊まる宿のタイプで、愛犬の預け方が決まります。当てはまるものをお選びください。
            </p>
            <div className="grid md:grid-cols-3 gap-6">
              <Link href="/4h" data-cta-id="pethotel_3choice_A" className="block border border-[#E5DDD8] p-6 rounded-sm hover:bg-[#F7F7F7] transition-colors group">
                <p className="text-[#B87942] mb-1" style={{ fontSize: "13px", fontWeight: 400 }}>A. ペット可の宿に泊まる</p>
                <h3 className="text-[#3C200F] mb-3" style={{ fontSize: "17px", fontWeight: 500 }}>チェックイン前後・観光中だけ預ける</h3>
                <p className="text-[#3C200F] mb-3" style={{ fontSize: "15px", fontWeight: 400, lineHeight: "1.9" }}>愛犬と泊まれる宿でも、美術館や温泉など犬NGの数時間だけお預け。半日¥3,300。</p>
                <span className="text-[#3C200F] inline-flex items-center gap-1 group-hover:text-[#B87942] transition-colors" style={{ fontSize: "14px" }}>半日・1日のお預かりを見る <span className="transition-transform group-hover:translate-x-1">→</span></span>
              </Link>
              <Link href="/ryokan" data-cta-id="pethotel_3choice_B" className="block border border-[#E5DDD8] p-6 rounded-sm hover:bg-[#F7F7F7] transition-colors group">
                <p className="text-[#B87942] mb-1" style={{ fontSize: "13px", fontWeight: 400 }}>B. ペット不可の憧れの宿に泊まる</p>
                <h3 className="text-[#3C200F] mb-3" style={{ fontSize: "17px", fontWeight: 500 }}>夜は預けて、宿泊分離型で泊まる</h3>
                <p className="text-[#3C200F] mb-3" style={{ fontSize: "15px", fontWeight: 400, lineHeight: "1.9" }}>高級旅館や温泉宿の多くはペット不可。愛犬は完全個室で1泊¥7,700お預けし、憧れの宿へ。</p>
                <span className="text-[#3C200F] inline-flex items-center gap-1 group-hover:text-[#B87942] transition-colors" style={{ fontSize: "14px" }}>高級旅館×お預かりを見る <span className="transition-transform group-hover:translate-x-1">→</span></span>
              </Link>
              <Link href="/stay" data-cta-id="pethotel_3choice_C" className="block border border-[#E5DDD8] p-6 rounded-sm hover:bg-[#F7F7F7] transition-colors group">
                <p className="text-[#B87942] mb-1" style={{ fontSize: "13px", fontWeight: 400 }}>C. 犬と泊まれる宿が見つからない</p>
                <h3 className="text-[#3C200F] mb-3" style={{ fontSize: "17px", fontWeight: 500 }}>普通の宿に泊まって、犬はDogHubへ</h3>
                <p className="text-[#3C200F] mb-3" style={{ fontSize: "15px", fontWeight: 400, lineHeight: "1.9" }}>ペット可の部屋が満室でも大丈夫。お好きな宿に泊まり、愛犬は安心の個室で1泊¥7,700。</p>
                <span className="text-[#3C200F] inline-flex items-center gap-1 group-hover:text-[#B87942] transition-colors" style={{ fontSize: "14px" }}>宿泊プランを見る <span className="transition-transform group-hover:translate-x-1">→</span></span>
              </Link>
            </div>
            {/* 12-13 正本 SITE_STRUCTURE §3・§7⑤：入口（ほかの切り口）から宿泊の親 /hotels へ本文でつなぐ */}
            <p className="mt-8 text-center" style={{ fontSize: "15px", fontWeight: 400 }}>
              <Link href="/hotels" className="text-[#B87942] hover:underline">箱根の宿と愛犬の預け方の一覧は →</Link>
            </p>
          </div>
        </section>

        {/* Main content */}
        <section className="py-16 px-6 bg-white">
          <div className="max-w-7xl mx-auto">
            <div className="grid md:grid-cols-2 gap-12 items-start">
              <div>
                <h2 className="text-[#3C200F] mb-6" style={{ fontSize: "clamp(22px, 3vw, 28px)", fontWeight: 400, lineHeight: "1.6" }}>
                  ペット可の宿に泊まっていても、観光中は預けたいとき
                </h2>
                <p className="text-[#3C200F] mb-6" style={{ fontSize: "16px", fontWeight: 400, lineHeight: "2" }}>
                  箱根にはペットと泊まれる宿がたくさんあります。でも、チェックインは15時、チェックアウトは10時。その前後の時間に「愛犬を連れて行けないスポット」に行きたいこと、ありませんか？
                </p>
                <p className="text-[#3C200F] mb-6" style={{ fontSize: "16px", fontWeight: 400, lineHeight: "2" }}>
                  美術館、温泉、ユネッサン、ショッピング…ペット不可の施設を諦めず、DogHubに愛犬を預けて箱根を満喫できます。レジーナリゾート仙石原をはじめ、近隣のペット可宿泊施設にお泊まりのお客様にも多くご利用いただいています。
                </p>
                <p className="text-[#3C200F] mb-8" style={{ fontSize: "16px", fontWeight: 400, lineHeight: "2" }}>
                  ドッグラン併設だから、お預かり中も愛犬はのびのび。車の中や狭いケージで待たせる心配がなく、飼い主様も安心して観光を楽しめます。
                </p>

                <div className="bg-[#F7F7F7] p-8 mb-8">
                  <h4 className="text-[#3C200F] mb-4" style={{ fontSize: "20px", fontWeight: 400 }}>日中預かりプラン</h4>
                  <div className="space-y-4 text-[#3C200F]" style={{ fontSize: "16px", fontWeight: 400, lineHeight: "2" }}>
                    <div className="pb-3 border-b border-[#E5DDD8]">
                      <p className="text-[#B87942]" style={{ fontSize: "14px" }}>半日お預かり（4時間）</p>
                      <p style={{ fontSize: "24px" }}>¥3,300</p>
                      <p className="text-[#8F7B65]" style={{ fontSize: "14px" }}>チェックイン前・チェックアウト後の観光に</p>
                    </div>
                    <div className="pb-3 border-b border-[#E5DDD8]">
                      <p className="text-[#B87942]" style={{ fontSize: "14px" }}>1日お預かり（8時間）</p>
                      <p style={{ fontSize: "24px" }}>¥5,500</p>
                      <p className="text-[#8F7B65]" style={{ fontSize: "14px" }}>丸一日たっぷり観光したい方に</p>
                    </div>
                    <div>
                      <p className="text-[#B87942]" style={{ fontSize: "14px" }}>スポット利用（1時間〜）</p>
                      <p style={{ fontSize: "24px" }}>¥1,100</p>
                      <p className="text-[#8F7B65]" style={{ fontSize: "14px" }}>ちょっとだけ預けたい時にも</p>
                    </div>
                  </div>
                  <p className="text-[#8F7B65] mt-3" style={{ fontSize: "13px" }}>※表示料金はすべて税込です。</p>
                </div>

                <a
                  href="/booking"
                  data-cta-id="pethotel_booking"
                  className="inline-flex items-center gap-2 bg-[#3C200F] text-white px-10 py-4 hover:opacity-90 transition-opacity"
                  style={{ fontSize: "18px", fontWeight: 400 }}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><polyline points="9 22 9 12 15 12 15 22" /></svg>
                  ご予約はこちら
                </a>
              </div>

              <div>
                <Image src="/images/img-011.jpg" alt="箱根ドッグラン DogHub箱根仙石原の専用ドッグランで2匹の犬が元気に遊ぶ様子" className="w-full h-auto" width={600} height={400} />
                <Image src="/images/img-035.png" alt="箱根ペットホテル DogHub箱根仙石原の完全個室 犬がリラックスして過ごせる空間" className="w-full h-auto mt-4" width={600} height={400} />
              </div>
            </div>
          </div>
        </section>

        {/* Model cases */}
        <section className="py-16 px-6 bg-[#F7F7F7]">
          <div className="max-w-7xl mx-auto">
            <h2 className="text-[#3C200F] mb-8" style={{ fontSize: "26px", fontWeight: 400 }}>ペット可ホテル × DogHubのモデルケース</h2>
            <div className="grid md:grid-cols-2 gap-8">
              <div className="bg-white border border-[#E5DDD8] p-8">
                <h3 className="text-[#3C200F] mb-2" style={{ fontSize: "20px", fontWeight: 400 }}>チェックイン前に観光プラン</h3>
                <p className="text-[#B87942] mb-4" style={{ fontSize: "14px", fontWeight: 400 }}>半日お預かり（4時間）¥3,300</p>
                <div className="space-y-3 text-[#3C200F]" style={{ fontSize: "15px", fontWeight: 400, lineHeight: "2" }}>
                  <p>10:00 箱根到着、DogHubにお預け</p>
                  <p>10:30 ポーラ美術館でアート鑑賞</p>
                  <p>12:00 仙石原でランチ</p>
                  <p>13:30 DogHubでお迎え</p>
                  <p>14:00 愛犬と一緒にお散歩</p>
                  <p>15:00 ペット可ホテルにチェックイン</p>
                </div>
              </div>
              <div className="bg-white border border-[#E5DDD8] p-8">
                <h3 className="text-[#3C200F] mb-2" style={{ fontSize: "20px", fontWeight: 400 }}>チェックアウト後に観光プラン</h3>
                <p className="text-[#B87942] mb-4" style={{ fontSize: "14px", fontWeight: 400 }}>半日お預かり（4時間）¥3,300</p>
                <div className="space-y-3 text-[#3C200F]" style={{ fontSize: "15px", fontWeight: 400, lineHeight: "2" }}>
                  <p>10:00 ペット可ホテルをチェックアウト</p>
                  <p>10:30 DogHubにお預け</p>
                  <p>11:00 箱根小涌園ユネッサンへ</p>
                  <p>13:00 ユネッサンで温泉＆ランチ</p>
                  <p>14:00 DogHubでお迎え</p>
                  <p>14:30 愛犬と仙石原をお散歩して帰路へ</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Nearby pet-friendly hotels */}
        <section className="py-16 px-6 bg-white">
          <div className="max-w-7xl mx-auto">
            <h2 className="text-[#3C200F] mb-4" style={{ fontSize: "26px", fontWeight: 400 }}>近隣のペット可宿泊施設</h2>
            <p className="text-[#8F7B65] mb-8" style={{ fontSize: "15px", fontWeight: 400, lineHeight: "1.8" }}>
              以下のペット可宿泊施設にお泊まりのお客様にも、日中のお預かり先としてDogHubをご利用いただいています。
            </p>
            <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-6">
              {petHotels.map((h) => (
                <div key={h.name} className="border border-[#E5DDD8] p-5">
                  <h3 className="text-[#3C200F] mb-1" style={{ fontSize: "16px", fontWeight: 400 }}>{h.name}</h3>
                  <p className="text-[#B87942]" style={{ fontSize: "14px", fontWeight: 400 }}>{h.distance}</p>
                  <p className="text-[#8F7B65]" style={{ fontSize: "13px", fontWeight: 400 }}>{h.area}エリア</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Why DogHub */}
        <section className="py-16 px-6 bg-[#F7F7F7]">
          <div className="max-w-7xl mx-auto">
            <h2 className="text-[#3C200F] mb-8" style={{ fontSize: "26px", fontWeight: 400 }}>車の中で待たせるのは不安…という方へ</h2>
            <div className="grid sm:grid-cols-3 gap-8">
              {[
                { title: "ドッグラン併設", body: "お預かり中もドッグランで自由に遊べます。ケージに入れっぱなしにしない、のびのびした環境です。" },
                { title: "仙石原の中心で好アクセス", body: "レジーナ仙石原から車2分。仙石原エリアのペット可施設からすぐの立地です。" },
                { title: "当日予約・短時間もOK", body: "スポット利用は1時間¥1,100から。当日のご予約はお電話で承ります。「ちょっとだけ預けたい」にも柔軟に対応します。" },
              ].map((item) => (
                <div key={item.title} className="bg-white p-6">
                  <h3 className="text-[#3C200F] mb-3" style={{ fontSize: "18px", fontWeight: 400 }}>{item.title}</h3>
                  <p className="text-[#8F7B65]" style={{ fontSize: "14px", fontWeight: 400, lineHeight: "1.8" }}>{item.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 万が一のときの体制（提携動物病院） */}
        <EmergencyCare bg="white" />

        {/* Other scenes */}
        <section className="py-16 px-6 bg-white border-t border-[#E5DDD8]">
          <div className="max-w-7xl mx-auto">
            <h2 className="text-[#3C200F] mb-8" style={{ fontSize: "26px", fontWeight: 400 }}>箱根でこんな過ごし方も</h2>
            <div className="grid md:grid-cols-3 gap-6">
              <Link href="/onsen" className="block border border-[#E5DDD8] p-6 hover:bg-[#F7F7F7] transition-colors group">
                <h3 className="text-[#3C200F] mb-2" style={{ fontSize: "18px", fontWeight: 400 }}>温泉 × ペット預かり</h3>
                <p className="text-[#8F7B65]" style={{ fontSize: "14px", fontWeight: 400 }}>日帰り温泉を満喫</p>
                <span className="text-[#3C200F] mt-3 inline-flex items-center gap-1 group-hover:text-[#B87942] transition-colors" style={{ fontSize: "14px" }}>詳しくはこちら <span className="transition-transform group-hover:translate-x-1">→</span></span>
              </Link>
              <Link href="/museum" className="block border border-[#E5DDD8] p-6 hover:bg-[#F7F7F7] transition-colors group">
                <h3 className="text-[#3C200F] mb-2" style={{ fontSize: "18px", fontWeight: 400 }}>美術館 × ペット預かり</h3>
                <p className="text-[#8F7B65]" style={{ fontSize: "14px", fontWeight: 400 }}>仙石原の美術館めぐり</p>
                <span className="text-[#3C200F] mt-3 inline-flex items-center gap-1 group-hover:text-[#B87942] transition-colors" style={{ fontSize: "14px" }}>詳しくはこちら <span className="transition-transform group-hover:translate-x-1">→</span></span>
              </Link>
              <Link href="/ryokan" className="block border border-[#E5DDD8] p-6 hover:bg-[#F7F7F7] transition-colors group">
                <h3 className="text-[#3C200F] mb-2" style={{ fontSize: "18px", fontWeight: 400 }}>高級旅館 × ペットホテル</h3>
                <p className="text-[#8F7B65]" style={{ fontSize: "14px", fontWeight: 400 }}>ペット不可の憧れの宿に</p>
                <span className="text-[#3C200F] mt-3 inline-flex items-center gap-1 group-hover:text-[#B87942] transition-colors" style={{ fontSize: "14px" }}>詳しくはこちら <span className="transition-transform group-hover:translate-x-1">→</span></span>
              </Link>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="py-16 px-6 bg-white">
          <div className="max-w-7xl mx-auto">
            <h2 className="text-[#3C200F] mb-8" style={{ fontSize: "26px", fontWeight: 400 }}>ペット可ホテル × 預かり よくある質問</h2>
            <script
              type="application/ld+json"
              dangerouslySetInnerHTML={{ __html: JSON.stringify({
                "@context": "https://schema.org",
                "@type": "FAQPage",
                mainEntity: [
                  { "@type": "Question", name: "ペット可の宿に泊まっていても預けられますか？", acceptedAnswer: { "@type": "Answer", text: "はい、もちろんです。チェックイン前やチェックアウト後の観光時間に、日中預かりとしてご利用いただくお客様が多くいらっしゃいます。レジーナリゾート仙石原など、近隣のペット可施設からのご案内も多数いただいています。" }},
                  { "@type": "Question", name: "当日でも預けられますか？", acceptedAnswer: { "@type": "Answer", text: "空きがあれば当日予約も承っています。お電話（0460-80-0290）でご確認ください。" }},
                  { "@type": "Question", name: "短時間でも預けられますか？", acceptedAnswer: { "@type": "Answer", text: "はい、1時間¥1,100のスポット利用に対応しています。「ちょっとだけ預けたい」というご要望にも柔軟に対応します。" }},
                  { "@type": "Question", name: "お預かり中に体調を崩したらどうなりますか？", acceptedAnswer: { "@type": "Answer", text: "まず飼い主様へご連絡いたします。DogHub箱根仙石原は車で4分の場所にあるアニマルクリニック仙石原と提携しており、クリニックの診療時間内であればご相談・受診いたします。夜間や診療時間外は、24時間常駐のスタッフとライブカメラで見守りながら、飼い主様と連絡を取り合って対応いたします。24時間いつでも受診できる体制ではございませんので、あらかじめご了承ください。" }},
                ],
              }) }}
            />
            <div className="space-y-4">
              {[
                { q: "ペット可の宿に泊まっていても預けられますか？", a: "はい、もちろんです。チェックイン前やチェックアウト後の観光時間に、日中預かりとしてご利用いただくお客様が多くいらっしゃいます。レジーナリゾート仙石原など、近隣のペット可施設からのご案内も多数いただいています。" },
                { q: "当日でも預けられますか？", a: "空きがあれば当日予約も承っています。お電話（0460-80-0290）でご確認ください。" },
                { q: "短時間でも預けられますか？", a: "はい、1時間¥1,100のスポット利用に対応しています。「ちょっとだけ預けたい」というご要望にも柔軟に対応します。" },
                { q: "お預かり中に体調を崩したらどうなりますか？", a: "まず飼い主様へご連絡いたします。DogHub箱根仙石原は車で4分の場所にあるアニマルクリニック仙石原と提携しており、クリニックの診療時間内であればご相談・受診いたします。夜間や診療時間外は、24時間常駐のスタッフとライブカメラで見守りながら、飼い主様と連絡を取り合って対応いたします。24時間いつでも受診できる体制ではございませんので、あらかじめご了承ください。" },
              ].map((faq) => (
                <details key={faq.q} className="border border-[#E5DDD8] group">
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

        {/* CTA */}
        <section className="bg-[#3C200F] py-10 px-6">
          <div className="max-w-7xl mx-auto text-center text-white">
            <p className="mb-4" style={{ fontSize: "14px", fontWeight: 400 }}>はじめてご利用の方はご予約前に必ずこちらをご覧ください</p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link href="/guide" className="inline-flex items-center gap-2 border border-white text-white px-8 py-3 hover:bg-white hover:text-[#3C200F] transition-colors" style={{ fontSize: "16px", fontWeight: 400 }}>
                ご利用ガイド・注意事項はこちら →
              </Link>
              <Link href="/faq" className="inline-flex items-center gap-2 border border-white text-white px-8 py-3 hover:bg-white hover:text-[#3C200F] transition-colors" style={{ fontSize: "16px", fontWeight: 400 }}>
                よくある質問 →
              </Link>
            </div>
          </div>
        </section>

        {/* 関連記事 */}
        <section className="px-6 py-8 bg-white">
          <div className="max-w-7xl mx-auto">
            <div className="p-6 bg-[#F8F5F0] rounded-xl">
              <p className="text-[#3C200F] font-medium mb-2" style={{ fontSize: "16px" }}>あわせて読みたい</p>
              <div className="space-y-2">
                <Link href="/news/hakone-dog-hotel-guide" className="block text-[#B87942] hover:underline" style={{ fontSize: "14px" }}>
                  → 箱根で犬のホテルを探している方へ｜預かり・宿泊・選び方のポイント
                </Link>
                <Link href="/news/hakone-dog-friendly-hotels" className="block text-[#B87942] hover:underline" style={{ fontSize: "14px" }}>
                  → 箱根で犬と泊まれる宿｜犬を預けて泊まる、という選び方も
                </Link>
                <Link href="/news/hakone-dog-trip-guide" className="block text-[#B87942] hover:underline" style={{ fontSize: "14px" }}>
                  → 箱根 犬連れ旅行ガイド｜地元スタッフおすすめの1泊2日プラン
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
