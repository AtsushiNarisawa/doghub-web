import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { verifyAdminBearer } from "@/lib/admin-auth";
import { normalizeCheckoutTime } from "@/types/booking";

// 管理画面から、宿泊のお迎え予定時刻（9:00〜11:00・目安）を入れる／直す／未定に戻す（2026-12-01）。
// 電話の予約・この機能より前の予約・「遅くなる」の連絡を受けたときにスタッフが使う。
// 部屋数・料金は動かない（9〜11時の中なら料金は同じ）。お客様への通知はしない。
// 延長・半日/1日が付いている予約はその時刻がお迎え＝ここでは入れられない。

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export async function POST(req: NextRequest) {
  if (!(await verifyAdminBearer(req))) {
    return NextResponse.json(
      { error: "ログインの有効期限が切れました。ログインし直してください。" },
      { status: 401 },
    );
  }

  try {
    const { reservation_id, time } = await req.json();
    if (!reservation_id) {
      return NextResponse.json({ error: "必須パラメータが不足" }, { status: 400 });
    }

    const { data: res } = await supabase
      .from("reservations")
      .select("id, plan, status, checkout_extension_until, checkout_addon_plan")
      .eq("id", reservation_id)
      .single();
    if (!res) return NextResponse.json({ error: "予約が見つかりません" }, { status: 404 });
    if (res.plan !== "stay") {
      return NextResponse.json({ error: "お迎えの予定時刻は宿泊の予約だけです" }, { status: 400 });
    }
    if (res.checkout_extension_until || res.checkout_addon_plan) {
      return NextResponse.json(
        { error: "延長・半日・1日が付いている予約は、その時刻がお迎えです" },
        { status: 400 },
      );
    }

    // null・空＝未定に戻す。選択肢にない時刻は受けない
    const value = time ? normalizeCheckoutTime(res, time) : null;
    if (time && !value) {
      return NextResponse.json({ error: "9:00・10:00・11:00 から選んでください" }, { status: 400 });
    }

    const { error } = await supabase
      .from("reservations")
      .update({ checkout_time: value })
      .eq("id", reservation_id);
    if (error) {
      console.error("set-checkout-time error:", error);
      return NextResponse.json({ error: "保存に失敗しました" }, { status: 500 });
    }
    return NextResponse.json({ ok: true, checkout_time: value });
  } catch (err) {
    console.error("set-checkout-time error:", err);
    return NextResponse.json({ error: "保存に失敗しました" }, { status: 500 });
  }
}
