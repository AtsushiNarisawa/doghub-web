import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";

// DogHub オンラインショップ ご利用規約（運営＝Motonari株式会社）。
//
// 2026-12-04 CEO 決定：利用規約は /terms（URL に fragrance を入れない）。
// 本文の正本＝fragrance/EC_利用規約_プライバシー_草案_2026-12-04.md の「1. 利用規約」。
// 文言は草案どおり。草案の ※ の内部メモはページに出さない。12-04 に条文・公的ガイドラインで点検済み（根拠は草案の §4）。
//
// 🔴 第6条（返品・交換）は /tokushoho の「返品・交換について」と一字一句同じ。
//    どちらかを直すときは必ず両方＋決済画面の consentText()（src/lib/fragrance/config.ts）を同時に直す。
// 🔴 「制定：2026年12月4日」は公開日が決まったら埋める。

export const metadata: Metadata = {
  title: "ご利用規約｜DogHub オンラインショップ",
  description: "DogHub オンラインショップ（運営：Motonari株式会社）で商品をご購入いただく際のご利用規約です。",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <>
      <Header />
      <main className="pt-15 lg:pt-20">
        <section className="py-12 px-6 bg-white">
          <div className="max-w-3xl mx-auto">
            <h1 className="text-2xl font-medium text-[#3C200F] mb-8">DogHub オンラインショップ ご利用規約</h1>

            <div className="prose prose-sm max-w-none text-[#3C200F] space-y-8" style={{ lineHeight: "1.8" }}>
              <section>
                <h2 className="text-lg font-medium mb-3">第1条（この規約について）</h2>
                <ol className="list-decimal pl-6 space-y-1">
                  <li>この規約は、Motonari株式会社（以下「当社」）が運営する DogHub のオンラインショップ（以下「当店」）で商品をご購入いただく際の条件を定めるものです。</li>
                  <li>当店は Motonari株式会社が運営しています。ドッグホテル・カフェの「DogHub箱根仙石原」（個人事業）とは運営主体が異なります。当店でのご購入に関する契約の相手方は当社です。</li>
                  <li>
                    当店の「特定商取引法に基づく表記」（
                    <a href="/tokushoho" className="text-[#B87942] underline">https://dog-hub.shop/tokushoho</a>
                    ・以下「特商法表記」）および各商品ページに記載した条件は、この規約の一部となります。この規約と特商法表記の内容が異なる場合は、特商法表記が優先します。
                  </li>
                  <li>ご注文手続きの画面で、この規約にご同意いただいたうえでお申し込みいただきます。</li>
                </ol>
              </section>

              <section>
                <h2 className="text-lg font-medium mb-3">第2条（ご注文）</h2>
                <ol className="list-decimal pl-6 space-y-1">
                  <li>ご注文は、商品ページで商品・数量・お受け取り方法を選び、決済画面でお支払い情報を入力して手続きを完了することでお申し込みいただけます。</li>
                  <li>1回のご注文でお選びいただける商品は1種類です（商品ごとに表示します）。1回のご注文でご購入いただける数量は、各商品ページに表示した上限までとします。</li>
                  <li>未成年の方がご注文される場合は、親権者など法定代理人の同意を得たうえでお申し込みください。法定代理人の同意のないご注文が取り消された場合は、お支払いいただいた代金を全額お返しします。</li>
                  <li>配送先は日本国内に限ります。</li>
                </ol>
              </section>

              <section>
                <h2 className="text-lg font-medium mb-3">第3条（契約の成立）</h2>
                <ol className="list-decimal pl-6 space-y-1">
                  <li>売買契約は、当店がご注文の承諾をお知らせする電子メール（「ご注文を承りました」）を送信し、それがお客様に届いた時点で成立します。</li>
                  <li>お客様は、ご注文の確認・承諾のご連絡を電子メールで受け取ることに、ご注文手続きの画面で同意するものとします。</li>
                  <li>
                    次の場合、当店はご注文をお受けしないことがあります。この場合、お支払いいただいた代金は全額お返しします。
                    <ul className="list-disc pl-6 mt-1 space-y-1">
                      <li>在庫の不足など、商品をご用意できない場合</li>
                      <li>お支払い情報の不正利用が疑われる場合</li>
                      <li>第7条に定める禁止事項にあたると当店が判断した場合</li>
                    </ul>
                  </li>
                  <li>承諾の電子メールをお送りした後に、在庫の不足などで商品をご用意できないことが分かった場合は、当店からご連絡し、お届けの時期を改めるか、代金を全額お返しするかをお客様にお選びいただきます。この場合も、法令に基づくお客様の権利は妨げられません。</li>
                </ol>
              </section>

              <section>
                <h2 className="text-lg font-medium mb-3">第4条（価格・お支払い）</h2>
                <ol className="list-decimal pl-6 space-y-1">
                  <li>商品の価格は各商品ページに表示した金額（消費税を含みます）とします。配送をお選びの場合は、商品ページに表示した送料が別途かかります。店頭でのお受け取りをお選びの場合、送料はかかりません。</li>
                  <li>お支払い方法はクレジットカード（Stripe による決済）とします。カード情報は決済代行会社が扱い、当店では保持しません。</li>
                  <li>お支払いは、ご注文時に確定します。</li>
                  <li>請求書払い・銀行振込・代金引換には対応していません。</li>
                  <li>領収書は、決済完了時に決済代行会社からお送りする電子メールの領収書をご利用ください。当社は適格請求書発行事業者ではないため、インボイス（適格請求書）は発行できません。</li>
                </ol>
              </section>

              <section>
                <h2 className="text-lg font-medium mb-3">第5条（お引渡し）</h2>
                <ol className="list-decimal pl-6 space-y-1">
                  <li>配送：ご注文から3〜7営業日以内に発送します。</li>
                  <li>店頭でのお受け取り：ご決済日から90日以内に、当店ホテル受付にてお渡しします。</li>
                  <li>店頭でのお受け取りの期限を過ぎてもお受け取りがない場合は、ご登録の連絡先に当店からご連絡します。ご連絡から14日以内に、配送（送料はお客様のご負担）または代金の全額返金（手数料はいただきません）のどちらかをお選びください。ご返答がない場合は、代金を全額お返しします。</li>
                  <li>商品の所有権と危険は、配送の場合は商品がお客様に届いた時に、店頭でのお受け取りの場合はお渡しした時に、お客様に移ります。</li>
                </ol>
              </section>

              <section>
                <h2 className="text-lg font-medium mb-3">第6条（返品・交換）</h2>
                <p>返品・交換は、特商法表記の「返品・交換について」に定めるとおりとします（以下は同表記と同じ文です）。</p>
                <div className="bg-[#F7F5F0] rounded-lg p-4 mt-3 space-y-2">
                  <p className="font-medium">お客様のご都合による返品</p>
                  <p>
                    未開封のものに限り、商品をお受け取りになった日（配送の場合は到着日、店頭でのお受け取りの場合はお渡しした日）から8日以内にご連絡をいただいた場合にお受けします。返送にかかる送料はお客様のご負担となります。
                    <br />
                    開封後の商品、およびお名前をお入れした商品の返品はお受けできません。
                  </p>
                  <p className="font-medium pt-2">商品に不備があった場合</p>
                  <p>商品の破損・汚損、ご注文と異なる商品が届いた場合は、商品をお受け取りになった日から8日以内にご連絡ください。送料は当店が負担し、交換または返金にて対応いたします。</p>
                </div>
              </section>

              <section>
                <h2 className="text-lg font-medium mb-3">第7条（禁止事項）</h2>
                <p>お客様は、当店のご利用にあたり、次の行為をしてはなりません。</p>
                <ol className="list-decimal pl-6 space-y-1 mt-2">
                  <li>転売を目的としたご購入（同じお名前・ご住所・お支払い方法での短期間の多数のご注文など、転売を目的とすると合理的に判断できる場合を含みます）</li>
                  <li>法人・団体による業務用・ノベルティ用などの大量のご購入（同じ方が複数回に分けて上限を超える数量をご注文される場合を含みます）</li>
                  <li>他人の名義やお支払い情報を使ったご注文、虚偽の情報によるご注文</li>
                  <li>当店の運営や他のお客様のご購入を妨げる行為（自動プログラムによる大量のアクセス・取り置きの繰り返しなどを含みます）</li>
                  <li>法令または公序良俗に反する行為</li>
                </ol>
                <p className="mt-2">当店は、これらにあたると合理的に判断したご注文について、承諾の前はお受けしないことが、承諾の後は契約を解除することがあります。いずれの場合も、お支払いいただいた代金は全額お返しします。</p>
              </section>

              <section>
                <h2 className="text-lg font-medium mb-3">第8条（商品のご使用について）</h2>
                <ol className="list-decimal pl-6 space-y-1">
                  <li>当店で販売する化粧品は、お肌に合わない場合があります。お肌に異常があらわれた場合は、ご使用をおやめください。ご使用上の注意は各商品の表示をご確認ください。</li>
                  <li>当社に故意または重大な過失がある場合を除き、当社が損害を賠償する額は、当該ご注文でお客様が実際にお支払いになった金額を上限とします。</li>
                  <li>前項の上限は、お客様の生命・身体に生じた損害には適用しません。</li>
                </ol>
              </section>

              <section>
                <h2 className="text-lg font-medium mb-3">第9条（個人情報）</h2>
                <p>
                  お客様の個人情報は、「DogHub プライバシーポリシー」（
                  <a href="/privacy" className="text-[#B87942] underline">https://dog-hub.shop/privacy</a>
                  ）に従って取り扱います。
                </p>
              </section>

              <section>
                <h2 className="text-lg font-medium mb-3">第10条（規約の変更）</h2>
                <ol className="list-decimal pl-6 space-y-1">
                  <li>
                    当社は、次の場合に、この規約を変更することがあります（民法第548条の4）。
                    <ul className="list-disc pl-6 mt-1 space-y-1">
                      <li>変更がお客様の一般の利益に適合するとき</li>
                      <li>変更が契約の目的に反せず、変更の必要性、変更後の内容の相当性その他の事情に照らして合理的なものであるとき</li>
                    </ul>
                  </li>
                  <li>変更する場合は、効力が生じる日の相当期間前までに、変更する旨・変更後の内容・効力が生じる日を当店のウェブサイトでお知らせします。</li>
                  <li>変更前にお申し込みいただいたご注文には、お申し込み時の規約を適用します。</li>
                </ol>
              </section>

              <section>
                <h2 className="text-lg font-medium mb-3">第11条（準拠法・管轄）</h2>
                <ol className="list-decimal pl-6 space-y-1">
                  <li>この規約は日本法に従って解釈されます。</li>
                  <li>当店でのご購入に関して紛争が生じた場合は、横浜地方裁判所小田原支部または小田原簡易裁判所を第一審の管轄裁判所とします。</li>
                </ol>
              </section>

              <section>
                <h2 className="text-lg font-medium mb-3">お問い合わせ</h2>
                <div className="bg-[#F7F5F0] rounded-lg p-4">
                  <p className="font-medium">Motonari株式会社（DogHub オンラインショップ）</p>
                  <p className="text-sm text-[#8F7B65] mt-1">〒250-0631 神奈川県足柄下郡箱根町仙石原928-15</p>
                  <p className="text-sm text-[#8F7B65]">電話 <a href="tel:08050310488" className="text-[#B87942]">080-5031-0488</a>　メール <a href="mailto:info@dog-hub.shop" className="text-[#B87942]">info@dog-hub.shop</a></p>
                </div>
              </section>

              <p className="text-sm text-[#888] mt-8">制定：2026年12月4日</p>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
