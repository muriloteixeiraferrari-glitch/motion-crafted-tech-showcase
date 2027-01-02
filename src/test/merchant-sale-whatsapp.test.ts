// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import { sendMerchantSaleWhatsApp } from '@/lib/whatsapp.server';
import { MERCHANT_PHONE, MERCHANT_SALE_TEMPLATE, type MerchantSale } from '@/lib/merchant-sales';
const sale: MerchantSale = { id: 'order', kind: 'order', code: 'NEX-TEST', customer: 'Teste', items: '1x Cabo', total: 'R$ 24,90', delivery: 'Retirada' };
let enabled = true, approved = true, optedOut = false, status = 'paid', claim = true;
let messageStatus = 'pending', providerId: string | null = null, nextRetry: string | null = null;
const writes = vi.fn(), upsert = vi.fn(), rpc = vi.fn();
function client() {
  return { rpc, from: (table: string) => {
    let updating = false;
    const result = () => ({ error: null, data: table === 'whatsapp_bot_settings' ? { enabled, account_blocked: false } : table === 'whatsapp_contacts' ? { opted_in_at: null, opted_out_at: optedOut ? '2026-12-21' : null } : table === 'orders' ? { status, paid_at: '2026-12-21', cancelled_at: null, refund_recorded_at: null, archived_at: null } : updating ? claim ? [{ id: 'message' }] : [] : { id: 'message', dedupe_key: 'merchant:order:order', kind: 'merchant_sale', phone: MERCHANT_PHONE, status: messageStatus, provider_message_id: providerId, next_retry_at: nextRetry, attempts: 0, payload: { template: { name: MERCHANT_SALE_TEMPLATE } } } });
    const q = { select: vi.fn(() => q), eq: vi.fn(() => q), upsert: vi.fn((...args: unknown[]) => { upsert(...args); return q; }), update: vi.fn((value: unknown) => { updating = true; writes(value); return q; }), single: vi.fn(async () => result()), maybeSingle: vi.fn(async () => result()), then: (resolve: (v: unknown) => unknown) => Promise.resolve(result()).then(resolve) };
    return q;
  } } as unknown as SupabaseClient<Database>;
}
let provider: ReturnType<typeof vi.fn>;
beforeEach(() => {
  enabled = true; approved = true; optedOut = false; status = 'paid'; claim = true;
  messageStatus = 'pending'; providerId = null; nextRetry = null;
  writes.mockReset(); upsert.mockReset(); rpc.mockReset().mockResolvedValue({ error: null });
  vi.stubEnv('WHATSAPP_API_KEY', 'test-only'); vi.stubEnv('LOVABLE_API_KEY', 'test-only');
  provider = vi.fn(async (url: string) => new Response(JSON.stringify(url.includes('/message_templates') ? { data: [{ name: MERCHANT_SALE_TEMPLATE, language: 'pt_BR', status: approved ? 'APPROVED' : 'PENDING' }] } : { messages: [{ id: 'provider-id' }] })));
  vi.stubGlobal('fetch', provider);
});
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });
it('guarda aviso único com destino fixo mesmo com robô desligado', async () => {
  enabled = false; await sendMerchantSaleWhatsApp(client(), sale);
  expect(upsert).toHaveBeenCalledWith(expect.objectContaining({ dedupe_key: 'merchant:order:order', phone: MERCHANT_PHONE }), { onConflict: 'dedupe_key', ignoreDuplicates: true });
  expect(provider).not.toHaveBeenCalled();
});
it('aguarda aprovação do modelo, sem enviar mensagem livre', async () => {
  approved = false; await sendMerchantSaleWhatsApp(client(), sale);
  expect(provider).toHaveBeenCalledTimes(1); expect(writes).toHaveBeenCalledWith(expect.objectContaining({ next_retry_at: expect.any(String) }));
});
it('SAIR do lojista interrompe os avisos', async () => {
  optedOut = true; await sendMerchantSaleWhatsApp(client(), sale); expect(provider).not.toHaveBeenCalled();
  expect(writes).toHaveBeenCalledWith({ status: 'skipped', next_retry_at: null });
});
it('pagamento revertido bloqueia envio pendente', async () => {
  status = 'awaiting_payment'; await sendMerchantSaleWhatsApp(client(), sale); expect(provider).not.toHaveBeenCalled();
});
it('envio concorrente sem reserva exclusiva não envia novamente', async () => {
  claim = false; await sendMerchantSaleWhatsApp(client(), sale); expect(provider).toHaveBeenCalledTimes(1);
});
it('salva identificador aceito e reconcilia retorno de entrega', async () => {
  await sendMerchantSaleWhatsApp(client(), sale); expect(provider).toHaveBeenCalledTimes(2);
  expect(writes).toHaveBeenCalledWith(expect.objectContaining({ status: 'accepted', provider_message_id: 'provider-id' }));
  expect(rpc).toHaveBeenCalledWith('reconcile_whatsapp_statuses', { p_id: 'provider-id' });
});
it.each(['pending','accepted','sent','delivered','read','failed'])('não repete mensagem %s com identificador Meta já salvo',async current=>{
 messageStatus=current;providerId='existing-provider-id';nextRetry='2027-01-01T00:00:00Z';
 await sendMerchantSaleWhatsApp(client(),sale);
 expect(provider).not.toHaveBeenCalled();expect(writes).not.toHaveBeenCalled();
});
it('não repete uma tentativa com resultado incerto e sem recuperação autorizada',async()=>{
 messageStatus='failed';
 await sendMerchantSaleWhatsApp(client(),sale);
 expect(provider).not.toHaveBeenCalled();expect(writes).not.toHaveBeenCalled();
});