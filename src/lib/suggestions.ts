import { productById, type StoreProduct } from "./catalog";

const companions: Record<string, string[]> = {
  "altomex-4-em-1": ["carregador-hmaston-y61-3", "carregador-hmaston-y61-2"],
  "fone-inova-tws": ["altomex-4-em-1", "carregador-hmaston-y61-3"],
  "caixa-som-inova": ["altomex-4-em-1", "carregador-hmaston-y61-3"],
  "cabo-hmaston-lightning": ["carregador-hmaston-y61-2", "altomex-4-em-1"],
  "cabo-hmaston-tipo-c": ["carregador-hmaston-y61-3", "altomex-4-em-1"],
  "carregador-hmaston-y61-3": ["cabo-hmaston-tipo-c", "altomex-4-em-1"],
  "carregador-hmaston-y61-2": ["cabo-hmaston-lightning", "altomex-4-em-1"],
};

/** Up to two available products that go with the bag and are not in it yet. */
export function suggestionsFor(bagIds: string[], soldOut: (id: string) => boolean): StoreProduct[] {
  const ids = new Set(bagIds.flatMap((id) => companions[id] ?? []));
  return [...ids].filter((id) => !bagIds.includes(id) && !soldOut(id)).flatMap((id) => productById(id) ?? []).slice(0, 2);
}
