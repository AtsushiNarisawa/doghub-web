import { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { BreadcrumbJsonLd } from "@/components/breadcrumb-jsonld";
import { PLANS, EXTRA_HOUR_FEE } from "@/types/booking";

// 日帰りの柱の親ページ（12-13 S105 公開・CEO「その形で進めて」「/sightseeing で進めて」）。宿泊の親＝/hotels。
//    正本＝docs/seihon/SITE_STRUCTURE.md（主な切り口は日帰り／宿泊の2本柱）。
//    形（12-13 CEO）：/hotels と同じ形にはしない＝ユネッサン・ゴルフなど行き先ごとのページが独立して1枚で完結しているので、
//    この親は「何をする間に預けますか」で各ページへ振り分ける**軽い入口**。お部屋・夜・FAQ などの共通の説明は厚く書かない（各ページと /guide に任せる）。
//    1日は時間枠で書く（9時のご予約なら 9:00〜17:00・遅く来ても同じ料金＝12-13 CEO）。延長は1頭あたり（memory reference_extension_and_afterhours_fee）。
//    距離＝memory reference_distances_from_doghub。料金・時間＝types/booking.ts の PLANS。犬の可否はこのページに書かない（観光の記事へつなぐだけ）。
//    経緯＝見本 /draft/daycare（301 でここへ）・ユーザーテスト＝marketing/reports/ad_landing_usertest_daycare_2026-12-13.md
//    🔴 書かない（12-12 CEO）：預かり中の写真・LINE の連絡／シニア・持病の受け入れ／お試しのスポット。

const title = "箱根観光の間に愛犬を預ける｜半日・1日のお預かり｜DogHub箱根仙石原";
const description = "美術館・ユネッサン・ゴルフ・日帰り温泉など、犬が入れない場所へ出かける間だけ愛犬をお預かり。半日¥3,300・1日¥5,500（1頭あたり・税込）。";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, url: "https://dog-hub.shop/sightseeing", type: "website" },
  alternates: { canonical: "/sightseeing" },
};

const plan = (id: string) => PLANS.find((p) => p.id === id)!;
const half = plan("4h");
const day = plan("8h");
const yen = (n: number) => `¥${n.toLocaleString()}`;

// 行き先ごとのページ（独立した受け皿）。並びは実際の行き先の多さ（12-12 予約データ：美術館 約60・ユネッサン 約45・ゴルフ 約33）＋温泉
// 写真＝各施設から許諾をもらっている代表的なもの（12-13 CEO）。
//   ポーラ美術館＝2026-08-14 田中様提供（WanWalk おでかけマップ用に提供・12-13 CEO「そのまま使って」）。
//   ユネッサン＝記事 /news/hakone-yunessun-pet-guide と同じ Wikimedia Commons の写真（CC ライセンス・出典を表示・12-13 CEO「使って」）。
//   箱根園ゴルフ場・龍宮殿＝プリンス（楊様が記事と写真を確認・12-04/12-08）。
type Scene = { href: string; name: string; lead: string; fit: string; drive: string; image: string; credit?: string };
const scenes: Scene[] = [
  { href: "/museum", name: "美術館をめぐる", lead: "ポーラ・ガラスの森・彫刻の森など", fit: "半日（4時間）向き", drive: "ポーラ美術館まで車で約4分", image: "/images/pola-museum-owner.jpg", credit: "写真提供：ポーラ美術館" },
  { href: "/yunessun", name: "ユネッサンで遊ぶ", lead: "箱根小涌園ユネッサン", fit: "1日（8時間）向き", drive: "車で約15分", image: "https://upload.wikimedia.org/wikipedia/commons/3/34/251122_Hakone_Kowakien_Yunessun_Hakone_Japan01s3.jpg", credit: "写真：Wikimedia Commons" },
  { href: "/golf", name: "ゴルフをする", lead: "仙石原のゴルフ場から御殿場まで", fit: "1日（8時間）向き", drive: "大箱根カントリークラブまで車で約5分", image: "/images/hakoneen-golf-course.jpg", credit: "写真：箱根園ゴルフ場" },
  { href: "/onsen", name: "日帰り温泉に入る", lead: "仙石原・強羅・小涌谷の日帰り温泉", fit: "半日（4時間）向き", drive: "近い温泉は車で約3分", image: "/images/ryuguden-onsen.jpg", credit: "写真：龍宮殿（日帰り温泉）" },
];

// ページのない行き先は観光の記事へ（犬の可否は記事に書いてある＝ここでは書かない）
const articles = [
  { href: "/news/hakone-owakudani-dog-guide", label: "大涌谷" },
  { href: "/news/hakone-ropeway-pirate-ship-dog-guide", label: "ロープウェイ・海賊船" },
  { href: "/news/hakone-jinja-dog-guide", label: "箱根神社" },
  { href: "/news/hakone-ashinoko-dog-guide", label: "芦ノ湖" },
  { href: "/news/hakone-gora-park-dog-guide", label: "強羅公園" },
  { href: "/news/hakone-dog-lunch-guide", label: "ランチ" },
];

export default function SightseeingPage() {
  return (
    <>
      <Header />
      <main className="pt-15 lg:pt-20">
        <BreadcrumbJsonLd items={[{ name: "ホーム", href: "/" }, { name: "箱根観光の間に愛犬を預ける", href: "/sightseeing" }]} />
        {/* Hero（題は写真の下＝/hotels と同じ作り） */}
        <div>
          <Image src="/images/doghub-dogrun-poodle-sitting.jpg" alt="DogHub箱根仙石原のドッグランで座るトイプードル" className="w-full object-cover" width={1200} height={760} priority sizes="100vw" style={{ height: "clamp(200px, 40vw, 460px)", objectPosition: "50% 20%" }} />
          <div className="bg-white px-6 pt-6 pb-2 text-center">
            <h1 className="text-[#3C200F]" style={{ fontSize: "clamp(22px, 4.5vw, 36px)", fontWeight: 400, lineHeight: 1.4 }}>箱根観光の間に、<br />愛犬をお預かり</h1>
          </div>
        </div>

        {/* 要点 */}
        <section className="py-10 md:py-12 px-6 bg-[#F8F5F0] border-b border-[#E5DDD8]">
          <div className="max-w-4xl mx-auto">
            <p className="text-[#3C200F] mb-6 text-center" style={{ fontSize: "clamp(16px, 2.4vw, 20px)", lineHeight: 1.8 }}>
              美術館や温泉など、犬が入れない場所へ出かける間だけ、<br className="hidden sm:inline" />
              ワンちゃんは仙石原のDogHubでお過ごしください。
            </p>
            <div className="grid grid-cols-2 gap-3 mb-3">
              <div className="bg-white border border-[#E5DDD8] px-2 py-3 sm:p-4 text-center">
                <p className="text-[#6E5C4A]" style={{ fontSize: "12px" }}>半日（4時間）</p>
                <p className="text-[#B87942] mt-1" style={{ fontSize: "clamp(18px, 4.5vw, 22px)" }}>{yen(half.basePrice)}</p>
                <p className="text-[#3C200F] mt-1" style={{ fontSize: "12px", lineHeight: 1.6 }}>{half.checkinRange.start.replace(/^0/, "")}〜{half.checkinRange.end.replace(/^0/, "")}に<br />ご予約・そこから4時間</p>
              </div>
              <div className="bg-white border border-[#E5DDD8] px-2 py-3 sm:p-4 text-center">
                <p className="text-[#6E5C4A]" style={{ fontSize: "12px" }}>1日（8時間）</p>
                <p className="text-[#B87942] mt-1" style={{ fontSize: "clamp(18px, 4.5vw, 22px)" }}>{yen(day.basePrice)}</p>
                <p className="text-[#3C200F] mt-1" style={{ fontSize: "12px", lineHeight: 1.6 }}>9時のご予約なら<br />9:00〜17:00</p>
                <p className="text-[#6E5C4A] mt-0.5" style={{ fontSize: "11px", lineHeight: 1.5 }}>（7時からも可）</p>
              </div>
            </div>
            <p className="text-[#6E5C4A] mb-6 text-center" style={{ fontSize: "12px", lineHeight: 1.8 }}>
              1頭あたり・税込。ご予約の時刻より遅くお越しいただいても料金は同じです。<br className="hidden sm:inline" />
              4時間（1日は8時間）を過ぎたら1時間ごとに{yen(EXTRA_HOUR_FEE)}（1頭あたり）。お迎えは17時まで。<br />
              当日のご予約はお電話で（9:00〜17:00・水木定休）。
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <a href="/booking" data-cta-id="sightseeing_summary_booking" className="inline-flex items-center justify-center bg-[#3C200F] text-white px-8 py-4 hover:opacity-90 transition-opacity" style={{ fontSize: "17px" }}>
                空きを見て予約する
              </a>
            </div>
          </div>
        </section>

        {/* 何をする間に預けますか（主役） */}
        <section className="py-12 md:py-16 px-6 bg-white">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-[#3C200F] mb-6" style={{ fontSize: "clamp(22px, 3vw, 26px)", fontWeight: 400, lineHeight: 1.5 }}>何をする間に預けますか？</h2>
            <div className="grid grid-cols-2 gap-3 md:gap-4 mb-10">
              {scenes.map((s) => (
                <Link key={s.href} href={s.href} data-cta-id={`sightseeing_scene_${s.href.slice(1)}`} className="group block bg-white border border-[#E5DDD8] hover:border-[#B87942] transition-colors">
                  <div className="relative overflow-hidden bg-[#EFE9E3] aspect-[4/3]">
                    <Image src={s.image} alt={s.credit ? s.credit.replace("写真：", "") : s.name} width={480} height={360} className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" sizes="(max-width: 768px) 50vw, 420px" />
                    {s.credit && <span className="absolute bottom-0 right-0 bg-black/45 text-white px-1.5 py-0.5" style={{ fontSize: "10px" }}>{s.credit}</span>}
                  </div>
                  <div className="p-3 md:p-4">
                    <p className="text-[#3C200F]" style={{ fontSize: "16px", lineHeight: 1.5 }}>{s.name} →</p>
                    <p className="text-[#6E5C4A] mt-1" style={{ fontSize: "12px", lineHeight: 1.6 }}>{s.lead}</p>
                    <p className="text-[#B87942] mt-1" style={{ fontSize: "12px", lineHeight: 1.6 }}>{s.fit}・{s.drive}</p>
                  </div>
                </Link>
              ))}
            </div>

            <div className="-mt-6 mb-8 bg-[#F8F5F0] p-4 text-[#3C200F]" style={{ fontSize: "14px", lineHeight: 1.9 }}>
              <p className="text-[#B87942] mb-1" style={{ fontSize: "13px" }}>たとえば</p>
              <p>美術館の日：10時にお預け → 美術館とランチ → 14時にお迎え（半日 {yen(half.basePrice)}）</p>
              <p>ユネッサンの日：9時でご予約・10時ごろにお預け → 17時までにお迎え（1日 {yen(day.basePrice)}）</p>
            </div>
            <p className="text-[#6E5C4A] mb-10" style={{ fontSize: "11px", lineHeight: 1.7 }}>
              画像出典：ユネッサンの写真は <a href="https://commons.wikimedia.org/wiki/File:251122_Hakone_Kowakien_Yunessun_Hakone_Japan01s3.jpg" target="_blank" rel="noopener nofollow" className="underline">Wikimedia Commons</a> のクリエイティブ・コモンズ等のライセンスで公開されているものを利用しています。
            </p>

            <h3 className="text-[#3C200F] mb-3" style={{ fontSize: "18px", fontWeight: 400 }}>ほかの行き先は、観光の記事で</h3>
            <p className="text-[#6E5C4A] mb-3" style={{ fontSize: "13px", lineHeight: 1.8 }}>犬と行けるか、行けない場合はどう過ごすかを、行き先ごとにまとめています。</p>
            <div className="flex flex-wrap gap-2">
              {articles.map((a) => (
                <Link key={a.href} href={a.href} className="inline-block border border-[#E5DDD8] px-3 py-2 text-[#3C200F] hover:border-[#B87942] transition-colors" style={{ fontSize: "14px" }}>
                  {a.label}
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* ひとことだけ（詳しくは /guide） */}
        <section className="py-10 md:py-12 px-6 bg-[#F7F7F7] border-t border-[#E5DDD8]">
          <div className="max-w-4xl mx-auto">
            <ul className="space-y-2 text-[#3C200F] mb-6" style={{ fontSize: "15px", lineHeight: "1.9" }}>
              <li>・ケージではなく、壁に囲まれたお部屋でお預かりします。お預かり中は、スタッフがドッグランに出します。</li>
              <li>・同じご家族の2頭は、同じお部屋でお預かりできます（料金は頭数分）。</li>
              <li>・体重15kgまで。定休日は水曜・木曜です。</li>
              <li>・店舗横に無料駐車場（3台）。お支払いはお迎えのときに、現金・クレジットカード・電子マネー・QR決済で。</li>
            </ul>
            <div className="flex flex-col sm:flex-row gap-3">
              <a href="/booking" data-cta-id="sightseeing_bottom_booking" className="inline-flex items-center justify-center bg-[#3C200F] text-white px-8 py-4 hover:opacity-90 transition-opacity" style={{ fontSize: "17px" }}>
                空きを見て予約する
              </a>
              <Link href="/guide" className="inline-flex items-center justify-center border border-[#3C200F] text-[#3C200F] px-8 py-4 bg-white hover:bg-[#F7F7F7] transition-colors" style={{ fontSize: "16px" }}>
                はじめての方へ（持ち物・ワクチンなど）
              </Link>
            </div>
            <p className="text-[#6E5C4A] mt-6" style={{ fontSize: "14px", lineHeight: 1.8 }}>
              箱根の宿に泊まる夜に預けるなら → <Link href="/hotels" className="text-[#B87942] underline underline-offset-4">箱根の宿に泊まる日の、愛犬の預け方</Link>
            </p>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
