import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { checkRateLimit, extractClientIp } from "@/lib/gemini";

export function guardProAiRequest(
  req: NextRequest,
  proActive?: boolean
): NextResponse | null {
  if (!proActive) {
    return NextResponse.json(
      {
        error:
          "Esta función pertenece a GarajeBox PRO (3 meses gratis, luego 2,99 €/mes).",
        requiresPro: true,
      },
      { status: 403 }
    );
  }

  const ip = extractClientIp(req);
  const rl = checkRateLimit(`ai:${ip}`, 35, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      {
        error: `Has alcanzado el límite temporal de peticiones IA. Prueba en ${rl.retryAfterSeconds} s.`,
      },
      { status: 429 }
    );
  }

  return null;
}
