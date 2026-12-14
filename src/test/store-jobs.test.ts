import {it,expect,vi} from 'vitest';
import { runStoreJobs } from '@/lib/store-jobs.server';
it('confirma pagamentos e processa WhatsApp mesmo quando o Melhor Envio falha',async()=>{
 const payments=vi.fn().mockResolvedValue(1),whatsapp=vi.fn().mockResolvedValue({events:1});
 const result=await runStoreJobs({tracking:async()=>{throw new Error('Melhor Envio indisponível');},payments,whatsapp});
 expect(result['tracking']?.ok).toBe(false);expect(payments).toHaveBeenCalledTimes(1);expect(whatsapp).toHaveBeenCalledTimes(1);expect(result['payments']?.ok).toBe(true);
});
