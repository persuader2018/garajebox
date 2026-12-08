import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { z } from "zod";

const portalSchema = z.object({
  customerId: z.string().optional(),
  email: z.string().email().optional(),
});

export async function POST(req: NextRequest) {
  const secretKey = process.env.STRIPE_SECRET_KEY?.trim();
  if (!secretKey) {
    return NextResponse.json(
      {
        error:
          "Estás usando el simulador local de pruebas. Puedes cancelar directamente desde el botón en Cuenta.",
      },
      { status: 400 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const parsed = portalSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos inválidos." }, { status: 400 });
  }

  const appUrl = (
    process.env.NEXT_PUBLIC_APP_URL?.trim() || req.nextUrl.origin
  ).replace(/\/$/, "");

  try {
    const stripe = new Stripe(secretKey);
    let customerId = parsed.data.customerId?.trim();

    if (!customerId && parsed.data.email) {
      const list = await stripe.customers.list({
        email: parsed.data.email.trim().toLowerCase(),
        limit: 1,
      });
      customerId = list.data[0]?.id;
    }

    if (!customerId) {
      return NextResponse.json(
        { error: "No se encontró un cliente de Stripe asociado a este correo." },
        { status: 404 }
      );
    }

    const portalSession = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: `${appUrl}/cuenta#pro`,
    });

    return NextResponse.json({ url: portalSession.url });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "No se pudo abrir el portal de Stripe.",
      },
      { status: 500 }
    );
  }
}
