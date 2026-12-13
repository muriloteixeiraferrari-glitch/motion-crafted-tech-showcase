import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";

export const Route = createFileRoute("/api/public/jobs/tracking")({
  server: { handlers: { POST: async ({ request }) => {
    const authFailure = await authenticateCronRequest(request);
    if (authFailure) return authFailure;
    try {
      const body = await request.json();
      if (!body || body.kind !== "tracking") return Response.json({ ok: false }, { status: 400 });
      const { syncTracking } = await import("@/lib/tracking.server");
      const result = await syncTracking();
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { reconcilePendingPayments } = await import("@/lib/mercadopago.server");
      await reconcilePendingPayments(supabaseAdmin).catch((error) => console.error("Payment reconcile failed", error));
      return Response.json({ ok: true, checked: result.checked });
    } catch { return Response.json({ ok: false }, { status: 503 }); }
  } } },
});