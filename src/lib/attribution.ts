/**
 * 予約の流入元（広告の目印）を覚えておき、予約と一緒に送る（2026-12-12 S105）。
 *
 * なぜ：SNS 広告は「予約数」で判断する（正本 MARKETING_STRATEGY #8・#13）。ところが
 * utm は sessionStorage（同じタブの間だけ）にしか残らず、GA4 も後日の予約を追えないため、
 * 「広告を見た数日後に予約した人」が数えられなかった。
 *
 * しくみ：目印つきのリンク（utm_* / fbclid / gclid）か、Instagram・Facebook・Threads から
 * 来たときに、その1回分をブラウザ（localStorage）に30日間覚える。新しい目印で来たら上書き
 * （＝予約の直前に効いた入口を数える）。予約送信のときに読み出して /api/booking に渡す。
 * 個人を特定する情報は入れない（目印・最初のページ・参照元のドメイン・日時だけ）。
 */

export const ATTRIBUTION_KEYS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
] as const;

const STORAGE_KEY = "doghub_attribution";
const SESSION_FLAG = "doghub_attribution_seen";
const MAX_AGE_DAYS = 30;
const SOCIAL_HOSTS = /(^|\.)(instagram\.com|facebook\.com|fb\.com|threads\.net|threads\.com)$/;

export type Attribution = Partial<Record<(typeof ATTRIBUTION_KEYS)[number], string>> & {
  fbclid?: "1";
  gclid?: "1";
  landing?: string;
  referrer?: string;
  at?: string;
};

function externalReferrerHost(): string | undefined {
  try {
    if (!document.referrer) return undefined;
    const host = new URL(document.referrer).hostname;
    if (host === window.location.hostname) return undefined;
    return host;
  } catch {
    return undefined;
  }
}

/** ページを開くたびに呼ぶ。目印かSNSからの訪問なら覚える（同じタブで同じ入口は1回だけ）。 */
export function recordAttributionTouch(pathname: string, params: URLSearchParams): void {
  if (typeof window === "undefined") return;
  const touch: Attribution = {};
  ATTRIBUTION_KEYS.forEach((k) => {
    const v = params.get(k);
    if (v) touch[k] = v.slice(0, 100);
  });
  if (params.get("fbclid")) touch.fbclid = "1";
  if (params.get("gclid")) touch.gclid = "1";
  const ref = externalReferrerHost();
  const hasMark = Object.keys(touch).length > 0;
  const fromSocial = !!ref && SOCIAL_HOSTS.test(ref);
  if (!hasMark && !fromSocial) return;

  // 同じタブの中でページを移っても（UtmPersistence が URL に目印を戻すため）最初のページを保つ
  const key = JSON.stringify({ ...touch, ref: fromSocial ? ref : undefined });
  try {
    if (sessionStorage.getItem(SESSION_FLAG) === key) return;
    sessionStorage.setItem(SESSION_FLAG, key);
  } catch {
    /* sessionStorage 利用不可時はそのまま上書き */
  }
  touch.landing = pathname.slice(0, 200);
  if (ref) touch.referrer = ref.slice(0, 100);
  touch.at = new Date().toISOString();
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(touch));
  } catch {
    /* localStorage 利用不可時は数えない */
  }
}

/** 予約送信のときに呼ぶ。30日を過ぎていれば null。 */
export function readAttribution(): Attribution | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const a = JSON.parse(raw) as Attribution;
    const at = a.at ? Date.parse(a.at) : NaN;
    if (!Number.isFinite(at) || Date.now() - at > MAX_AGE_DAYS * 86400_000) return null;
    return a;
  } catch {
    return null;
  }
}

/** サーバー側：決まったキーだけを短い文字列で受け取る（任意の JSON を保存させない）。 */
export function sanitizeAttribution(input: unknown): Attribution | null {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const src = input as Record<string, unknown>;
  const out: Attribution = {};
  const str = (v: unknown, max: number) =>
    typeof v === "string" && v.trim() ? v.trim().slice(0, max) : undefined;
  ATTRIBUTION_KEYS.forEach((k) => {
    const v = str(src[k], 100);
    if (v) out[k] = v;
  });
  if (src.fbclid === "1") out.fbclid = "1";
  if (src.gclid === "1") out.gclid = "1";
  const landing = str(src.landing, 200);
  if (landing && landing.startsWith("/")) out.landing = landing;
  const referrer = str(src.referrer, 100);
  if (referrer && /^[a-z0-9.-]+$/i.test(referrer)) out.referrer = referrer;
  const at = str(src.at, 40);
  if (at && Number.isFinite(Date.parse(at))) out.at = at;
  const hasSignal =
    ATTRIBUTION_KEYS.some((k) => out[k]) || out.fbclid || out.gclid || out.referrer;
  return hasSignal ? out : null;
}

/** 管理画面の1行表示（例「instagram / paid / 2027-01-test（/yumoto・12/10）」）。 */
export function formatAttribution(a: Attribution | null | undefined): string | null {
  if (!a) return null;
  const head =
    [a.utm_source, a.utm_medium, a.utm_campaign].filter(Boolean).join(" / ") ||
    (a.fbclid ? "Facebook/Instagram 広告（fbclid）" : a.gclid ? "Google 広告（gclid）" : a.referrer || "");
  if (!head) return null;
  const tail: string[] = [];
  if (a.utm_content) tail.push(a.utm_content);
  if (a.landing) tail.push(a.landing);
  if (a.at) {
    const d = new Date(a.at);
    if (!Number.isNaN(d.getTime())) {
      const jst = new Date(d.getTime() + 9 * 3600_000);
      tail.push(`${jst.getUTCMonth() + 1}/${jst.getUTCDate()}`);
    }
  }
  return tail.length ? `${head}（${tail.join("・")}）` : head;
}
