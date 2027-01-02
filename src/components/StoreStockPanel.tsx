import { useServerFn } from '@tanstack/react-start';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { allProducts } from '@/lib/catalog';
import { getStoreStock, setStoreStock } from '@/lib/store-stock.functions';
import { availabilityOptions } from './ShopProvider';

export function StoreStockPanel() {
  const queryClient = useQueryClient();
  const load = useServerFn(getStoreStock), save = useServerFn(setStoreStock);
  const { data: stock, error } = useQuery({ queryKey: ['store-stock'], queryFn: () => load() });
  const mutation = useMutation({ mutationFn: save, onSuccess: async () => {
    await Promise.all([queryClient.invalidateQueries({ queryKey: ['store-stock'] }), queryClient.invalidateQueries({ queryKey: availabilityOptions().queryKey })]);
  } });
  if (!stock && !error) return null;
  return <section aria-label="Estoque" className="premium-surface mt-6 rounded-[1.75rem] border border-border p-5 sm:p-6">
    <h2 className="text-xl font-semibold">Estoque</h2>
    <p className="mt-2 text-sm text-muted-foreground">Digite quantas unidades você tem para vender agora, sem contar as que já foram pagas. As próximas vendas descontam sozinhas. Zero marca como esgotado.</p>
    {stock && <div className="mt-5 space-y-3">{allProducts.map(product => {
      const available = stock[product.id] ?? 0;
      return <form key={`${product.id}:${available}`} onSubmit={event => {
        event.preventDefault();
        const value = String(new FormData(event.currentTarget).get('quantity') ?? '').trim();
        if (/^\d+$/.test(value)) mutation.mutate({ data: { productId: product.id, quantity: Number(value) } });
      }} className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 rounded-2xl border border-border bg-card p-4">
        <div className="min-w-0"><h3 className="font-medium">{product.name}</h3><p className="mt-1 text-xs text-muted-foreground">{available} para vender</p></div>
        <input name="quantity" type="number" inputMode="numeric" min={0} max={100000} step={1} required defaultValue={available} aria-label={`Quantidade: ${product.name}`} className="w-20 rounded-full border border-border bg-background px-3 py-2 text-center text-sm" />
        <button type="submit" disabled={mutation.isPending} aria-label={`Salvar estoque: ${product.name}`} className="rounded-full border border-border px-4 py-2 text-xs font-semibold transition hover:border-primary hover:text-primary disabled:opacity-50">Salvar</button>
      </form>;
    })}</div>}
    {(error ?? mutation.error) && <p role="alert" className="mt-3 text-sm text-destructive">{(error ?? mutation.error)?.message}</p>}
    {mutation.isSuccess && <p role="status" className="mt-3 text-sm text-primary">Estoque atualizado.</p>}
  </section>;
}
