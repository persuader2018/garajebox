import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { callGeminiJson, parseDataUrlBase64 } from "@/lib/gemini";
import { guardProAiRequest } from "@/lib/proGuard";

const schema = z.object({
  proActive: z.boolean(),
  imageDataUrl: z.string().min(20),
});

interface ScannedReceipt {
  kind: "combustible" | "mantenimiento" | "impuesto" | "seguro" | "otro";
  title: string;
  date: string;
  amount: number;
  provider: string;
  liters?: number;
  km?: number;
  notes: string;
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Imagen no válida." }, { status: 400 });
  }

  const blocked = guardProAiRequest(req, parsed.data.proActive);
  if (blocked) return blocked;

  const img = parseDataUrlBase64(parsed.data.imageDataUrl);
  const todayIso = new Date().toISOString().slice(0, 10);

  try {
    const { data, modelUsed } = await callGeminiJson<ScannedReceipt>({
      parts: [
        {
          text: `Analiza esta foto de ticket o factura relacionada con un vehículo (gasolinera, taller mecánico, recibo IVTM, neumáticos, ITV o seguro).
Extrae los datos en JSON:
- kind: "combustible" | "mantenimiento" | "impuesto" | "seguro" | "otro"
- title: concepto breve en español (ej. "Repostaje 95 E5", "Cambio aceite y filtro", "Recibo IVTM")
- date: fecha en formato YYYY-MM-DD (si no se lee clara, usa ${todayIso})
- amount: importe total numérico en euros (ej. 68.40)
- provider: gasolinera, taller, aseguradora o ayuntamiento
- liters: litros si es combustible (0 si no aplica)
- km: kilometraje si aparece en factura (0 si no aplica)
- notes: resumen corto de detalles o conceptos leídos`,
        },
        {
          inline_data: {
            mime_type: img.mimeType,
            data: img.data,
          },
        },
      ],
      responseSchema: {
        type: "OBJECT",
        properties: {
          kind: {
            type: "STRING",
            enum: ["combustible", "mantenimiento", "impuesto", "seguro", "otro"],
          },
          title: { type: "STRING" },
          date: { type: "STRING" },
          amount: { type: "NUMBER" },
          provider: { type: "STRING" },
          liters: { type: "NUMBER" },
          km: { type: "NUMBER" },
          notes: { type: "STRING" },
        },
        required: ["kind", "title", "date", "amount", "provider", "notes"],
      },
    });

    return NextResponse.json({ receipt: data, modelUsed });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Error escaneando el ticket con Gemini.",
      },
      { status: 500 }
    );
  }
}
