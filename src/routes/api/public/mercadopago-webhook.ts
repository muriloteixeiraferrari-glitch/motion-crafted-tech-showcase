import { createFileRoute } from "@tanstack/react-router";
import { notificationPaymentId } from "@/lib/mercadopago";

/** Unsigned notification: only a trigger; the payment is always re-read from Mercado Pago. */
export const Route = createFileRoute("/api/public/mercadopago-webhook")({
  staticData: { sitemap: false },
  server: { handlers: { POST: async ({ request }) => {
    const paymentId = notificationPaymentId(new URL(request.url));
    if (!paymentId) return new Response("ok");
    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { confirmPayment, MercadoPagoError } = await import("@/lib/mercadopago.server");
      try { await confirmPayment(supabaseAdmin, paymentId); }
      catch (error) { if (error instanceof MercadoPagoError && /\[404\]/.test(error.message)) return new Response("ok"); throw error; }
      return new Response("ok");
    } catch (error) {
      console.error("Mercado Pago notification failed", error);
      return new Response("retry", { status: 500 });
    }
  } } },
});
