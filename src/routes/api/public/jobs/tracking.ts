import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';
import { authenticateCronRequest } from '@/integrations/supabase/cron-auth';
export const Route=createFileRoute('/api/public/jobs/tracking')({
  staticData: { sitemap: false },server:{handlers:{POST:async({request})=>{
 const authFailure=await authenticateCronRequest(request);if(authFailure)return authFailure;
 let body:unknown;try{body=await request.json();}catch{return Response.json({ok:false},{status:400});}
 if(!z.object({kind:z.literal('tracking')}).safeParse(body).success)return Response.json({ok:false},{status:400});
 const [{syncTracking},{supabaseAdmin:db},{reconcilePendingPayments},{recoverWhatsApp},{runStoreJobs}]=await Promise.all([import('@/lib/tracking.server'),import('@/integrations/supabase/client.server'),import('@/lib/mercadopago.server'),import('@/lib/whatsapp.server'),import('@/lib/store-jobs.server')]);
 const {usesStoreStock}=await import('@/lib/store-stock.server');
 const {syncExcelSales}=await import('@/lib/excel-sales.server');
 const tasks=await runStoreJobs({tracking:syncTracking,payments:()=>reconcilePendingPayments(db),whatsapp:()=>recoverWhatsApp(db),...(usesStoreStock()?{}:{excel:syncExcelSales})});
 const ok=Object.values(tasks).every(t=>t.ok);
 return Response.json({ok,tasks},{status:ok?200:503});
}}}});
