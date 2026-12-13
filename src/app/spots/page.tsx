import { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { BreadcrumbJsonLd } from "@/components/breadcrumb-jsonld";
import { FACILITIES, FACILITY_AREAS, type Facility, type FacilityArea, type FacilityStatus } from "@/lib/facilities";

// /spots＝施設に確認した、スポット別の犬OK・NG一覧（12-13 S106 作り直し・正本 SITE_STRUCTURE §3）。
// 🔴 スポットの事実（可否・条件・時間・紹介文・写真）は台帳 src/lib/facilities.ts から読む。このページに事実を直書きしない。

// 題名と一番上の見出し＝案C（12-13 CEO）。財産の例外として変更＝変えた日と前の語・順位は marketing/reports/site_restructure_baseline_2026-10-25.md。
// 「箱根 犬と行ける場所」「箱根 犬連れ スポット」「箱根 犬連れ 観光」の持ち主（正本 SITE_STRUCTURE §4）。旅行ガイド記事（モデルコース）の題名と重ねない。
const CURRENT = {
  title: "箱根で犬と行ける場所｜犬連れ観光スポットのOK・NG一覧｜DogHub",
  h1: "箱根で犬と行ける場所・入れない場所（スポット別の犬OK・NG一覧）",
};

const DESCRIPTION = "箱根の観光スポットに犬と入れるかを、エリアごとに一覧にしました。入るための条件、当店から車で何分か、確認した月を、スポットごとに同じ形でまとめています。";

export const metadata: Metadata = {
  openGraph: {
    title: CURRENT.title,
    description: DESCRIPTION,
    url: "https://dog-hub.shop/spots",
    type: "website",
  },
  title: CURRENT.title,
  description: DESCRIPTION,
  alternates: { canonical: "/spots" },
};

const STATUS: Record<FacilityStatus, { mark: string; label: string; badge: string }> = {
  ok: { mark: "◯", label: "一緒に入れる", badge: "bg-[#3C200F] text-white border-[#3C200F]" },
  cond: { mark: "△", label: "条件つき", badge: "bg-white text-[#3C200F] border-[#3C200F]" },
  ng: { mark: "✕", label: "入れない", badge: "bg-[#EFE9E3] text-[#6E5C4A] border-[#E5DDD8]" },
};
const ORDER: Record<FacilityStatus, number> = { ok: 0, cond: 1, ng: 2 };
const AREA_ID: Record<FacilityArea, string> = {
  仙石原: "area-sengokuhara",
  強羅: "area-gora",
  芦ノ湖: "area-ashinoko",
  "大涌谷・小涌谷": "area-owakudani",
};

// 確認の表記：公式で確かめた月があるものだけ。施設の確認は「施設にご確認いただいた内容」。未確認は何も出さない。
function checkedLabel(f: Facility): string | null {
  const p = f.policySource;
  if (p.kind === "facility") return "施設にご確認いただいた内容";
  if (p.kind === "official" && p.checked) {
    const [y, m] = p.checked.split("-");
    return `${y}年${Number(m)}月に公式サイトで確認`;
  }
  return null;
}

// 絞り込みは CSS だけ（JavaScript なしでも全件が読める。:has() に対応しないブラウザでは全件表示のまま）。
const FILTER_CSS = `
.spots-filter input{position:absolute;opacity:0;pointer-events:none}
.spots-filter label:has(input:checked){background:#3C200F;color:#fff;border-color:#3C200F}
.spots-filter label:has(input:focus-visible){outline:2px solid #B87942;outline-offset:2px}
.spots-root:has(#sf-ok:checked) [data-status]:not([data-status="ok"]),
.spots-root:has(#sf-cond:checked) [data-status]:not([data-status="cond"]),
.spots-root:has(#sf-ng:checked) [data-status]:not([data-status="ng"]){display:none}
.spots-root:has(#sf-ok:checked) [data-area]:not(:has([data-status="ok"])),
.spots-root:has(#sf-cond:checked) [data-area]:not(:has([data-status="cond"])),
.spots-root:has(#sf-ng:checked) [data-area]:not(:has([data-status="ng"])){display:none}
`;

const FILTERS: { id: string; label: string; checked?: boolean }[] = [
  { id: "sf-all", label: "すべて", checked: true },
  { id: "sf-ok", label: "◯ 一緒に入れる" },
  { id: "sf-cond", label: "△ 条件つき" },
  { id: "sf-ng", label: "✕ 入れない" },
];

const LINK = "text-[#3C200F] border-b border-[#3C200F] hover:text-[#B87942] hover:border-[#B87942] py-1";

function SpotCard({ f }: { f: Facility }) {
  const st = STATUS[f.status];
  const checked = checkedLabel(f);
  return (
    <li data-status={f.status} className="border-b border-[#E5DDD8] py-6">
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-[#311908]" style={{ fontSize: "18px", fontWeight: 500, lineHeight: 1.5 }}>{f.name}</h3>
        <span className={`shrink-0 border px-2.5 py-0.5 ${st.badge}`} style={{ fontSize: "13px" }}>
          {st.mark} {st.label}
        </span>
      </div>

      <div className="mt-2 flex gap-4">
        <div className="min-w-0 flex-1">
          <p className="text-[#3C200F]" style={{ fontSize: "16px", lineHeight: 1.7, fontWeight: 500 }}>{f.condition}</p>
          {f.season && (
            <p className="text-[#3C200F] mt-1" style={{ fontSize: "14px", lineHeight: 1.7 }}>時期の注意：{f.season}</p>
          )}
          <p className="text-[#6E5C4A] mt-1" style={{ fontSize: "13px", lineHeight: 1.7 }}>
            当店から{f.distance}
            {checked && <><span className="mx-1.5">・</span>{checked}</>}
          </p>
        </div>
        {f.photo && (
          <figure className="shrink-0 w-28 md:w-48">
            <Image src={f.photo.src} alt={f.name} width={384} height={256} className="w-full aspect-[3/2] object-cover" sizes="(max-width: 768px) 112px, 192px" />
            <figcaption className="text-[#8F7B65] mt-1" style={{ fontSize: "12px", lineHeight: 1.4 }}>{f.photo.credit}</figcaption>
          </figure>
        )}
      </div>

      {f.intro && (
        <p className="text-[#3C200F] mt-3" style={{ fontSize: "14px", lineHeight: 1.9 }}>{f.intro}</p>
      )}

      {f.careLine && (
        <p className="mt-3 bg-[#F7F5F0] px-3 py-2 text-[#3C200F]" style={{ fontSize: "14px", lineHeight: 1.8 }}>
          {f.careLine}
        </p>
      )}

      {(f.hp || f.article) && (
        <div className="flex flex-wrap gap-x-5 gap-y-1 mt-3" style={{ fontSize: "14px" }}>
          {f.hp && (
            <a href={f.hp} target="_blank" rel="noopener noreferrer" className={LINK}>公式サイト</a>
          )}
          {f.article && (
            <Link href={f.article} className={LINK}>くわしい記事</Link>
          )}
        </div>
      )}
    </li>
  );
}

export default function SpotsPage() {
  const byArea = FACILITY_AREAS.map((area) => ({
    area,
    spots: FACILITIES.filter((f) => f.area === area).sort((a, b) => ORDER[a.status] - ORDER[b.status]),
  }));

  return (
    <>
      <Header />
      <main className="pt-15 lg:pt-20 bg-white">
        <style>{FILTER_CSS}</style>

        <BreadcrumbJsonLd items={[{name:"ホーム",href:"/"},{name:"箱根で犬と行ける場所",href:"/spots"}]} />

        <div className="spots-root">
          {/* 冒頭 */}
          <section className="px-6 pt-10 pb-6">
            <div className="max-w-3xl mx-auto">
              <h1 className="text-[#3C200F]" style={{ fontSize: "clamp(22px, 4vw, 30px)", fontWeight: 400, lineHeight: 1.5 }}>{CURRENT.h1}</h1>
              <p className="text-[#3C200F] mt-4" style={{ fontSize: "16px", lineHeight: 1.9 }}>
                箱根の観光スポットに犬と入れるかを、エリアごとに一覧にしました。スポットごとに、入るための条件と当店（仙石原）から車で何分かを同じ形で並べ、公式サイトで確かめた内容には確認した月を添えています。
              </p>
              <p className="text-[#6E5C4A] mt-3" style={{ fontSize: "13px", lineHeight: 1.8 }}>
                犬の扱いは変わることがあります。お出かけ前に各施設の公式サイトでもご確認ください。紹介文の一部は WanWalk「箱根 愛犬とおでかけマップ」の文を使っています。
              </p>
              <ul className="flex flex-col gap-1 mt-4 text-[#3C200F]" style={{ fontSize: "14px", lineHeight: 1.8 }}>
                <li><span className="font-medium">◯ 一緒に入れる</span>＝リードをつけて一緒に歩けます</li>
                <li><span className="font-medium">△ 条件つき</span>＝抱っこ・キャリー・カートが要る、または一部の場所だけ入れます</li>
                <li><span className="font-medium">✕ 入れない</span>＝施設の中に犬は入れません（補助犬を除く）</li>
              </ul>
            </div>
          </section>

          {/* 目次と絞り込み */}
          <section className="px-6 pb-4">
            <div className="max-w-3xl mx-auto border-y border-[#E5DDD8] py-4">
              <nav aria-label="エリア">
                <p className="text-[#6E5C4A] mb-2" style={{ fontSize: "13px" }}>エリア</p>
                <ul className="flex flex-wrap gap-2">
                  {byArea.map(({ area, spots }) => (
                    <li key={area}>
                      <a href={`#${AREA_ID[area]}`} className="inline-block border border-[#E5DDD8] px-3 py-1.5 text-[#3C200F] hover:border-[#B87942]" style={{ fontSize: "14px" }}>
                        {area}（{spots.length}）
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
              <fieldset className="spots-filter mt-4">
                <legend className="text-[#6E5C4A] mb-2" style={{ fontSize: "13px" }}>しぼりこむ</legend>
                <div className="flex flex-wrap gap-2">
                  {FILTERS.map((x) => (
                    <label key={x.id} htmlFor={x.id} className="relative cursor-pointer border border-[#3C200F] px-3 py-1.5 text-[#3C200F]" style={{ fontSize: "14px" }}>
                      <input type="radio" name="spots-filter" id={x.id} defaultChecked={x.checked} />
                      {x.label}
                    </label>
                  ))}
                </div>
              </fieldset>
            </div>
          </section>

          {/* 一覧 */}
          <section className="px-6 pb-12">
            <div className="max-w-3xl mx-auto">
              {byArea.map(({ area, spots }) => (
                <div key={area} id={AREA_ID[area]} data-area={area} className="pt-8 scroll-mt-24">
                  <h2 className="text-[#311908] pb-2 border-b-2 border-[#3C200F]" style={{ fontSize: "clamp(20px, 4vw, 24px)", fontWeight: 400 }}>
                    {area}エリア
                  </h2>
                  <ul>
                    {spots.map((f) => <SpotCard key={f.id} f={f} />)}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* 末尾：次の行き先（モデルコース1本・行き先を選ぶ1本・予約1つ） */}
        <section className="px-6 py-10 bg-[#F7F5F0] border-t border-[#E5DDD8]">
          <div className="max-w-3xl mx-auto">
            <div className="flex flex-col gap-3" style={{ fontSize: "15px" }}>
              <Link href="/news/hakone-dog-trip-guide" className="block bg-white border border-[#E5DDD8] hover:border-[#B87942] px-4 py-3 text-[#3C200F]">
                回る順番を決めたいときは：1泊2日のモデルコース（箱根 犬連れ旅行ガイド）→
              </Link>
              <Link href="/sightseeing" className="block bg-white border border-[#E5DDD8] hover:border-[#B87942] px-4 py-3 text-[#3C200F]">
                犬が入れない所へ行く日は：何をする間に預けるかで選ぶ →
              </Link>
            </div>
            <div className="mt-6 text-center">
              <a href="/booking" data-cta-id="draft_spots_bottom_booking" className="inline-flex items-center justify-center bg-[#3C200F] text-white px-8 py-4 hover:opacity-90 transition-opacity" style={{ fontSize: "17px" }}>
                空きを見て予約する
              </a>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
