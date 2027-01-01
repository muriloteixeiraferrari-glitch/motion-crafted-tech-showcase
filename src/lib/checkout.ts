import { couponCodeSchema } from "@/lib/coupon";
import { z } from "zod";
import { formatBRL } from "@/lib/catalog";

export const STORE_ORIGIN = "Rua das Artes, 691, Franca-SP, Brasil";
export const STORE_WHATSAPP = "+5516992852287";

/** Brazilian CPF with valid check digits; returns only the 11 digits. */
export function isValidCpf(value: string): boolean {
  const digits = value.replace(/\D/g, "");
  if (digits.length !== 11 || /^(\d)\1{10}$/.test(digits)) return false;
  const nums = digits.split("").map(Number);
  for (const size of [9, 10]) {
    let sum = 0;
    for (let i = 0; i < size; i++) sum += (nums[i] ?? 0) * (size + 1 - i);
    const check = ((sum * 10) % 11) % 10;
    if (check !== nums[size]) return false;
  }
  return true;
}
export const cpfSchema = z.string().trim().refine(isValidCpf, "CPF inválido").transform((value) => value.replace(/\D/g, ""));

export const deliveryAddressSchema = z.object({
  customerName: z.string().trim().min(3).max(100),
  customerPhone: z.string().trim().min(10).max(20),
  customerDocument: cpfSchema,
  customerEmail: z.string().trim().email("E-mail inválido").max(120),
  postalCode: z.string().trim().regex(/^\d{5}-?\d{3}$/, "CEP inválido"),
  street: z.string().trim().min(2).max(120),
  streetNumber: z.string().trim().min(1).max(15),
  complement: z.string().trim().max(100),
  neighborhood: z.string().trim().min(2).max(100),
  city: z.string().trim().min(2).max(100),
  state: z.string().trim().length(2).transform((value) => value.toUpperCase()),
});

export type DeliveryAddress = z.infer<typeof deliveryAddressSchema>;

export const postalCodeEstimateSchema = deliveryAddressSchema.pick({ postalCode: true });

export const PICKUP_SERVICE_ID = "unnixa-pickup";
export const PICKUP_WHATSAPP = "573219409706";
export type HomeType = "house" | "apartment";
export const APARTMENT_REQUIRED = "Informe o número do apartamento e o bloco, se houver.";
export const deliveryQuoteSchema = deliveryAddressSchema.extend({ deliveryMethod: z.enum(["shipping", "pickup"]).default("shipping"), homeType: z.enum(["house", "apartment"]).optional() })
  .refine((data) => data.deliveryMethod === "pickup" || data.homeType !== "apartment" || data.complement.length > 0, { path: ["complement"], message: APARTMENT_REQUIRED });
export function isPickupQuote(quote: { shipping_service_id?: string | null; shipping_service?: string | null } | null | undefined) {
  return quote?.shipping_service_id === PICKUP_SERVICE_ID || quote?.shipping_service === "Retirada pessoal";
}
export function pickupWhatsAppUrl(order: { orderCode: string; customerName: string; customerPhone: string; formattedAddress: string; totalCents: number; items: Array<{ name: string; quantity: number }> }, confirmed = true) {
  const text = [`Olá, Unnixa! Quero combinar a retirada pessoal do pedido ${order.orderCode}.`, confirmed ? "Pagamento confirmado pela loja." : "Por favor, confira o pagamento antes de combinar a retirada.", `Nome: ${order.customerName}`, `Telefone: ${order.customerPhone}`, `Endereço do cliente: ${order.formattedAddress}`, "Itens:", ...order.items.map(item => `• ${item.quantity}x ${item.name}`), "Retirada pessoal — sem frete.", `Total: ${formatBRL(order.totalCents)}`, "Por favor, confirme o local e o horário de retirada."].join("\n");
  return `https://wa.me/${PICKUP_WHATSAPP}?text=${encodeURIComponent(text)}`;
}

export type ShippingQuote = {
  quoteId: string;
  service: string;
  carrier: string;
  minBusinessDays: number;
  maxBusinessDays: number;
  priceCents: number;
  note: string;
  formattedAddress: string;
  deliveryMethod?: "shipping" | "pickup";
};

export type ShippingQuoteResult =
  | { ok: true; quotes: ShippingQuote[] }
  | { ok: false; error: string };

export const createOrderSchema = z.object({
  customerName: z.string().trim().min(3).max(100),
  customerPhone: z.string().trim().min(10).max(20),
  customerDocument: cpfSchema,
  customerEmail: z.string().trim().email().max(120),
  quoteId: z.string().uuid(),
  items: z.array(z.object({
    productId: z.string().trim().min(1).max(80),
    quantity: z.number().int().min(1).max(10),
    color: z.string().trim().min(1).max(20).optional(),
  })).min(1).max(20),
  couponCode: couponCodeSchema.optional(),
});

export type CreatedOrder = {
  orderId: string;
  orderCode: string;
  customerName: string;
  customerPhone: string;
  formattedAddress: string;
  subtotalCents: number;
  shippingCents: number;
  couponCode: string | null;
  discountCents: number;
  shippingService: string;
  totalCents: number;
  minBusinessDays: number;
  maxBusinessDays: number;
  items: Array<{ productId: string; name: string; quantity: number; unitPriceCents: number }>;
  /** Mercado Pago Pix; null means the static Pix with manual confirmation is shown instead. */
  mercadoPago: { qrCode: string; qrBase64: string; expiresAt: string } | null;
  deliveryMethod?: "shipping" | "pickup";
};

export type CreateOrderResult =
  | { ok: true; order: CreatedOrder }
  | { ok: false; error: string };

export function formatAddress(address: {
  street: string;
  street_number: string;
  complement: string | null;
  neighborhood: string;
  city: string;
  state: string;
  postal_code: string;
}): string {
  return [
    `${address.street}, ${address.street_number}${address.complement ? ` — ${address.complement}` : ""}`,
    address.neighborhood,
    `${address.city}-${address.state}`,
    `CEP ${address.postal_code}`,
  ].join(", ");
}

export function orderWhatsAppUrl(order: CreatedOrder): string {
  if (order.deliveryMethod === "pickup") return pickupWhatsAppUrl(order, false);
  const items = order.items.map((item) =>
    `• ${item.quantity}x ${item.name} — ${formatBRL(item.unitPriceCents * item.quantity)}`,
  ).join("\n");
  const message = [
    `Olá! Acabei de fazer o Pix do pedido ${order.orderCode}.`,
    "",
    "ITENS",
    items,
    "",
    `Entrega: ${order.formattedAddress}`,
    `Cliente: ${order.customerName}`,
    `Telefone: ${order.customerPhone}`,
    ...(order.couponCode ? [`Cupom ${order.couponCode}: -${formatBRL(order.discountCents)}`] : []),
    `Frete: ${formatBRL(order.shippingCents)} — ${order.shippingService}`,
    `Prazo estimado: ${order.minBusinessDays} a ${order.maxBusinessDays} dias úteis`,
    `Total: ${formatBRL(order.totalCents)}`,
    "",
    "Vou enviar o comprovante para muriloteixeiraferrari@gmail.com.",
  ].join("\n");
  return `https://wa.me/${STORE_WHATSAPP.replace(/\D/g, "")}?text=${encodeURIComponent(message)}`;
}

/** A buyer report never confirms funds and never overwrites a settled order. */
export function paymentReportFor(status: string, now: string) {
  return status === "awaiting_payment" ? { status: "payment_reported", payment_reported_at: now } : null;
}
