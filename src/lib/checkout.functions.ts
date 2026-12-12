import { createServerFn, setResponseHeader } from "@tanstack/react-start";
import { z } from "zod";
import { productById, subtotalFor } from "@/lib/catalog";
import {
  createOrderSchema,
  deliveryAddressSchema,
  formatAddress,
  shippingEstimateSchema,
  shippingPriceFor,
  STORE_ORIGIN,
  type CreateOrderResult,
  type ShippingQuoteResult,
} from "@/lib/checkout";

export const estimateDelivery = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => deliveryAddressSchema.parse(input))
  .handler(async ({ data }): Promise<ShippingQuoteResult> => {
    setResponseHeader("Cache-Control", "private, no-store");
    try {
      // Evita cobrar IA antes de existir uma regra comercial para o frete.
      shippingPriceFor(1);
      const { streamResponse } = await import("@lovable.dev/ai-gateway");
      const stream = await streamResponse({
        model: "openai/gpt-6-astra",
        input: [{
          role: "user",
          content: `Estime uma entrega rodoviária no Brasil. Origem: ${STORE_ORIGIN}. Destino: ${data.street}, ${data.streetNumber}, ${data.neighborhood}, ${data.city}-${data.state}, CEP ${data.postalCode}. Informe distância rodoviária aproximada em km e prazo realista em dias úteis para uma pequena encomenda. Não invente serviço de transportadora nem data garantida. A nota deve ser curta, em português, deixando claro que é uma estimativa.`,
        }],
        text: {
          format: {
            type: "json_schema",
            name: "delivery_estimate",
            strict: true,
            schema: {
              type: "object",
              properties: {
                distanceKm: { type: "number" },
                minBusinessDays: { type: "integer" },
                maxBusinessDays: { type: "integer" },
                note: { type: "string" },
              },
              required: ["distanceKm", "minBusinessDays", "maxBusinessDays", "note"],
              additionalProperties: false,
            },
          },
        },
      });
      let output = "";
      for await (const event of stream) {
        if (event.type === "response.output_text.delta") output += event.delta;
      }
      const estimate = shippingEstimateSchema.parse(JSON.parse(output));
      const priceCents = shippingPriceFor(estimate.distanceKm);
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: quote, error } = await supabaseAdmin.from("delivery_quotes").insert({
        postal_code: data.postalCode,
        street: data.street,
        street_number: data.streetNumber,
        complement: data.complement || null,
        neighborhood: data.neighborhood,
        city: data.city,
        state: data.state,
        distance_km: estimate.distanceKm,
        min_business_days: estimate.minBusinessDays,
        max_business_days: estimate.maxBusinessDays,
        price_cents: priceCents,
        ai_note: estimate.note,
      }).select("id").single();
      if (error) throw error;
      return {
        ok: true,
        quote: {
          quoteId: quote.id,
          ...estimate,
          priceCents,
          formattedAddress: `${data.street}, ${data.streetNumber}${data.complement ? ` — ${data.complement}` : ""}, ${data.neighborhood}, ${data.city}-${data.state}, CEP ${data.postalCode}`,
        },
      };
    } catch (error) {
      console.error("Delivery estimate failed", error);
      const message = error instanceof Error && error.message.includes("não foi configurado")
        ? error.message
        : "Não consegui calcular a entrega agora. Confira o endereço e tente novamente.";
      return { ok: false, error: message };
    }
  });

export const createOrder = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => createOrderSchema.parse(input))
  .handler(async ({ data }): Promise<CreateOrderResult> => {
    setResponseHeader("Cache-Control", "private, no-store");
    try {
      if (data.items.some((item) => !productById(item.productId))) {
        return { ok: false, error: "Um produto da sacola não está mais disponível." };
      }
      const subtotalCents = subtotalFor(data.items);
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: quote, error: quoteError } = await supabaseAdmin
        .from("delivery_quotes")
        .select("id, postal_code, street, street_number, complement, neighborhood, city, state, distance_km, min_business_days, max_business_days, price_cents")
        .eq("id", data.quoteId)
        .gt("expires_at", new Date().toISOString())
        .single();
      if (quoteError || !quote) return { ok: false, error: "A estimativa de entrega expirou. Calcule novamente." };

      const shippingCents = quote.price_cents;
      const totalCents = subtotalCents + shippingCents;
      const orderCode = `NEX-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
      const { data: order, error: orderError } = await supabaseAdmin.from("orders").insert({
        order_code: orderCode,
        quote_id: quote.id,
        customer_name: data.customerName,
        customer_phone: data.customerPhone,
        subtotal_cents: subtotalCents,
        shipping_cents: shippingCents,
        total_cents: totalCents,
      }).select("id, order_code").single();
      if (orderError) throw orderError;

      const itemRows = data.items.map((item) => {
        const product = productById(item.productId)!;
        return {
          order_id: order.id,
          product_id: product.id,
          product_name: product.name,
          unit_price_cents: product.priceCents,
          quantity: item.quantity,
          line_total_cents: product.priceCents * item.quantity,
        };
      });
      const { error: itemsError } = await supabaseAdmin.from("order_items").insert(itemRows);
      if (itemsError) {
        await supabaseAdmin.from("orders").delete().eq("id", order.id);
        throw itemsError;
      }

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
          totalCents,
          distanceKm: Number(quote.distance_km),
          minBusinessDays: quote.min_business_days,
          maxBusinessDays: quote.max_business_days,
          items: data.items.map((item) => {
            const product = productById(item.productId)!;
            return { productId: product.id, name: product.name, quantity: item.quantity, unitPriceCents: product.priceCents };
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
    setResponseHeader("Cache-Control", "private, no-store");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("orders").update({
      status: "payment_reported",
      payment_reported_at: new Date().toISOString(),
    }).eq("id", data.orderId).eq("status", "awaiting_payment");
    if (error) {
      console.error("Payment report failed", error);
      return { ok: false as const };
    }
    return { ok: true as const };
  });
