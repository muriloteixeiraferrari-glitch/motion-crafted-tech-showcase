import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, CreditCard, RotateCcw, ShieldCheck, Truck } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { Reveal } from "@/components/Reveal";

export const Route = createFileRoute("/politicas")({
  staticData: { sitemap: true },
  head: () => ({ meta: [
    { title: "Políticas e informações — Unnixa" },
    { name: "description", content: "Informações sobre pagamento, entrega, garantia, cancelamentos, reservas e privacidade na Unnixa." },
    { property: "og:title", content: "Políticas e informações — Unnixa" },
    { property: "og:description", content: "Condições claras para comprar e reservar produtos na Unnixa." },
    { property: "og:type", content: "website" },
    { property: "og:url", content: "https://unnixa.com.br/politicas" },
    { name: "twitter:card", content: "summary" },
  ], links: [{ rel: "canonical", href: "https://unnixa.com.br/politicas" }] }),
  component: PoliciesPage,
});

const sections = [
  { icon: CreditCard, title: "Pagamento", text: "A loja aceita Pix com QR Code e copia e cola, além de crédito em até 12x ou débito pelo Mercado Pago. Os dados do cartão são informados na página do Mercado Pago. Pagamentos automáticos só são confirmados quando o Mercado Pago aprova o valor correspondente ao pedido." },
  { icon: Truck, title: "Entrega", text: "O frete e o prazo estimado são calculados pelo Melhor Envio a partir do endereço informado no checkout. O prazo começa após a postagem e é uma estimativa da transportadora, não uma garantia. A cotação exibida no checkout é válida pelo período informado na tela." },
  { icon: ShieldCheck, title: "Garantia", text: "A Unnixa anuncia garantia de 30 dias para os produtos da loja. Se o produto apresentar um problema, fale com o atendimento e informe o pedido para receber a orientação adequada." },
  { icon: RotateCcw, title: "Cancelamentos, trocas e devoluções", text: "Você pode solicitar cancelamento em Meus pedidos ou falar com a loja por WhatsApp ou e-mail. A solicitação não significa confirmação automática: a loja analisa a situação do pagamento e da entrega. A forma e o prazo de eventual devolução são orientados conforme o meio de pagamento e a etapa do pedido." },
];

function PoliciesPage() {
  const { t, language } = useLanguage();
  return <main className="mx-auto max-w-5xl px-5 pb-24 pt-8 sm:px-6 lg:pt-14">
    <Reveal className="max-w-3xl"><p className="text-xs font-semibold uppercase tracking-[0.22em] text-primary">{t("Informações da loja")}</p><h1 className="mt-3 text-5xl font-semibold sm:text-6xl">{t("Condições claras, sem letras miúdas.")}</h1><p className="mt-5 text-lg leading-relaxed text-muted-foreground">{t("Consulte como funcionam pagamentos, entregas, garantia e reservas na Unnixa. Se restar alguma dúvida, fale com o atendimento.")}</p></Reveal>
    <div className="mt-12 grid gap-5 md:grid-cols-2">{sections.map((section, index) => <Reveal key={section.title} delay={(index % 2) * 0.07}><section className="h-full rounded-[2rem] border border-border bg-card p-7 shadow-sm sm:p-8"><section.icon aria-hidden className="size-7 text-primary" /><h2 className="mt-6 text-2xl font-semibold">{t(section.title)}</h2><p className="mt-4 text-sm leading-7 text-muted-foreground">{t(section.text)}</p></section></Reveal>)}</div>
    <Reveal className="mt-6"><section className="rounded-[2rem] bg-ink p-7 text-ink-foreground sm:p-10"><p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">{t("Produtos Em Breve")}</p><h2 className="mt-3 text-3xl font-semibold">{t("Condições das reservas")}</h2><div className="mt-6 grid gap-6 text-sm leading-7 text-ink-muted md:grid-cols-2"><p>{t("A reserva é uma pré-venda sem data de chegada confirmada. O Pix antecipado cobre somente o produto. O frete real é pago depois, quando o produto chegar e antes do envio.")}</p><p>{t("O aviso de chegada pelo WhatsApp depende da autorização dada pelo cliente na reserva. Você pode pedir para interromper as mensagens a qualquer momento.")}</p></div></section></Reveal>
    <Reveal className="mt-6"><section className="premium-surface rounded-[2rem] border border-border p-7 sm:p-10"><h2 className="text-2xl font-semibold">{t("Dados e privacidade")}</h2><p className="mt-4 text-sm leading-7 text-muted-foreground">{t("Os dados informados são usados para manter sua conta, processar pedidos e pagamentos, calcular e realizar entregas e enviar os avisos que você autorizou. Para revisar seus dados ou pedir orientação, utilize os canais de atendimento.")}</p><Link to="/privacidade" search={{ lang: language }} className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-primary">{t("Política de privacidade")}<ArrowRight className="size-4" /></Link></section></Reveal>
  </main>;
}
