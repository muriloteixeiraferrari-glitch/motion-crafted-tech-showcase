import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import { formatBRL } from './catalog';
import { isPickupQuote } from './checkout';
import { MERCHANT_EMAIL, merchantSaleEligible, type MerchantSale } from './merchant-sales';
import { sendTemplateEmail } from './email-templates/send-email';
import { sendMerchantSaleWhatsApp } from './whatsapp.server';
type Db = SupabaseClient<Database>;

/** Only called after a new, server-verified payment transition. Never imports past sales. */
export async function notifyMerchantSale(db: Db, id: string, kind: MerchantSale['kind'] = 'order') {
  let sale: MerchantSale;
  if (kind === 'order') {
    const { data: row, error } = await db.from('orders').select('id,order_code,status,paid_at,cancelled_at,refund_recorded_at,archived_at,customer_name,total_cents,order_items(product_name,quantity),delivery_quotes(shipping_service_id,shipping_carrier,shipping_service,street,street_number,city,state)').eq('id', id).maybeSingle();
    if (error) throw error;
    if (!row || !merchantSaleEligible(row, kind)) return;
    const quote = row.delivery_quotes;
    sale = { id, kind, code: row.order_code, customer: row.customer_name, items: row.order_items.map(item => `${item.quantity}x ${item.product_name}`).join(', '), total: formatBRL(row.total_cents), delivery: isPickupQuote(quote) ? 'Retirada pessoal — local e horário a combinar.' : quote ? `${quote.shipping_carrier ?? ''} ${quote.shipping_service ?? ''} — ${quote.street}, ${quote.street_number}, ${quote.city}/${quote.state}` : 'Entrega: consulte o painel.' };
  } else {
    const { data: row, error } = await db.from('reservations').select('id,status,paid_at,mp_payment_status,customer_name,product_name,quantity,unit_price_cents,street,street_number,city,state').eq('id', id).maybeSingle();
    if (error) throw error;
    if (!row || !merchantSaleEligible(row, kind)) return;
    sale = { id, kind, code: `Reserva ${row.id}`, customer: row.customer_name, items: `${row.quantity}x ${row.product_name}`, total: formatBRL(row.unit_price_cents * row.quantity), delivery: `Reserva antecipada — ${row.street}, ${row.street_number}, ${row.city}/${row.state}. Sem previsão de envio até a chegada do produto.` };
  }
  // Each channel is independent. Email delivery/retries and deduplication are managed by Lovable.
  const outcomes = await Promise.allSettled([
    sendTemplateEmail('merchant-sale', MERCHANT_EMAIL, { templateData: sale, idempotencyKey: `merchant-sale-${kind}-${id}` }),
    sendMerchantSaleWhatsApp(db, sale),
  ]);
  outcomes.forEach((outcome, index) => {
    if (outcome.status === 'rejected') console.error(`Aviso de venda (${index === 0 ? 'e-mail' : 'WhatsApp'}) não concluído`, outcome.reason);
    else if (index === 0 && outcome.value && typeof outcome.value === 'object' && 'sent' in outcome.value && !outcome.value.sent) console.info('Aviso de venda por e-mail não enviado', outcome.value);
  });
}