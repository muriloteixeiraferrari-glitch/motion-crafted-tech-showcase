import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { bagItemsSchema } from "./bag";
import { productById } from "./catalog";
import { cartCouponAt, isOptOutText, marketingAllowed, normalizeWhatsAppPhone, orderReply, payloadValue, providerTimestamp, nextDeliveryStatus } from "./whatsapp";

const GATEWAY_URL = "https://connector-gateway.lovable.dev/whatsapp";
type Db = SupabaseClient<Database>;
type Outbound = Database["public"]["Tables"]["whatsapp_outbound_messages"]["Row"];
type SendResult = { state: "accepted" | "rejected" | "unknown" | "skipped"; providerId: string | null; error: string | null };

async function updateOutbound(db: Db, id: string, changes: Database["public"]["Tables"]["whatsapp_outbound_messages"]["Update"]) {
  const { error } = await db.from("whatsapp_outbound_messages").update(changes).eq("id", id);
  if (error) throw error;
}

async function dispatchOutbound(db: Db, row: Outbound): Promise<SendResult> {
  const attempts = row.attempts + 1;
  let response: Response;
  try {
    const lovableKey = process.env["LOVABLE_API_KEY"];
    const key = process.env["WHATSAPP_API_KEY"];
    if (!lovableKey || !key) throw new Error("WhatsApp Business não está conectado.");
    response = await fetch(`${GATEWAY_URL}/messages`, {
      method: "POST",
      signal: AbortSignal.timeout(3500),
      headers: { Authorization: `Bearer ${lovableKey}`, "X-Connection-Api-Key": key, "Content-Type": "application/json" },
      body: JSON.stringify(row.payload),
    });
  } catch (error) {
    const message = (error instanceof Error ? error.message : "Resultado do envio desconhecido").slice(0, 500);
    await updateOutbound(db, row.id, { status: "failed", attempts, error: `Resultado incerto; não reenviar automaticamente: ${message}`, next_retry_at: null, failed_at: new Date().toISOString() });
    return { state: "unknown", providerId: null, error: message };
  }
  const text = await response.text();
  if (!response.ok) {
    const message = `WhatsApp [${response.status}]: ${text.slice(0, 350)}`;
    console.error(message);
    const retryable = response.status === 429 || (response.status >= 400 && response.status < 500);
    const retryAt = retryable && attempts < 3 ? new Date(Date.now() + (response.status === 429 ? 3600000 : 86400000)).toISOString() : null;
    await updateOutbound(db, row.id, { status: "failed", attempts, error: message, next_retry_at: retryAt, failed_at: new Date().toISOString() });
    return { state: "rejected", providerId: null, error: message };
  }
  try {
    const body = JSON.parse(text) as { messages?: Array<{ id?: string }> };
    const providerId = body.messages?.[0]?.id;
    if (!providerId) throw new Error("WhatsApp aceitou o envio, mas não informou o identificador da mensagem.");
    await updateOutbound(db, row.id, { status: "accepted", attempts, provider_message_id: providerId, accepted_at: new Date().toISOString(), error: null, next_retry_at: null });
    await reconcileEarlyStatuses(db, providerId);
    return { state: "accepted", providerId, error: null };
  } catch (error) {
    const message = (error instanceof Error ? error.message : "Resposta inválida do WhatsApp").slice(0, 500);
    await updateOutbound(db, row.id, { status: "failed", attempts, error: `Resultado incerto; não reenviar automaticamente: ${message}`, next_retry_at: null });
    return { state: "unknown", providerId: null, error: message };
  }
}

async function reserveAndDispatch(db: Db, input: { dedupeKey: string; phone: string; kind: string; payload: Record<string, unknown> }): Promise<SendResult> {
  const inserted = await db.from("whatsapp_outbound_messages").insert({ dedupe_key: input.dedupeKey, phone: input.phone, kind: input.kind, payload: input.payload }).select("*").maybeSingle();
  if (inserted.data) return dispatchOutbound(db, inserted.data);
  if (inserted.error?.code !== "23505") throw inserted.error ?? new Error("Não foi possível registrar a mensagem.");
  const { data: existing, error } = await db.from("whatsapp_outbound_messages").select("*").eq("dedupe_key", input.dedupeKey).single();
  if (error) throw error;
  if (["accepted", "sent", "delivered", "read"].includes(existing.status)) return { state: "accepted", providerId: existing.provider_message_id, error: null };
  if (existing.status === "skipped") return { state: "skipped", providerId: null, error: null };
  const due = !existing.next_retry_at || Date.parse(existing.next_retry_at) <= Date.now();
  if (existing.status === "failed" && existing.next_retry_at && due) return dispatchOutbound(db, existing);
  if (existing.status === "pending" && existing.attempts === 0) return dispatchOutbound(db, existing);
  return { state: existing.error?.startsWith("Resultado incerto") ? "unknown" : "rejected", providerId: existing.provider_message_id, error: existing.error };
}

async function contactFor(db: Db, phone: string) {
  const { data, error } = await db.from("whatsapp_contacts").select("opted_in_at, opted_out_at").eq("phone", phone).maybeSingle();
  if (error) throw error;
  return data;
}

async function sendTemplate(db: Db, input: { dedupeKey: string; phone: string; kind: "tracking" | "cart_reminder"; template: "unnixa_rastreio" | "unnixa_sacola"; parameters: string[] }): Promise<SendResult> {
  const phone = normalizeWhatsAppPhone(input.phone);
  if (!phone) return { state: "skipped", providerId: null, error: "Telefone inválido" };
  if (!marketingAllowed(await contactFor(db, phone))) {
    await db.from("whatsapp_outbound_messages").insert({ dedupe_key: input.dedupeKey, phone, kind: input.kind, status: "skipped", error: "Sem autorização atual para mensagens." }).select("id").maybeSingle();
    return { state: "skipped", providerId: null, error: null };
  }
  return reserveAndDispatch(db, {
    dedupeKey: input.dedupeKey, phone, kind: input.kind,
    payload: {
      messaging_product: "whatsapp", to: phone, type: "template",
      template: { name: input.template, language: { code: "pt_BR" }, components: [{ type: "body", parameters: input.parameters.map((value) => ({ type: "text", text: value.slice(0, 1000) })) }] },
    },
  });
}

async function sendText(db: Db, input: { dedupeKey: string; phone: string; kind: "reply" | "opt_out"; text: string }): Promise<SendResult> {
  const phone = normalizeWhatsAppPhone(input.phone);
  if (!phone) return { state: "skipped", providerId: null, error: "Telefone inválido" };
  return reserveAndDispatch(db, { ...input, phone, payload: { messaging_product: "whatsapp", to: phone, type: "text", text: { body: input.text.slice(0, 4000), preview_url: false } } });
}

/** Sends only real carrier state. Meta still needs to approve the utility template. */
export async function sendTrackingUpdate(db: Db, order: { id: string; order_code: string; customer_phone: string; shipping_status: string; tracking_code: string | null }, label: string) {
  return sendTemplate(db, {
    dedupeKey: `tracking:${order.id}:${order.shipping_status}`,
    phone: order.customer_phone, kind: "tracking", template: "unnixa_rastreio",
    parameters: [order.order_code, label, order.tracking_code ?? "Ainda não disponível"],
  });
}

/** One opted-in reminder, eight hours after the last bag activation/change. */
export async function processCartReminders(db: Db): Promise<number> {
  const now = new Date();
  const { data: bags, error } = await db.from("shopping_bags").select("id, items, whatsapp_phone").not("whatsapp_phone", "is", null).not("whatsapp_reminder_at", "is", null).is("whatsapp_reminded_at", null).lte("whatsapp_reminder_at", now.toISOString()).order("whatsapp_reminder_at", { ascending: true }).limit(3);
  if (error) throw error;
  let sent = 0;
  for (const bag of bags ?? []) {
    const coupon = cartCouponAt(now);
    if (!coupon || !bag.whatsapp_phone) {
      await db.from("shopping_bags").update({ whatsapp_reminder_at: null }).eq("id", bag.id);
      continue;
    }
    const items = bagItemsSchema.parse(bag.items);
    if (!items.length) {
      await db.from("shopping_bags").update({ whatsapp_reminder_at: null }).eq("id", bag.id);
      continue;
    }
    const summary = items.map((item) => `${item.quantity}x ${productById(item.productId)?.name ?? "produto"}`).join(", ").slice(0, 500);
    const result = await sendTemplate(db, { dedupeKey: `cart:${bag.id}:1`, phone: bag.whatsapp_phone, kind: "cart_reminder", template: "unnixa_sacola", parameters: [summary, coupon] });
    if (result.state === "accepted") {
      const { error: writeError } = await db.from("shopping_bags").update({ whatsapp_reminded_at: now.toISOString(), whatsapp_reminder_at: null }).eq("id", bag.id);
      if (writeError) throw writeError;
      sent += 1;
    } else if (result.state === "skipped") {
      await db.from("shopping_bags").update({ whatsapp_reminder_at: null }).eq("id", bag.id);
    }
  }
  return sent;
}

async function applyStatus(db: Db, deliveryId: string, status: { id: string; status: "sent" | "delivered" | "read" | "failed"; timestamp?: string | undefined; errors?: Array<{ code?: number | undefined; title?: string | undefined; message?: string | undefined }> | undefined }): Promise<boolean> {
  const { data: row, error } = await db.from("whatsapp_outbound_messages").select("*").eq("provider_message_id", status.id).maybeSingle();
  if (error) throw error;
  if (!row) return false;
  const at = providerTimestamp(status.timestamp);
  const history = [...(Array.isArray(row.status_history) ? row.status_history : []), { delivery_id: deliveryId, status: status.status, provider_timestamp: at, errors: status.errors ?? [] }];
  const changes: Database["public"]["Tables"]["whatsapp_outbound_messages"]["Update"] = {
    status: nextDeliveryStatus(row.status, status.status), status_history: history,
    error: status.errors?.length ? JSON.stringify(status.errors).slice(0, 1000) : row.error,
  };
  if (status.status === "sent") changes.sent_at = row.sent_at ?? at;
  if (status.status === "delivered") changes.delivered_at = row.delivered_at ?? at;
  if (status.status === "read") changes.read_at = row.read_at ?? at;
  if (status.status === "failed") changes.failed_at = row.failed_at ?? at;
  await updateOutbound(db, row.id, changes);
  return true;
}

export async function processWebhookEvent(db: Db, eventId: string): Promise<boolean> {
  const { data: event, error } = await db.from("whatsapp_webhook_events").select("*").eq("id", eventId).single();
  if (error) throw error;
  if (event.processed_at) return true;
  try {
    if (event.event === "whatsapp.status") {
      const statuses = payloadValue(event.payload)?.statuses ?? [];
      let complete = true;
      for (const status of statuses) {
        if (!(await applyStatus(db, event.delivery_id, status))) complete = false;
      }
      if (!complete) {
        await db.from("whatsapp_webhook_events").update({ processing_error: "Aguardando o registro do envio para reconciliar o estado.", next_retry_at: new Date(Date.now() + 300000).toISOString() }).eq("id", event.id);
        return false;
      }
    } else if (event.event === "whatsapp.message") {
      const messages = payloadValue(event.payload)?.messages ?? [];
      for (const message of messages) {
        const { error: insertError } = await db.from("whatsapp_inbound_messages").upsert({ id: message.id, phone: message.from, payload: message }, { onConflict: "id", ignoreDuplicates: true });
        if (insertError) throw insertError;
      }
      await processPendingInbound(db, 1);
    } else if (event.event === "whatsapp.smb_message_echoes") {
      const echoes = payloadValue(event.payload)?.message_echoes ?? [];
      for (const echo of echoes) {
        const { error: insertError } = await db.from("whatsapp_inbound_messages").upsert({ id: echo.id, phone: echo.from, payload: echo, reply_status: "skipped" }, { onConflict: "id", ignoreDuplicates: true });
        if (insertError) throw insertError;
      }
    }
    const { error: doneError } = await db.from("whatsapp_webhook_events").update({ processed_at: new Date().toISOString(), processing_error: null }).eq("id", event.id);
    if (doneError) throw doneError;
    return true;
  } catch (failure) {
    const message = (failure instanceof Error ? failure.message : "Falha ao processar mensagem").slice(0, 500);
    await db.from("whatsapp_webhook_events").update({ processing_error: message, next_retry_at: new Date(Date.now() + 3600000).toISOString() }).eq("id", event.id);
    throw failure;
  }
}

async function processPendingInbound(db: Db, limit: number): Promise<void> {
  const { data: messages, error } = await db.from("whatsapp_inbound_messages").select("*").in("reply_status", ["pending", "failed"]).order("received_at", { ascending: true }).limit(limit);
  if (error) throw error;
  if (!messages?.length) return;
  const { data: orders, error: ordersError } = await db.from("orders").select("order_code, status, shipping_status, tracking_code, cancelled_at, customer_phone, created_at").order("created_at", { ascending: false }).limit(50);
  if (ordersError) throw ordersError;
  for (const message of messages) {
    const body = typeof message.payload === "object" && message.payload && "text" in message.payload
      ? (message.payload as { text?: { body?: string } }).text?.body ?? "" : "";
    let text: string;
    if (isOptOutText(body)) {
      const now = new Date().toISOString();
      const { error: optOutError } = await db.from("whatsapp_contacts").upsert({ phone: message.phone, opted_out_at: now, updated_at: now }, { onConflict: "phone" });
      if (optOutError) throw optOutError;
      await db.from("shopping_bags").update({ whatsapp_reminder_at: null }).eq("whatsapp_phone", message.phone);
      text = "Tudo bem. Você não receberá mais lembretes de sacola nem avisos automáticos da Unnixa neste número. Se quiser voltar, autorize novamente na sacola.";
    } else {
      const order = (orders ?? []).find((candidate) => normalizeWhatsAppPhone(candidate.customer_phone) === normalizeWhatsAppPhone(message.phone)) ?? null;
      text = orderReply(order);
    }
    const result = await sendText(db, { dedupeKey: `reply:${message.id}`, phone: message.phone, kind: isOptOutText(body) ? "opt_out" : "reply", text });
    const replyStatus = result.state === "accepted" ? "accepted" as const : result.state === "skipped" ? "skipped" as const : "failed" as const;
    const { error: writeError } = await db.from("whatsapp_inbound_messages").update({ reply_status: replyStatus, reply_provider_message_id: result.providerId, reply_error: result.error }).eq("id", message.id);
    if (writeError) throw writeError;
  }
}

async function reconcileEarlyStatuses(db: Db, providerId: string): Promise<void> {
  const { data: events, error } = await db.from("whatsapp_webhook_events").select("id, payload").eq("event", "whatsapp.status").is("processed_at", null).order("received_at", { ascending: true }).limit(20);
  if (error) return;
  for (const event of events ?? []) {
    if ((payloadValue(event.payload)?.statuses ?? []).some((status) => status.id === providerId)) {
      await db.from("whatsapp_webhook_events").update({ next_retry_at: new Date().toISOString() }).eq("id", event.id);
      await processWebhookEvent(db, event.id).catch((failure) => console.error("Early WhatsApp status reconciliation failed", failure));
    }
  }
}

/** Hourly recovery for replies/statuses and the single abandoned-cart reminder. */
export async function recoverWhatsApp(db: Db): Promise<{ reminders: number; events: number }> {
  const { data: events, error } = await db.from("whatsapp_webhook_events").select("id").is("processed_at", null).lte("next_retry_at", new Date().toISOString()).order("received_at", { ascending: true }).limit(3);
  if (error) throw error;
  for (const event of events ?? []) await processWebhookEvent(db, event.id).catch((failure) => console.error("WhatsApp event recovery failed", failure));
  await processPendingInbound(db, 1);
  const reminders = await processCartReminders(db);
  return { reminders, events: events?.length ?? 0 };
}
