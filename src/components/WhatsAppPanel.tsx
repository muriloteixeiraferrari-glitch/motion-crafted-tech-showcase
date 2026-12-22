import { whatsappIssueMessage } from '@/lib/whatsapp';
import { useState } from 'react';
import { useMutation,useQueryClient,useSuspenseQuery,queryOptions } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { getWhatsAppPanel,setWhatsAppBot,retryMerchantWhatsApp } from '@/lib/whatsapp.functions';
export const whatsappPanelOptions=()=>queryOptions({queryKey:['whatsapp-panel'],queryFn:()=>getWhatsAppPanel()});
const labels:Record<string,string>={pending:'Aguardando envio',accepted:'Aceita pelo WhatsApp',sent:'Enviada',delivered:'Entregue',read:'Lida',failed:'Falha ou resultado a conferir',skipped:'Não enviada'};
export function WhatsAppPanel() {
 const {data}=useSuspenseQuery(whatsappPanelOptions());const [ack,setAck]=useState(false);const qc=useQueryClient();const save=useServerFn(setWhatsAppBot);
 const mutation=useMutation({mutationFn:save,onSuccess:()=>{setAck(false);qc.invalidateQueries({queryKey:['whatsapp-panel']});}});
 const retry=useServerFn(retryMerchantWhatsApp);
 const recovery=useMutation({mutationFn:retry,onSuccess:()=>{qc.invalidateQueries({queryKey:['whatsapp-panel']});}});
 const enabled=data.settings?.enabled===true;
 return <section className="mt-6 space-y-3 rounded-3xl border border-border bg-card p-5">
 <div className="flex items-center justify-between gap-3"><h2 className="font-semibold">Robô do WhatsApp Business</h2><span className="text-xs text-primary">{enabled?'Ativado':'Pausado'}</span></div>
 <p className="text-sm text-muted-foreground">Número: +57 321 9409706. Agradece após o pagamento confirmado e informa o prazo estimado da cotação; na retirada, combina local e horário. Também avisa a situação real da entrega e responde consultas de pedidos.</p>
 <p className="text-xs text-muted-foreground">Um lembrete de sacola após 8 horas com NATAL10 e um lembrete após 30 dias sem comprar. Somente clientes que autorizaram. Consulta horária: os avisos podem chegar na hora seguinte; em filas maiores, podem demorar mais. Mensagens comerciais podem ser cobradas pelo Meta.</p>
 <p className="text-xs text-muted-foreground">Antes de ativar: publique, escolha esta loja em Incoming messages da conexão WhatsApp, envie uma mensagem de teste ao número Business e aguarde a aprovação dos quatro modelos pelo Meta, incluindo o agradecimento. Mudar Incoming messages redireciona as mensagens do projeto anterior.</p>
 <p className="text-xs text-muted-foreground">Recebimentos verificados: {data.received}. {data.settings?.account_blocked?'O WhatsApp interrompeu a conta; confira sua conexão Business.':''}</p>
 <label className="flex items-start gap-2 text-xs"><input type="checkbox" checked={ack} onChange={e=>setAck(e.target.checked)} />{enabled?'Quero pausar os avisos e lembretes.':'Conferi o número, o recebimento e os modelos. Autorizo os avisos e os possíveis custos de mensagens.'}</label>
 <button disabled={!ack||mutation.isPending} onClick={()=>mutation.mutate({data:{enabled:!enabled,acknowledged:true}})} className="rounded-full bg-primary px-5 py-2 text-sm text-primary-foreground disabled:opacity-50">{mutation.isPending?'Salvando…':enabled?'Pausar robô':'Ativar robô'}</button>
 <p className="text-xs text-muted-foreground">Avisos de vendas confirmadas para o lojista: +55 16 99285-2287. O e-mail depende da verificação do domínio. Pedidos apenas informados como pagos não geram aviso.</p>
 <button type="button" disabled={!enabled||recovery.isPending} onClick={()=>recovery.mutate({})} className="rounded-full border border-border px-5 py-2 text-sm disabled:opacity-50">{recovery.isPending?'Conferindo aviso…':'Enviar próximo aviso de venda pendente'}</button>
 {recovery.data&&<p role="status" className="text-sm text-muted-foreground">{recovery.data.message}</p>}
 {recovery.isError&&<p role="alert" className="text-sm text-destructive">{recovery.error.message}</p>}
 {mutation.isError&&<p role="alert" className="text-sm text-destructive">{mutation.error.message}</p>}
 {data.messages.length>0&&<details className="text-xs text-muted-foreground"><summary>Últimos avisos</summary><ul className="mt-2 space-y-2">{data.messages.map(m=><li key={m.id}>{new Date(m.created_at).toLocaleString('pt-BR')} · {labels[m.status]??m.status}{m.error&&<p>{whatsappIssueMessage(m.error)}</p>}</li>)}</ul></details>}
 </section>;
}
