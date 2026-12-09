import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { checkRateLimit, extractClientIp } from "@/lib/gemini";

export function guardProAiRequest(
  req: NextRequest,
  _proActive?: boolean
): NextResponse | null {
  void _proActive;
  const ip = extractClientIp(req);
  const rl = checkRateLimit(`ai:${ip}`, 50, 15 * 60 * 1000);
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
