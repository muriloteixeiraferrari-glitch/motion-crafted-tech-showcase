import { z } from "zod";

export const postalCodeDigits = (value: string) => value.replace(/\D/g, "");
const responseSchema = z.object({
  logradouro: z.string(), bairro: z.string(), localidade: z.string().min(1), uf: z.string().length(2),
});
export type PostalAddress = { street: string; neighborhood: string; city: string; state: string };

export async function findPostalAddress(value: string, signal: AbortSignal): Promise<PostalAddress> {
  const cep = postalCodeDigits(value);
  if (!/^\d{8}$/.test(cep)) throw new Error("Informe um CEP com 8 dígitos.");
  const response = await fetch(`https://viacep.com.br/ws/${cep}/json/`, { signal });
  if (!response.ok) throw new Error("Não consegui consultar o CEP. Preencha o endereço manualmente.");
  const parsed = responseSchema.safeParse(await response.json());
  if (!parsed.success) throw new Error("CEP não encontrado. Confira o CEP ou preencha o endereço manualmente.");
  return { street: parsed.data.logradouro, neighborhood: parsed.data.bairro, city: parsed.data.localidade, state: parsed.data.uf };
}
