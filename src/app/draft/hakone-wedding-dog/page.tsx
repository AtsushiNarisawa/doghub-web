import { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { PLANS } from "@/types/booking";

// 箱根の結婚式に「参列する方」へ向けた読み物（下書き・12-15 S108 CEO）。最初にお見せする相手＝ホテルグリーンプラザ箱根 小森様。
// 🔴 確認が取れるまで非公開＝noindex・サイトマップ外・サイト内リンクなし。
// 読む人の中心＝参列する方（親族は家族そろって来る＝預け先が要る）。新郎新婦は、打ち合わせで紙を受け取り、招く方へ伝える役。
// 検索から呼ぶページではない（「箱根 結婚式 犬」は月10未満・12-09 調査）＝式場の方・新郎新婦から渡される先。
// 書かないこと：「提携」・式場が当店を紹介してくださっていること・組数・特定の式場で犬が参列できるかどうか。
// 時間と料金＝types/booking.ts（前後の半日＝10時から／15時まで・1日＝7〜9時から／17時まで）。

const price = (id: string) => PLANS.find((p) => p.id === id)!.basePrice;
const yen = (n: number) => `¥${n.toLocaleString()}`;
const STAY = price("stay");
const DAY = price("8h");
const HALF = price("4h");

export const metadata: Metadata = {
  title: "箱根の結婚式に招かれたら。愛犬と一緒に来て、式の間は預けるという方法｜DogHub箱根仙石原",
  description: "箱根の結婚式に、愛犬を連れて行ってもいいのかなと迷っている方へ。前の日から泊まる方、当日に着く方、日帰りの方に分けて、式の間の預け方をご案内します。",
  robots: { index: false, follow: false },
};

const H2 = ({ children }: { children: React.ReactNode }) => (
  <h2 className="text-[#3C200F] mt-14 mb-5 pb-2 border-b border-[#E5DDD8]" style={{ fontSize: "clamp(20px, 3vw, 24px)", fontWeight: 400, lineHeight: 1.5 }}>{children}</h2>
);
const P = ({ children }: { children: React.ReactNode }) => (
  <p className="text-[#3C200F] mb-5" style={{ fontSize: "16px", lineHeight: "2" }}>{children}</p>
);
function Photo({ src, alt }: { src: string; alt: string }) {
  return (
    <figure className="my-7">
      <Image src={src} alt={alt} width={1400} height={835} className="w-full h-auto rounded object-cover" style={{ aspectRatio: "5 / 3" }} sizes="(max-width: 768px) 100vw, 720px" />
    </figure>
  );
}

const WAYS = [
  { who: "前の日から泊まって、午前の式へ", when: "前日の14時〜17時にお預け → 式の日の15時までにお迎え", plan: "1泊＋半日", fee: STAY + HALF },
  { who: "当日に着いて、午後の式へ。夜は泊まる", when: "当日の10時からお預け → 翌朝の9時〜11時にお迎え", plan: "半日＋1泊", fee: HALF + STAY },
  { who: "日帰りで参列する", when: "朝9時にお預け → 夕方17時までにお迎え", plan: "1日（8時間）", fee: DAY },
];

export default function HakoneWeddingDogDraftPage() {
  return (
    <>
      <Header />
      <main className="pt-15 lg:pt-20 bg-white">
        <div className="bg-[#FFF8DC] border-b border-[#E8D9A0] px-6 py-4">
          <div className="max-w-3xl mx-auto text-[#5A4A1E]" style={{ fontSize: "14px", lineHeight: "1.8" }}>
            <p className="font-medium">ご確認用の下書きです（公開前）</p>
            <p>このページは検索結果に表示されず、当店のホームページからもリンクしておりません。直すべき点がございましたら、お知らせください。</p>
          </div>
        </div>
        <article className="max-w-3xl mx-auto px-6 py-10 md:py-12">
          <p className="text-[#8F7B65] mb-3" style={{ fontSize: "13px" }}>箱根の結婚式に参列される方へ</p>
          <h1 className="text-[#3C200F] mb-10" style={{ fontSize: "clamp(22px, 4vw, 32px)", fontWeight: 400, lineHeight: 1.5 }}>箱根の結婚式に招かれたら。愛犬と一緒に来て、式の間は預けるという方法</h1>

          <P>{"甥っ子の結婚式が、箱根で。お祝いの気持ちのすぐあとに、「うちの子、どうしよう」が浮かぶ。犬と暮らしていると、そうなりますよね。"}</P>
          <P>{"ご親族の式なら、なおさらです。いつもなら家族の誰かが留守番できるのに、その日は全員が招かれている。実家に頼もうにも、その実家も式に出ます。"}</P>
          <P>{"箱根の式は、泊まりがけになることも多いもの。置いてくるか、誰かが欠席するか。その二つで迷っているなら、もう一つ、「箱根まで一緒に来て、式の間は近くに預ける」という方法があります。"}</P>
          <Photo src="/images/doghub-reception-poodle.jpg" alt="DogHub箱根仙石原の受付で過ごすトイプードル" />

          <H2>{"箱根まで一緒に来る、という選び方"}</H2>
          <P>{"結婚式の会場は、犬と一緒に入れないところが多くあります。お泊まりのホテルや旅館も、同じです。"}</P>
          <P>{"それでも一緒に来る良さは、式のあとにあります。遠くに預けてきた日は、お開きのあとも帰りの時間が気になるもの。箱根の中に預けておけば、ご家族とゆっくり話してから迎えに行けます。翌日は、そのまま愛犬と箱根を歩いて帰れます。"}</P>
          <P>{"私たちも、結婚式に招かれた日に愛犬を預けて出かけたことがあります。預け先が決まっていると、その日はお祝いのことだけを考えていられました。"}</P>

          <H2>{"式の時間に合わせた、3つの預け方"}</H2>
          <P>{"当店は、仙石原にある犬のホテルです。式の時間と、泊まるかどうかで、預け方はだいたい次の3つに分かれます。"}</P>
          <div className="my-7 space-y-4">
            {WAYS.map((w) => (
              <div key={w.who} className="border border-[#E5DDD8] rounded-lg p-5">
                <p className="text-[#3C200F] mb-2" style={{ fontSize: "16px", fontWeight: 500, lineHeight: 1.6 }}>{w.who}</p>
                <p className="text-[#3C200F] mb-3" style={{ fontSize: "15px", lineHeight: 1.8 }}>{w.when}</p>
                <p className="text-[#8F7B65]" style={{ fontSize: "14px" }}>
                  {w.plan}　<span className="text-[#3C200F]" style={{ fontSize: "18px" }}>{yen(w.fee)}</span>
                </p>
              </div>
            ))}
            <p className="text-[#8F7B65]" style={{ fontSize: "13px", lineHeight: 1.8 }}>料金は1頭あたり・税込です。2頭なら2頭分になります。</p>
          </div>
          <P>{`前の日から泊まる方で、お昼の披露宴がゆっくりの日は、半日を「1日」に替えると17時までお預かりできます（1泊と合わせて${yen(STAY + DAY)}）。`}</P>
          <P>{"気をつけていただきたいのは、お迎えが17時までということ。夕方からの披露宴や二次会まで出る日は、日帰りではなく、泊まりで預けておくほうが慌てません。"}</P>
          <P>{"もう一つ、当店は水曜と木曜が定休日です。この2日はお預かりを始められません。火曜から1泊の場合だけ、水曜の朝にお迎えいただけます。"}</P>

          <H2>{"式の間、愛犬はこう過ごします"}</H2>
          <Photo src="/images/doghub-hotel-interior-rooms-01.jpg" alt="DogHub箱根仙石原の、木の壁で仕切ったお部屋" />
          <P>{"お部屋は1頭ずつの個室です。日中はスタッフがドッグランに出します。夜は寝る前に見回りをして、宿直のスタッフが同じ建物に泊まります。"}</P>
          <P>{"うちの看板犬のぱんちは12歳のマルプーです。知らない場所では、自分のにおいのするタオルが1枚あるだけで落ち着きが違います。いつものごはんと一緒に、使い慣れたものを持ってきてくださいね。"}</P>
          <P>{"お持ちいただくものは、狂犬病と1年以内の混合ワクチンの証明書、いつものごはん、リードと首輪、マナーパッドです。礼服や引き出物で荷物が多い日なので、前の晩に犬の分だけ別の袋にまとめておくと楽ですよ。"}</P>

          <H2>{"式場からの行き帰り"}</H2>
          <P>{"たとえば、仙石原の森にあるチャペル「箱根の森高原教会」（ホテルグリーンプラザ箱根）からは、車で約10分です。"}</P>
          <P>{"当店は送迎をしていないので、お車でお越しください。タクシーの場合は、わんちゃんも乗れるかを先に確かめておくと安心です。受付と持ち物の確認に10分ほどかかるので、着替えや集合写真の前に、30分ほど余裕をみておくと安心です。箱根は土日や連休に道が混みます。"}</P>

          <H2>{"結婚式にお招きするおふたりへ"}</H2>
          <P>{"招待したい方の中に、犬と暮らしているご家族はいませんか。「犬がいるので」と、言い出しにくいまま出欠を迷っている方がいるかもしれません。"}</P>
          <P>{"宿のご案内を送るときに、ひとこと添えていただくだけで、その方はずいぶん楽になります。よければ、このままお使いください。"}</P>
          <blockquote className="my-6 p-5 bg-[#F8F5F0] border-l-4 border-[#B87942] text-[#3C200F]" style={{ fontSize: "15px", lineHeight: 2 }}>
            わんちゃんとお越しの方へ<br />
            式の間やご宿泊の夜は、仙石原にある犬のホテル「DogHub箱根仙石原」に預けられます。ご予約は、お店へ直接お願いします。<br />
            電話 0460-80-0290（金〜火 9:00〜17:00）
          </blockquote>
          <P>{"おふたりの愛犬も、同じようにお預かりできます。式に愛犬も参加させたいときは、できるかどうかを、まず式場の方に聞いてみてください。出番のあとに預けたい場合は、当店へどなたが連れてきてくださるかを先に決めておくと、当日がスムーズです。"}</P>

          <H2>{"次の日は、愛犬と箱根を"}</H2>
          <Photo src="/images/doghub-dogrun-poodle-sitting.jpg" alt="DogHub箱根仙石原のドッグランに座るトイプードル" />
          <P>{"お迎えのあとは、ようやく家族そろっての箱根です。当店から芦ノ湖の桃源台までは、車で約10分。湖のそばを少し歩くだけでも、待っていてくれた子にはうれしい時間になります。"}</P>
          <P>{"春と秋は式の多い季節で、箱根に来る方も増えます。日取りを聞いたら、宿と一緒に愛犬の分も早めに考えておくと安心です。式の時間がまだ決まっていなくても、分からないことがあれば、気軽に聞いてくださいね。"}</P>

          <div className="mt-12 p-6 bg-[#F8F5F0] border-l-4 border-[#B87942]">
            <p className="text-[#3C200F] mb-4" style={{ fontSize: "15px", lineHeight: 1.9 }}>夜の過ごし方や、お預けの流れをくわしくご案内しています。お電話でのご相談は 0460-80-0290（金〜火 9:00〜17:00）へどうぞ。</p>
            <Link href="/stay" className="inline-block bg-[#B87942] text-white px-6 py-3 rounded" style={{ fontSize: "15px" }}>宿泊のお預かりを見る</Link>
          </div>
        </article>
      </main>
      <Footer />
    </>
  );
}
