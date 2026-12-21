import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { CookieSettingsLink } from "@/components/CookieConsent";
import { Reveal } from "@/components/Reveal";

export const Route = createFileRoute("/privacidade")({
  staticData: { sitemap: true },
  head: () => ({ meta: [
    { title: "Política de privacidade — Unnixa" },
    { name: "description", content: "Como a Unnixa usa seus dados em pedidos, entregas, avisos e na medição de visitas e anúncios." },
    { property: "og:title", content: "Política de privacidade — Unnixa" },
    { property: "og:description", content: "Como a Unnixa usa seus dados e como mudar suas escolhas de cookies." },
    { property: "og:type", content: "website" },
    { property: "og:url", content: "https://unnixa.com.br/privacidade" },
    { name: "twitter:card", content: "summary" },
  ], links: [{ rel: "canonical", href: "https://unnixa.com.br/privacidade" }] }),
  component: PrivacyPage,
});

const sections = [
  { title: "Dados da compra", text: "Os dados informados são usados para manter sua conta, processar pedidos e pagamentos, calcular e realizar entregas e enviar os avisos que você autorizou. Para revisar seus dados ou pedir orientação, utilize os canais de atendimento." },
  { title: "Medição de visitas", text: "Contamos as visitas sem identificar você. Onde a lei exige permissão, só medimos cliques depois que você aceita." },
  { title: "Medição de anúncios", text: "Quando permitido, o site compartilha com o Google, por meio de cookies, a visita às páginas, a inclusão de produtos na sacola, o início da compra e a compra confirmada, com o valor e o número do pedido. Nome, CPF, telefone, e-mail e endereço não são enviados. O Google usa essas informações para medir e otimizar os anúncios da Unnixa." },
  { title: "Suas escolhas", text: "Na Europa, no Reino Unido, na Suíça e no Canadá, a medição de anúncios só começa depois que você aceita. Em qualquer lugar, você pode recusar ou mudar de ideia nas Configurações de cookies, e o sinal de privacidade do navegador (Global Privacy Control) é respeitado." },
];

function PrivacyPage() {
  const { t, language } = useLanguage();
  return <main className="mx-auto max-w-3xl px-5 pb-24 pt-8 sm:px-6 lg:pt-14">
    <Reveal><p className="text-xs font-semibold uppercase tracking-[0.22em] text-primary">{t("Informações da loja")}</p><h1 className="mt-3 text-5xl font-semibold sm:text-6xl">{t("Política de privacidade")}</h1></Reveal>
    <div className="mt-10 space-y-5">{sections.map((section, index) => <Reveal key={section.title} delay={index * 0.05}><section className="rounded-[2rem] border border-border bg-card p-7 shadow-sm sm:p-8"><h2 className="text-2xl font-semibold">{t(section.title)}</h2><p className="mt-4 text-sm leading-7 text-muted-foreground">{t(section.text)}</p></section></Reveal>)}</div>
    <div className="mt-8 flex flex-wrap items-center gap-6 text-sm font-semibold text-primary">
      <CookieSettingsLink label={t("Configurações de cookies")} className="underline" />
      <a href="https://business.safety.google/privacy/" target="_blank" rel="noopener noreferrer" className="underline">{t("Como o Google usa os dados")}</a>
      <Link to="/contato" search={{ lang: language }} className="inline-flex items-center gap-2">{t("Falar com a Unnixa")}<ArrowRight className="size-4" /></Link>
    </div>
  </main>;
}
