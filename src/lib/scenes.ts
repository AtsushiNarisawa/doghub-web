// 「予定のある日に預ける」の並び（正本 docs/seihon/SITE_STRUCTURE.md §7 トップ行・12-15 S107 CEO）
// メニュー（Header）・トップのシーン欄（scene-grid）・記事末のシーン欄（news/[slug]）の3か所がここを読む。
// 🔴 3か所で別々に並べない。足す・外すときは正本 §7 を先に直す。
// 名前は来た人の状況で書く（「× ペット預かり」にしない）。ページの題名は変えない＝ここはメニューに出す名前だけ。
export type Scene = { href: string; label: string; desc: string };

export const SCENES: Scene[] = [
  { href: "/sightseeing", label: "観光の間に預ける", desc: "犬と入れない場所をめぐる日に" },
  { href: "/hotels", label: "宿に泊まる日", desc: "犬と泊まれない宿でも、泊まれる宿でも" },
  { href: "/onsen", label: "温泉に入る間に", desc: "日帰り温泉の間、愛犬をDogHubへ" },
  { href: "/yunessun", label: "ユネッサンで遊ぶ間に", desc: "ペットは入れない温泉プールの日に" },
  { href: "/museum", label: "美術館をめぐる間に", desc: "ポーラ・ガラスの森など仙石原の美術館" },
  { href: "/golf", label: "ゴルフの間に", desc: "早朝7時からお預かり。大箱根CCまで車で約5分" },
];
