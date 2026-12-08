import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase";
import { z } from "zod";
import type { SharedPassportData } from "@/types/garage";

const shareSchema = z.object({
  token: z.string().min(6).max(64),
  userId: z.string().optional(),
  payload: z.record(z.string(), z.unknown()),
});

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = shareSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos inválidos." }, { status: 400 });
  }

  const admin = getSupabaseAdminClient();
  const payload = parsed.data.payload as unknown as SharedPassportData;
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  );

  if (admin) {
    const { error } = await admin.from("garaje_shared_passports").upsert(
      {
        token: parsed.data.token,
        user_id: parsed.data.userId || null,
        vehicle_title: payload.vehicleSummary?.title || "Vehículo GarajeBox",
        payload,
      },
      { onConflict: "token" }
    );
    if (!error) {
      return NextResponse.json({
        token: parsed.data.token,
        storedInCloud: true,
        fallbackParam: encoded,
      });
    }
  }

  return NextResponse.json({
    token: parsed.data.token,
    storedInCloud: false,
    fallbackParam: encoded,
  });
}

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token")?.trim();
  if (!token) {
    return NextResponse.json({ error: "Falta token." }, { status: 400 });
  }

  const admin = getSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json(
      { error: "Supabase no configurado.", notFound: true },
      { status: 404 }
    );
  }

  const { data, error } = await admin
    .from("garaje_shared_passports")
    .select("payload")
    .eq("token", token)
    .maybeSingle();

  if (error || !data?.payload) {
    return NextResponse.json(
      { error: "Pasaporte no encontrado." },
      { status: 404 }
    );
  }

  return NextResponse.json({ payload: data.payload });
}
