import { BellRing, MessageCircle } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { STORE_WHATSAPP } from "@/lib/checkout";

/** Opens a ready message to the store; the customer decides whether to send it. */
export function StoreWhatsAppLink({ product, restock = false, className = "" }: { product?: string; restock?: boolean; className?: string }) {
  const { t } = useLanguage();
  const message = restock
    ? `Olá, Unnixa! Quero saber quando o produto ${product} voltar ao estoque.`
    : `Olá, Unnixa! Tenho uma dúvida${product ? ` sobre o produto ${product}` : " sobre a minha compra"}.`;
  const Icon = restock ? BellRing : MessageCircle;
  return (
    <a href={`https://wa.me/${STORE_WHATSAPP.replace(/\D/g, "")}?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer" className={`inline-flex min-h-11 items-center gap-2 text-sm font-medium text-primary underline underline-offset-4 ${className}`}>
      <Icon aria-hidden className="size-4 shrink-0" />{t(restock ? "Avise-me quando chegar" : "Dúvida? Fale no WhatsApp")}
    </a>
  );
}
