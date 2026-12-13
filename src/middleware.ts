import { NextRequest, NextResponse } from "next/server";

const PREVIEW_COOKIE = "doghub-preview-auth";
const ADMIN_COOKIE = "doghub-admin-session";

// プレビュー保護パス（/walks）
const PREVIEW_PROTECTED: string[] = [];

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // ── WanWalk独立ドメイン移行リダイレクト（2026-04-16）──
  // 末尾スラッシュ有/無を問わず1段301で wanwalk.jp に飛ばす。
  // next.config.ts で skipTrailingSlashRedirect: true としており、
  // ここで明示的に末尾スラッシュを剥がしてから判定する。
  if (pathname === "/walks" || pathname === "/walks/" || pathname.startsWith("/walks/")) {
    const clean = pathname.replace(/\/+$/, "") || "/";
    let target: string;
    if (clean === "/walks") {
      target = "https://wanwalk.jp/";
    } else if (clean === "/walks/areas") {
      target = "https://wanwalk.jp/areas";
    } else if (clean.startsWith("/walks/areas/")) {
      target = `https://wanwalk.jp/areas/${clean.slice("/walks/areas/".length)}`;
    } else if (clean.startsWith("/walks/routes/")) {
      target = `https://wanwalk.jp/routes/${clean.slice("/walks/routes/".length)}`;
    } else {
      // /walks/{slug}（GSCインデックス済のフラットURL）→ /routes/{slug}
      target = `https://wanwalk.jp/routes/${clean.slice("/walks/".length)}`;
    }
    return NextResponse.redirect(target, 301);
  }

  // ── カニバリ統合: モデルコース記事を観光ガイドへ1段301（2026-06-08 W4）──
  // travel-model-course（7clicks/11.9位の抑制された重複）を trip-guide（主軸）へ統合。
  // 末尾スラッシュ有無の両方を、末尾スラッシュ正規化(308)より前で1段301に着地させる
  // （後段の308を経由させると2段になるため、この位置で処理）。
  // NextURL setter は使わず URL文字列を手動構築（feedback_nextjs_middleware_trailing_slash）。
  if (
    pathname === "/news/hakone-dog-travel-model-course" ||
    pathname === "/news/hakone-dog-travel-model-course/"
  ) {
    return NextResponse.redirect(
      `${req.nextUrl.origin}/news/hakone-dog-trip-guide`,
      301
    );
  }

  // ── サイト整理④-1: /beginner を /guide へ1段301（2026-11-27 S82）──
  // 手順書 marketing/reports/site_restructure_procedure_2026-10-25.md §3・§8。
  // 上のモデルコースと同じ形で、末尾スラッシュ正規化(308)より前に置く（2段にしない）。
  if (pathname === "/beginner" || pathname === "/beginner/") {
    return NextResponse.redirect(`${req.nextUrl.origin}/guide`, 301);
  }

  // ── サイト整理④-2: /guide/pet-hotel-tips を記事「初めてのペットホテル」へ1段301（2026-12-01）──
  // 中身の移し替えは 2026-11-27 済み（記事の CMS に5か所）。④-1 と同じ形・同じ位置。
  if (pathname === "/guide/pet-hotel-tips" || pathname === "/guide/pet-hotel-tips/") {
    return NextResponse.redirect(
      `${req.nextUrl.origin}/news/pet-hotel-first-time-tips`,
      301
    );
  }

  // ── サイト整理④-3: 記事「ペットホテル比較」を「犬のホテルを探している方へ」へ1段301（2026-12-07）──
  // 中身の移し替えは 2026-12-01 済み（fc983d1）。④-1 と同じ形・同じ位置。
  // 記事一覧・sitemap からは cms.ts の MERGED_ARTICLE_SLUGS で外している（戻すときはこのコミットを revert）。
  if (
    pathname === "/news/hakone-pet-hotel-comparison" ||
    pathname === "/news/hakone-pet-hotel-comparison/"
  ) {
    return NextResponse.redirect(
      `${req.nextUrl.origin}/news/hakone-dog-hotel-guide`,
      301
    );
  }

  // ── サイト整理④-4: /hakone を記事「犬連れ旅行ガイド」へ1段301（2026-12-09）──
  // 中身の移し替えは同日済み（a4ba1c8）。④-1 と同じ形・同じ位置（戻すときはこのコミットを revert）。
  if (pathname === "/hakone" || pathname === "/hakone/") {
    return NextResponse.redirect(`${req.nextUrl.origin}/news/hakone-dog-trip-guide`, 301);
  }

  // ── サイト整理④-5: /guide/sengokuhara を記事「お散歩ガイド」へ1段301（2026-12-09）──
  // 中身の移し替えは同日済み（3830250）。④-1 と同じ形・同じ位置（戻すときはこのコミットを revert）。
  if (pathname === "/guide/sengokuhara" || pathname === "/guide/sengokuhara/") {
    return NextResponse.redirect(`${req.nextUrl.origin}/news/spring-walk-guide`, 301);
  }

  // ── 特商法表記の移設: /fragrance/legal を /tokushoho へ1段301（2026-12-04 CEO 決定・URL に fragrance を入れない）──
  // ④-1 と同じ形・同じ位置（末尾スラッシュ正規化の308より前＝2段にしない）。
  if (pathname === "/fragrance/legal" || pathname === "/fragrance/legal/") {
    return NextResponse.redirect(`${req.nextUrl.origin}/tokushoho`, 301);
  }

  // ── 宿の記事の確認用（/draft/<宿>）を、公開した記事へ（先方に送った URL を生かす・12-01 きたの風茶寮から）──
  const publishedDrafts: Record<string, string> = {
    "/draft/kitanokaze-saryou": "/news/hakone-kitanokaze-saryou-dog-guide",
    "/draft/hakone-retreat": "/news/hakone-retreat-dog-guide",
    "/draft/hanaori": "/news/hakone-hanaori-dog-guide",
    "/draft/karaku": "/news/hakone-gora-karaku-dog-guide",
    "/draft/ryuguden": "/news/hakone-ryuguden-dog-guide",
    "/draft/hakoneen-golf": "/news/hakone-hakoneen-golf-dog-guide",
    "/draft/yunohana-prince": "/news/hakone-yunohana-prince-dog-guide",
    "/draft/yunohana-golf": "/news/hakone-yunohana-golf-dog-guide",
    "/draft/the-prince-hakone": "/news/hakone-the-prince-ashinoko-dog-guide",
    // 12-13 S105 /hotels の見本＝本番の /hotels に反映済み
    "/draft/hotels": "/hotels",
    // 12-13 S105 日帰りの親の見本＝本番の /sightseeing に反映済み
    "/draft/daycare": "/sightseeing",
    "/draft/spots": "/spots",
    "/draft/kinnotake-sengokuhara": "/news/hakone-kinnotake-sengokuhara-dog-guide",
    "/draft/mountview-hakone": "/news/hakone-mountview-dog-guide",
  };
  const draftTarget = publishedDrafts[pathname.replace(/\/$/, "")];
  if (draftTarget) {
    return NextResponse.redirect(`${req.nextUrl.origin}${draftTarget}`, 301);
  }

  // ── 末尾スラッシュ正規化（Next.js デフォルト308を middleware で代替）──
  // skipTrailingSlashRedirect: true により Next.js 側の自動308は無効化。
  // 既存サイトの canonical（末尾スラッシュなし）を維持するため、ここで308を返す。
  // NextURL setter がフォルダ構造を検出して末尾スラッシュを再付与するのを避けるため、
  // URL文字列を手動構築する。
  if (pathname !== "/" && pathname.endsWith("/")) {
    const newPathname = pathname.replace(/\/+$/, "");
    const target = `${req.nextUrl.origin}${newPathname}${req.nextUrl.search}`;
    return NextResponse.redirect(target, 308);
  }

  // 旧Wix URLリダイレクト（middleware で処理し二重リダイレクトを防止）
  // ※ /hakone, /beginner は新規ページを作成したためリダイレクト対象から除外
  const legacyRedirects: Record<string, string> = {
    "/blog": "/news",
    "/dog-run": "/spots",
    "/home": "/booking",
    "/service-page": "/service",
    // 旧Wixサイト・旧AirReserveのURL
    "/hotel": "/service",
    "/dog-hotel": "/service",
    "/pet-hotel": "/service",
    "/doghotel": "/service",
    "/reservation": "/booking",
    "/plan": "/service",
    "/pricing": "/service",
    "/menu": "/cafe",
    "/contact": "/faq",
    "/about": "/",
    "/gallery": "/",
    "/doghubhakone/calendar": "/booking",
    // カニバリ解消: guide版を記事版に統合（2026-04-14）
    "/guide/hakone-dog": "/news/hakone-dog-trip-guide",
  };

  const redirectTarget = legacyRedirects[pathname] || (pathname.startsWith("/blog/") ? "/news" : null) || (pathname.startsWith("/post/") ? "/news" : null) || (pathname.startsWith("/service-page/") ? "/service" : null) || (pathname.startsWith("/doghubhakone") ? "/booking" : null);
  if (redirectTarget) {
    const url = req.nextUrl.clone();
    url.pathname = redirectTarget;
    return NextResponse.redirect(url, 301);
  }

  // ── 管理画面の認証保護 ──
  const isAdminPath =
    pathname === "/admin" || pathname.startsWith("/admin/");
  const isLoginPage = pathname === "/admin/login";
  const isAdminApi = pathname.startsWith("/api/admin/");

  if (isAdminPath && !isLoginPage && !isAdminApi) {
    const adminCookie = req.cookies.get(ADMIN_COOKIE);
    if (adminCookie?.value !== "authorized") {
      const loginUrl = new URL("/admin/login", req.url);
      return NextResponse.redirect(loginUrl);
    }
  }

  // ── プレビュー保護（/walks） ──
  const isPreviewProtected = PREVIEW_PROTECTED.some(
    (p) => pathname === p || pathname.startsWith(p + "/")
  );
  if (!isPreviewProtected) return NextResponse.next();

  const previewCookie = req.cookies.get(PREVIEW_COOKIE);
  if (previewCookie?.value === "authorized") return NextResponse.next();

  const pw = req.nextUrl.searchParams.get("pw");
  const correctPw = process.env.PREVIEW_PASSWORD || "doghub2026";

  if (pw === correctPw) {
    const url = new URL(pathname, req.url);
    const res = NextResponse.redirect(url);
    res.cookies.set(PREVIEW_COOKIE, "authorized", {
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 30,
    });
    return res;
  }

  return new NextResponse(getPasswordPage(pathname), {
    status: 200,
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}

function getPasswordPage(pathname: string) {
  return `<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex, nofollow">
  <title>DogHub - Preview</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: -apple-system, sans-serif; background: #F7F5F0; display: flex; align-items: center; justify-content: center; min-height: 100vh; padding: 20px; }
    .card { background: white; border-radius: 16px; padding: 32px; max-width: 360px; width: 100%; box-shadow: 0 2px 12px rgba(0,0,0,0.08); text-align: center; }
    h1 { font-size: 18px; color: #3C200F; margin-bottom: 8px; }
    p { font-size: 13px; color: #888; margin-bottom: 24px; }
    input { width: 100%; padding: 14px; border: 2px solid #E5DDD8; border-radius: 12px; font-size: 16px; text-align: center; outline: none; }
    input:focus { border-color: #B87942; }
    button { width: 100%; padding: 14px; border: none; border-radius: 12px; background: #B87942; color: white; font-size: 16px; font-weight: 600; margin-top: 12px; cursor: pointer; }
    button:active { background: #A06830; }
  </style>
</head>
<body>
  <div class="card">
    <h1>DogHub Preview</h1>
    <p>テスト用パスワードを入力してください</p>
    <form onsubmit="go(event)">
      <input type="password" id="pw" placeholder="パスワード" autofocus>
      <button type="submit">入る</button>
    </form>
  </div>
  <script>
    function go(e) {
      e.preventDefault();
      const pw = document.getElementById('pw').value;
      window.location.href = '${pathname}?pw=' + encodeURIComponent(pw);
    }
  </script>
</body>
</html>`;
}

export const config = {
  // 末尾スラッシュ正規化と /walks 移行301を全URLで処理するため、
  // 静的アセットと API 以外を全て middleware に通す。
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|images/|fonts/).*)"],
};
