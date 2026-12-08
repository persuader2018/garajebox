import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { callGeminiJson } from "@/lib/gemini";
import { guardProAiRequest } from "@/lib/proGuard";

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
    dgtLabel: z.string().optional(),
  }),
  extraBudgetEur: z.number().min(0).max(100000),
  preferences: z.string().max(400).optional(),
});

interface ValuationResponse {
  privateSaleRange: { min: number; max: number; recommended: number };
  tradeInEstimate: number;
  marketNotes: string;
  alternatives: Array<{
    brand: string;
    model: string;
    yearRange: string;
    estimatedPrice: number;
    extraNeeded: number;
    whyItFits: string;
    searchKeywords: string;
  }>;
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos inválidos." }, { status: 400 });
  }

  const blocked = guardProAiRequest(req, parsed.data.proActive);
  if (blocked) return blocked;

  const { vehicle, extraBudgetEur, preferences } = parsed.data;
  const vName = `${vehicle.brand} ${vehicle.model} ${vehicle.version || ""} (${vehicle.year}, ${vehicle.fuelType}, ${vehicle.currentKm} km)`.trim();

  try {
    const prompt = `Eres tasador del mercado de segunda mano en España (Coches.net, AutoScout24, Wallapop). Responde en español de España claro y realista.
Vehículo actual: ${vehicle.type} — ${vName}, etiqueta DGT ${vehicle.dgtLabel || "N/D"}.
El usuario quiere saber cuánto vale su vehículo y qué alternativas reales podría comprar aportando su vehículo + ${extraBudgetEur} € adicionales.
${preferences ? `Preferencias del usuario para el cambio: ${preferences}` : ""}

Devuelve un JSON con:
- privateSaleRange: { min, max, recommended } (en euros, venta entre particulares en España).
- tradeInEstimate: valoración orientativa si lo entrega a concesionario/compraventa.
- marketNotes: explicación de 2-3 frases sobre liquidez, etiqueta y puntos que afectan al precio.
- alternatives: 3 alternativas reales equivalentes o superiores en el mercado de segunda mano español cuyo precio ronde (recommended + ${extraBudgetEur} €), cada una con brand, model, yearRange, estimatedPrice, extraNeeded (estimatedPrice - recommended), whyItFits y searchKeywords (marca y modelo limpios).`;

    const { data, modelUsed } = await callGeminiJson<ValuationResponse>({
      parts: [{ text: prompt }],
      responseSchema: {
        type: "OBJECT",
        properties: {
          privateSaleRange: {
            type: "OBJECT",
            properties: {
              min: { type: "INTEGER" },
              max: { type: "INTEGER" },
              recommended: { type: "INTEGER" },
            },
            required: ["min", "max", "recommended"],
          },
          tradeInEstimate: { type: "INTEGER" },
          marketNotes: { type: "STRING" },
          alternatives: {
            type: "ARRAY",
            items: {
              type: "OBJECT",
              properties: {
                brand: { type: "STRING" },
                model: { type: "STRING" },
                yearRange: { type: "STRING" },
                estimatedPrice: { type: "INTEGER" },
                extraNeeded: { type: "INTEGER" },
                whyItFits: { type: "STRING" },
                searchKeywords: { type: "STRING" },
              },
              required: [
                "brand",
                "model",
                "yearRange",
                "estimatedPrice",
                "extraNeeded",
                "whyItFits",
                "searchKeywords",
              ],
            },
          },
        },
        required: [
          "privateSaleRange",
          "tradeInEstimate",
          "marketNotes",
          "alternatives",
        ],
      },
    });

    const enrichedAlternatives = (data.alternatives || []).map((alt) => {
      const q = encodeURIComponent(alt.searchKeywords || `${alt.brand} ${alt.model}`);
      const slug = `${alt.brand}-${alt.model}`
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-");
      return {
        ...alt,
        links: {
          cochesNet: `https://www.coches.net/segunda-mano/?KeyWords=${q}`,
          autoscout: `https://www.autoscout24.es/lst/${slug}`,
          wallapop: `https://es.wallapop.com/app/search?keywords=${q}&category_ids=100`,
        },
      };
    });

    return NextResponse.json({
      valuation: {
        ...data,
        alternatives: enrichedAlternatives,
      },
      modelUsed,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Error calculando la tasación con Gemini.",
      },
      { status: 500 }
    );
  }
}
