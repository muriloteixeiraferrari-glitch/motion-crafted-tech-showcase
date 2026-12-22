import { z } from "zod";
import { orderStatusLabel, shippingStatusLabel } from "./operations";

export const CART_REMINDER_DELAY_MS = 8 * 60 * 60 * 1000;
export const INACTIVE_CUSTOMER_DELAY_MS = 30 * 86400000;
export const CART_COUPON_END = "2027-01-01T03:00:00.000Z";

export function whatsappConsentMessage(requestId: string, allowed: boolean): string {
  return `UNNIXA ${allowed ? "AUTORIZAR" : "PARAR"} ${requestId}`;
}

export function isWhatsAppConsentMessage(body: string): boolean {
  return /^UNNIXA (AUTORIZAR|PARAR) [0-9A-F]{8}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{12}$/.test(body.trim().toUpperCase());
}

/** Meta requires digits only, including the country code. Brazilian local numbers get 55. */
export function normalizeWhatsAppPhone(value: string): string | null {
  const input = value.trim();
  let digits = input.replace(/\D/g, "");
  if ((digits.length === 10 || digits.length === 11) && !input.startsWith("+")) digits = `55${digits}`;
  return /^[0-9]{10,15}$/.test(digits) ? digits : null;
}

export function cartReminderAt(now: Date): string {
  return new Date(now.getTime() + CART_REMINDER_DELAY_MS).toISOString();
}

export function cartCouponAt(now: Date): "NATAL10" | null {
  return now.getTime() < Date.parse(CART_COUPON_END) ? "NATAL10" : null;
}

export function marketingAllowed(contact: { opted_in_at: string | null; opted_out_at: string | null } | null): boolean {
  if (!contact?.opted_in_at) return false;
  return !contact.opted_out_at || Date.parse(contact.opted_in_at) > Date.parse(contact.opted_out_at);
}

const statusRank: Record<string, number> = { pending: 0, accepted: 1, sent: 2, delivered: 3, read: 4, failed: 4, skipped: 0 };
export function nextDeliveryStatus(current: string, incoming: string): string {
  if (incoming === "failed" && ["delivered", "read"].includes(current)) return current;
  return (statusRank[incoming] ?? 0) >= (statusRank[current] ?? 0) ? incoming : current;
}

export type TrackedOrder = {
  order_code: string;
  status: string;
  shipping_status: string | null;
  tracking_code: string | null;
  cancelled_at: string | null;
};

export function orderReply(order: TrackedOrder | null): string {
  if (!order) return "Olá! Sou o assistente da Unnixa. Não encontrei um pedido ligado a este número. Confira se você está usando o mesmo telefone informado na compra. Para acessar sua conta: https://unnixa.com.br/conta";
  if (order.cancelled_at || order.status === "cancelled") return `Seu pedido ${order.order_code} está cancelado. Se precisar de ajuda, fale com a Unnixa por aqui.`;
  const situation = order.shipping_status
    ? (shippingStatusLabel[order.shipping_status] ?? `Situação informada pela transportadora: ${order.shipping_status}`)
    : (orderStatusLabel[order.status] ?? `Situação do pedido: ${order.status}`);
  return [
    `Pedido ${order.order_code}: ${situation}.`,
    order.tracking_code ? `Código de rastreio: ${order.tracking_code}.` : "Ainda não há código de rastreio disponível.",
    "Acompanhe os detalhes em https://unnixa.com.br/conta",
  ].join("\n");
}

export function isOptOutText(value: string): boolean {
  const normalized = value.trim().toLocaleLowerCase("pt-BR").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  return ["sair", "parar", "cancelar mensagens", "nao quero mensagens"].includes(normalized);
}

const whatsappMessage = z.object({
  id: z.string().min(1).max(200),
  from: z.string().min(8).max(20),
  type: z.string().optional(),
  text: z.object({ body: z.string().max(4096) }).optional(),
}).passthrough();
const whatsappStatus = z.object({
  id: z.string().min(1).max(200),
  status: z.enum(["sent", "delivered", "read", "failed"]),
  recipient_id: z.string().optional(),
  timestamp: z.string().regex(/^\d+$/).optional(),
  errors: z.array(z.object({ code: z.number().optional(), title: z.string().optional(), message: z.string().optional() }).passthrough()).optional(),
}).passthrough();
export const whatsappPayloadSchema = z.object({
  entry: z.array(z.object({
    changes: z.array(z.object({
      field: z.string().optional(),
      value: z.object({
        messages: z.array(whatsappMessage).optional(),
        statuses: z.array(whatsappStatus).optional(),
        message_echoes: z.array(whatsappMessage).optional(),
      }).passthrough(),
    }).passthrough()),
  }).passthrough()),
}).passthrough();

export function payloadValue(payload: unknown) {
  return whatsappPayloadSchema.parse(payload).entry[0]?.changes[0]?.value;
}

export function providerTimestamp(value: string | undefined): string {
  const seconds = Number(value);
  return Number.isFinite(seconds) && seconds > 0 ? new Date(seconds * 1000).toISOString() : new Date().toISOString();
}

export function canSendCartReminder(input: { reminderAt: string | null; remindedAt: string | null; quantity: number; hasPaidOrder: boolean }, now: Date): boolean {
  return !!input.reminderAt && Date.parse(input.reminderAt) <= now.getTime() && !input.remindedAt && input.quantity > 0 && !input.hasPaidOrder;
}
export function canSendInactiveReminder(input: { latestOrderId: string | null; queuedOrderId: string; paidAt: string | null }, now: Date): boolean {
  return input.latestOrderId === input.queuedOrderId && !!input.paidAt && Date.parse(input.paidAt) <= now.getTime() - INACTIVE_CUSTOMER_DELAY_MS;
}

/** Provider errors can contain customer identifiers; expose only known, safe next steps. */
export function whatsappIssueMessage(error: string): string {
 if (error.includes('currency is not configured')) return 'Configure a moeda da conta WhatsApp Business na área de pagamentos do WhatsApp Manager. A Meta bloqueou este aviso até essa configuração.';
 return 'Há uma pendência no envio. Confira os modelos e a conexão antes de tentar novamente.';
}
