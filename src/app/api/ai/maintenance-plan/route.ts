import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { callGeminiJson } from "@/lib/gemini";
import { guardProAiRequest } from "@/lib/proGuard";

const schema = z.object({
  proActive: z.boolean(),
  vehicle: z.object({
    type: z.string(),
    brand: z.string().min(1),
    model: z.string().min(1),
    version: z.string().optional(),
    engine: z.string().optional(),
    year: z.number(),
    fuelType: z.string(),
    currentKm: z.number(),
  }),
});

interface AiMaintenancePlanResponse {
  summary: string;
  sourceNote: string;
  tasks: Array<{
    title: string;
    category:
      | "aceite"
      | "filtros"
      | "frenos"
      | "neumaticos"
      | "bateria"
      | "distribucion"
      | "revision_general"
      | "otro";
    intervalKm: number;
    intervalMonths: number;
    notes: string;
  }>;
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos del vehículo inválidos." }, { status: 400 });
  }

  const blocked = guardProAiRequest(req, parsed.data.proActive);
  if (blocked) return blocked;

  const { vehicle } = parsed.data;
  const motorInfo = vehicle.engine || vehicle.version || "motor de serie";

  try {
    const prompt = `Eres un asesor técnico oficial multimarca que habla español de España, claro y directo.
Genera el plan de mantenimiento recomendado por el fabricante para este vehículo concreto:
- Tipo: ${vehicle.type}
- Marca y modelo: ${vehicle.brand} ${vehicle.model}
- Motor / versión: ${motorInfo}
- Año: ${vehicle.year}
- Combustible / propulsión: ${vehicle.fuelType}
- Kilometraje actual: ${vehicle.currentKm} km

Reglas:
1. Adapta las tareas e intervalos exactamente a esa marca, modelo, año y motorización (ej. si tiene correa húmeda o distribución por cadena, si es diésel con AdBlue/FAP, si es híbrido o eléctrico sin aceite motor, si es moto con cadena/reglaje de válvulas, etc.).
2. Incluye entre 7 y 11 tareas esenciales de mantenimiento periódico.
3. En intervalKm pon el intervalo en kilómetros (ej. 15000, 20000, 30000, 60000, 120000; o 0 si solo depende del tiempo).
4. En intervalMonths pon el intervalo en meses (ej. 12, 24, 48, 72; o 0 si solo depende de km).
5. En notes escribe un consejo práctico corto (ej. especificación de aceite, qué revisar).`;

    const { data, modelUsed } = await callGeminiJson<AiMaintenancePlanResponse>({
      parts: [{ text: prompt }],
      responseSchema: {
        type: "OBJECT",
        properties: {
          summary: { type: "STRING" },
          sourceNote: { type: "STRING" },
          tasks: {
            type: "ARRAY",
            items: {
              type: "OBJECT",
              properties: {
                title: { type: "STRING" },
                category: {
                  type: "STRING",
                  enum: [
                    "aceite",
                    "filtros",
                    "frenos",
                    "neumaticos",
                    "bateria",
                    "distribucion",
                    "revision_general",
                    "otro",
                  ],
                },
                intervalKm: { type: "INTEGER" },
                intervalMonths: { type: "INTEGER" },
                notes: { type: "STRING" },
              },
              required: ["title", "category", "intervalKm", "intervalMonths", "notes"],
            },
          },
        },
        required: ["summary", "sourceNote", "tasks"],
      },
      temperature: 0.25,
    });

    return NextResponse.json({
      ...data,
      modelUsed,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "No se pudo consultar el plan de mantenimiento con IA.",
      },
      { status: 500 }
    );
  }
}
