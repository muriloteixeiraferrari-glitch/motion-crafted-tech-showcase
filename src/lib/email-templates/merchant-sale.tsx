import { Body, Button, Container, Head, Heading, Html, Preview, Text } from '@react-email/components';
import type { TemplateEntry } from './registry';
import { MERCHANT_EMAIL } from '../merchant-sales';

interface Props { code?: string; customer?: string; items?: string; total?: string; delivery?: string }
function MerchantSaleEmail({ code = 'Pedido', customer = 'Cliente', items = 'Consulte os produtos no painel.', total = 'Consulte o total no painel.', delivery = 'Consulte a entrega no painel.' }: Props) {
  return <Html lang="pt-BR"><Head /><Preview>Pagamento confirmado na Unnixa — {code}</Preview>
    <Body style={{ backgroundColor: '#ffffff', fontFamily: '-apple-system, BlinkMacSystemFont, Arial, sans-serif', color: '#242424' }}>
      <Container style={{ padding: '32px 24px', maxWidth: '560px' }}>
        <Text style={{ color: '#e96b26', fontWeight: 700 }}>Unnixa</Text>
        <Heading>Você recebeu uma venda</Heading>
        <Text>O pagamento de {code} foi confirmado.</Text>
        <Text><strong>Cliente:</strong> {customer}</Text>
        <Text><strong>Produtos:</strong> {items}</Text>
        <Text><strong>Total do pedido:</strong> {total}</Text>
        <Text><strong>Recebimento:</strong> {delivery}</Text>
        <Button href="https://unnixa.com.br/loja" style={{ backgroundColor: '#e96b26', color: '#ffffff', padding: '14px 22px', borderRadius: '16px' }}>Ver no painel da loja</Button>
        <Text style={{ fontSize: '13px', color: '#666666' }}>O total inclui o frete quando houver, antes de taxas do meio de pagamento. Os dados completos ficam no painel exclusivo da loja.</Text>
      </Container>
    </Body></Html>;
}
export const template = {
  component: MerchantSaleEmail,
  subject: 'Unnixa — nova venda com pagamento confirmado',
  displayName: 'Aviso de venda para o lojista',
  to: MERCHANT_EMAIL,
  previewData: { code: 'NEX-EXEMPLO', customer: 'Cliente de exemplo', items: '1x Cabo Altomex 4 em 1', total: 'R$ 24,90', delivery: 'Retirada pessoal — local e horário a combinar.' },
} satisfies TemplateEntry;