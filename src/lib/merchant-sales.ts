export const MERCHANT_EMAIL = 'muriloteixeiraferrari@gmail.com';
export const MERCHANT_PHONE = '5516992852287';
export const MERCHANT_SALE_TEMPLATE = 'unnixa_nova_venda_lojista';

export interface MerchantSale {
  id: string;
  kind: 'order' | 'reservation';
  code: string;
  customer: string;
  items: string;
  total: string;
  delivery: string;
}

export function merchantSaleEligible(row: { status: string; paid_at: string | null; cancelled_at?: string | null; refund_recorded_at?: string | null; archived_at?: string | null; mp_payment_status?: string | null }, kind: MerchantSale['kind']) {
  if (!row.paid_at || row.cancelled_at || row.refund_recorded_at || row.archived_at) return false;
  return kind === 'order' ? row.status === 'paid' : row.mp_payment_status === 'approved' && ['reserved', 'ready', 'notified'].includes(row.status);
}

export function merchantWhatsAppParameters(sale: MerchantSale) {
  return [sale.code, sale.customer, `${sale.items}; total ${sale.total}`, sale.delivery].map(value => value.replace(/\s+/g, ' ').trim().slice(0, 1000) || 'Não informado');
}