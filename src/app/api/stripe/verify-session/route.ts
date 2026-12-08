import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";

export async function GET(req: NextRequest) {
  const sessionId = req.nextUrl.searchParams.get("session_id")?.trim() || "";
  if (!sessionId) {
    return NextResponse.json(
      { error: "Falta session_id para verificar." },
      { status: 400 }
    );
  }

  if (sessionId.startsWith("sim_cs_")) {
    const email = req.nextUrl.searchParams.get("email") || "conductor@garajebox.es";
    const trialEnd = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString();
    return NextResponse.json({
      active: true,
      status: "trialing",
      email,
      trialEnd,
      currentPeriodEnd: trialEnd,
      mode: "test_simulator",
    });
  }

  const secretKey = process.env.STRIPE_SECRET_KEY?.trim();
  if (!secretKey) {
    return NextResponse.json(
      { error: "STRIPE_SECRET_KEY no configurada." },
      { status: 503 }
    );
  }

  try {
    const stripe = new Stripe(secretKey);
    const session = await stripe.checkout.sessions.retrieve(sessionId, {
      expand: ["subscription"],
    });

    const sub =
      typeof session.subscription === "object" && session.subscription
        ? (session.subscription as Stripe.Subscription)
        : null;

    const status = sub?.status || (session.payment_status === "paid" ? "active" : "inactive");
    const active = status === "active" || status === "trialing";
    const trialEnd = sub?.trial_end
      ? new Date(sub.trial_end * 1000).toISOString()
      : new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString();

    return NextResponse.json({
      active,
      status: active ? (status === "trialing" ? "trialing" : "active") : "inactive",
      email: session.customer_details?.email || session.customer_email || undefined,
      customerId:
        typeof session.customer === "string" ? session.customer : session.customer?.id,
      subscriptionId: sub?.id,
      trialEnd,
      currentPeriodEnd: trialEnd,
      mode: "stripe",
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "No se pudo verificar la sesión de Stripe.",
      },
      { status: 500 }
    );
  }
}
