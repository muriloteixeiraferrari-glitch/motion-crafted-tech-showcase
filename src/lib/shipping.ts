import { z } from "zod";
export const shippingPackageSchema = z.object({ width: z.number().positive().max(200), height: z.number().positive().max(200), length: z.number().positive().max(200), weight: z.number().positive().max(100) });
export type ShippingPackage = z.infer<typeof shippingPackageSchema>;
// Only confirmed packed measurements go here; never guess billable dimensions.
export const shippingPackages: Record<string, ShippingPackage | undefined> = {
  "altomex-4-em-1": { weight: 0.121, height: 2.5, length: 22, width: 18 },
  "fone-inova-tws": { weight: 0.075, height: 5, length: 18, width: 15 },
  "caixa-som-inova": { weight: 0.248, height: 5, length: 16, width: 10.5 },
  "cabo-hmaston-lightning": { weight: 0.033, height: 3, length: 18, width: 15 },
  "cabo-hmaston-tipo-c": { weight: 0.033, height: 3, length: 18, width: 15 },
  "carregador-hmaston-y61-3": { weight: 0.1, height: 3, length: 18, width: 15 },
  "carregador-hmaston-y61-2": { weight: 0.1, height: 3, length: 18, width: 15 },
};
export const ORIGIN_POSTAL_CODE = "14403118";
const serviceSchema = z.object({
  id: z.union([z.string(), z.number()]), name: z.string(),
  price: z.union([z.string(), z.number()]).optional(), custom_price: z.union([z.string(), z.number()]).optional(),
  delivery_time: z.number().optional(), custom_delivery_time: z.number().optional(),
  delivery_range: z.object({ min: z.number(), max: z.number() }).optional(),
  custom_delivery_range: z.object({ min: z.number(), max: z.number() }).optional(),
  company: z.object({ name: z.string() }).optional(), error: z.string().optional(),
});
export function carrierOptions(input: unknown) {
  const parsed = z.array(serviceSchema).parse(input);
  return parsed.flatMap((service) => {
    const priceCents = Math.round(Number(service.custom_price ?? service.price) * 100);
    const range = service.custom_delivery_range ?? service.delivery_range;
    const days = service.custom_delivery_time ?? service.delivery_time;
    const minBusinessDays = range?.min ?? days;
    const maxBusinessDays = range?.max ?? days;
    if (service.error || !Number.isFinite(priceCents) || priceCents < 0 || minBusinessDays == null || maxBusinessDays == null || minBusinessDays < 0 || maxBusinessDays < minBusinessDays) return [];
    return [{ serviceId: String(service.id), service: service.name, carrier: service.company?.name ?? "Transportadora", priceCents, minBusinessDays, maxBusinessDays }];
  }).sort((a, b) => a.priceCents - b.priceCents);
}
