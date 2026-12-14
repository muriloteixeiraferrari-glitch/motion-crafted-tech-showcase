import { z } from "zod";
import fonePreto from "@/assets/fone-preto.webp.asset.json";
import foneCaixa from "@/assets/fone-caixa.webp.asset.json";
import caixinhaSom from "@/assets/caixinha-som.webp.asset.json";
import kitHmaston from "@/assets/kit-hmaston.webp.asset.json";
import { cpfSchema } from "@/lib/checkout";

export type ComingSoonProduct = { id: string; name: string; tag: string; desc: string; priceCents: number; oldPriceCents: number; promo: string; images: string[]; effect: "buds" | "float" | "glow" };

export const comingSoonProducts: ComingSoonProduct[] = [
  { id: "fone-inova-tws", name: "Fone Inova TWS", tag: "Sem fio 6.0 · Redução de ruído", desc: "Fone sem fio com controle por toque, redução de ruído e estojo de carga.", priceCents: 4990, oldPriceCents: 7490, promo: "Promoção de chegada", images: [foneCaixa.url, fonePreto.url], effect: "buds" },
  { id: "caixa-som-inova", name: "Caixinha de som Inova", tag: "Hi-Fi · À prova d'água IPX6", desc: "Som Hi-Fi, à prova d'água IPX6 e até 10 horas de música.", priceCents: 7990, oldPriceCents: 9990, promo: "Desconto de lançamento", images: [caixinhaSom.url], effect: "float" },
  { id: "cabo-hmaston-lightning", name: "Cabo H'Maston Lightning", tag: "1 metro · 4.8A", desc: "Cabo de 1 metro para iPhone com carga de até 4.8A.", priceCents: 1490, oldPriceCents: 1990, promo: "Promoção", images: [kitHmaston.url], effect: "glow" },
  { id: "cabo-hmaston-tipo-c", name: "Cabo H'Maston Tipo-C", tag: "1 metro · 4.8A", desc: "Cabo de 1 metro USB-C com carga de até 4.8A.", priceCents: 1490, oldPriceCents: 1990, promo: "Promoção", images: [kitHmaston.url], effect: "glow" },
  { id: "carregador-hmaston-y61-3", name: "Carregador Turbo H'Maston Y61-3", tag: "Carregador de tomada", desc: "Carregador turbo de tomada com cabo.", priceCents: 1990, oldPriceCents: 2790, promo: "Promoção", images: [kitHmaston.url], effect: "glow" },
  { id: "carregador-hmaston-y61-2", name: "Carregador Turbo H'Maston Y61-2", tag: "Carregador de tomada", desc: "Carregador turbo de tomada com cabo.", priceCents: 1990, oldPriceCents: 2790, promo: "Promoção", images: [kitHmaston.url], effect: "glow" },
];
export const comingSoonById = (id: string) => comingSoonProducts.find((p) => p.id === id);

export const reservationSchema = z.object({
  productId: z.string().refine((id) => !!comingSoonById(id), "Produto inválido"),
  quantity: z.number().int().min(1).max(5),
  customerName: z.string().trim().min(3).max(100),
  customerPhone: z.string().trim().regex(/^\D*(\d\D*){10,13}$/, "WhatsApp inválido"),
  customerEmail: z.string().trim().email("E-mail inválido").max(120),
  customerDocument: cpfSchema,
  postalCode: z.string().trim().regex(/^\d{5}-?\d{3}$/, "CEP inválido"),
  street: z.string().trim().min(2).max(120),
  streetNumber: z.string().trim().min(1).max(15),
  complement: z.string().trim().max(100),
  neighborhood: z.string().trim().min(2).max(100),
  city: z.string().trim().min(2).max(100),
  state: z.string().trim().length(2).transform((v) => v.toUpperCase()),
});
export type ReservationInput = z.input<typeof reservationSchema>;
export const reservationActionSchema = z.object({ reservationId: z.string().uuid(), action: z.enum(["mark_notified", "create_label", "cancel"]) });

/** Arrival message the owner sends on WhatsApp. */
export function arrivalMessage(name: string, product: string) {
  return `Oi, ${name.split(" ")[0]}! Aqui é da Unnixa. O seu ${product} que você reservou chegou! 🎉 Já estamos preparando o envio para o seu endereço.`;
}
