import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { callGeminiJson } from "@/lib/gemini";
import { guardProAiRequest } from "@/lib/proGuard";

const schema = z.object({
  proActive: z.boolean(),
  vehicleTitle: z.string(),
  summaryPayload: z.record(z.string(), z.unknown()),
});

interface PassportAiReport {
  headline: string;
  trustScore: number;
  executiveSummary: string;
  highlights: string[];
  buyerChecklist: string[];
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos inválidos." }, { status: 400 });
  }

  const blocked = guardProAiRequest(req, parsed.data.proActive);
  if (blocked) return blocked;

  try {
    const prompt = `Eres un perito certificador de vehículos de ocasión en España. Habla claro, objetivo y honesto en español de España.
A partir únicamente de los apartados que el dueño ha decidido incluir en el Pasaporte de "${parsed.data.vehicleTitle}", redacta un informe de transparencia listo para enseñárselo a un comprador:

Datos seleccionados:
${JSON.stringify(parsed.data.summaryPayload, null, 2)}

Devuelve JSON con:
- headline: titular atractivo pero veraz (máx 10 palabras).
- trustScore: puntuación de transparencia y cuidado de 50 a 99 según los datos aportados.
- executiveSummary: resumen claro de 3 frases para el comprador.
- highlights: 3-5 puntos fuertes reales (sin inventar datos que no aparezcan).
- buyerChecklist: 3 puntos rápidos que el comprador puede verificar en persona al ver el vehículo.`;

    const { data, modelUsed } = await callGeminiJson<PassportAiReport>({
      parts: [{ text: prompt }],
      responseSchema: {
        type: "OBJECT",
        properties: {
          headline: { type: "STRING" },
          trustScore: { type: "INTEGER" },
          executiveSummary: { type: "STRING" },
          highlights: { type: "ARRAY", items: { type: "STRING" } },
          buyerChecklist: { type: "ARRAY", items: { type: "STRING" } },
        },
        required: [
          "headline",
          "trustScore",
          "executiveSummary",
          "highlights",
          "buyerChecklist",
        ],
      },
    });

    return NextResponse.json({ report: data, modelUsed });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Error generando el pasaporte con Gemini.",
      },
      { status: 500 }
    );
  }
}
