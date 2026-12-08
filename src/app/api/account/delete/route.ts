import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase";

export async function POST(req: NextRequest) {
  const authHeader = req.headers.get("authorization") || "";
  const token = authHeader.replace(/^Bearer\s+/i, "").trim();

  const admin = getSupabaseAdminClient();
  if (!admin || !token) {
    return NextResponse.json({
      ok: true,
      localOnly: true,
      message: "Datos locales eliminados.",
    });
  }

  const { data: userRes, error: userErr } = await admin.auth.getUser(token);
  if (userErr || !userRes.user) {
    return NextResponse.json(
      { error: "Sesión no válida para borrar la cuenta." },
      { status: 401 }
    );
  }

  const uid = userRes.user.id;
  await admin.from("garaje_user_data").delete().eq("user_id", uid);
  await admin.from("garaje_subscriptions").delete().eq("user_id", uid);
  await admin.from("garaje_shared_passports").delete().eq("user_id", uid);
  await admin.auth.admin.deleteUser(uid);

  return NextResponse.json({
    ok: true,
    message: "Cuenta y datos eliminados permanentemente.",
  });
}
