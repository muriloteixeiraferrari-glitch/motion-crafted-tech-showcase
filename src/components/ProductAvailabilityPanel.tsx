import { useServerFn } from '@tanstack/react-start';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useShop, availabilityOptions } from './ShopProvider';
import { allProducts } from '@/lib/catalog';
import { setProductAvailability } from '@/lib/availability.functions';
export function ProductAvailabilityPanel() {
  const { isSoldOut } = useShop();
  const queryClient = useQueryClient();
  const save = useServerFn(setProductAvailability);
  const mutation = useMutation({ mutationFn: save, onSuccess: async () => { await queryClient.invalidateQueries({ queryKey: availabilityOptions().queryKey }); } });
  return <section aria-label="Disponibilidade dos produtos" className="premium-surface mt-6 rounded-[1.75rem] border border-border p-5 sm:p-6">
    <h2 className="text-xl font-semibold">Disponibilidade dos produtos</h2>
    <p className="mt-2 text-sm text-muted-foreground">Só sua conta administradora pode alterar. Liberar um produto mantém a conferência do estoque no Excel; pedidos anteriores não mudam.</p>
    <div className="mt-5 space-y-3">{allProducts.map(product => {
      const soldOut = isSoldOut(product.id);
      return <div key={product.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border border-border bg-card p-4">
        <div className="min-w-0"><h3 className="font-medium">{product.name}</h3><p className="mt-1 text-xs text-muted-foreground">{soldOut ? 'Esgotado' : 'Disponível'}</p></div>
        <button type="button" aria-label={`${soldOut ? 'Tirar de esgotado' : 'Marcar como esgotado'}: ${product.name}`} disabled={mutation.isPending} onClick={() => mutation.mutate({ data: { productId: product.id, soldOut: !soldOut } })} className="rounded-full border border-border px-4 py-2 text-xs font-semibold transition hover:border-primary hover:text-primary disabled:opacity-50">{soldOut ? 'Tirar de esgotado' : 'Marcar esgotado'}</button>
      </div>;
    })}</div>
    {mutation.isError && <p role="alert" className="mt-3 text-sm text-destructive">{mutation.error.message}</p>}
    {mutation.isSuccess && <p role="status" className="mt-3 text-sm text-primary">Disponibilidade atualizada.</p>}
  </section>;
}
