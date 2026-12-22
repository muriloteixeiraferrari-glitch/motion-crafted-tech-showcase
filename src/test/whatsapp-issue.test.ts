import { expect,it } from 'vitest';
import { whatsappIssueMessage } from '@/lib/whatsapp';
it('explica a recusa por moeda sem expor dados do comprador',()=>{
 expect(whatsappIssueMessage('currency is not configured; recipient private')).toContain('Configure a moeda');
 expect(whatsappIssueMessage('currency is not configured; recipient private')).not.toContain('private');
 expect(whatsappIssueMessage('131042 another payment issue')).not.toContain('moeda');
});
