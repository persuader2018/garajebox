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
  }),
  taskTitle: z.string().min(2).max(160),
  notes: z.string().max(500).optional(),
});

interface DiyGuideResponse {
  difficulty: "Fácil" | "Media" | "Avanzada";
  estimatedMinutes: number;
  summary: string;
  safetyWarnings: string[];
  tools: string[];
  parts: Array<{
    name: string;
    spec: string;
    searchQuery: string;
  }>;
  steps: Array<{
    stepNumber: number;
    title: string;
    detail: string;
    tip: string;
  }>;
  youtubeQueries: Array<{
    label: string;
    query: string;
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

  const { vehicle, taskTitle, notes } = parsed.data;
  const vName = `${vehicle.brand} ${vehicle.model} ${vehicle.version || ""} (${vehicle.year})`.trim();

  try {
    const prompt = `Eres un mecánico experto cercano y práctico que habla en español de España (sin tecnicismos innecesarios).
Genera una guía DIY clara y segura para hacer "${taskTitle}" en este vehículo:
- Tipo: ${vehicle.type}
- Vehículo: ${vName}
- Combustible: ${vehicle.fuelType}
- Kilometraje actual: ${vehicle.currentKm} km
${notes ? `- Notas del usuario: ${notes}` : ""}

Devuelve un JSON con:
- difficulty ("Fácil", "Media" o "Avanzada")
- estimatedMinutes (entero)
- summary (resumen motivador y realista de 2 frases)
- safetyWarnings (2-4 avisos de seguridad importantes, ej. calzar el coche, motor frío, guantes)
- tools (lista de herramientas necesarias con medidas aproximadas)
- parts (2-5 recambios o consumibles necesarios con name, spec y searchQuery optimizada para buscar en Autodoc/Amazon incluyendo marca y modelo)
- steps (5-8 pasos ordenados con stepNumber, title, detail y tip)
- youtubeQueries (3 búsquedas concretas para encontrar videotutoriales útiles en YouTube para ese modelo o grupo motor)`;

    const { data, modelUsed } = await callGeminiJson<DiyGuideResponse>({
      parts: [{ text: prompt }],
      responseSchema: {
        type: "OBJECT",
        properties: {
          difficulty: { type: "STRING", enum: ["Fácil", "Media", "Avanzada"] },
          estimatedMinutes: { type: "INTEGER" },
          summary: { type: "STRING" },
          safetyWarnings: { type: "ARRAY", items: { type: "STRING" } },
          tools: { type: "ARRAY", items: { type: "STRING" } },
          parts: {
            type: "ARRAY",
            items: {
              type: "OBJECT",
              properties: {
                name: { type: "STRING" },
                spec: { type: "STRING" },
                searchQuery: { type: "STRING" },
              },
              required: ["name", "spec", "searchQuery"],
            },
          },
          steps: {
            type: "ARRAY",
            items: {
              type: "OBJECT",
              properties: {
                stepNumber: { type: "INTEGER" },
                title: { type: "STRING" },
                detail: { type: "STRING" },
                tip: { type: "STRING" },
              },
              required: ["stepNumber", "title", "detail", "tip"],
            },
          },
          youtubeQueries: {
            type: "ARRAY",
            items: {
              type: "OBJECT",
              properties: {
                label: { type: "STRING" },
                query: { type: "STRING" },
              },
              required: ["label", "query"],
            },
          },
        },
        required: [
          "difficulty",
          "estimatedMinutes",
          "summary",
          "safetyWarnings",
          "tools",
          "parts",
          "steps",
          "youtubeQueries",
        ],
      },
    });

    const enrichedParts = (data.parts || []).map((p) => {
      const q = encodeURIComponent(p.searchQuery || `${p.name} ${vehicle.brand} ${vehicle.model}`);
      return {
        ...p,
        autodocUrl: `https://www.autodoc.es/search?keyword=${q}`,
        amazonUrl: `https://www.amazon.es/s?k=${q}`,
      };
    });

    const enrichedYoutube = (data.youtubeQueries || []).map((y) => ({
      ...y,
      url: `https://www.youtube.com/results?search_query=${encodeURIComponent(y.query)}`,
    }));

    return NextResponse.json({
      guide: {
        ...data,
        parts: enrichedParts,
        youtubeQueries: enrichedYoutube,
      },
      modelUsed,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Error generando la guía DIY con Gemini.",
      },
      { status: 500 }
    );
  }
}
