import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { callGeminiJson, parseDataUrlBase64, type GeminiPart } from "@/lib/gemini";
import { guardProAiRequest } from "@/lib/proGuard";
import type { PolicyAiAnalysis } from "@/types/garage";

const schema = z.object({
  proActive: z.boolean(),
  vehicleTitle: z.string(),
  company: z.string(),
  coverageType: z.string(),
  annualCost: z.number(),
  policyText: z.string().max(8000).optional(),
  fileDataUrl: z.string().optional(),
  fileMimeType: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos inválidos." }, { status: 400 });
  }

  const blocked = guardProAiRequest(req, parsed.data.proActive);
  if (blocked) return blocked;

  const {
    vehicleTitle,
    company,
    coverageType,
    annualCost,
    policyText,
    fileDataUrl,
    fileMimeType,
  } = parsed.data;

  const parts: GeminiPart[] = [
    {
      text: `Eres asesor experto de seguros de vehículos en España. Habla claro y en español de España.
Analiza esta póliza del vehículo "${vehicleTitle}" (${company}, modalidad declarada: ${coverageType}, prima anual: ${annualCost} €).
${policyText ? `Texto o condiciones aportadas por el usuario:\n${policyText}` : "Si no hay texto adicional, analiza el documento adjunto (imagen o PDF). Si el documento no detalla algo, indícalo con honestidad."}

Devuelve un JSON con:
- summary: resumen claro en 2-3 frases de qué tal está esta póliza.
- covered: lista de 4-6 coberturas incluidas que sí protegen al conductor.
- notCovered: lista de 3-5 exclusiones o puntos que NO cubre o conviene vigilar.
- deductible: explicación de la franquicia (ej. "200 € en daños propios" o "No especificada").
- roadsideAssistance: detalle de asistencia en viaje/grúa (ej. "Desde km 0" o "Revisar límite de km").
- renewalAdvice: consejo práctico para cuando llegue la renovación (qué pedir o qué comparar).`,
    },
  ];

  if (fileDataUrl) {
    const parsedFile = parseDataUrlBase64(fileDataUrl, fileMimeType || "image/jpeg");
    parts.push({
      inline_data: {
        mime_type: parsedFile.mimeType,
        data: parsedFile.data,
      },
    });
  }

  try {
    const { data, modelUsed } = await callGeminiJson<Omit<PolicyAiAnalysis, "analyzedAt">>({
      parts,
      responseSchema: {
        type: "OBJECT",
        properties: {
          summary: { type: "STRING" },
          covered: { type: "ARRAY", items: { type: "STRING" } },
          notCovered: { type: "ARRAY", items: { type: "STRING" } },
          deductible: { type: "STRING" },
          roadsideAssistance: { type: "STRING" },
          renewalAdvice: { type: "STRING" },
        },
        required: [
          "summary",
          "covered",
          "notCovered",
          "deductible",
          "roadsideAssistance",
          "renewalAdvice",
        ],
      },
    });

    return NextResponse.json({
      analysis: {
        ...data,
        analyzedAt: new Date().toISOString(),
      },
      modelUsed,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Error analizando la póliza con Gemini.",
      },
      { status: 500 }
    );
  }
}
