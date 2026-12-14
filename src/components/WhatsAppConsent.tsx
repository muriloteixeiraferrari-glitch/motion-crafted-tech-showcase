import { useLanguage } from "@/components/LanguageProvider";
import { useMutation } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { saveWhatsAppConsent } from '@/lib/whatsapp.functions';
import { normalizeWhatsAppPhone } from '@/lib/whatsapp';
export function WhatsAppConsent({phone,onPhoneChange,allowed,onAllowedChange}:{phone:string;onPhoneChange:(phone:string)=>void;allowed:boolean;onAllowedChange:(allowed:boolean)=>void}) {
  const { t } = useLanguage();
 const save=useServerFn(saveWhatsAppConsent);
 const mutation=useMutation({mutationFn:save});
 return <section className="space-y-3 rounded-2xl border border-border bg-background/50 p-4" aria-label={t("Avisos pelo WhatsApp")}>
 <h3 className="text-sm font-medium">{t("Avisos pelo WhatsApp")}</h3>
 <label className="block text-xs text-muted-foreground">{t("WhatsApp com DDD")}<input type="tel" autoComplete="tel" maxLength={25} value={phone} onChange={e=>{onPhoneChange(e.target.value);mutation.reset();}} className="mt-1 block w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground" /></label>
 <label className="flex items-start gap-2 text-xs text-muted-foreground"><input type="checkbox" checked={allowed} onChange={e=>{onAllowedChange(e.target.checked);mutation.reset();}} className="mt-0.5" />{t("Quero receber avisos de entrega, um lembrete da sacola após 8 horas com NATAL10 e um lembrete após 30 dias sem comprar.")}</label>
 <p className="text-xs text-muted-foreground">{t("Opcional. A escolha só muda ao salvar. Você pode comprar sem autorizar. Responda SAIR para parar. NATAL10 vale até 31/12/2026, um uso por pessoa. Os avisos aguardam ativação da loja e aprovação do Meta.")}</p>
 <button type="button" disabled={!normalizeWhatsAppPhone(phone)||mutation.isPending} onClick={()=>mutation.mutate({data:{phone,allowed}})} className="rounded-full border border-border px-4 py-2 text-xs disabled:opacity-50">{mutation.isPending?t("Salvando…"):t("Salvar preferência de WhatsApp")}</button>
 {mutation.isSuccess&&<p role="status" className="text-xs text-primary">{mutation.data.allowed?t("Preferência salva. Os avisos começam quando a loja ativar o robô."):t("Preferência salva. Você não receberá avisos nem lembretes automáticos.")}</p>}
 {mutation.isError&&<p role="alert" className="text-xs text-destructive">{t("Não foi possível salvar. Tente novamente.")}</p>}
 </section>;
}
