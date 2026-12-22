import { z } from 'zod';
import { needsSalesWrite, planSchema, salesPlan, totalsSchema } from './excel-sales';
import type { SalesPlan } from './excel-sales';

export const workbookPath = '/drives/6f277c2a49a294a2/items/6F277C2A49A294A2!s539dbb0faae74ef1a84a357625e6f303/workbook/worksheets/VENDAS';
const rangeSchema = z.object({ values: z.array(z.array(z.unknown())), formulas: z.array(z.array(z.unknown())) });

export async function excelRequest(path: string, method = 'GET', body?: unknown) {
  const key = process.env['MICROSOFT_EXCEL_API_KEY'];
  const gatewayKey = process.env['LOVABLE_API_KEY'];
  if (!key || !gatewayKey) throw new Error('Conexão do Excel não configurada');
  const response = await fetch(`https://connector-gateway.lovable.dev/microsoft_excel${path}`, {
    method, headers: { Authorization: `Bearer ${gatewayKey}`, 'X-Connection-Api-Key': key, 'Content-Type': 'application/json' },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }), signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) {
    const detail = await response.text();
    console.error(`Excel [${response.status}]: ${detail}`);
    throw new Error(`Excel [${response.status}]: ${detail}`);
  }
  return response.status === 204 ? null : response.json();
}

export async function applySalesPlan(plan: SalesPlan, request = excelRequest) {
  for (const change of plan.changes) {
    const path = `${workbookPath}/range(address='B${change.row}:C${change.row}')`;
    const current = rangeSchema.parse(await request(`${path}?$select=values,formulas`));
    const formula = current.formulas[0]?.[1];
    if (typeof formula === 'string' && formula.startsWith('=')) throw new Error('Fórmula preservada; atualização pausada');
    if (!needsSalesWrite(change, current.values[0]?.[0], current.values[0]?.[1])) continue;
    await request(`${workbookPath}/range(address='C${change.row}')`, 'PATCH', { values: [[change.target]] });
  }
}

export async function syncExcelSales() {
  const { supabaseAdmin: db } = await import('@/integrations/supabase/client.server');
  const token = crypto.randomUUID();
  const claimed = await db.rpc('claim_excel_sales_sync', { p_token: token });
  if (claimed.error) throw claimed.error;
  const state = claimed.data?.[0];
  if (!state) return { busy: true };
  async function save(patch: { pending?: SalesPlan | null; applied_totals?: Record<string, number>; last_synced_at?: string; last_error?: string | null }) {
    const result = await db.from('excel_sales_sync').update(patch).eq('id', true).eq('lock_token', token).select('id');
    if (result.error || !result.data?.length) throw result.error ?? new Error('Controle da atualização indisponível');
  }
  try {
    let previous = totalsSchema.parse(state.applied_totals);
    if (state.pending) {
      const pending = planSchema.parse(state.pending);
      await applySalesPlan(pending);
      previous = pending.totals;
      await save({ pending: null, applied_totals: previous });
    }
    const result = await db.rpc('excel_sales_totals');
    if (result.error) throw result.error;
    const totals = totalsSchema.parse(result.data);
    if (JSON.stringify(totals) !== JSON.stringify(previous)) {
      const range = rangeSchema.parse(await excelRequest(`${workbookPath}/range(address='B2:C9')?$select=values,formulas`));
      const plan = salesPlan(range.values, range.formulas, previous, totals);
      await save({ pending: plan });
      await applySalesPlan(plan);
      await save({ pending: null, applied_totals: totals });
    }
    await save({ last_synced_at: new Date().toISOString(), last_error: null });
    return { synced: true };
  } catch (error) {
    await save({ last_error: error instanceof Error ? error.message : 'Falha de atualização do Excel' });
    throw error;
  } finally {
    const released = await db.from('excel_sales_sync').update({ lock_token: null, locked_until: null }).eq('id', true).eq('lock_token', token);
    if (released.error) throw released.error;
  }
}