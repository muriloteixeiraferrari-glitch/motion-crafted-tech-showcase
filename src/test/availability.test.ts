// @vitest-environment node
import { beforeEach, expect, it, vi } from 'vitest';
import { assertAvailable, isSoldOut, availabilityChangeSchema } from '@/lib/availability';
import { changeBag } from '@/lib/bag';
import { setProductAvailability } from '@/lib/availability.functions';
const state = vi.hoisted(() => ({ rpc: vi.fn(), from: vi.fn(), update: vi.fn(), eq: vi.fn(), select: vi.fn() }));
vi.mock('@/integrations/supabase/auth-middleware', () => ({ requireSupabaseAuth: {} }));
vi.mock('@tanstack/react-start', () => ({ createServerFn: () => {
  let parse = (input: unknown): unknown => input;
  const builder = { middleware: () => builder, inputValidator: (validator: typeof parse) => { parse = validator; return builder; }, handler: (handler: (input: unknown) => unknown) => ({data}: {data: unknown}) => handler({data:parse(data),context:{userId:'merchant',supabase:{rpc:state.rpc,from:state.from}}}) };
  return builder;
} }));
beforeEach(() => {
  vi.resetAllMocks(); state.rpc.mockResolvedValue({data:true,error:null}); state.from.mockReturnValue({update:state.update});state.update.mockReturnValue({eq:state.eq});state.eq.mockReturnValue({select:state.select});state.select.mockResolvedValue({data:[{product_id:'fone-inova-tws'}],error:null});
});
it('bloqueia o fone esgotado e permite quando o administrador libera', () => {
  const item = [{productId:'fone-inova-tws',quantity:1,color:'Preto'}];
  expect(() => assertAvailable(item, {'fone-inova-tws':true})).toThrow('esgotado');
  expect(() => assertAvailable(item, {'fone-inova-tws':false})).not.toThrow();
  expect(() => changeBag([], {action:'add',productId:'fone-inova-tws',color:'Preto'}, {'fone-inova-tws':true})).toThrow('esgotado');
  expect(changeBag([], {action:'add',productId:'fone-inova-tws',color:'Preto'}, {'fone-inova-tws':false})).toEqual(item);
});
it('permite liberar a caixinha apesar do bloqueio antigo e remover produtos bloqueados', () => {
  expect(changeBag([], {action:'add',productId:'caixa-som-inova'}, {'caixa-som-inova':false})).toHaveLength(1);
  expect(changeBag([{productId:'fone-inova-tws',quantity:1}], {action:'set',productId:'fone-inova-tws',quantity:0}, {})).toEqual([]);
  expect(isSoldOut('fone-inova-tws', {})).toBe(true);
});
it('recusa clientes comuns antes de alterar disponibilidade', async () => {
  state.rpc.mockResolvedValue({data:false,error:null});
  await expect(setProductAvailability({data:{productId:'fone-inova-tws',soldOut:false}})).rejects.toThrow('Acesso exclusivo');
  expect(state.from).not.toHaveBeenCalled();
});
it('salva a escolha do administrador apenas para o produto escolhido', async () => {
  await expect(setProductAvailability({data:{productId:'fone-inova-tws',soldOut:false}})).resolves.toEqual({ok:true});
  expect(state.update).toHaveBeenCalledWith({sold_out:false});expect(state.eq).toHaveBeenCalledWith('product_id','fone-inova-tws');
});
it('não permite inventar produtos nem declarar sucesso sem salvar', async () => {
  expect(availabilityChangeSchema.safeParse({productId:'inexistente',soldOut:false}).success).toBe(false);
  state.select.mockResolvedValue({data:[],error:null});
  await expect(setProductAvailability({data:{productId:'fone-inova-tws',soldOut:false}})).rejects.toThrow('Não foi possível');
});
