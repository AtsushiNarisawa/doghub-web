// 提携先専用のご予約ページ（/partner/<slug>）の定義。
// 専用ページの「ご予約へ」は /booking?partner=<slug> に飛び、予約フォームが
// 行き先ときっかけを最初から埋める。これで「どの予約がどの提携先経由か」が
// 予約DB（destination / referral_source）だけで判別でき、売掛のご請求根拠にもなる。
// 🔴 提携先のお名前は先方の了解を得てから本番に出す（marketing/reports/mitsui_hakone_partnership_kit_2026-08-14.md §4）

export type Partner = {
  slug: string;
  /** 予約フォームの「お預かり中の行き先」に入れる値 */
  destination: string;
  /** 予約フォームの「ご利用のきっかけ」に入れる値（REFERRAL_SOURCES のいずれか） */
  referralSource: string;
};

export const PARTNERS: Record<string, Partner> = {
  "mitsui-hakone": {
    slug: "mitsui-hakone",
    destination: "HOTEL THE MITSUI HAKONE",
    referralSource: "宿泊先・ゴルフ場で知った",
  },
  "exiv-hakone": {
    slug: "exiv-hakone",
    destination: "エクシブ箱根離宮",
    referralSource: "宿泊先・ゴルフ場で知った",
  },
  "sengokuhara-prince": {
    slug: "sengokuhara-prince",
    destination: "仙石原プリンスホテル",
    referralSource: "宿泊先・ゴルフ場で知った",
  },
  "yunohana-prince": {
    slug: "yunohana-prince",
    destination: "箱根湯の花プリンスホテル",
    referralSource: "宿泊先・ゴルフ場で知った",
  },
  "yunohana-golf": {
    slug: "yunohana-golf",
    destination: "箱根湯の花ゴルフ場",
    referralSource: "宿泊先・ゴルフ場で知った",
  },
  "the-prince-hakone": {
    slug: "the-prince-hakone",
    destination: "ザ・プリンス箱根芦ノ湖",
    referralSource: "宿泊先・ゴルフ場で知った",
  },
  ryuguden: {
    slug: "ryuguden",
    destination: "龍宮殿",
    referralSource: "宿泊先・ゴルフ場で知った",
  },
  "hakoneen-golf": {
    slug: "hakoneen-golf",
    destination: "箱根園ゴルフ場",
    referralSource: "宿泊先・ゴルフ場で知った",
  },
  mizunoto: {
    slug: "mizunoto",
    destination: "水の音",
    referralSource: "宿泊先・ゴルフ場で知った",
  },
  // 2026-11-25 掲載許可（大槻様メール）。愛犬と泊まれる宿＝主に半日・1日（犬が入れない場所へ出かける間）
  "the-scene-hakone-yumoto": {
    slug: "the-scene-hakone-yumoto",
    destination: "THE SCENE hakone yumoto",
    referralSource: "宿泊先・ゴルフ場で知った",
  },
  "daihakone-cc": {
    slug: "daihakone-cc",
    destination: "大箱根カントリークラブ",
    referralSource: "宿泊先・ゴルフ場で知った",
  },
  // 2026-11-30 岸原総支配人と面談（貴館の Q&A に当店を掲載いただける）。犬と泊まれるのは villa 14号棟の1室だけ＝取れない日・före の方向け
  "hakone-retreat": {
    slug: "hakone-retreat",
    destination: "箱根リトリート före & villa 1/f",
    referralSource: "宿泊先・ゴルフ場で知った",
  },
  // 2024-12 から先方の公式トップで当店をご案内いただいている（支配人 鈴木様）。2026-12-01 専用ページを用意し、リンク先の差し替えをお願いする
  "kitanokaze-saryou": {
    slug: "kitanokaze-saryou",
    destination: "きたの風茶寮",
    referralSource: "宿泊先・ゴルフ場で知った",
  },
  // 2026-12-14 面談（小森様）。結婚式（箱根の森高原教会）の参列の方もここで受ける
  "greenplaza-hakone": {
    slug: "greenplaza-hakone",
    destination: "ホテルグリーンプラザ箱根",
    referralSource: "宿泊先・ゴルフ場で知った",
  },
};

/** 専用ページを開いたタブで、どの提携先から来たかを覚えておく sessionStorage のキー */
export const PARTNER_STORAGE_KEY = "doghub_partner";

export function getPartner(slug: string | null | undefined): Partner | null {
  if (!slug) return null;
  return PARTNERS[slug] ?? null;
}
