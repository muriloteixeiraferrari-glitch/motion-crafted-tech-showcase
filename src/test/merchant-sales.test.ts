// @vitest-environment node
import { beforeEach, expect, it, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import { MERCHANT_EMAIL, merchantSaleEligible, merchantWhatsAppParameters } from '@/lib/merchant-sales';
import { notifyMerchantSale } from '@/lib/merchant-sales.server';
import { render } from '@react-email/render';
import { createElement } from 'react';
import { template } from '@/lib/email-templates/merchant-sale';

const { email, whatsapp } = vi.hoisted(() => ({ email: vi.fn(), whatsapp: vi.fn() }));
vi.mock('@/lib/email-templates/send-email', () => ({ sendTemplateEmail: email }));
vi.mock('@/lib/whatsapp.server', () => ({ sendMerchantSaleWhatsApp: whatsapp }));
function client(row: unknown, error: unknown = null) {
  const q = { select: vi.fn(() => q), eq: vi.fn(() => q), maybeSingle: vi.fn(async () => ({ data: row, error })) };
  return { from: vi.fn(() => q) } as unknown as SupabaseClient<Database>;
}
const order = () => ({ id: 'order', order_code: 'NEX-TEST', status: 'paid', paid_at: '2026-12-21T03:00:00Z', cancelled_at: null, refund_recorded_at: null, archived_at: null, customer_name: 'Cliente de teste', total_cents: 2490, order_items: [{ product_name: 'Altomex 4 em 1', quantity: 1 }], delivery_quotes: { shipping_service_id: 'unnixa-pickup', shipping_carrier: null, shipping_service: null, street: 'Rua de teste', street_number: '1', city: 'Franca', state: 'SP' } });
beforeEach(() => { email.mockReset().mockResolvedValue({ sent: true }); whatsapp.mockReset().mockResolvedValue(undefined); });
it('avisa os dois canais com o total real e retirada sem prometer entrega', async () => {
  await notifyMerchantSale(client(order()), 'order');
  expect(email).toHaveBeenCalledWith('merchant-sale', MERCHANT_EMAIL, expect.objectContaining({ idempotencyKey: 'merchant-sale-order-order', templateData: expect.objectContaining({ customer: 'Cliente de teste', items: '1x Altomex 4 em 1', total: 'R$ 24,90', delivery: 'Retirada pessoal — local e horário a combinar.' }) }));
  expect(whatsapp).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ code: 'NEX-TEST' }));
});
it.each(['awaiting_payment', 'payment_reported', 'cancelled'])('não avisa pedido %s', async status => {
  await notifyMerchantSale(client({ ...order(), status }), 'order');
  expect(email).not.toHaveBeenCalled(); expect(whatsapp).not.toHaveBeenCalled();
});
it.each(['paid_at', 'cancelled_at', 'refund_recorded_at', 'archived_at'])('exige pagamento confirmado e bloqueia %s inválido', async field => {
  await notifyMerchantSale(client({ ...order(), [field]: field === 'paid_at' ? null : '2026-12-21' }), 'order');
  expect(email).not.toHaveBeenCalled(); expect(whatsapp).not.toHaveBeenCalled();
});
it('uma falha de e-mail não bloqueia o WhatsApp nem a venda', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {});
  email.mockRejectedValue(new Error('domain_not_verified'));
  await expect(notifyMerchantSale(client(order()), 'order')).resolves.toBeUndefined();
  expect(whatsapp).toHaveBeenCalledTimes(1); log.mockRestore();
});
it('supressão de e-mail não tenta contorná-la', async () => {
  const log = vi.spyOn(console, 'info').mockImplementation(() => {});
  email.mockResolvedValue({ sent: false, reason: 'recipient_suppressed' });
  await notifyMerchantSale(client(order()), 'order');
  expect(email).toHaveBeenCalledTimes(1); log.mockRestore();
});
it('falha no WhatsApp não bloqueia o e-mail', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {});
  whatsapp.mockRejectedValue(new Error('provider failure'));
  await expect(notifyMerchantSale(client(order()), 'order')).resolves.toBeUndefined();
  expect(email).toHaveBeenCalledTimes(1); log.mockRestore();
});
it('usa a mesma chave de e-mail em uma repetição do mesmo evento', async () => {
  await notifyMerchantSale(client(order()), 'order'); await notifyMerchantSale(client(order()), 'order');
  expect(email.mock.calls.map(call => call[2].idempotencyKey)).toEqual(['merchant-sale-order-order', 'merchant-sale-order-order']);
});
it('erro ao consultar pagamento não envia dados', async () => {
  await expect(notifyMerchantSale(client(null, new Error('read failed')), 'order')).rejects.toThrow('read failed');
  expect(email).not.toHaveBeenCalled(); expect(whatsapp).not.toHaveBeenCalled();
});
it('reserva exige aprovação real e não promete data de chegada', async () => {
  const row = { id: 'res', status: 'reserved', paid_at: '2026-12-21', mp_payment_status: 'approved', customer_name: 'Cliente', product_name: 'Carregador', quantity: 2, unit_price_cents: 2000, street: 'Rua', street_number: '1', city: 'Franca', state: 'SP' };
  expect(merchantSaleEligible({ ...row, mp_payment_status: 'pending' }, 'reservation')).toBe(false);
  expect(merchantSaleEligible({ ...row, status: 'refunded' }, 'reservation')).toBe(false);
  await notifyMerchantSale(client(row), 'res', 'reservation');
  expect(email).toHaveBeenCalledWith('merchant-sale', MERCHANT_EMAIL, expect.objectContaining({ idempotencyKey: 'merchant-sale-reservation-res', templateData: expect.objectContaining({ total: 'R$ 40,00', delivery: expect.stringContaining('Sem previsão de envio') }) }));
});
it('parâmetros do WhatsApp usam quatro posições e não incluem documento do cliente', () => {
  expect(merchantWhatsAppParameters({ id: 'id', kind: 'order', code: 'NEX-TEST', customer: 'Nome\nCliente', items: '1x Cabo', total: 'R$ 24,90', delivery: 'Retirada' })).toEqual(['NEX-TEST', 'Nome Cliente', '1x Cabo; total R$ 24,90', 'Retirada']);
});
it('o aviso fixa o Gmail do lojista e escapa dados do comprador', async () => {
  expect(template.to).toBe(MERCHANT_EMAIL);
  const html = await render(createElement(template.component, { customer: '<script>alert(1)</script>' }));
  expect(html).not.toContain('<script>alert(1)</script>'); expect(html).toContain('&lt;script&gt;');
});