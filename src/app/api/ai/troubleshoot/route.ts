import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { callGeminiJson, parseDataUrlBase64, type GeminiPart } from "@/lib/gemini";
import { guardProAiRequest } from "@/lib/proGuard";
import type { BreakdownAiDiagnosis } from "@/types/garage";

const schema = z.object({
  proActive: z.boolean(),
  vehicle: z.object({
    type: z.string(),
    brand: z.string(),
    model: z.string(),
    version: z.string().optional(),
    year: z.number(),
    fuelType: z.string(),
    currentKm: z.number(),
  }),
  title: z.string().min(2).max(160),
  symptoms: z.string().min(3).max(2000),
  photoDataUrl: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos inválidos." }, { status: 400 });
  }

  const blocked = guardProAiRequest(req, parsed.data.proActive);
  if (blocked) return blocked;

  const { vehicle, title, symptoms, photoDataUrl } = parsed.data;
  const parts: GeminiPart[] = [
    {
      text: `Eres jefe de taller de confianza y ayudas al usuario con el diagnóstico (troubleshooting) de una avería en español de España claro y directo.
Vehículo: ${vehicle.type} ${vehicle.brand} ${vehicle.model} ${vehicle.version || ""} (${vehicle.year}, ${vehicle.fuelType}, ${vehicle.currentKm} km).
Avería reportada: ${title}
Síntomas: ${symptoms}

Genera un diagnóstico estructurado en JSON:
- possibleCauses: 3 causas probables ordenadas de mayor a menor probabilidad ("alta", "media", "baja") con explicación clara.
- diySteps: 4-6 comprobaciones o pasos seguros que puede hacer el usuario por su cuenta paso a paso.
- toolsNeeded: lista corta de herramientas o consumibles útiles.
- whenToVisitWorkshop: criterio claro y honesto de cuándo NO arriesgarse y acudir al taller (ej. testigos rojos, frenos, dirección, fuga grave).
- estimatedCostRange: horquilla orientativa de coste DIY vs taller en España (en euros).`,
    },
  ];

  if (photoDataUrl) {
    const img = parseDataUrlBase64(photoDataUrl);
    parts.push({
      inline_data: { mime_type: img.mimeType, data: img.data },
    });
  }

  try {
    const { data, modelUsed } = await callGeminiJson<
      Omit<BreakdownAiDiagnosis, "analyzedAt">
    >({
      parts,
      responseSchema: {
        type: "OBJECT",
        properties: {
          possibleCauses: {
            type: "ARRAY",
            items: {
              type: "OBJECT",
              properties: {
                cause: { type: "STRING" },
                probability: { type: "STRING", enum: ["alta", "media", "baja"] },
                explanation: { type: "STRING" },
              },
              required: ["cause", "probability", "explanation"],
            },
          },
          diySteps: { type: "ARRAY", items: { type: "STRING" } },
          toolsNeeded: { type: "ARRAY", items: { type: "STRING" } },
          whenToVisitWorkshop: { type: "STRING" },
          estimatedCostRange: { type: "STRING" },
        },
        required: [
          "possibleCauses",
          "diySteps",
          "toolsNeeded",
          "whenToVisitWorkshop",
          "estimatedCostRange",
        ],
      },
    });

    return NextResponse.json({
      diagnosis: {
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
            : "Error diagnosticando la avería con Gemini.",
      },
      { status: 500 }
    );
  }
}
