import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { assertColors, itemName, productById, productNameWithoutColor, subtotalFor } from "@/lib/catalog";
import { assertAvailable } from "./availability";
import { bagFingerprint, bagItemsSchema } from "@/lib/bag";
import { carrierOptions, ORIGIN_POSTAL_CODE, shippingPackages } from "@/lib/shipping";
import { couponCodeSchema } from "@/lib/coupon";
import { normalizeWhatsAppPhone, marketingAllowed } from "./whatsapp";
import { orderOwnerFor } from "@/lib/account";
import { createOrderSchema, deliveryQuoteSchema, formatAddress, isPickupQuote, PICKUP_SERVICE_ID, paymentReportFor, type CreateOrderResult, type ShippingQuoteResult } from "@/lib/checkout";

export const estimateDelivery = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => deliveryQuoteSchema.parse(input))
  .handler(async ({ data }): Promise<ShippingQuoteResult> => {
    try {
      const { currentBag } = await import("./bag.server");
      const bag = await currentBag();
      if (!bag.items.length) return { ok: false, error: "Adicione um produto à sacola antes de calcular o frete." };
      const { readAvailability } = await import("./availability.server");
      try { assertColors(bag.items); assertAvailable(bag.items, await readAvailability(bag.db)); } catch (error) { return { ok: false, error: error instanceof Error ? error.message : "Produto indisponível." }; }
      try {
        const { checkExcelStock } = await import('./excel-stock.server');
        await checkExcelStock(bag.db, bag.items);
      } catch (error) { return { ok: false, error: error instanceof Error ? error.message : "Estoque indisponível." }; }
      if (data.deliveryMethod === "pickup") {
        const { data: quote, error } = await bag.db.from("delivery_quotes").insert({
          bag_id: bag.id, quoted_items: bag.items, postal_code: data.postalCode, street: data.street, street_number: data.streetNumber,
          complement: data.complement || null, neighborhood: data.neighborhood, city: data.city, state: data.state,
          min_business_days: 0, max_business_days: 0, price_cents: 0, shipping_service: "Retirada pessoal", shipping_service_id: PICKUP_SERVICE_ID, shipping_carrier: "Unnixa",
        }).select("id").single();
        if (error || !quote) throw error ?? new Error("Retirada não registrada");
        return { ok: true, quotes: [{ quoteId: quote.id, service: "Retirada pessoal", carrier: "Unnixa", minBusinessDays: 0, maxBusinessDays: 0, priceCents: 0, deliveryMethod: "pickup", note: "Combine a retirada pelo WhatsApp após o pagamento confirmado.", formattedAddress: formatAddress({ street: data.street, street_number: data.streetNumber, complement: data.complement || null, neighborhood: data.neighborhood, city: data.city, state: data.state, postal_code: data.postalCode }) }] };
      }
      // Colors of one product share the same package, so they are quoted together.
      const units = new Map<string, number>();
      for (const item of bag.items) units.set(item.productId, (units.get(item.productId) ?? 0) + item.quantity);
      const products = [...units].map(([productId, quantity]) => {
        const product = productById(productId);
        const measurements = shippingPackages[productId];
        if (!product || !measurements) throw new Error("MISSING_PACKAGE");
        return { id: product.id, ...measurements, insurance_value: product.priceCents / 100, quantity };
      });
      const key = process.env["UDC_MELHOR_ENVIO_API_KEY"];
      const lovableKey = process.env["LOVABLE_API_KEY"];
      if (!key || !lovableKey) return { ok: false, error: "O Melhor Envio ainda não está conectado. Fale com a loja." };
      const response = await fetch("https://connector-gateway.lovable.dev/udc_melhor_envio/api/v2/me/shipment/calculate", {
        method: "POST",
        headers: { Authorization: `Bearer ${lovableKey}`, "X-Connection-Api-Key": key, "Content-Type": "application/json", Accept: "application/json", "User-Agent": "Unnixa (muriloteixeiraferrari@gmail.com)" },
        body: JSON.stringify({ from: { postal_code: ORIGIN_POSTAL_CODE }, to: { postal_code: data.postalCode.replace(/\D/g, "") }, products, options: { receipt: false, own_hand: false } }),
      });
      if (!response.ok) {
        console.error("Melhor Envio quote rejected", response.status, await response.text());
        return { ok: false, error: `Não foi possível consultar o Melhor Envio agora (código ${response.status}). Tente novamente ou fale com a loja.` };
      }
      const options = carrierOptions(await response.json());
      if (!options.length) return { ok: false, error: "Nenhuma transportadora disponível para este CEP e pacote. Fale com a loja." };
      const rows = options.map((option) => ({
        bag_id: bag.id, quoted_items: bag.items,
        postal_code: data.postalCode, street: data.street, street_number: data.streetNumber, complement: data.complement || null, neighborhood: data.neighborhood, city: data.city, state: data.state,
        min_business_days: option.minBusinessDays, max_business_days: option.maxBusinessDays, price_cents: option.priceCents,
        shipping_service: option.service, shipping_service_id: option.serviceId, shipping_carrier: option.carrier,
      }));
      const { data: quotes, error } = await bag.db.from("delivery_quotes").insert(rows).select("id, shipping_service, shipping_carrier, min_business_days, max_business_days, price_cents");
      if (error) throw error;
      return { ok: true, quotes: quotes.map((quote) => ({ quoteId: quote.id, service: quote.shipping_service ?? "", carrier: quote.shipping_carrier ?? "", minBusinessDays: quote.min_business_days, maxBusinessDays: quote.max_business_days, priceCents: quote.price_cents, note: "Cotação do Melhor Envio. Prazo estimado a partir da postagem; etiqueta adquirida pela loja separadamente.", formattedAddress: `${data.street}, ${data.streetNumber}, ${data.neighborhood}, ${data.city}-${data.state}, CEP ${data.postalCode}` })) };
    } catch (error) {
      if (error instanceof Error && error.message === "MISSING_PACKAGE") return { ok: false, error: "As medidas de envio de um produto da sacola ainda não foram cadastradas. Escolha retirada pessoal ou fale com a loja." };
      console.error("Shipping quote failed");
      return { ok: false, error: "Não consegui calcular o frete. Confira o endereço e tente novamente." };
    }
  });

export const createOrder = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => createOrderSchema.parse(input))
  .handler(async ({ data }): Promise<CreateOrderResult> => {
    try {
      if (data.items.some((item) => !productById(item.productId))) {
        return { ok: false, error: "Um produto da sacola não está mais disponível." };
      }
      try { assertColors(data.items); } catch (error) { return { ok: false, error: error instanceof Error ? error.message : "Escolha a cor do produto." }; }
      const subtotalCents = subtotalFor(data.items);
      const { currentBag } = await import("./bag.server");
      const bag = await currentBag();
      const supabaseAdmin = bag.db;
      const { readAvailability } = await import("./availability.server");
      try { assertAvailable(data.items, await readAvailability(bag.db)); } catch (error) { return { ok: false, error: error instanceof Error ? error.message : "Produto indisponível." }; }
      if (bagFingerprint(bag.items) !== bagFingerprint(data.items)) return { ok: false, error: "A sacola mudou. Calcule o frete novamente." };
      const { data: quote, error: quoteError } = await supabaseAdmin
        .from("delivery_quotes")
        .select("id, postal_code, street, street_number, complement, neighborhood, city, state, distance_km, min_business_days, max_business_days, price_cents, quoted_items, shipping_service, shipping_service_id, shipping_carrier")
        .eq("id", data.quoteId)
        .eq("bag_id", bag.id)
        .gt("expires_at", new Date().toISOString())
        .single();
      if (quoteError || !quote) return { ok: false, error: "A estimativa de entrega expirou. Calcule novamente." };

      if (bagFingerprint(bagItemsSchema.parse(quote.quoted_items)) !== bagFingerprint(data.items)) return { ok: false, error: "Os produtos mudaram. Calcule o frete novamente." };
      const pickup = isPickupQuote(quote);
      const shippingCents = pickup ? 0 : quote.price_cents;
      const { buyerUserId } = await import("./account.server");
      const userId = await buyerUserId(supabaseAdmin);
      let coupon: { code: string; discountCents: number } | null = null;
      if (data.couponCode) {
        const { resolveCoupon } = await import("./coupon.server");
        const result = await resolveCoupon(supabaseAdmin, data.couponCode, subtotalCents, { userId });
        if (!result.ok) return { ok: false, error: result.error };
        coupon = { code: result.code, discountCents: result.discountCents };
      }
      const discountCents = coupon?.discountCents ?? 0;
      const totalCents = subtotalCents - discountCents + shippingCents;
      const phone = normalizeWhatsAppPhone(data.customerPhone);
      const { data: consent, error: consentError } = phone
        ? await supabaseAdmin.from("whatsapp_contacts").select("opted_in_at, opted_out_at").eq("phone", phone).maybeSingle()
        : { data: null, error: null };
      if (consentError) throw consentError;
      const { data: verifiedConsent, error: verifiedConsentError } = await supabaseAdmin.from("whatsapp_consent_requests").select("id").eq("bag_id", bag.id).eq("phone", phone ?? "").eq("allowed", true).not("confirmed_at", "is", null).maybeSingle();
      if (verifiedConsentError) throw verifiedConsentError;
      const orderCode = `NEX-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
      const orderRow = {
        ...orderOwnerFor(userId),
        order_code: orderCode,
        bag_id: bag.id,
        quote_id: quote.id,
        customer_name: data.customerName,
        customer_phone: phone ?? data.customerPhone,
        whatsapp_notifications: !!verifiedConsent && marketingAllowed(consent),
        customer_document: data.customerDocument,
        customer_email: data.customerEmail,
        subtotal_cents: subtotalCents,
        shipping_cents: shippingCents,
        total_cents: totalCents,
        coupon_code: coupon?.code ?? null,
        discount_cents: discountCents,
      };

      const itemRows = data.items.map((item) => {
        const product = productById(item.productId)!;
        return {
          product_id: product.id,
          product_name: itemName(product, item.color),
          unit_price_cents: product.priceCents,
          quantity: item.quantity,
          line_total_cents: product.priceCents * item.quantity,
        };
      });
      const { readExcelStock } = await import('./excel-stock.server');
      let snapshot;
      try { snapshot = await readExcelStock(supabaseAdmin); }
      catch (error) { return { ok: false, error: error instanceof Error ? error.message : "Estoque indisponível." }; }
      const saved = await supabaseAdmin.rpc('create_stock_order', {
        p_order: orderRow, p_items: itemRows, p_stock: snapshot.stock, p_applied: snapshot.applied, p_checked_at: snapshot.checkedAt,
      });
      if (saved.error) throw saved.error;
      const limit = z.object({error:z.literal('STOCK_LIMIT'),product:z.string(),available:z.number()}).safeParse(saved.data);
      if (limit.success) {
        const { stockLimitMessage } = await import('./excel-stock');
        return {ok:false,error:stockLimitMessage(productNameWithoutColor(limit.data.product),limit.data.available)};
      }
      const order = z.object({id:z.string().uuid(),order_code:z.string()}).parse(saved.data);
      const { createPixForOrder } = await import("./mercadopago.server");
      const mercadoPago = await createPixForOrder(supabaseAdmin, { id: order.id, order_code: order.order_code, total_cents: totalCents, customer_email: data.customerEmail, customer_name: data.customerName, customer_document: data.customerDocument });

      return {
        ok: true,
        order: {
          orderId: order.id,
          orderCode: order.order_code,
          customerName: data.customerName,
          customerPhone: data.customerPhone,
          formattedAddress: formatAddress(quote),
          subtotalCents,
          shippingCents,
          couponCode: coupon?.code ?? null,
          discountCents,
          totalCents,
          shippingService: `${quote.shipping_carrier} ${quote.shipping_service}`,
          deliveryMethod: pickup ? "pickup" : "shipping",
          minBusinessDays: quote.min_business_days,
          maxBusinessDays: quote.max_business_days,
          mercadoPago,
          items: data.items.map((item) => {
            const product = productById(item.productId)!;
            return { productId: product.id, name: itemName(product, item.color), quantity: item.quantity, unitPriceCents: product.priceCents };
          }),
        },
      };
    } catch (error) {
      console.error("Order creation failed", error);
      return { ok: false, error: "Não consegui salvar o pedido. Tente novamente antes de pagar." };
    }
  });

export const reportOrderPayment = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({ orderId: z.string().uuid() }).parse(input))
  .handler(async ({ data }) => {
    const { currentBag } = await import("./bag.server");
    const bag = await currentBag();
    const { data: order, error: readError } = await bag.db.from("orders").select("status, shipping_cart_id, cancellation_requested_at, cancelled_at").eq("id", data.orderId).eq("bag_id", bag.id).maybeSingle();
    if (readError || !order) return { ok: false as const };
    if (order.cancelled_at || order.cancellation_requested_at || !["awaiting_payment", "payment_reported", "paid"].includes(order.status)) return { ok: false as const };
    const changes = paymentReportFor(order.status, new Date().toISOString());
    if (!changes) return { ok: true as const };
    const { error } = await bag.db.from("orders").update(changes).eq("id", data.orderId).eq("bag_id", bag.id).eq("status", "awaiting_payment");
    if (error) {
      console.error("Payment report failed");
      return { ok: false as const };
    }
    return { ok: true as const };
  });

export const checkCoupon = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ code: couponCodeSchema }).parse(input))
  .handler(async ({ data, context }): Promise<{ ok: true; code: string; discountCents: number } | { ok: false; error: string }> => {
    const { currentBag } = await import("./bag.server");
    const bag = await currentBag();
    const { resolveCoupon } = await import("./coupon.server");
    return resolveCoupon(bag.db, data.code, subtotalFor(bag.items), { userId: context.userId });
  });

/** Polled by the Pix screen: asks Mercado Pago about this visitor's order and returns its state. */
export const getOrderPaymentStatus = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({ orderId: z.string().uuid() }).parse(input))
  .handler(async ({ data }) => {
    const { currentBag } = await import("./bag.server");
    const bag = await currentBag();
    const read = () => bag.db.from("orders").select("status, mp_payment_id, cancelled_at").eq("id", data.orderId).eq("bag_id", bag.id).maybeSingle();
    const { data: order } = await read();
    if (!order) return { status: null, pickupWhatsAppUrl: null, orderCode: null, totalCents: null };
    if (!order.cancelled_at && ["awaiting_payment", "payment_reported"].includes(order.status)) {
      const { checkOrderPayment } = await import("./mercadopago.server");
      await checkOrderPayment(bag.db, data.orderId).catch((error) => console.error("Payment check failed", error));
      const { readPickupPayment } = await import("./pickup.server");
      return readPickupPayment(bag.db, bag.id, data.orderId);
    }
    const { readPickupPayment } = await import("./pickup.server");
    return readPickupPayment(bag.db, bag.id, data.orderId);
  });

export const getPickupPaymentReturn = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({ orderCode: z.string().min(1).max(80) }).parse(input))
  .handler(async ({ data }) => {
    const { currentBag } = await import("./bag.server");
    const bag = await currentBag();
    const { data: order, error } = await bag.db.from("orders").select("id, status, cancelled_at, delivery_quotes(shipping_service_id)").eq("order_code", data.orderCode).eq("bag_id", bag.id).maybeSingle();
    // Shipping orders are checked too, so a card payment confirmed on return is known; only pickup gets a WhatsApp URL.
    if (error || !order) return { status: null, pickupWhatsAppUrl: null, orderCode: null, totalCents: null };
    if (!order.cancelled_at && ["awaiting_payment", "payment_reported"].includes(order.status)) {
      const { checkOrderPayment } = await import("./mercadopago.server");
      await checkOrderPayment(bag.db, order.id).catch(() => undefined);
    }
    const { readPickupPayment } = await import("./pickup.server");
    return readPickupPayment(bag.db, bag.id, order.id);
  });

/** Opens Mercado Pago's own page for credit or debit card payment of this visitor's order. */
export const startCardPayment = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({ orderId: z.string().uuid(), origin: z.string().max(200).optional() }).parse(input))
  .handler(async ({ data }): Promise<{ ok: true; url: string } | { ok: false; error: string }> => {
    const { currentBag } = await import("./bag.server");
    const bag = await currentBag();
    const { data: order } = await bag.db.from("orders").select("id, order_code, total_cents, customer_email, status, cancelled_at").eq("id", data.orderId).eq("bag_id", bag.id).maybeSingle();
    if (!order || order.cancelled_at || !["awaiting_payment", "payment_reported"].includes(order.status)) return { ok: false, error: "Este pedido não pode mais ser pago." };
    try {
      const { createCardCheckout } = await import("./mercadopago.server");
      return { ok: true, url: await createCardCheckout(order, data.origin) };
    } catch (error) {
      console.error("Card checkout failed", error);
      return { ok: false, error: "Não consegui abrir o pagamento com cartão agora. Tente novamente ou pague com Pix." };
    }
  });
