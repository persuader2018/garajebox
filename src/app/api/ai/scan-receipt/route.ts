import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { callGeminiJson, parseDataUrlBase64 } from "@/lib/gemini";
import { guardProAiRequest } from "@/lib/proGuard";

const schema = z.object({
  proActive: z.boolean().optional(),
  imageDataUrl: z.string().min(20),
});

export type UniversalReceiptKind =
  | "combustible"
  | "mantenimiento"
  | "averia"
  | "dano"
  | "multa"
  | "neumaticos"
  | "seguro"
  | "impuesto"
  | "itv"
  | "otro";

interface ScannedReceipt {
  kind: UniversalReceiptKind;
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

  const blocked = guardProAiRequest(req, true);
  if (blocked) return blocked;

  const img = parseDataUrlBase64(parsed.data.imageDataUrl);
  const todayIso = new Date().toISOString().slice(0, 10);

  try {
    const { data, modelUsed } = await callGeminiJson<ScannedReceipt>({
      parts: [
        {
          text: `Analiza esta foto de ticket, multa o factura relacionada con un vehículo y clasifícala en su apartado exacto.
Devuelve un JSON con:
- kind: elige uno de estos valores exactos según el contenido:
  * "combustible": gasolinera, recarga eléctrica, diésel, AdBlue en surtidor
  * "mantenimiento": revisión periódica, aceite, filtros, pastillas de desgaste, mantenimiento programado
  * "averia": reparación mecánica/eléctrica por fallo, grúa, alternador, sensor, inyector, embrague
  * "dano": chapa, pintura, golpe, luna rota, retrovisor o desperfecto estético
  * "multa": sanción de tráfico, DGT, ORA/SER, ayuntamiento
  * "neumaticos": cambio o reparación de ruedas, paralelo, equilibrado
  * "seguro": recibo o póliza de seguro del vehículo
  * "impuesto": IVTM, impuesto de circulación u otras tasas municipales
  * "itv": inspección técnica de vehículos
  * "otro": peajes, parking, lavado, accesorios u otros gastos
- title: concepto breve en español (ej. "Cambio aceite y filtro", "Multa ORA", "Reparación alternador")
- date: fecha en formato YYYY-MM-DD (si no se lee clara, usa ${todayIso})
- amount: importe total numérico en euros (ej. 68.40)
- provider: taller, gasolinera, aseguradora, organismo o comercio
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
            enum: [
              "combustible",
              "mantenimiento",
              "averia",
              "dano",
              "multa",
              "neumaticos",
              "seguro",
              "impuesto",
              "itv",
              "otro",
            ],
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
