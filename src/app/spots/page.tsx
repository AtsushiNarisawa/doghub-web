import { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/Header";
import { Reservation } from "@/components/reservation";
import { QuickNav } from "@/components/quick-nav";
import { Footer } from "@/components/Footer";
import { BreadcrumbJsonLd } from "@/components/breadcrumb-jsonld";
import Image from "next/image";
import { FACILITIES, FACILITY_AREAS, type FacilityStatus } from "@/lib/facilities";

export const metadata: Metadata = {
  openGraph: {
    title: "箱根 犬連れ観光ガイド｜犬と箱根を楽しむおすすめスポット｜DogHub",
    description: "犬と箱根を満喫！犬連れOKのスポットとペット不可施設での預け方をまとめて紹介。ポーラ美術館・ガラスの森・すすき草原など仙石原エリア中心に厳選。観光中のお預かりはDogHubへ。",
    url: "https://dog-hub.shop/spots",
    type: "website",
  },
  title: "箱根 犬連れ観光ガイド｜犬と箱根を楽しむおすすめスポット｜DogHub",
  description: "犬と箱根を満喫！犬連れOKのスポットとペット不可施設での預け方をまとめて紹介。ポーラ美術館・ガラスの森・すすき草原など仙石原エリア中心に厳選。観光中のお預かりはDogHubへ。",
  alternates: { canonical: "/spots" },
};

// 施設データ（犬の可否・条件・所要時間・写真）は台帳 src/lib/facilities.ts から読む（正本 SITE_STRUCTURE §6・12-13）。
// このページでスポットの事実を書き換えない＝台帳を直す。
type Status = FacilityStatus;

const STATUS: Record<Status, { mark: string; label: string; aria: string }> = {
  ok: { mark: "◯", label: "OK", aria: "犬と入れる" },
  cond: { mark: "△", label: "条件つき", aria: "条件つきで犬と入れる" },
  ng: { mark: "✕", label: "不可", aria: "犬は入れない" },
};

const AREAS = FACILITY_AREAS;
const spots = FACILITIES;

const LINK = "text-sm text-[#3C200F] border-b border-[#3C200F] hover:text-[#B87942] hover:border-[#B87942] py-1";

export default function SpotsPage() {
  return (
    <>
      <Header />
      <main className="pt-15 lg:pt-20">
        <BreadcrumbJsonLd items={[{name:"ホーム",href:"/"},{name:"おすすめスポット",href:"/spots"}]} />
        {/* Hero */}
        <div className="relative">
          <Image src="/images/img-006.jpg" alt="おすすめスポット" className="w-full object-cover" width={700} height={400} priority style={{ height: "clamp(140px, 18vw, 249px)" }} />
          <div className="absolute inset-0 bg-black/30 flex flex-col items-center justify-center text-white">
            <h1 style={{ fontSize: "clamp(24px, 4vw, 40px)", fontWeight: 400 }}>おすすめスポット</h1>
          </div>
        </div>

        {/* Breadcrumb */}
        <div className="bg-white px-6 py-3 border-b border-[#E5DDD8]">
          <p className="text-black max-w-7xl mx-auto" style={{ fontSize: "16px" }}>
            <Link href="/" className="hover:text-[#3C200F]">/</Link>
            <span className="mx-2"></span>
            <span>おすすめスポット</span>
          </p>
        </div>

        {/* Intro */}
        <section className="py-10 px-6 bg-white">
          <div className="max-w-7xl mx-auto">
            <h2 className="text-[#3C200F] mb-3" style={{ fontSize: "28px", fontWeight: 400 }}>DogHubおすすめ周辺観光施設</h2>
            <p className="text-[#3C200F]" style={{ fontSize: "16px", lineHeight: "1.9" }}>
              箱根の観光スポットを、犬と一緒に入れるかどうかで一覧にしました。条件はスポットごとに違います。詳しい楽しみ方は各記事をご覧ください。
            </p>
            {/* 凡例 */}
            <ul className="flex flex-col gap-1 mt-4 text-[#3C200F]" style={{ fontSize: "14px", lineHeight: "1.8" }}>
              <li><span className="font-medium">◯ OK</span>＝リードをつけて一緒に歩けます</li>
              <li><span className="font-medium">△ 条件つき</span>＝抱っこ・キャリー・カートが必要、または一部の場所だけ入れます</li>
              <li><span className="font-medium">✕ 不可</span>＝施設の中に犬は入れません（補助犬を除く）</li>
            </ul>
            <p className="text-[#8F7B65] mt-3" style={{ fontSize: "12px", lineHeight: "1.8" }}>
              犬の可否は2026年10月時点で当店が確かめた内容です。変わることがあるため、お出かけ前に各施設の公式サイトでもご確認ください。所要時間は当店（箱根仙石原）からの車の目安です。
            </p>
          </div>
        </section>

        {/* Spots table（エリア別の犬OK・NG一覧） */}
        <section className="pb-12 px-6 bg-white">
          <div className="max-w-7xl mx-auto space-y-12">
            {AREAS.map((area) => (
              <div key={area}>
                <h3 className="text-[#311908] border-t border-[#E5DDD8] pt-8 mb-4" style={{ fontSize: "clamp(20px, 4vw, 24px)", fontWeight: 400 }}>
                  {area}エリア
                </h3>
                <table className="w-full border-collapse text-[#3C200F]">
                  <thead className="hidden md:table-header-group">
                    <tr className="text-left text-[#8F7B65] border-b border-[#E5DDD8]" style={{ fontSize: "13px" }}>
                      <th scope="col" className="py-2 pr-4 font-normal">スポット</th>
                      <th scope="col" className="py-2 pr-4 font-normal whitespace-nowrap">犬と</th>
                      <th scope="col" className="py-2 pr-4 font-normal">条件・注意</th>
                      <th scope="col" className="py-2 font-normal whitespace-nowrap">当店から</th>
                    </tr>
                  </thead>
                  <tbody>
                    {spots.filter((spot) => spot.area === area).map((spot) => {
                      const st = STATUS[spot.status];
                      return (
                        <tr key={spot.name} className="block md:table-row border-b border-[#E5DDD8] py-5 md:py-0 align-top">
                          <th scope="row" className="block md:table-cell md:w-[26%] md:py-5 md:pr-4 text-left font-normal align-top">
                            {spot.img && (
                              <div className="mb-2 max-w-[220px]">
                                <Image src={spot.img} alt="" className="w-full h-auto object-cover" width={440} height={250} />
                                {spot.credit && (
                                  <p className="text-[#97826F] mt-1" style={{ fontSize: "11px" }}>{spot.credit}</p>
                                )}
                              </div>
                            )}
                            <span className="block text-[#311908]" style={{ fontSize: "18px" }}>{spot.name}</span>
                          </th>
                          <td className="block md:table-cell md:py-5 md:pr-4 mt-2 md:mt-0 align-top whitespace-nowrap">
                            <span aria-label={st.aria} className="inline-block border border-[#311908] text-[#311908] px-3 py-0.5" style={{ fontSize: "14px" }}>
                              {st.mark} {st.label}
                            </span>
                          </td>
                          <td className="block md:table-cell md:py-5 md:pr-4 mt-2 md:mt-0 align-top">
                            <p className="font-medium" style={{ fontSize: "16px", lineHeight: "1.7" }}>{spot.condition}</p>
                            <p className="mt-1" style={{ fontSize: "14px", lineHeight: "1.9" }}>{spot.note}</p>
                            <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2">
                              {spot.article && (
                                <Link href={spot.article} className={LINK}>詳しい記事</Link>
                              )}
                              <a href={spot.gmaps} data-directions="spots" target="_blank" rel="noopener noreferrer" className={LINK}>
                                Google maps
                              </a>
                              {spot.hp && (
                                <a href={spot.hp} target="_blank" rel="noopener noreferrer" className={LINK}>公式サイト</a>
                              )}
                            </div>
                          </td>
                          <td className="block md:table-cell md:py-5 mt-2 md:mt-0 align-top md:whitespace-nowrap" style={{ fontSize: "15px" }}>
                            {spot.distance}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ))}
            <p className="text-[#3C200F]" style={{ fontSize: "16px", lineHeight: "1.9" }}>
              一緒に入れない施設の間は、当店で1時間からお預かりできます。1時間のご利用はお電話で承ります。
            </p>
          </div>
        </section>

        <section className="px-6 py-6 bg-white border-t border-[#E5DDD8]">
          <div className="max-w-7xl mx-auto text-center">
            <Link href="/news/hakone-dog-trip-guide" className="text-[#B87942] hover:underline" style={{ fontSize: "15px" }}>
              箱根 犬連れ旅行ガイド トップへ →
            </Link>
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
              </div>
            </div>
          </div>
        </section>

        {/* ペット不可スポットの解決策 */}
        <section className="px-6 py-12 bg-[#F8F5F0] border-t border-[#E5DDD8]">
          <div className="max-w-3xl mx-auto">
            <h2 className="text-[#3C200F] mb-3" style={{ fontSize: "20px", fontWeight: 400 }}>ペット不可のスポットに行きたい時は</h2>
            <p className="text-[#8F7B65] mb-6" style={{ fontSize: "14px" }}>
              箱根のメインスポットの多くは犬NG。でも諦める必要はありません。DogHubに預けて、自由に箱根を楽しめます。
            </p>
            <div className="grid sm:grid-cols-3 gap-4">
              {[
                { href: "/museum", label: "美術館 × 預かり", desc: "ポーラ・彫刻の森へ" },
                { href: "/yunessun", label: "ユネッサン × 預かり", desc: "温泉プールを満喫" },
                { href: "/onsen", label: "温泉 × 預かり", desc: "日帰り温泉を堪能" },
                { href: "/golf", label: "ゴルフ × 預かり", desc: "早朝7時から対応" },
                { href: "/ryokan", label: "旅館 × 預かり", desc: "憧れの宿に泊まる" },
                { href: "/service", label: "料金・プラン一覧", desc: "半日¥3,300" },
              ].map((item) => (
                <Link key={item.href} href={item.href} className="block bg-white border border-[#E5DDD8] hover:border-[#B87942] transition-colors p-4">
                  <p className="text-[#3C200F]" style={{ fontSize: "14px", fontWeight: 500 }}>{item.label}</p>
                  <p className="text-[#8F7B65]" style={{ fontSize: "12px", marginTop: "2px" }}>{item.desc}</p>
                </Link>
              ))}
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
