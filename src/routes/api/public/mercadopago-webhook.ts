import { createFileRoute } from "@tanstack/react-router";

/** Private callback capability; payment identifiers supplied by callers are never fetched. */
export const Route = createFileRoute("/api/public/mercadopago-webhook")({
  staticData: { sitemap: false },
  server: { handlers: { POST: async ({ request }) => {
    const { notificationToken } = await import("@/lib/mercadopago-webhook.server");
    if (!notificationToken(new URL(request.url))) return new Response("ok");
    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { processPaymentNotification } = await import("@/lib/mercadopago-webhook.server");
      await processPaymentNotification(supabaseAdmin, new URL(request.url));
      return new Response("ok");
    } catch (error) {
      console.error("Mercado Pago notification failed");
      return new Response("retry", { status: 500 });
    }
  } } },
});
