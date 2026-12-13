import { useEffect, useRef, useState } from "react";
import { findPostalAddress, postalCodeDigits, type PostalAddress } from "@/lib/postal-code";

export function usePostalCode(onAddress: (address: PostalAddress) => void) {
  const request = useRef<AbortController | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => () => { request.current?.abort(); }, []);

  async function lookup(value: string) {
    request.current?.abort();
    request.current = null;
    setLoading(false);
    setMessage("");
    if (postalCodeDigits(value).length !== 8) return;
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    const timer = setTimeout(() => controller.abort(), 10000);
    try {
      const address = await findPostalAddress(value, controller.signal);
      if (controller.signal.aborted || request.current !== controller) return;
      onAddress(address);
      setMessage(address.street && address.neighborhood
        ? "Endereço preenchido. Informe o número e, se necessário, o complemento."
        : "Este CEP não informa rua ou bairro. Complete os campos que faltam e o número.");
    } catch (error) {
      if (request.current !== controller) return;
      setMessage(error instanceof Error && !controller.signal.aborted
        ? error.message : "Não consegui consultar o CEP. Preencha o endereço manualmente.");
    } finally {
      clearTimeout(timer);
      if (request.current === controller) setLoading(false);
    }
  }
  return { lookup, loading, message };
}
