import { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Reservation } from "@/components/reservation";
import { QuickNav } from "@/components/quick-nav";
import { BreadcrumbJsonLd } from "@/components/breadcrumb-jsonld";
import { getArticles, getArticle } from "@/lib/cms";
import { ArticleFloatingBar } from "@/components/article-floating-bar";
import { ArticleViewTracker } from "@/components/article-view-tracker";
import { InstagramFollowFull } from "@/components/instagram-follow";
import Image from "next/image";

// 記事スラッグ別CTA設定
const ARTICLE_CTA: Record<string, { subtext: string; href: string; btnLabel: string }> = {
  "hakone-dog-map-zenzan": {
    subtext: "愛犬と一緒に歩く日は施設マップで、美術館や温泉の日はDogHubで。紅葉の11月と年始の箱根駅伝（1/2・3）はご予約が早く埋まります。宿泊1泊¥7,700、日帰りは半日¥3,300。",
    href: "/booking",
    btnLabel: "お預かり・宿泊を予約する",
  },
  "hakone-autumn-dog-guide": {
    subtext: "ケージが苦手な子、ゴルフでコースに出る日に。完全個室で過ごしながら、スタッフがドッグランに出します。半日¥3,300、1日（8時間）¥5,500。1日は早朝7時から。",
    href: "/sightseeing",
    btnLabel: "観光の間のお預かりを見る",
  },
  "hakone-dog-sick-during-trip": {
    subtext: "24時間スタッフ常駐・完全個室。車で4分のアニマルクリニック仙石原と提携しています（受診はクリニックの診療時間内）。宿泊1泊¥7,700、日帰りは半日¥3,300。",
    href: "/stay",
    btnLabel: "宿泊プラン・料金を見る",
  },
  "hakone-summer-dog-guide": {
    subtext: "ユネッサンや美術館など犬NGスポットの間に。完全個室と屋根付きドッグランで、暑い車内に待たせずに済みます。半日¥3,300、1日¥5,500。",
    href: "/sightseeing",
    btnLabel: "観光の間のお預かりを見る",
  },
  "hakone-dog-heatstroke-guide": {
    subtext: "空調のきいた完全個室と屋根付きドッグランで、夏の暑さから愛犬を守ります。暑い時間帯やNGスポットの間だけでも。半日¥3,300、1日¥5,500。",
    href: "/service",
    btnLabel: "夏のお預かりプラン・料金を見る",
  },
  "hakone-retona-dog-guide": {
    subtext: "早朝7時からお預かり。大箱根CCまで約5分、リトナ箱根さんからDogHubまで約10分です。1日¥5,500。",
    href: "/golf",
    btnLabel: "ゴルフ×お預かりプランを見る",
  },
  "hakone-golf-pet-guide": {
    subtext: "早朝7時からお預かり。大箱根CCへのアクセスも便利な仙石原にあります。",
    href: "/golf",
    btnLabel: "ゴルフ×お預かりプランを見る",
  },
  "hakone-yunessun-pet-guide": {
    subtext: "DogHubは1日8時間プランあり。ユネッサンまで車で約15分の立地です。",
    href: "/yunessun",
    btnLabel: "日帰りお預かりプランを見る",
  },
  "hakone-museum-dog-guide": {
    subtext: "ポーラ美術館まで車4分。2時間¥2,200のスポット利用（お電話でのご予約）でもお預けできます。",
    href: "/museum",
    btnLabel: "美術館×お預かりのモデルコースを見る",
  },
  "hakone-dog-friendly-hotels": {
    subtext: "お好きな宿に泊まって、愛犬は近くのDogHubに1泊お預けする「宿泊分離型」という過ごし方。完全個室・24時間スタッフ常駐で、1泊¥7,700。チェックインは14:00〜17:00、お引き取りは翌9:00〜11:00です。",
    href: "/stay",
    btnLabel: "宿泊お預かりのプラン・料金を見る",
  },
  "hakone-dog-trip-guide": {
    subtext: "温泉・美術館・ユネッサンなど、ペット不可スポットも安心。観光中の暑い時間だけでも、涼しい個室でお預かりします。半日¥3,300、1日¥5,500。",
    href: "/sightseeing",
    btnLabel: "観光の間のお預かりを見る",
  },
  "spring-walk-guide": {
    subtext: "仙石原すすき草原から徒歩圏内。愛犬同伴OKのカフェでおむすび＆スープはいかがですか？（土日祝のご提供）",
    href: "/cafe",
    btnLabel: "カフェメニュー・アクセスを見る",
  },
  "hakone-dog-hotel-guide": {
    subtext: "24時間スタッフ常駐・完全個室・ドッグラン併設。宿泊¥7,700、半日預かり¥3,300。",
    href: "/stay",
    btnLabel: "宿泊・預かりプランを見る",
  },
  "hakone-dog-overnight-stay-guide": {
    subtext: "木の壁で仕切った完全個室で1泊¥7,700。夜は宿直スタッフが建物に泊まり、ライブカメラで見守ります。お預かり中は毎日、スタッフがドッグランにもお出しします。",
    href: "/stay",
    btnLabel: "宿泊プラン・料金を見る",
  },
  "hakone-pet-not-allowed-stay-guide": {
    subtext: "ペットを受けていない宿にお泊まりの日も、旅の予定を変えずに済みます。完全個室・24時間スタッフ常駐で1泊¥7,700。チェックインは14:00〜17:00、お引き取りは翌9:00〜11:00です。",
    href: "/stay",
    btnLabel: "宿泊お預かりのプラン・料金を見る",
  },
  "hakone-dog-lunch-guide": {
    subtext: "土日祝は室内で犬と一緒に食事OK（おむすび＆スープ）。予約不要・頭数制限なし。ご利用のお客様は食後にドッグランも。",
    href: "/cafe",
    btnLabel: "カフェメニューを見る",
  },
  "hakone-dog-rainy-day": {
    subtext: "お預かり中は天候を気にせず愛犬を遊ばせられます。カフェで室内ランチもOK（土日祝）。",
    href: "/dogrun",
    btnLabel: "ドッグラン詳細を見る",
  },
  "hakone-pet-hotel-area-guide": {
    subtext: "強羅から車10分、芦ノ湖・桃源台から車10分（元箱根方面は約20分）。箱根のどこからでもアクセスしやすい立地です。",
    href: "/service",
    btnLabel: "料金・サービスを見る",
  },
  "hakone-ashinoko-dog-guide": {
    subtext: "桃源台から車10分、元箱根から車20分。半日預かり¥3,300。",
    href: "/4h",
    btnLabel: "半日お預かりプランを見る",
  },
  "hakone-dog-cafe-guide": {
    subtext: "DogHubのOMUSUBI & SOUP CAFE。予約不要・頭数制限なし。店内のご飲食とドッグランは土日祝のみ。",
    href: "/cafe",
    btnLabel: "カフェの詳細を見る",
  },
  "hakone-owakudani-dog-guide": {
    subtext: "大涌谷から車約20分。硫黄ガスの心配なく、愛犬を安心してお預けください。紅葉期と夏の週末は駐車場も混み合います。観光の間、個室でお預かりします。半日¥3,300。",
    href: "/4h",
    btnLabel: "半日お預かりプランを見る",
  },
  "hakone-dog-spot-sengokuhara": {
    subtext: "ペットホテル・カフェ・ドッグランが仙石原の中心にあります。",
    href: "/sightseeing",
    btnLabel: "観光の間のお預かりを見る",
  },
  "hakone-dog-hotel-cost-comparison": {
    subtext: "24時間スタッフ常駐・個室・ドッグラン併設。飼い主さんは憧れの旅館を満喫できます。",
    href: "/stay",
    btnLabel: "宿泊プランを見る",
  },
  "hakone-chokoku-no-mori-dog-guide": {
    subtext: "美術館まで車13分。半日¥3,300で、ピカソ館までゆっくり鑑賞できます。",
    href: "/museum",
    btnLabel: "美術館×お預かりプランを見る",
  },
  "hakone-pola-museum-dog-guide": {
    subtext: "DogHubから車たった4分。半日¥3,300で名画をゆっくり楽しめます。",
    href: "/museum",
    btnLabel: "美術館×お預かりプランを見る",
  },
  "hakone-glass-forest-museum-dog-guide": {
    subtext: "ガラスの森美術館までDogHubから車3分。半日¥3,300で館内もじっくり鑑賞できます。",
    href: "/museum",
    btnLabel: "美術館×お預かりプランを見る",
  },
  "hakone-dog-day-hot-spring-guide": {
    subtext: "仙石原・強羅・湯本の温泉施設へ好アクセス。半日¥3,300で温泉＋ランチにちょうどいい時間配分。",
    href: "/onsen",
    btnLabel: "温泉×お預かりプランを見る",
  },
  "hakone-jinja-dog-guide": {
    subtext: "箱根神社は犬OKでも、美術館や温泉は犬NG。参拝後の観光中だけお預かりできます。半日¥3,300。",
    href: "/4h",
    btnLabel: "半日お預かりプランを見る",
  },
  "hakone-ropeway-pirate-ship-dog-guide": {
    subtext: "ロープウェイから海賊船への周遊中、ケージを持ち歩かずに身軽に。半日¥3,300でお預かりします。",
    href: "/4h",
    btnLabel: "半日お預かりプランを見る",
  },
  "hakone-en-dog-guide": {
    subtext: "箱根園まで車約20分。ふれあい動物園の間だけお預かりも。",
    href: "/4h",
    btnLabel: "半日お預かりプランを見る",
  },
  "hakone-gora-park-dog-guide": {
    subtext: "強羅から車10分。クラフト体験の間だけ預けて、庭園は犬と一緒に。",
    href: "/4h",
    btnLabel: "半日お預かりプランを見る",
  },
  "hakone-gw-spring-dog-guide": {
    subtext: "GW期間は混み合います。宿泊・半日プランともに早めのご予約がおすすめです。",
    href: "/sightseeing",
    btnLabel: "観光の間のお預かりを見る",
  },
  "hakone-dog-day-trip": {
    subtext: "半日¥3,300。仙石原を拠点に美術館も温泉も効率よく。",
    href: "/sightseeing",
    btnLabel: "日帰りのお預かりを見る",
  },
  "pet-hotel-first-time-tips": {
    subtext: "完全個室で安心。まずは1時間¥1,100のスポット利用から始められます。",
    href: "/service",
    btnLabel: "スポット利用・料金を見る",
  },
  "hakone-sengokuhara-prince-dog-guide": {
    subtext: "ホテルまで車で約5分。宿泊プラン¥7,700。翌日のお迎えを遅らせる場合は1時間¥1,100（ワンちゃん1頭あたり）です。",
    href: "/booking?plan=stay&dest=sengokuhara-prince",
    btnLabel: "宿泊のお預かりを予約する",
  },
  "hakone-miyanoshita-xiv-dog-guide": {
    subtext: "宿まで車で約13分。宿泊プラン¥7,700。翌日のお迎えを遅らせる場合は1時間¥1,100（ワンちゃん1頭あたり）です。",
    href: "/booking?plan=stay&dest=exiv-hakone",
    btnLabel: "宿泊のお預かりを予約する",
  },
  "hakone-daihakone-cc-dog-guide": {
    subtext: "ゴルフ場まで車で約5分。早朝7時からお預かり対応。8時間プラン¥5,500。",
    href: "/8h",
    btnLabel: "1日お預かりプランを見る",
  },
  // THE SCENE hakone yumoto（2026-11-25 掲載許可）。愛犬と泊まれる宿＝犬が入れない場所へ出かける間の半日・1日。
  // 予約ボタンは行き先だけ埋める（?dest=）。専用ページ /partner/the-scene-hakone-yumoto へはサイト内からリンクしない。
  "hakone-the-scene-yumoto-dog-guide": {
    subtext: "ホテルから車で約30分。犬が入れない美術館などへ出かける間に。半日お預かり（4時間）¥3,300、1日お預かり（8時間）¥5,500（いずれも1頭あたり）。",
    href: "/booking?plan=4h&dest=the-scene-hakone-yumoto",
    btnLabel: "半日お預かりを予約する",
  },
  // きたの風茶寮（12-01 了承）。犬と泊まれない宿＝宿泊のお預かり。予約ボタンは行き先だけ埋める。専用ページ /partner/kitanokaze-saryou へはサイト内からリンクしない。
  "hakone-kitanokaze-saryou-dog-guide": {
    subtext: "きたの風茶寮から車で約1分・歩いて5分ほど。宿泊のお預かりは1泊¥7,700（1頭あたり・税込）です。",
    href: "/booking?plan=stay&dest=kitanokaze-saryou",
    btnLabel: "宿泊のお預かりを予約する",
  },
  // 川涌の湯 マウントビュー箱根（12-11 瀧澤様より了承）。一部のお部屋だけ犬と泊まれる宿＝宿泊のお預かり。専用の予約ページは作っていない
  "hakone-mountview-dog-guide": {
    subtext: "マウントビュー箱根から車で約1分。宿泊のお預かりは1泊¥7,700（1頭あたり・税込）です。",
    href: "/booking?plan=stay",
    btnLabel: "宿泊のお預かりを予約する",
  },
  // 箱根リトリート före & villa 1/f（12-02 了承）。一部のお部屋だけ犬と泊まれる宿＝宿泊のお預かり。専用ページ /partner/hakone-retreat へはサイト内からリンクしない。
  "hakone-retreat-dog-guide": {
    subtext: "箱根リトリートから車で約4分。宿泊のお預かりは1泊¥7,700（1頭あたり・税込）です。",
    href: "/booking?plan=stay&dest=hakone-retreat",
    btnLabel: "宿泊のお預かりを予約する",
  },
  // 箱根・芦ノ湖 はなをり／箱根・強羅 佳ら久（12-03 了承・オリックス 谷本様）。犬と泊まれない宿＝宿泊のお預かり。
  // 専用の予約ページは作らない（11-30 面談）＝partners.ts に入れない・dest も付けない（予約フォームの宿泊先は選択肢から選んでいただく）。
  "hakone-hanaori-dog-guide": {
    subtext: "はなをりから車で約10分。宿泊のお預かりは1泊¥7,700（1頭あたり・税込）です。",
    href: "/booking?plan=stay",
    btnLabel: "宿泊のお預かりを予約する",
  },
  "hakone-gora-karaku-dog-guide": {
    subtext: "佳ら久から車で約12分。宿泊のお預かりは1泊¥7,700（1頭あたり・税込）です。",
    href: "/booking?plan=stay",
    btnLabel: "宿泊のお預かりを予約する",
  },
  // 金乃竹 仙石原（12-08 広報 渡邉様より了承）。専用の予約ページは作っていない
  "hakone-kinnotake-sengokuhara-dog-guide": {
    subtext: "金乃竹 仙石原から車で約2分。宿泊のお預かりは1泊¥7,700（1頭あたり・税込）です。",
    href: "/booking?plan=stay",
    btnLabel: "宿泊のお預かりを予約する",
  },
  // ザ・プリンス 箱根芦ノ湖（12-08 公開・楊様の校正反映済み）
  "hakone-the-prince-ashinoko-dog-guide": {
    subtext: "ホテルから車で約20分。宿泊のお預かりは1泊¥7,700（1頭あたり・税込）です。",
    href: "/booking?plan=stay&dest=the-prince-hakone",
    btnLabel: "宿泊のお預かりを予約する",
  },
  // プリンス4施設（12-04 公開）。予約ボタンは行き先だけ埋める（?dest=）。専用ページ /partner/<slug> は施設から来る方の予約用＝サイト内からリンクしない（12-13 CEO・記事と専用ページは役割が別）
  "hakone-ryuguden-dog-guide": {
    subtext: "龍宮殿から車で約20分。半日のお預かりは¥3,300、宿泊のお預かりは1泊¥7,700（1頭あたり・税込）です。",
    href: "/booking?dest=ryuguden",
    btnLabel: "お預かりを予約する",
  },
  "hakone-hakoneen-golf-dog-guide": {
    subtext: "ゴルフ場まで車で約17分。1日のお預かり（8時間）は¥5,500（1頭あたり・税込）、朝7時からお預けいただけます。",
    href: "/booking?plan=8h&dest=hakoneen-golf",
    btnLabel: "1日お預かりを予約する",
  },
  "hakone-yunohana-prince-dog-guide": {
    subtext: "箱根湯の花プリンスホテルから車で約26分。宿泊お預かり1泊¥7,700（1頭あたり・税込）。お迎えを遅らせる場合は1時間¥1,100（1頭あたり）です。",
    href: "/booking?plan=stay&dest=yunohana-prince",
    btnLabel: "宿泊のお預かりを予約する",
  },
  "hakone-yunohana-golf-dog-guide": {
    subtext: "箱根湯の花ゴルフ場から車で約26分。1日お預かり（8時間）¥5,500（1頭あたり・税込）。8時間を超える場合は1時間¥1,100（1頭あたり）で延長できます。",
    href: "/booking?plan=8h&dest=yunohana-golf",
    btnLabel: "1日お預かりを予約する",
  },
  "hakone-regina-resort-dog-guide": {
    subtext: "宿まで車で約2分。チェックイン前・アウト後・観光中の愛犬お預けに。半日¥3,300。",
    href: "/4h",
    btnLabel: "半日プランを見る",
  },
  "hakone-gw-traffic-route-guide": {
    subtext: "乙女峠を越えて仙石原に着いたら、犬NGの施設もあります。到着後の観光の間、個室で愛犬をお預かりします。半日¥3,300、1日¥5,500。",
    href: "/sightseeing",
    btnLabel: "観光の間のお預かりを見る",
  },
};

// 記事トップの写真（CMS F列）が宿の公式サイトなどからお借りしたものなら、出典を写真の右下に出す
const HERO_CREDITS: Record<string, string> = {
  "hakone-kitanokaze-saryou-dog-guide": "写真：きたの風茶寮",
  "hakone-kinnotake-sengokuhara-dog-guide": "写真：金乃竹 仙石原",
  "hakone-mountview-dog-guide": "写真：川涌（かわら）の湯 マウントビュー箱根",
  "hakone-retreat-dog-guide": "写真：箱根リトリート före & villa 1/f",
  "hakone-hanaori-dog-guide": "写真：箱根・芦ノ湖 はなをり",
  "hakone-gora-karaku-dog-guide": "写真：箱根・強羅 佳ら久",
  "hakone-ryuguden-dog-guide": "写真提供：絶景日帰り温泉 龍宮殿本館",
  "hakone-hakoneen-golf-dog-guide": "写真：箱根園ゴルフ場",
  "hakone-en-dog-guide": "写真提供：箱根園",
  "hakone-the-prince-ashinoko-dog-guide": "写真：ザ・プリンス 箱根芦ノ湖",
  "hakone-yunohana-prince-dog-guide": "写真提供：箱根湯の花プリンスホテル",
  "hakone-yunohana-golf-dog-guide": "写真：箱根湯の花ゴルフ場",
  "hakone-the-scene-yumoto-dog-guide": "写真：THE SCENE hakone yumoto",
};

// 記事別シーンページブリッジ（記事本文内に表示する具体的な導線）
const ARTICLE_SCENE_BRIDGES: Record<string, { label: string; href: string; description: string }[]> = {
  "hakone-autumn-dog-guide": [
    { label: "半日お預かり", href: "/4h", description: "¥3,300 美術館1館や乗り物の往復に" },
    { label: "1日お預かり", href: "/8h", description: "¥5,500 ゴルフ1ラウンド・1日観光に。早朝7時〜" },
    { label: "ゴルフに行くなら", href: "/golf", description: "大箱根CCまで車で約5分" },
    { label: "美術館に行くなら", href: "/museum", description: "ポーラ美術館まで車で4分" },
  ],
  "hakone-dog-sick-during-trip": [
    { label: "宿泊プランを見る", href: "/stay", description: "1泊¥7,700 24時間スタッフ常駐・完全個室" },
    { label: "ペット可の宿に泊まるなら", href: "/pethotel", description: "チェックイン前・アウト後のお預かり" },
    { label: "はじめての方へ", href: "/news/pet-hotel-first-time-tips", description: "預ける前の不安と、選ぶときの5つの視点" },
    { label: "よくある質問", href: "/faq", description: "持ち物・ワクチン・体調面のご質問" },
  ],
  "hakone-summer-dog-guide": [
    { label: "ユネッサンに行くなら", href: "/yunessun", description: "1日お預かりで真夏の温泉プールを満喫" },
    { label: "日帰り温泉に行くなら", href: "/onsen", description: "犬NGの温泉の間だけお預かり" },
    { label: "半日お預かり", href: "/4h", description: "¥3,300 美術館1館＋ランチに" },
    { label: "1日お預かり", href: "/8h", description: "¥5,500 ユネッサンや1日観光に" },
  ],
  "hakone-dog-heatstroke-guide": [
    { label: "半日お預かり", href: "/4h", description: "¥3,300 暑い時間帯だけ涼しい個室で" },
    { label: "1日お預かり", href: "/8h", description: "¥5,500 1日通して空調の効いた室内で" },
    { label: "日帰り温泉に行くなら", href: "/onsen", description: "犬NGの温泉の間、涼しくお預かり" },
    { label: "ユネッサンに行くなら", href: "/yunessun", description: "屋内で涼しい1日を満喫" },
  ],
  "hakone-retona-dog-guide": [
    { label: "1日お預かりプランを見る", href: "/8h", description: "¥5,500 ゴルフ1ラウンドに。早朝7時〜" },
    { label: "半日プランを見る", href: "/4h", description: "¥3,300 チェックイン前後・ハーフに" },
    { label: "宿泊プランを見る", href: "/stay", description: "前泊・連泊に便利。1泊¥7,700" },
    { label: "犬と泊まれる宿をお探しの方へ", href: "/news/hakone-dog-friendly-hotels", description: "箱根の宿選びの選択肢と、分離型という過ごし方をまとめました" },
  ],
  "hakone-dog-trip-guide": [
    { label: "ユネッサンに行くなら", href: "/yunessun", description: "1日お預かりでユネッサンをたっぷり満喫" },
    { label: "ゴルフに行くなら", href: "/golf", description: "早朝7時からお預かり。大箱根CC提携" },
    { label: "美術館に行くなら", href: "/museum", description: "ポーラ美術館まで車4分" },
    { label: "温泉に行くなら", href: "/onsen", description: "仙石原周辺の温泉13施設" },
    { label: "ペット可の宿に泊まるなら", href: "/pethotel", description: "チェックイン前・アウト後のお預かり" },
    { label: "スポット別の犬OK・NG一覧", href: "/spots", description: "箱根の観光スポットごとに、犬と入れるかをまとめています" },
  ],
  "hakone-museum-dog-guide": [
    { label: "美術館×お預かりプラン", href: "/museum", description: "半日で美術館1館＋ランチ" },
    { label: "温泉も楽しみたいなら", href: "/onsen", description: "美術館のあとに温泉も" },
    { label: "半日プランの料金", href: "/4h", description: "¥3,300で美術館1〜2館分の時間" },
  ],
  "hakone-dog-rainy-day": [
    { label: "温泉で過ごすなら", href: "/onsen", description: "雨の日の温泉は格別" },
    { label: "ユネッサンで1日遊ぶなら", href: "/yunessun", description: "屋内温泉プールで天候を気にせず" },
    { label: "美術館巡りなら", href: "/museum", description: "雨の日こそ美術館日和" },
  ],
  "hakone-dog-overnight-stay-guide": [
    { label: "宿泊プランを見る", href: "/stay", description: "1泊¥7,700 14時IN・翌朝11時までお預かり" },
    { label: "ペット可の宿に泊まるなら", href: "/pethotel", description: "チェックイン前・チェックアウト後のお預かり" },
    { label: "はじめて預ける方へ", href: "/news/pet-hotel-first-time-tips", description: "預ける前の不安と、選ぶときの5つの視点" },
    { label: "よくある質問", href: "/faq", description: "持ち物・ワクチン・体調面のご質問" },
    { label: "箱根の宿に泊まる日の、愛犬の預け方", href: "/hotels", description: "犬と泊まれない宿・一部のお部屋だけ泊まれる宿・泊まれる宿、それぞれの預け方" },
  ],
  "hakone-pet-not-allowed-stay-guide": [
    { label: "宿泊プランを見る", href: "/stay", description: "1泊¥7,700 24時間スタッフ常駐・完全個室" },
    { label: "旅館にお泊まりなら", href: "/ryokan", description: "ペット不可の旅館に泊まりたい時の選択肢" },
    { label: "犬と泊まれる宿をお探しなら", href: "/news/hakone-dog-friendly-hotels", description: "箱根の宿選びと、分離型という過ごし方" },
    { label: "よくある質問", href: "/faq", description: "持ち物・ワクチン・体調面のご質問" },
    { label: "箱根の宿に泊まる日の、愛犬の預け方", href: "/hotels", description: "犬と泊まれない宿・一部のお部屋だけ泊まれる宿・泊まれる宿、それぞれの預け方" },
  ],
  "hakone-dog-friendly-hotels": [
    // 先頭（＝記事の中ほどの案内にも出る）は /pethotel の3択のまま（06-17 決定：記事→/pethotel の3択→/stay）。
    { label: "ペット可ホテル×日中預かり", href: "/pethotel", description: "チェックイン前・チェックアウト後の観光に" },
    // 12-13 正本 #21：「箱根 犬と泊まれる宿」は /hotels で受ける＝記事から /hotels へリンクを足す（足すだけ）
    { label: "箱根の宿に泊まる日の、愛犬の預け方", href: "/hotels", description: "犬と泊まれない宿・一部のお部屋だけ泊まれる宿・泊まれる宿、それぞれの預け方" },
    { label: "高級旅館×お預かり", href: "/ryokan", description: "ペット不可の旅館に泊まりたい時の選択肢" },
    { label: "日帰り温泉に行くなら", href: "/onsen", description: "仙石原・強羅・湯本の温泉施設へ" },
    { label: "宿泊プランを見る", href: "/stay", description: "1泊¥7,700 24時間スタッフ常駐" },
  ],
  "hakone-ashinoko-dog-guide": [
    { label: "芦ノ湖観光中のお預かり", href: "/4h", description: "桃源台から車10分。半日¥3,300" },
    { label: "芦ノ湖エリアの温泉", href: "/onsen", description: "龍宮殿本館まで車約20分" },
    { label: "美術館にも寄るなら", href: "/museum", description: "犬NGの館内は半日¥3,300でお預かり" },
    { label: "カフェでランチ", href: "/cafe", description: "お迎え前後におむすび＆スープ（土日祝）" },
  ],
  "hakone-owakudani-dog-guide": [
    { label: "大涌谷観光中のお預かり", href: "/4h", description: "半日プラン¥3,300" },
    { label: "観光の後に温泉へ", href: "/onsen", description: "仙石原・小涌谷の温泉施設" },
    { label: "ロープウェイ＋芦ノ湖も行くなら", href: "/8h", description: "1日プラン¥5,500で大涌谷→芦ノ湖コース" },
    { label: "帰りに仙石原の美術館へ", href: "/museum", description: "ポーラ・ガラスの森の館内は犬NG。半日¥3,300でお預かり" },
  ],
  "hakone-dog-lunch-guide": [
    { label: "店内NGのお店で食べる日は", href: "/4h", description: "ランチと観光のあいだだけお預かり。半日¥3,300" },
    { label: "カフェのメニューを見る", href: "/cafe", description: "土日祝は愛犬と店内OK。おむすび＆スープ" },
    { label: "午前は美術館、ランチは愛犬と", href: "/museum", description: "ポーラ・ガラスの森は当店から車3〜4分。半日¥3,300" },
  ],
  "hakone-dog-cafe-guide": [
    { label: "カフェの詳細", href: "/cafe", description: "メニュー・営業時間・アクセス" },
  ],
  "hakone-dog-spot-sengokuhara": [
    { label: "美術館×お預かり", href: "/museum", description: "ポーラ美術館まで車4分" },
    { label: "カフェでランチ", href: "/cafe", description: "室内犬連れOK（ランチは土日祝）" },
  ],
  "hakone-dog-hotel-guide": [
    { label: "宿泊プラン", href: "/stay", description: "1泊¥7,700" },
    { label: "半日プラン", href: "/4h", description: "¥3,300" },
  ],
  "hakone-dog-hotel-cost-comparison": [
    { label: "宿泊プラン詳細", href: "/stay", description: "1泊¥7,700 個室・24時間常駐" },
    { label: "高級旅館×お預かり", href: "/ryokan", description: "憧れの旅館も犬連れで" },
    { label: "箱根の宿に泊まる日の、愛犬の預け方", href: "/hotels", description: "犬と泊まれない宿・一部のお部屋だけ泊まれる宿・泊まれる宿、それぞれの預け方" },
  ],
  "hakone-chokoku-no-mori-dog-guide": [
    { label: "美術館×お預かりプラン", href: "/museum", description: "半日で彫刻の森＋ランチ" },
    { label: "美術館の後に温泉へ", href: "/onsen", description: "小涌谷の森の湯にもアクセス良好" },
    { label: "ポーラ美術館も行くなら", href: "/4h", description: "半日¥3,300で美術館1〜2館" },
    { label: "お迎え後にカフェ", href: "/cafe", description: "おむすび＆スープで一休み（土日祝）" },
  ],
  "hakone-pola-museum-dog-guide": [
    { label: "美術館×お預かりプラン", href: "/museum", description: "ポーラ美術館まで車4分" },
    { label: "美術館の後に温泉へ", href: "/onsen", description: "仙石原周辺の温泉施設" },
    { label: "彫刻の森もセットで", href: "/museum", description: "半日¥3,300で1〜2館・ゆっくりなら1日" },
    { label: "お迎え後にカフェ", href: "/cafe", description: "おむすび＆スープで一休み（土日祝）" },
  ],
  "hakone-glass-forest-museum-dog-guide": [
    { label: "美術館×お預かりプラン", href: "/museum", description: "ガラスの森美術館まで車3分" },
    { label: "温泉もセットで", href: "/onsen", description: "仙石原の日帰り温泉も近隣に" },
    { label: "ポーラ美術館もセットで", href: "/4h", description: "半日¥3,300で美術館1〜2館" },
    { label: "お迎え後にカフェ", href: "/cafe", description: "おむすび＆スープで一休み（土日祝）" },
  ],
  "hakone-jinja-dog-guide": [
    { label: "美術館にも行くなら", href: "/museum", description: "犬NG。参拝後にDogHubに預けて美術館へ" },
    { label: "温泉にも入りたいなら", href: "/onsen", description: "犬NG。参拝後に温泉。犬はDogHubへ" },
    { label: "ユネッサンにも行くなら", href: "/yunessun", description: "犬NG。DogHubに預けて温泉プール満喫" },
  ],
  "hakone-ropeway-pirate-ship-dog-guide": [
    { label: "大涌谷観光中のお預かり", href: "/4h", description: "半日プラン¥3,300" },
    { label: "温泉も行くなら", href: "/onsen", description: "仙石原周辺の温泉13施設" },
    { label: "カフェで休憩", href: "/cafe", description: "お迎え前後に" },
  ],
  "hakone-en-dog-guide": [
    { label: "芦ノ湖観光中のお預かり", href: "/4h", description: "半日¥3,300" },
    { label: "美術館にも寄るなら", href: "/museum", description: "犬NGの館内は半日¥3,300でお預かり" },
    { label: "カフェで休憩", href: "/cafe", description: "仙石原でおむすび＆スープ（土日祝）" },
  ],
  "hakone-gora-park-dog-guide": [
    { label: "クラフト体験中のお預かり", href: "/4h", description: "半日プラン¥3,300" },
    { label: "温泉も行くなら", href: "/onsen", description: "強羅エリアの温泉" },
    { label: "カフェでランチ", href: "/cafe", description: "DogHubのおむすび＆スープ（土日祝）" },
  ],
  "hakone-gw-spring-dog-guide": [
    { label: "ユネッサンに行くなら", href: "/yunessun", description: "1日お預かりで温泉プール満喫" },
    { label: "美術館に行くなら", href: "/museum", description: "ポーラ美術館まで車4分" },
    { label: "宿泊プラン", href: "/stay", description: "1泊¥7,700" },
  ],
  "hakone-dog-day-trip": [
    { label: "日帰り温泉プラン", href: "/onsen", description: "半日お預かりで温泉＋ランチ" },
    { label: "半日お預かり", href: "/4h", description: "¥3,300 美術館1館＋温泉に" },
    { label: "1日お預かり", href: "/8h", description: "¥5,500 芦ノ湖方面まで" },
    { label: "カフェで休憩", href: "/cafe", description: "おむすび＆スープ（土日祝）" },
  ],
  "hakone-dog-day-hot-spring-guide": [
    { label: "温泉×お預かりプラン", href: "/onsen", description: "仙石原・強羅・湯本の温泉施設へ" },
    { label: "半日お預かり", href: "/4h", description: "¥3,300 温泉＋ランチにちょうどいい" },
    { label: "ユネッサンに行くなら", href: "/yunessun", description: "1日お預かりで温泉プール満喫" },
    { label: "お迎え後にカフェ", href: "/cafe", description: "おむすび＆スープで一休み（土日祝）" },
  ],
  "spring-walk-guide": [
    { label: "カフェで休憩", href: "/cafe", description: "お散歩後におむすび＆スープ（土日祝）" },
    { label: "お散歩のあと美術館へ", href: "/4h", description: "その間だけお預かり。半日¥3,300" },
    { label: "ドッグランで遊ぶ", href: "/dogrun", description: "土日祝にカフェをご利用の方" },
  ],
  "pet-hotel-first-time-tips": [
    { label: "ご利用ガイド", href: "/guide", description: "初めての方向けのご案内" },
    { label: "料金プラン", href: "/service", description: "スポット1時間¥1,100" },
  ],
  "hakone-sengokuhara-prince-dog-guide": [
    { label: "宿泊プランを見る", href: "/stay", description: "1泊¥7,700 完全個室・24時間常駐" },
    { label: "犬と泊まれる宿をお探しの方へ", href: "/news/hakone-dog-friendly-hotels", description: "箱根の宿選びの選択肢と、分離型という過ごし方をまとめました" },
  ],
  "hakone-miyanoshita-xiv-dog-guide": [
    { label: "宿泊プランを見る", href: "/stay", description: "1泊¥7,700 完全個室・24時間常駐" },
    { label: "犬と泊まれる宿をお探しの方へ", href: "/news/hakone-dog-friendly-hotels", description: "箱根の宿選びの選択肢と、分離型という過ごし方をまとめました" },
  ],
  "hakone-daihakone-cc-dog-guide": [
    { label: "8時間プランを見る", href: "/8h", description: "¥5,500 早朝7時〜のお預かり対応" },
    { label: "4時間プランを見る", href: "/4h", description: "¥3,300 短時間ラウンドに" },
    { label: "宿泊プランを見る", href: "/stay", description: "1泊¥7,700 前泊に便利" },
    { label: "犬と泊まれる宿をお探しの方へ", href: "/news/hakone-dog-friendly-hotels", description: "箱根の宿選びの選択肢と、分離型という過ごし方をまとめました" },
  ],
  "hakone-the-scene-yumoto-dog-guide": [
    { label: "半日お預かり", href: "/4h", description: "¥3,300 美術館1館＋ランチに" },
    { label: "1日お預かり", href: "/8h", description: "¥5,500 一日かけて観光する日に" },
    { label: "美術館に行くなら", href: "/museum", description: "ポーラ美術館まで車4分" },
  ],
  "hakone-regina-resort-dog-guide": [
    { label: "4時間プランを見る", href: "/4h", description: "¥3,300 チェックイン前後の観光に" },
    { label: "8時間プランを見る", href: "/8h", description: "¥5,500 ユネッサンや1日観光に" },
    { label: "スポットプラン", href: "/service", description: "1時間¥1,100 短時間のお預けに" },
    { label: "犬と泊まれる宿をお探しの方へ", href: "/news/hakone-dog-friendly-hotels", description: "箱根の宿選びの選択肢と、分離型という過ごし方をまとめました" },
  ],
  "hakone-gw-traffic-route-guide": [
    { label: "DogHubへのアクセス", href: "/access", description: "乙女峠から仙石原へ。駐車場情報もこちら" },
    { label: "仙石原の観光スポット", href: "/spots", description: "到着後の過ごし方の参考に" },
    { label: "美術館に行くなら預ける", href: "/museum", description: "ポーラ美術館まで車4分" },
    { label: "ユネッサンに行くなら預ける", href: "/yunessun", description: "1日お預かり¥5,500" },
  ],
};

// 宿泊ブリッジ（🎯3 市場創造テスト・2026-08-18）:
// 泊まりがけで箱根に来る読者が多い高PV記事に、日帰りCTAを置き換えず「夜だけ預ける」提案を併置する。
// 効果測定は GTM cta_click（cta_id=article_stay / cta_destination=/stay）。
// キル基準: 90日で /stay 行きクリック20件未満なら撤去（正本 marketing/reports/market_creation_scale_estimate_2026-08-18.md §8）
const STAY_BRIDGE_SLUGS = new Set([
  "hakone-dog-trip-guide",
  "hakone-en-dog-guide",
  "hakone-gw-traffic-route-guide",
  "hakone-ashinoko-dog-guide",
  "hakone-summer-dog-guide",
]);

const DEFAULT_CTA = {
  subtext: "ドッグランで自由に遊べる環境。宿泊・日帰りプランをご用意しています。",
  href: "/service",
  btnLabel: "料金・サービスを確認する",
};

// 「あわせて読みたい」の関連記事を明示的に上書き（親子クラスタ・テーマ近接の連結）。
// 未定義の記事は従来の表示カテゴリ順ソートにフォールバックする。
// 目的: 美術館まとめ（ハブ・表示カテゴリ=コラム）と個別3館（表示カテゴリ=箱根観光）は
// 表示カテゴリが異なり自動relatedで連結されず、個別3館がサイト内で孤立していた。
// ハブ↔個別3館をフルメッシュで結び、孤立解消＋同KWのカニバリ（ハブが個別の影で低順位表示）を整理する。
const ARTICLE_RELATED: Record<string, string[]> = {
  // 施設マップのお知らせ（2026-10-20・PR TIMES 配信と同日）: 紅葉・旅行ガイド・仙石原スポットへ橋渡し
  "hakone-dog-map-zenzan": [
    "hakone-autumn-dog-guide",
    "hakone-dog-trip-guide",
    "hakone-dog-spot-sengokuhara",
  ],
  // 秋クラスタ（2026-08-23 新設）
  // 新記事が内部リンクゼロにならないよう、記事本文が言及する乗り物・ゴルフ・夏の各記事から
  // 相互に張る。KPIは流入と日帰りお預かり・カフェ（宿泊の梃子としては起案しない）。
  "hakone-autumn-dog-guide": [
    "hakone-summer-dog-guide",
    "hakone-ropeway-pirate-ship-dog-guide",
    "hakone-golf-pet-guide",
  ],
  "hakone-ropeway-pirate-ship-dog-guide": [
    "hakone-autumn-dog-guide",
    "hakone-owakudani-dog-guide",
    "hakone-ashinoko-dog-guide",
  ],
  "hakone-owakudani-dog-guide": [
    "hakone-autumn-dog-guide",
    "hakone-ropeway-pirate-ship-dog-guide",
    "hakone-ashinoko-dog-guide",
  ],
  "hakone-golf-pet-guide": [
    "hakone-autumn-dog-guide",
    "hakone-daihakone-cc-dog-guide",
    "hakone-dog-hotel-guide",
  ],
  // 美術館クラスタ（ハブ↔個別3館・フルメッシュ）
  "hakone-museum-dog-guide": [
    "hakone-chokoku-no-mori-dog-guide",
    "hakone-pola-museum-dog-guide",
    "hakone-glass-forest-museum-dog-guide",
  ],
  "hakone-chokoku-no-mori-dog-guide": [
    "hakone-pola-museum-dog-guide",
    "hakone-glass-forest-museum-dog-guide",
    "hakone-museum-dog-guide",
  ],
  "hakone-pola-museum-dog-guide": [
    "hakone-chokoku-no-mori-dog-guide",
    "hakone-glass-forest-museum-dog-guide",
    "hakone-museum-dog-guide",
  ],
  "hakone-glass-forest-museum-dog-guide": [
    "hakone-chokoku-no-mori-dog-guide",
    "hakone-pola-museum-dog-guide",
    "hakone-museum-dog-guide",
  ],
  // 夏クラスタ（避暑↔熱中症の相互リンク＋夏に近接する記事）
  "hakone-summer-dog-guide": [
    "hakone-autumn-dog-guide",
    "hakone-dog-heatstroke-guide",
    "hakone-yunessun-pet-guide",
  ],
  "hakone-dog-heatstroke-guide": [
    "hakone-summer-dog-guide",
    "hakone-yunessun-pet-guide",
    "hakone-dog-day-hot-spring-guide",
  ],
  // 宿泊クラスタ（2026-08-18 新設）
  // 記事内CTAの行き先は /stay が36記事中5本しかなく、記事は日帰りしか提案していなかった
  // （記事内CTAクリック419件中 /stay 行きは13件＝3.1%）。宿泊テーマの新規2記事を追加し、
  // 既存の宿泊系3記事とフルメッシュで相互リンクして、新記事が内部リンクゼロにならないようにする。
  // 正本＝marketing/reports/market_creation_scale_estimate_2026-08-18.md
  "hakone-dog-overnight-stay-guide": [
    "hakone-pet-not-allowed-stay-guide",
    "hakone-dog-friendly-hotels",
    "hakone-dog-hotel-guide",
  ],
  "hakone-pet-not-allowed-stay-guide": [
    "hakone-dog-overnight-stay-guide",
    "hakone-dog-friendly-hotels",
    "hakone-dog-hotel-cost-comparison",
  ],
  "hakone-dog-friendly-hotels": [
    "hakone-dog-overnight-stay-guide",
    "hakone-pet-not-allowed-stay-guide",
    "hakone-dog-hotel-cost-comparison",
  ],
  "hakone-dog-hotel-cost-comparison": [
    "hakone-pet-not-allowed-stay-guide",
    "hakone-dog-overnight-stay-guide",
    "hakone-dog-friendly-hotels",
  ],
  "hakone-dog-hotel-guide": [
    "hakone-dog-overnight-stay-guide",
    "hakone-dog-friendly-hotels",
    "hakone-dog-hotel-cost-comparison",
  ],
  // 孤立記事のつなぎ（2026-12-13 正本 SITE_STRUCTURE §5-4・調査3 §4-3）：
  // 検索があるのに記事一覧からしか辿れなかった4本（雨の日・日帰り・具合が悪くなったら・GW春）を、近い観光記事から指定する。
  "hakone-dog-trip-guide": [
    "hakone-dog-day-trip",
    "hakone-dog-rainy-day",
    "hakone-dog-sick-during-trip",
  ],
  "hakone-dog-day-hot-spring-guide": [
    "hakone-dog-rainy-day",
    "hakone-dog-day-trip",
    "hakone-yunessun-pet-guide",
  ],
  "hakone-yunessun-pet-guide": [
    "hakone-dog-rainy-day",
    "hakone-dog-day-hot-spring-guide",
    "hakone-summer-dog-guide",
  ],
  "hakone-gw-traffic-route-guide": [
    "hakone-gw-spring-dog-guide",
    "hakone-dog-day-trip",
    "hakone-dog-trip-guide",
  ],
  // THE SCENE hakone yumoto（2026-11-25）: 犬と泊まれる宿の記事・美術館・旅行ガイドへ（他の宿の記事は並べない）
  "hakone-the-scene-yumoto-dog-guide": [
    "hakone-dog-friendly-hotels",
    "hakone-museum-dog-guide",
    "hakone-dog-trip-guide",
  ],
};

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  const articles = await getArticles();
  return articles.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const result = await getArticle(slug);
  if (!result) return { title: "記事が見つかりません | DogHub箱根仙石原" };

  const baseUrl = "https://dog-hub.shop";
  return {
    title: `${result.article.title} | DogHub箱根仙石原`,
    description: result.article.summary,
    openGraph: {
      title: `${result.article.title} | DogHub箱根仙石原`,
      description: result.article.summary,
      url: `${baseUrl}/news/${slug}`,
      type: "article",
      images: result.article.thumbnail.startsWith("http")
        ? [{ url: result.article.thumbnail }]
        : [{ url: `${baseUrl}${result.article.thumbnail}` }],
    },
    alternates: { canonical: `/news/${slug}` },
  };
}

export default async function NewsDetailPage({ params }: Props) {
  const { slug } = await params;
  const result = await getArticle(slug);
  if (!result) notFound();

  const { article, html, modified } = result;
  const cta = ARTICLE_CTA[slug] ?? DEFAULT_CTA;
  const sceneBridges = ARTICLE_SCENE_BRIDGES[slug] || [];

  // 記事本文を中盤で分割し、インラインブリッジを挿入
  const inlineBridge = sceneBridges.length > 0 ? sceneBridges[0] : null;
  let htmlFirstHalf = html;
  let htmlSecondHalf = "";
  if (inlineBridge) {
    const h2Matches = [...html.matchAll(/<h2[\s>]/gi)];
    if (h2Matches.length >= 3) {
      const splitIndex = h2Matches[2].index!;
      htmlFirstHalf = html.slice(0, splitIndex);
      htmlSecondHalf = html.slice(splitIndex);
    }
  }

  // 関連記事を取得 + 関連サービスページ1つ
  // ARTICLE_RELATED に明示指定があればそれを最優先（親子クラスタの連結）。
  // 無ければ従来どおり同表示カテゴリ優先のソートで最大2件。
  const allArticles = await getArticles();
  const relatedOverride = ARTICLE_RELATED[slug];
  const relatedArticles = relatedOverride
    ? (relatedOverride
        .map((s) => allArticles.find((a) => a.slug === s))
        .filter(Boolean) as typeof allArticles).slice(0, 3)
    : allArticles
        .filter((a) => a.slug !== slug)
        .sort((a, b) => (a.category === article.category ? -1 : 1) - (b.category === article.category ? -1 : 1))
        .slice(0, 2);

  return (
    <>
      <ArticleViewTracker slug={slug} category={article.ga4Category} />
      <Header />
      <main className="pt-15 lg:pt-20">
        <BreadcrumbJsonLd items={[
          { name: "ホーム", href: "/" },
          { name: "読みもの", href: "/news" },
          { name: article.title, href: `/news/${slug}` },
        ]} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Article",
            headline: article.title,
            description: article.summary,
            image: article.thumbnail.startsWith("http")
              ? article.thumbnail
              : `https://dog-hub.shop${article.thumbnail}`,
            datePublished: article.date,
            ...(modified ? { dateModified: modified } : {}),
            author: {
              "@type": "Organization",
              name: "DogHub箱根仙石原",
              url: "https://dog-hub.shop",
            },
            publisher: {
              "@type": "Organization",
              name: "DogHub箱根仙石原",
              url: "https://dog-hub.shop",
              logo: { "@type": "ImageObject", url: "https://dog-hub.shop/apple-touch-icon.png" },
            },
            mainEntityOfPage: `https://dog-hub.shop/news/${slug}`,
          }) }}
        />
        {/* Hero */}
        <div className="relative">
          <Image src={article.thumbnail} alt="" className="w-full object-cover" width={700} height={400} priority style={{ height: "clamp(140px, 18vw, 249px)" }} />
          <div className="absolute inset-0 bg-black/40 flex flex-col items-center justify-center text-white text-center px-4">
            <h1 style={{ fontSize: "clamp(20px, 4vw, 36px)", fontWeight: 400 }}>
              {article.title}
            </h1>
          </div>
          {HERO_CREDITS[slug] && (
            <p className="absolute bottom-1 right-2 text-white/85" style={{ fontSize: "11px" }}>
              {HERO_CREDITS[slug]}
            </p>
          )}
        </div>

        {/* Breadcrumb */}
        <div className="bg-white px-6 py-3 border-b border-[#E5DDD8]">
          <p className="text-black max-w-4xl mx-auto" style={{ fontSize: "16px" }}>
            <Link href="/" className="hover:text-[#3C200F]">/</Link>
            <span className="mx-2"></span>
            <Link href="/news" className="hover:text-[#3C200F]">読みもの</Link>
            <span className="mx-2"></span>
            <span>{article.title}</span>
          </p>
        </div>

        {/* Article body */}
        <section className="py-12 px-6 bg-white">
          <div className="max-w-4xl mx-auto">
            <div className="flex items-center gap-3 mb-8">
              <span className="text-[#8F7B65]" style={{ fontSize: "14px" }}>公開: {article.date}{modified && modified > article.date ? `　|　最終更新: ${modified}` : ""}</span>
              <span className="text-[#B87942] border border-[#B87942] px-2 py-0.5" style={{ fontSize: "12px" }}>
                {article.category}
              </span>
            </div>

            <div
              className="prose-doghub"
              dangerouslySetInnerHTML={{ __html: htmlFirstHalf }}
            />

            {/* インラインブリッジ — 記事中盤に自然に挿入 */}
            {inlineBridge && htmlSecondHalf && (
              <Link
                href={inlineBridge.href}
                data-cta-id="article_inline"
                className="block my-8 px-5 py-4 bg-[#F8F5F0] border-l-4 border-[#B87942] hover:bg-[#F0EBE4] transition-colors"
                style={{ textDecoration: "none" }}
              >
                <span style={{ fontSize: "14px", fontWeight: 500, color: "#3C200F", display: "block" }}>
                  {inlineBridge.label}
                </span>
                <span style={{ fontSize: "13px", color: "#8F7B65", display: "block", marginTop: "2px" }}>
                  {inlineBridge.description} →
                </span>
              </Link>
            )}

            {htmlSecondHalf && (
              <div
                className="prose-doghub"
                dangerouslySetInnerHTML={{ __html: htmlSecondHalf }}
              />
            )}

            {/* シーンページブリッジ — 記事から具体的なプランへ */}
            {sceneBridges.length > 0 && (
              <div style={{ margin: "2em 0", padding: "20px", background: "#F8F5F0", borderRadius: "12px" }}>
                <p style={{ fontSize: "15px", fontWeight: 600, color: "#3C200F", marginBottom: "12px" }}>
                  DogHubに預けて箱根を楽しむ
                </p>
                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  {sceneBridges.map((bridge) => (
                    <Link
                      key={bridge.href}
                      href={bridge.href}
                      data-cta-id="article_scene"
                      className="flex items-center justify-between px-4 py-3 bg-white rounded-lg border border-[#E5DDD8] hover:border-[#B87942] transition-colors"
                      style={{ textDecoration: "none" }}
                    >
                      <div>
                        <span style={{ fontSize: "14px", fontWeight: 500, color: "#3C200F" }}>{bridge.label}</span>
                        <span style={{ fontSize: "12px", color: "#8F7B65", display: "block", marginTop: "2px" }}>{bridge.description}</span>
                      </div>
                      <span style={{ fontSize: "14px", color: "#B87942", fontWeight: 500, flexShrink: 0, marginLeft: "12px" }}>→</span>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* 宿泊ブリッジ — 泊まりがけの読者への「夜だけ預ける」提案（🎯3テスト） */}
            {STAY_BRIDGE_SLUGS.has(slug) && (
              <div style={{ margin: "2em 0", padding: "20px", background: "#F8F5F0", borderRadius: "12px" }}>
                <p style={{ fontSize: "15px", fontWeight: 600, color: "#3C200F", marginBottom: "6px" }}>
                  泊まりがけの箱根旅行なら、夜だけお預けする方法も
                </p>
                <p style={{ fontSize: "13px", color: "#8F7B65", marginBottom: "12px", lineHeight: "1.7" }}>
                  お泊まりの宿がペット不可でも、旅程はそのままで大丈夫。愛犬は完全個室のお部屋で1泊お預かりします（1泊¥7,700・24時間スタッフ常駐）。チェックインは14:00〜17:00、お引き取りは翌9:00〜11:00です。
                </p>
                <Link
                  href="/stay"
                  data-cta-id="article_stay"
                  className="flex items-center justify-between px-4 py-3 bg-white rounded-lg border border-[#E5DDD8] hover:border-[#B87942] transition-colors"
                  style={{ textDecoration: "none" }}
                >
                  <span style={{ fontSize: "14px", fontWeight: 500, color: "#3C200F" }}>宿泊お預かりのプラン・料金を見る</span>
                  <span style={{ fontSize: "14px", color: "#B87942", fontWeight: 500, flexShrink: 0, marginLeft: "12px" }}>→</span>
                </Link>
              </div>
            )}

            {/* 記事末CTA — スタッフからのひとこと */}
            <div className="article-cta staff-note">
              <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "1em" }}>
                <div style={{ width: "48px", height: "48px", borderRadius: "50%", background: "#E5DDD8", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "20px", flexShrink: 0 }}>🐕</div>
                <div>
                  <p style={{ fontSize: "14px", fontWeight: 500, color: "#3C200F", margin: 0 }}>DogHub箱根仙石原 スタッフ</p>
                  <p style={{ fontSize: "12px", color: "#8F7B65", margin: 0 }}>仙石原で犬と暮らしています</p>
                </div>
              </div>
              <p style={{ fontSize: "15px", color: "#3C200F", marginBottom: "1.2em", textAlign: "left" }}>{cta.subtext}</p>
              <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
                <a href={cta.href} data-cta-id="article_end">{cta.btnLabel}</a>
                <a href="tel:0460-80-0290" data-phone-location="news_cta" className="article-cta-secondary">電話で相談する</a>
              </div>
            </div>
          </div>
        </section>

        {/* Instagram follow */}
        <section className="px-6 py-8">
          <div className="max-w-4xl mx-auto">
            <InstagramFollowFull />
          </div>
        </section>

        {/* Related articles + service page */}
        {relatedArticles.length > 0 && (
          <section className="px-6 py-12 bg-[#F7F7F7] border-t border-[#E5DDD8]">
            <div className="max-w-4xl mx-auto">
              <h2 className="text-[#3C200F] mb-6" style={{ fontSize: "22px", fontWeight: 400 }}>あわせて読みたい</h2>
              <div className="grid sm:grid-cols-3 gap-6">
                {relatedArticles.map((ra) => (
                  <Link key={ra.slug} href={`/news/${ra.slug}`} className="block bg-white border border-[#E5DDD8] hover:border-[#B87942] transition-colors group">
                    <Image src={ra.thumbnail} alt="" className="w-full h-32 object-cover" width={600} height={300} />
                    <div className="p-4">
                      <p className="text-[#8F7B65] mb-1" style={{ fontSize: "12px" }}>{ra.date}</p>
                      <h3 className="text-[#3C200F] group-hover:text-[#B87942] transition-colors" style={{ fontSize: "14px", fontWeight: 400, lineHeight: "1.6" }}>{ra.title}</h3>
                    </div>
                  </Link>
                ))}
                {/* 関連サービスページへのブリッジ */}
                <Link href={cta.href} data-cta-id="article_related" className="block bg-[#F8F5F0] border border-[#E5DDD8] hover:border-[#B87942] transition-colors group">
                  <div className="w-full h-32 bg-[#E5DDD8] flex items-center justify-center">
                    <span style={{ fontSize: "32px" }}>🐕</span>
                  </div>
                  <div className="p-4">
                    <p className="text-[#B87942] mb-1" style={{ fontSize: "12px" }}>DogHub箱根仙石原</p>
                    <h3 className="text-[#3C200F] group-hover:text-[#B87942] transition-colors" style={{ fontSize: "14px", fontWeight: 400, lineHeight: "1.6" }}>{cta.btnLabel}</h3>
                  </div>
                </Link>
              </div>
            </div>
          </section>
        )}

        {/* Scene pages */}
        <section className="px-6 py-12 bg-white border-t border-[#E5DDD8]">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-[#3C200F] mb-6" style={{ fontSize: "22px", fontWeight: 400 }}>シーン別でDogHubを探す</h2>
            {/* 12-13 正本 SITE_STRUCTURE §5-3：2本柱の親（日帰り＝/sightseeing・宿泊＝/hotels）を先頭に。この欄は記事ページだけ（トップのシーン欄は別の部品＝1/13 以降） */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
              {[
                { href: "/sightseeing", label: "箱根観光の間に預ける" },
                { href: "/hotels", label: "箱根の宿 × 愛犬の預け方" },
                { href: "/golf", label: "ゴルフ × 預かり" },
                { href: "/onsen", label: "温泉 × 預かり" },
                { href: "/museum", label: "美術館 × 預かり" },
                { href: "/yunessun", label: "ユネッサン × 預かり" },
                { href: "/ryokan", label: "高級旅館 × 預かり" },
                { href: "/pethotel", label: "ペット可ホテル × 預かり" },
                { href: "/spots", label: "箱根の観光スポット" },
                { href: "/service", label: "料金・サービス" },
              ].map((item) => (
                <Link key={item.href} href={item.href} className="block border border-[#E5DDD8] px-4 py-3 text-center text-[#3C200F] hover:border-[#B87942] hover:text-[#B87942] transition-colors" style={{ fontSize: "13px", fontWeight: 400 }}>
                  {item.label}
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Back to list */}
        <section className="px-6 pb-12 bg-white">
          <div className="max-w-4xl mx-auto">
            <Link
              href="/news"
              className="inline-flex items-center gap-2 text-[#3C200F] hover:text-[#B87942] transition-colors"
              style={{ fontSize: "16px", fontWeight: 400 }}
            >
              ← 読みもの一覧に戻る
            </Link>
          </div>
        </section>

        <Reservation />
        <QuickNav />
        <ArticleFloatingBar href={cta.href} label={cta.btnLabel} />
      </main>
      <Footer />
    </>
  );
}
