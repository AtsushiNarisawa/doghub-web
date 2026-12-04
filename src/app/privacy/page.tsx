import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";

// DogHub プライバシーポリシー（統合版）。
//
// 2026-12-04 CEO 決定：ホテル・カフェ（個人事業 DogHub箱根仙石原）とオンラインショップ（Motonari株式会社）を1枚に統合。
// 本文の正本＝fragrance/EC_利用規約_プライバシー_草案_2026-12-04.md の「2. プライバシーポリシー（統合版）」。
// 文言は草案どおり。12-04 に条文・公的ガイドラインで点検済み（根拠は草案の §4）。
//
// 🔴 共同利用の項目・目的を広げる改定。広げた分（購入傾向の分析・お知らせ登録の共有など）は、
//    このページを公開してから使い始める（公開日と使い始める日をずらす）。
// 🔴 「店の電話」と「EC の電話」は別。EC 側の窓口に店の番号を書かない。
// 🔴 改定日「2026年◯月◯日」は公開日が決まったら埋める。

export const metadata: Metadata = {
  title: "プライバシーポリシー｜DogHub",
  description:
    "DogHub のドッグホテル・カフェ（DogHub箱根仙石原）とオンラインショップ（Motonari株式会社）のプライバシーポリシー。お客様の個人情報の取り扱いについて。",
  alternates: { canonical: "/privacy" },
};

const h2 = "text-lg font-medium mb-3";
const h3 = "font-medium mt-4 mb-1";
const ul = "list-disc pl-6 space-y-1";
const ol = "list-decimal pl-6 space-y-1";
const th = "border border-[#E5DDD8] bg-[#F7F5F0] px-3 py-2 text-left font-medium align-top";
const td = "border border-[#E5DDD8] px-3 py-2 align-top";

export default function PrivacyPage() {
  return (
    <>
      <Header />
      <main className="pt-15 lg:pt-20">
        <section className="py-12 px-6 bg-white">
          <div className="max-w-3xl mx-auto">
            <h1 className="text-2xl font-medium text-[#3C200F] mb-8">DogHub プライバシーポリシー</h1>

            <div className="prose prose-sm max-w-none text-[#3C200F] space-y-8" style={{ lineHeight: "1.8" }}>
              <p>
                DogHub のドッグホテル・カフェとオンラインショップは、次の2つの事業者が運営しています。両者は、お客様の個人情報を、個人情報の保護に関する法律（以下「個人情報保護法」）その他の法令に従い、このポリシーのとおり取り扱います。
              </p>

              <section>
                <h2 className={h2}>1. 事業者</h2>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-sm">
                    <thead>
                      <tr>
                        <th className={th}></th>
                        <th className={th}>ドッグホテル・カフェ</th>
                        <th className={th}>オンラインショップ</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <th className={th}>名称</th>
                        <td className={td}>DogHub箱根仙石原（個人事業）</td>
                        <td className={td}>Motonari株式会社</td>
                      </tr>
                      <tr>
                        <th className={th}>代表者</th>
                        <td className={td}>成澤 元子</td>
                        <td className={td}>代表取締役 成澤 元子</td>
                      </tr>
                      <tr>
                        <th className={th}>住所</th>
                        <td className={td}>〒250-0631 神奈川県足柄下郡箱根町仙石原928-15</td>
                        <td className={td}>〒250-0631 神奈川県足柄下郡箱根町仙石原928-15</td>
                      </tr>
                      <tr>
                        <th className={th}>対象</th>
                        <td className={td}>ご予約・お預かり、カフェ、LINE公式アカウント</td>
                        <td className={td}>オンラインショップでのご注文、発売・再入荷のお知らせ</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <p className="mt-3">以下、両者を合わせて「当店」、それぞれを「ホテル・カフェ」「オンラインショップ」と書きます。</p>
              </section>

              <section>
                <h2 className={h2}>2. お預かりする情報</h2>
                <h3 className={h3}>ホテル・カフェ（DogHub箱根仙石原）</h3>
                <ul className={ul}>
                  <li>氏名、フリガナ</li>
                  <li>電話番号、メールアドレス</li>
                  <li>郵便番号、住所</li>
                  <li>ご利用のきっかけ（アンケート項目）</li>
                  <li>ワンちゃんの情報（名前、犬種、体重、年齢、性別、ワクチン接種状況、アレルギー・食事・投薬に関する注意事項）</li>
                  <li>LINE ID・LINE のプロフィール情報（表示名・プロフィール画像・ステータスメッセージ）（LINE連携をご利用の場合）</li>
                  <li>ご予約内容（プラン、日程、備考）</li>
                  <li>お預かり中にスタッフが撮影したワンちゃんの動画・写真（お渡しする場合）</li>
                </ul>
                <h3 className={h3}>オンラインショップ（Motonari株式会社）</h3>
                <ul className={ul}>
                  <li>ご注文時：お名前、メールアドレス、電話番号（店頭お受け取りの場合）、配送先のお名前・住所（配送の場合）、ご注文内容（商品・数量・金額・お受け取り方法）、お名入れのお名前・ギフトの有無（ご入力いただいた場合）、利用規約への同意の記録</li>
                  <li>お支払い：クレジットカード情報は決済代行会社（Stripe）がお預かりし、オンラインショップは保持しません。受け取るのは決済の結果と、決済代行会社が付与する番号などです</li>
                  <li>発売・再入荷のお知らせのご登録：メールアドレス、お名前（ご入力いただいた場合）、お待ちの商品</li>
                  <li>店頭での試用・ご購入時のご登録：メールアドレス、お名前（ご記入いただいた場合）</li>
                  <li>短時間に繰り返されるお手続きを防ぐための IP アドレス</li>
                </ul>
                <h3 className={h3}>共通</h3>
                <ul className={ul}>
                  <li>お問い合わせの内容とご連絡先</li>
                  <li>ウェブサイトの閲覧の情報（Cookie 等による。第9項）、どのページ・広告から来られたかの情報（参照元・キャンペーン情報）</li>
                </ul>
              </section>

              <section>
                <h2 className={h2}>3. 利用目的</h2>
                <h3 className={h3}>ホテル・カフェ（DogHub箱根仙石原）</h3>
                <ol className={ol}>
                  <li>ご予約の受付・確認・変更・キャンセルの対応</li>
                  <li>お預かりするワンちゃんの安全なケア（アレルギー・投薬等の管理）</li>
                  <li>予約確認メール・リマインドメール・お礼メールの送信</li>
                  <li>LINE通知の送信（友だち追加いただいた場合）。LINE のプロフィール情報は、予約管理とお客様へのご連絡にのみ使います</li>
                  <li>お預かり中に撮影した動画・写真のお渡し（ご本人だけが開けるページでお渡しし、最後のご利用から2年で削除します。それより前の削除もお申し出いただけます）</li>
                  <li>お問い合わせへの回答</li>
                  <li>サービスの改善・新サービスのご案内</li>
                </ol>
                <h3 className={h3}>オンラインショップ（Motonari株式会社）</h3>
                <ol className={ol}>
                  <li>ご注文の受付・確認、代金の決済、商品のお渡し・発送</li>
                  <li>ご注文の確認・承諾、発送、お渡しなどに関するご連絡</li>
                  <li>返品・交換・お問い合わせへの対応、アフターサービス</li>
                  <li>発売・再入荷のお知らせ、商品の使い方などのご案内（いつでも停止できます）</li>
                  <li>不正な注文・決済の防止、安全な運営</li>
                  <li>法令に基づく帳簿等の作成・保存</li>
                </ol>
                <h3 className={h3}>共通</h3>
                <ul className={ul}>
                  <li>ウェブサイトの利用状況の分析（アクセス解析）</li>
                  <li>第5項の共同利用に定める目的</li>
                </ul>
              </section>

              <section>
                <h2 className={h2}>4. 第三者への提供</h2>
                <p>当店は、次の場合を除き、ご本人の同意なく個人情報を第三者に提供しません。</p>
                <ul className={`${ul} mt-2`}>
                  <li>法令に基づく場合</li>
                  <li>人の生命・身体・財産の保護のために必要で、ご本人の同意を得ることが難しい場合</li>
                  <li>公衆衛生の向上または児童の健全な育成の推進のために特に必要で、ご本人の同意を得ることが難しい場合</li>
                  <li>その他、個人情報保護法で認められている場合</li>
                </ul>
                <p className="mt-2">
                  第5項の共同利用、第6項の業務委託に伴ってお預けすること、および合併・事業の譲渡などで事業を引き継ぐ場合にお預けすることは、第三者への提供にはあたりません。事業を引き継いだ場合も、引き継ぐ前の利用目的の範囲内で取り扱います。
                </p>
              </section>

              <section>
                <h2 className={h2}>5. ホテル・カフェとオンラインショップの共同利用</h2>
                <p>DogHub箱根仙石原と Motonari株式会社は、次のとおりお客様の個人情報を共同して利用します（個人情報保護法第27条第5項第3号）。</p>
                <ul className={`${ul} mt-2`}>
                  <li><strong>共同して利用する個人情報の項目</strong>：お名前、フリガナ、電話番号、メールアドレス、郵便番号、住所、ワンちゃんの情報（名前・犬種）、ご利用・ご購入の履歴（ご予約・ご注文の内容と日付、お受け取り方法、お名入れのお名前を含みます）、お知らせの登録と配信停止のお申し出</li>
                  <li><strong>共同して利用する者の範囲</strong>：成澤 元子（屋号：DogHub箱根仙石原・〒250-0631 神奈川県足柄下郡箱根町仙石原928-15）および Motonari株式会社</li>
                  <li>
                    <strong>利用する者の利用目的</strong>：
                    <ol className={`${ol} mt-1`}>
                      <li>ご注文・ご予約の受付・確認、商品のお渡し・発送、お問い合わせへの対応</li>
                      <li>両者の商品・サービスのご案内（メール等によるお知らせを含みます。いつでも停止できます）</li>
                      <li>ご利用・ご購入の傾向の分析による、商品・サービスの改善とご案内内容の検討</li>
                      <li>配信停止のお申し出を両者で共有し、停止をご希望の方にお知らせを送らないため</li>
                    </ol>
                  </li>
                  <li><strong>個人情報の管理について責任を有する者</strong>：Motonari株式会社（〒250-0631 神奈川県足柄下郡箱根町仙石原928-15・代表取締役 成澤 元子）</li>
                </ul>
                <p className="mt-2">オンラインショップの商品の広告・宣伝のメールは、受け取ることにご同意いただいた方にだけお送りします。ご案内の配信は、メールに記載のリンクまたは第12項のお問い合わせ先から、いつでも停止をお申し出いただけます。</p>
              </section>

              <section>
                <h2 className={h2}>6. 業務の委託</h2>
                <p>当店は、利用目的の範囲で、次の業務を外部に委託し、必要な範囲で個人情報をお預けします。委託先は適切に選び、必要な監督を行います。</p>
                <div className="overflow-x-auto mt-3">
                  <table className="w-full border-collapse text-sm">
                    <thead>
                      <tr>
                        <th className={th}>業務</th>
                        <th className={th}>委託先</th>
                        <th className={th}>所在国</th>
                        <th className={th}>対象</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td className={td}>データの保存（予約・注文・お客様情報・動画写真）</td>
                        <td className={td}>Supabase, Inc.</td>
                        <td className={td}>アメリカ合衆国（データの保存場所は日本・東京）</td>
                        <td className={td}>両方</td>
                      </tr>
                      <tr>
                        <td className={td}>ウェブサイト・予約システムの運用（サーバー）</td>
                        <td className={td}>Vercel Inc.</td>
                        <td className={td}>アメリカ合衆国</td>
                        <td className={td}>両方</td>
                      </tr>
                      <tr>
                        <td className={td}>電子メールの送受信</td>
                        <td className={td}>Google LLC（Google Workspace）</td>
                        <td className={td}>アメリカ合衆国</td>
                        <td className={td}>両方</td>
                      </tr>
                      <tr>
                        <td className={td}>アクセスの分析</td>
                        <td className={td}>Google LLC（Google アナリティクス）</td>
                        <td className={td}>アメリカ合衆国</td>
                        <td className={td}>両方</td>
                      </tr>
                      <tr>
                        <td className={td}>LINE 公式アカウントでのご連絡</td>
                        <td className={td}>LINEヤフー株式会社</td>
                        <td className={td}>日本</td>
                        <td className={td}>ホテル・カフェ</td>
                      </tr>
                      <tr>
                        <td className={td}>クレジットカード決済</td>
                        <td className={td}>Stripe（Stripe Payments Japan 株式会社／Stripe, Inc.）</td>
                        <td className={td}>日本／アメリカ合衆国</td>
                        <td className={td}>オンラインショップ</td>
                      </tr>
                      <tr>
                        <td className={td}>商品の配送</td>
                        <td className={td}>日本郵便株式会社</td>
                        <td className={td}>日本</td>
                        <td className={td}>オンラインショップ</td>
                      </tr>
                      <tr>
                        <td className={td}>店頭での商品のお渡し・試用時のご登録の受付</td>
                        <td className={td}>DogHub箱根仙石原</td>
                        <td className={td}>日本</td>
                        <td className={td}>オンラインショップ</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </section>

              <section>
                <h2 className={h2}>7. 外国にある事業者に情報をお預けする場合</h2>
                <p>前項のうち所在国がアメリカ合衆国の事業者（Supabase, Inc.、Vercel Inc.、Google LLC、Stripe, Inc.）には、各社とのデータ処理に関する契約により、個人情報保護法の定める措置に相当する措置を継続的に講じる体制を整えたうえで、個人情報をお預けしています（個人情報保護法第28条第1項、同法施行規則第16条第1号）。当社は、各社の取り扱いの状況と、アメリカ合衆国の制度のうち措置の実施に影響を及ぼすおそれのあるものの有無を、年に1回以上確認します。</p>
                <ul className={`${ul} mt-2`}>
                  <li>アメリカ合衆国には、日本の個人情報保護法に相当する、国全体を対象とする包括的な個人情報保護の法律はなく、州ごとの法律（カリフォルニア州消費者プライバシー法など）や分野ごとの法律があります。制度の概要は、個人情報保護委員会のウェブサイト「外国における個人情報の保護に関する制度等の調査」をご覧ください。</li>
                  <li>委託先が講じている措置の内容は、各社の公表しているプライバシーポリシー・データ処理条件によります。ご請求があれば、体制の整備の方法、委託先が講じる措置の概要、確認の頻度と方法などを、法令（同法施行規則第18条第3項）に従い遅滞なくお知らせします。</li>
                </ul>
              </section>

              <section>
                <h2 className={h2}>8. 保存期間</h2>
                <ul className={ul}>
                  <li>お預かり中の動画・写真：最後のご利用から2年で削除します（それより前の削除もお申し出いただけます）。</li>
                  <li>オンラインショップの配送先の住所：発送から90日を経過した後に消去します。</li>
                  <li>ご予約・ご注文の記録：法令（法人税法・所得税法など）で保存が義務づけられている期間（最長10年）保存します。</li>
                  <li>お知らせの登録：配信の停止をご希望いただくまで、またはお知らせが不要になるまで保存します。</li>
                </ul>
              </section>

              <section>
                <h2 className={h2}>9. Cookie・アクセス解析</h2>
                <ol className={ol}>
                  <li>
                    当店のウェブサイトでは、次の目的で Cookie を使用しています。
                    <ul className={`${ul} mt-1`}>
                      <li>Google アナリティクス（GA4）：ウェブサイトの利用状況・ご予約やご購入の状況を分析し、サービスの改善に役立てるため</li>
                      <li>Google タグマネージャー：ウェブサイトのタグ管理のため</li>
                      <li>Google 広告：広告の効果測定のため</li>
                    </ul>
                  </li>
                  <li>お名前・メールアドレス・住所など個人を直接特定する情報は Google アナリティクスに送っていません。Google による情報の取り扱いは Google のプライバシーポリシーをご覧ください。Google アナリティクスによる収集は「Google アナリティクス オプトアウト アドオン」で停止できます。</li>
                  <li>Cookie はブラウザの設定で無効にできますが、一部のサービスが正常に機能しなくなる場合があります。</li>
                  <li>オンラインショップの決済画面（Stripe）では、不正利用の防止などのために Stripe が Cookie を使用します。</li>
                </ol>
              </section>

              <section>
                <h2 className={h2}>10. 安全管理措置</h2>
                <p>当店は、お預かりした個人情報の漏えい・滅失・毀損を防ぐため、次の措置を講じています。</p>
                <ul className={`${ul} mt-2`}>
                  <li>基本方針の策定：このポリシーを定め、公表しています。</li>
                  <li>取り扱いのルール：取得・利用・保存・提供・削除の各段階の取り扱い方法を定めています。</li>
                  <li>組織的な措置：個人情報の取り扱いの責任者を定め、漏えい等の事案が起きた場合の報告・連絡の体制を整えています。</li>
                  <li>人的な措置：個人情報を扱う者に、取り扱いの注意点を周知しています。</li>
                  <li>物理的な措置：個人情報を扱う端末・書類を関係者以外が見られない場所で扱い、持ち出しの際は盗難・紛失を防ぐ措置をとっています。</li>
                  <li>技術的な措置：データベース・管理画面へのアクセスを担当者に限り、認証で保護しています。通信は暗号化（SSL）しています。動画・写真はご本人だけが開けるページでお渡ししています。</li>
                  <li>外的環境の把握：外国（アメリカ合衆国）の事業者に情報をお預けする場合は、その国の個人情報保護の制度を把握したうえで措置を講じています（第7項）。</li>
                </ul>
              </section>

              <section>
                <h2 className={h2}>11. 開示などのご請求</h2>
                <p>
                  ご本人またはその代理人から、保有個人データの利用目的の通知、開示、訂正・追加・削除、利用の停止・消去、第三者への提供の停止、第三者提供の記録の開示のご請求があった場合は、ご本人であることを確認したうえで、法令に従い遅滞なく対応します。ご請求は第12項の窓口までご連絡ください。共同利用している情報については、どちらの窓口にご連絡いただいても対応します。開示は、ご希望に応じて電子データ（メールへの添付）または書面でお渡しします。手数料はいただきません。
                </p>
              </section>

              <section>
                <h2 className={h2}>12. お問い合わせ・苦情の窓口</h2>
                <div className="bg-[#F7F5F0] rounded-lg p-4 mt-3">
                  <p className="font-medium">ホテル・カフェについて：DogHub箱根仙石原</p>
                  <p className="text-sm text-[#8F7B65] mt-1">〒250-0631 神奈川県足柄下郡箱根町仙石原928-15</p>
                  <p className="text-sm text-[#8F7B65]">TEL <a href="tel:0460800290" data-phone-location="privacy" className="text-[#B87942]">0460-80-0290</a></p>
                  <p className="text-sm text-[#8F7B65]">E-mail <a href="mailto:info@dog-hub.shop" className="text-[#B87942]">info@dog-hub.shop</a></p>
                </div>
                <div className="bg-[#F7F5F0] rounded-lg p-4 mt-3">
                  <p className="font-medium">オンラインショップ・共同利用について：Motonari株式会社（代表取締役 成澤 元子）</p>
                  <p className="text-sm text-[#8F7B65] mt-1">〒250-0631 神奈川県足柄下郡箱根町仙石原928-15</p>
                  <p className="text-sm text-[#8F7B65]">TEL <a href="tel:08050310488" className="text-[#B87942]">080-5031-0488</a></p>
                  <p className="text-sm text-[#8F7B65]">E-mail <a href="mailto:info@dog-hub.shop" className="text-[#B87942]">info@dog-hub.shop</a></p>
                </div>
              </section>

              <section>
                <h2 className={h2}>13. このポリシーの変更</h2>
                <p>
                  法令の改正や取り扱いの変更に合わせて、このポリシーを変更することがあります。変更する場合は、このページでお知らせします。共同利用する項目・利用目的などを変える場合は、変更の前にこのページでお知らせします。
                </p>
              </section>

              <p className="text-sm text-[#888] mt-8">
                制定日：2026年4月7日
                <br />
                改定日：2026年11月19日（個人情報の共同利用を追記）
                <br />
                改定日：2026年11月28日（動画・写真のお渡しを追記）
                <br />
                改定日：2026年◯月◯日（オンラインショップの取り扱いを統合）
              </p>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
