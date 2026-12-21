import { useLanguage } from "@/components/LanguageProvider";
import { useMutation } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { saveWhatsAppConsent, getWhatsAppConsentStatus } from '@/lib/whatsapp.functions';
import { normalizeWhatsAppPhone } from '@/lib/whatsapp';
export function WhatsAppConsent({phone,onPhoneChange,allowed,onAllowedChange}:{phone:string;onPhoneChange:(phone:string)=>void;allowed:boolean;onAllowedChange:(allowed:boolean)=>void}) {
  const { t } = useLanguage();
 const save=useServerFn(saveWhatsAppConsent);
 const check=useServerFn(getWhatsAppConsentStatus);
 const mutation=useMutation({mutationFn:save});
 const confirmation=useMutation({mutationFn:check});
 const reset=()=>{mutation.reset();confirmation.reset();};
 return <section className="space-y-3 rounded-2xl border border-border bg-background/50 p-4" aria-label={t("Avisos pelo WhatsApp")}>
 <h3 className="text-sm font-medium">{t("Avisos pelo WhatsApp")}</h3>
 <label className="block text-xs text-muted-foreground">{t("WhatsApp com DDD")}<input type="tel" autoComplete="tel" maxLength={25} value={phone} onChange={e=>{onPhoneChange(e.target.value);reset();}} className="mt-1 block w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground" /></label>
 <label className="flex items-start gap-2 text-xs text-muted-foreground"><input type="checkbox" checked={allowed} onChange={e=>{onAllowedChange(e.target.checked);reset();}} className="mt-0.5" />{t("Quero receber avisos de entrega, um lembrete da sacola após 8 horas com NATAL10 e um lembrete após 30 dias sem comprar.")}</label>
 <p className="text-xs text-muted-foreground">{t("Opcional. Confirme a escolha enviando a mensagem pelo mesmo número informado. Você pode comprar sem autorizar. Responda SAIR para parar. Os avisos aguardam ativação da loja e aprovação do Meta.")}</p>
 <button type="button" disabled={!normalizeWhatsAppPhone(phone)||mutation.isPending} onClick={()=>{confirmation.reset();mutation.mutate({data:{phone,allowed}});}} className="rounded-full border border-border px-4 py-2 text-xs disabled:opacity-50">{mutation.isPending?t("Salvando…"):t("Salvar preferência de WhatsApp")}</button>
 {mutation.isSuccess&&!confirmation.data?.confirmed&&<div className="space-y-2">
 <p role="status" className="text-xs text-muted-foreground">{t("Falta confirmar seu número. Abra o WhatsApp e envie a mensagem pronta em até 30 minutos, sem alterar o texto.")}</p>
 <a href={mutation.data.confirmationUrl} target="_blank" rel="noopener noreferrer" className="inline-block rounded-full border border-border px-4 py-2 text-xs">{t("Confirmar pelo WhatsApp")}</a>
 <button type="button" disabled={confirmation.isPending} onClick={()=>confirmation.mutate({data:{requestId:mutation.data.requestId}})} className="ml-2 rounded-full border border-border px-4 py-2 text-xs disabled:opacity-50">{t("Conferir confirmação")}</button>
 {confirmation.isSuccess&&<p role="status" className="text-xs text-muted-foreground">{confirmation.data.expired?t("A solicitação expirou. Salve a preferência novamente."):t("Ainda não recebemos a confirmação deste número.")}</p>}
 </div>}
 {confirmation.data?.confirmed&&<p role="status" className="text-xs text-primary">{confirmation.data.allowed?t("Preferência salva. Os avisos começam quando a loja ativar o robô."):t("Preferência salva. Você não receberá avisos nem lembretes automáticos.")}</p>}
 {mutation.isError&&<p role="alert" className="text-xs text-destructive">{t("Não foi possível salvar. Tente novamente.")}</p>}
 {confirmation.isError&&<p role="alert" className="text-xs text-destructive">{t("Não foi possível conferir a confirmação. Tente novamente.")}</p>}
 </section>;
}
