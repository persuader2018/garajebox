import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { z } from "zod";

const AUTO_PRICE_LOOKUP_KEY = "garajebox_pro_monthly_299";

const checkoutSchema = z.object({
  email: z.string().email().optional().or(z.literal("")),
  userId: z.string().max(128).optional(),
});

async function resolveStripePrice(stripe: Stripe): Promise<string> {
  const envPriceId = process.env.NEXT_PUBLIC_STRIPE_PRICE_MONTHLY?.trim() || "";
  if (envPriceId) {
    try {
      const existing = await stripe.prices.retrieve(envPriceId);
      if (existing && existing.active) return existing.id;
    } catch {
      // Buscar o crear precio automático en este modo
    }
  }

  const byLookup = await stripe.prices.list({
    lookup_keys: [AUTO_PRICE_LOOKUP_KEY],
    active: true,
    limit: 1,
  });
  if (byLookup.data.length > 0) {
    return byLookup.data[0].id;
  }

  const products = await stripe.products.list({ active: true, limit: 25 });
  let product = products.data.find((p) => p.metadata?.app === "garajebox");

  if (!product) {
    product = await stripe.products.create({
      name: "GarajeBox PRO",
      description:
        "Módulos IA con Gemini: Guía DIY, análisis de póliza, diagnóstico de averías, escáner de tickets, pasaporte QR y tasación.",
      metadata: { app: "garajebox" },
    });
  }

  const createdPrice = await stripe.prices.create({
    product: product.id,
    unit_amount: 299, // 2,99 EUR/mes
    currency: "eur",
    recurring: { interval: "month" },
    tax_behavior: "inclusive",
    lookup_key: AUTO_PRICE_LOOKUP_KEY,
    transfer_lookup_key: true,
    metadata: { app: "garajebox" },
  });

  return createdPrice.id;
}

export async function POST(req: NextRequest) {
  let body: unknown = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }

  const parsed = checkoutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Correo electrónico no válido." },
      { status: 400 }
    );
  }

  const customerEmail = (parsed.data.email || "conductor@garajebox.es")
    .trim()
    .toLowerCase();
  const userId = (parsed.data.userId || "local-demo").trim();

  const appUrl = (
    process.env.NEXT_PUBLIC_APP_URL?.trim() || req.nextUrl.origin
  ).replace(/\/$/, "");

  const secretKey = process.env.STRIPE_SECRET_KEY?.trim();

  // Si aún no hay STRIPE_SECRET_KEY en el entorno, redirigimos al simulador Stripe Test Mode (tarjeta 4242...)
  if (!secretKey) {
    const simId = `sim_cs_${Date.now()}`;
    const simUrl = `${appUrl}/stripe-test-checkout?session_id=${encodeURIComponent(
      simId
    )}&email=${encodeURIComponent(customerEmail)}`;
    return NextResponse.json({
      url: simUrl,
      mode: "test_simulator",
    });
  }

  try {
    const stripe = new Stripe(secretKey);
    const priceId = await resolveStripePrice(stripe);

    const existingCustomers = await stripe.customers.list({
      email: customerEmail,
      limit: 1,
    });
    const existingCustomerId = existingCustomers.data[0]?.id;

    const sharedMetadata: Record<string, string> = {
      app: "garajebox",
      email: customerEmail,
      user_id: userId,
    };

    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price: priceId, quantity: 1 }],
      ...(existingCustomerId
        ? { customer: existingCustomerId }
        : { customer_email: customerEmail }),
      subscription_data: {
        trial_period_days: 90, // 3 meses gratis, luego 2,99 €/mes
        metadata: sharedMetadata,
      },
      metadata: sharedMetadata,
      allow_promotion_codes: true,
      locale: "es",
      success_url: `${appUrl}/cuenta?checkout=success&session_id={CHECKOUT_SESSION_ID}#pro`,
      cancel_url: `${appUrl}/cuenta?checkout=cancel#pro`,
    });

    return NextResponse.json({
      url: session.url,
      sessionId: session.id,
      mode: "stripe",
    });
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : "Error creando sesión en Stripe.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
