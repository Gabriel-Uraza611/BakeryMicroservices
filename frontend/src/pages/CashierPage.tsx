import {
  AlertCircle,
  Check,
  Clock3,
  Croissant,
  DollarSign,
  HandCoins,
  LoaderCircle,
  LogOut,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Store,
  Trash2,
  Truck,
  Utensils,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { ProductIllustration } from '@/components/catalog/ProductIllustration';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  addOrderItem,
  cancelOrder,
  closeCurrentWorkday,
  createOrder,
  deleteOrderItem,
  getCurrentWorkday,
  getOrder,
  getOrders,
  getProductTypes,
  getProducts,
  getWorkdayAccess,
  payOrder,
  startCurrentWorkday,
  updateOrderItem,
} from '@/lib/api';
import { ApiError } from '@/lib/api';
import { useAuthStore } from '@/store/auth-store';
import type { Product, ProductType } from '@/types/catalog';
import type {
  CreateOrderRequest,
  Order,
  OrderItem,
  OrderSummary,
  OrderType,
  WorkdayAccess,
} from '@/types/orders';

const currencyFormatter = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
});

function money(value: number) {
  return currencyFormatter.format(value);
}

function orderTypeLabel(type: OrderType) {
  switch (type) {
    case 'DINE_IN': return 'En mesa';
    case 'TAKEAWAY': return 'Para llevar';
    case 'DELIVERY': return 'Domicilio';
  }
}

function orderTypeIcon(type: OrderType) {
  switch (type) {
    case 'DINE_IN': return Store;
    case 'TAKEAWAY': return ShoppingBag;
    case 'DELIVERY': return Truck;
  }
}

function orderTime(value: string) {
  return new Intl.DateTimeFormat('es-CO', {
    timeZone: 'America/Bogota',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(value));
}

function orderStateLabel(state: Order['state']) {
  switch (state) {
    case 'OPEN': return 'Abierto';
    case 'PAID': return 'Pagado';
    case 'CANCELLED': return 'Cancelado';
  }
}

function orderStateClasses(state: Order['state']) {
  switch (state) {
    case 'OPEN': return 'border-oven-200 bg-oven-50 text-oven-800';
    case 'PAID': return 'border-sage-500/20 bg-sage-500/10 text-sage-600';
    case 'CANCELLED': return 'border-red-200 bg-red-50 text-red-700';
  }
}

function parseClockLabel(label: string) {
  const match = label.match(/(\d{1,2}):(\d{2})\s*(am|pm)/i);
  if (!match) return 20 * 60;
  let hour = Number(match[1]) % 12;
  if (match[3].toLowerCase() === 'pm') hour += 12;
  return hour * 60 + Number(match[2]);
}

function bogotaMinutesNow(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Bogota',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);
  return Number(parts.find((part) => part.type === 'hour')?.value) * 60
    + Number(parts.find((part) => part.type === 'minute')?.value);
}

function OrderTypeSetupDialog({
  orders,
  onClose,
  onContinue,
}: {
  orders: OrderSummary[];
  onClose: () => void;
  onContinue: (request: CreateOrderRequest) => void;
}) {
  const [orderType, setOrderType] = useState<OrderType>('DINE_IN');
  const [tableNumber, setTableNumber] = useState('');
  const occupiedTables = useMemo(
    () => new Set(orders.filter((order) => order.state === 'OPEN' && order.orderType === 'DINE_IN')
      .map((order) => order.tableNumber).filter((number): number is number => number !== null)),
    [orders],
  );
  const table = Number(tableNumber);
  const isTableOccupied = orderType === 'DINE_IN' && occupiedTables.has(table);
  const canContinue = orderType !== 'DINE_IN' || (Number.isInteger(table) && table > 0 && !isTableOccupied);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canContinue) return;
    onContinue({ orderType, tableNumber: orderType === 'DINE_IN' ? table : null });
  };

  const orderTypes: Array<{ type: OrderType; description: string }> = [
    { type: 'DINE_IN', description: 'Para consumir en una mesa.' },
    { type: 'TAKEAWAY', description: 'Pedido para llevar.' },
    { type: 'DELIVERY', description: 'Incluye domicilio.' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-espresso-950/45 p-4 backdrop-blur-sm" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section role="dialog" aria-modal="true" aria-labelledby="new-order-title" className="shadow-warm max-h-[calc(100dvh-2rem)] w-full max-w-2xl overflow-y-auto rounded-[2rem] border border-white/80 bg-cream-50 p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[0.65rem] font-bold uppercase tracking-[0.18em] text-oven-700">Caja · Jornada actual</p>
            <h2 id="new-order-title" className="mt-2 font-display text-3xl font-semibold tracking-tight text-espresso-950">Nuevo pedido</h2>
            <p className="mt-2 text-sm leading-6 text-espresso-700/65">Elige cómo se entregará para continuar con los productos.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="flex size-10 shrink-0 items-center justify-center rounded-2xl text-espresso-700/55 transition hover:bg-espresso-900/5 hover:text-espresso-900">
            <X className="size-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            {orderTypes.map(({ type, description }) => {
              const Icon = orderTypeIcon(type);
              const selected = orderType === type;
              return (
                <button key={type} type="button" aria-pressed={selected} onClick={() => setOrderType(type)} className={`rounded-2xl border p-4 text-left transition ${selected ? 'border-oven-500 bg-oven-50 ring-2 ring-oven-500/15' : 'border-espresso-900/10 bg-white/70 hover:border-oven-300 hover:bg-white'}`}>
                  <span className={`flex size-10 items-center justify-center rounded-xl ${selected ? 'bg-oven-200 text-oven-800' : 'bg-cream-100 text-espresso-700/65'}`}><Icon className="size-5" /></span>
                  <span className="mt-3 block text-sm font-bold text-espresso-900">{orderTypeLabel(type)}</span>
                  <span className="mt-1 block text-xs leading-5 text-espresso-700/55">{description}</span>
                </button>
              );
            })}
          </div>

          {orderType === 'DINE_IN' ? (
            <div className="mt-5 space-y-2">
              <Label htmlFor="order-table-number">Número de mesa</Label>
              <Input id="order-table-number" autoFocus type="number" min="1" step="1" inputMode="numeric" placeholder="Ej. 4" value={tableNumber} onChange={(event) => setTableNumber(event.target.value)} />
              {isTableOccupied ? <p className="text-xs font-medium text-red-700">La mesa {table} ya tiene un pedido abierto. Abre ese pedido desde el tablero para agregar productos.</p> : null}
            </div>
          ) : (
            <p className="mt-5 rounded-2xl border border-oven-200/70 bg-oven-50/70 px-4 py-3 text-xs leading-5 text-espresso-700/65">
              El pedido quedará a nombre de Particular{orderType === 'DELIVERY' ? ' y sumará el costo de domicilio que configura el sistema.' : '.'}
            </p>
          )}

          <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
            <Button type="submit" disabled={!canContinue}><ShoppingBag className="size-4" /> Seleccionar productos</Button>
          </div>
        </form>
      </section>
    </div>
  );
}

function ProductQuantityDialog({
  product,
  saving,
  onClose,
  onAdd,
}: {
  product: Product;
  saving: boolean;
  onClose: () => void;
  onAdd: (quantity: number) => void;
}) {
  const [quantity, setQuantity] = useState(0);

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-espresso-950/55 p-4 backdrop-blur-sm" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !saving) onClose();
    }}>
      <section role="dialog" aria-modal="true" aria-labelledby="quantity-product-title" className="shadow-warm w-full max-w-lg rounded-[2rem] border border-white/80 bg-cream-50 p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[0.65rem] font-bold uppercase tracking-[0.18em] text-oven-700">Agregar al pedido</p>
            <h3 id="quantity-product-title" className="mt-2 font-display text-2xl font-semibold text-espresso-950">¿Cuántos necesitas?</h3>
          </div>
          <button type="button" onClick={onClose} aria-label="Cerrar" disabled={saving} className="flex size-9 items-center justify-center rounded-xl text-espresso-700/50 transition hover:bg-espresso-900/5 disabled:opacity-50"><X className="size-4.5" /></button>
        </div>

        <div className="mt-6 flex items-center gap-4 rounded-2xl border border-white bg-white/70 p-4">
          <ProductIllustration typeId={product.typeId} typeName={product.typeName} />
          <div className="min-w-0 flex-1">
            <p id="quantity-product-title-label" className="font-semibold text-espresso-900">{product.name}</p>
            <p className="mt-1 text-xs text-espresso-700/55">{product.typeName}</p>
            <p className="mt-2 text-sm font-semibold text-oven-700">{money(product.price)} <span className="font-normal text-espresso-700/50">cada uno</span></p>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-espresso-800">Cantidad</p>
            <p className="mt-1 text-xs text-espresso-700/55">Ajusta con los controles.</p>
          </div>
          <div className="flex items-center gap-3 rounded-2xl border border-espresso-900/10 bg-white p-1.5">
            <button type="button" aria-label="Disminuir cantidad" onClick={() => setQuantity((current) => Math.max(0, current - 1))} disabled={quantity === 0 || saving} className="flex size-10 items-center justify-center rounded-xl text-espresso-700 transition hover:bg-cream-100 disabled:opacity-30"><Minus className="size-4" /></button>
            <span aria-live="polite" className="min-w-8 text-center text-lg font-bold tabular-nums text-espresso-950">{quantity}</span>
            <button type="button" aria-label="Aumentar cantidad" onClick={() => setQuantity((current) => current + 1)} disabled={saving} className="flex size-10 items-center justify-center rounded-xl bg-espresso-900 text-cream-50 transition hover:bg-espresso-800 disabled:opacity-50"><Plus className="size-4" /></button>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between rounded-2xl bg-oven-50 px-4 py-3">
          <span className="text-sm font-semibold text-espresso-700">Precio</span>
          <span className="font-display text-xl font-semibold text-oven-700">{money(product.price * quantity)}</span>
        </div>

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={onClose} disabled={saving}>Volver al catálogo</Button>
          <Button onClick={() => onAdd(quantity)} disabled={quantity === 0 || saving}>
            {saving ? <LoaderCircle className="size-4 animate-spin" /> : <Plus className="size-4" />}
            Agregar al pedido
          </Button>
        </div>
      </section>
    </div>
  );
}

function OrderComposerDialog({
  token,
  workdayId,
  createRequest,
  initialOrder,
  onClose,
}: {
  token: string;
  workdayId: number;
  createRequest: CreateOrderRequest | null;
  initialOrder: Order | null;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [order, setOrder] = useState<Order | null>(initialOrder);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const productsQuery = useQuery({ queryKey: ['products'], queryFn: () => getProducts(token) });
  const typesQuery = useQuery({ queryKey: ['product-types'], queryFn: () => getProductTypes(token) });

  const addMutation = useMutation({
    mutationFn: async ({ productId, quantity }: { productId: number; quantity: number }) => {
      let currentOrder = order;
      if (!currentOrder) {
        if (!createRequest) throw new Error('Falta la información del pedido.');
        currentOrder = await createOrder(token, createRequest);
        try {
          return await addOrderItem(token, currentOrder.id, { productId, quantity });
        } catch (error) {
          try {
            await cancelOrder(token, currentOrder.id);
          } catch {
            toast.error('El artículo no se pudo agregar y el pedido vacío no pudo cancelarse. Revisa el tablero.');
          }
          throw error;
        }
      }
      return addOrderItem(token, currentOrder.id, { productId, quantity });
    },
    onSuccess: async (updatedOrder) => {
      setOrder(updatedOrder);
      queryClient.setQueryData(['order', updatedOrder.id], updatedOrder);
      await queryClient.invalidateQueries({ queryKey: ['orders', workdayId] });
      setSelectedProduct(null);
      toast.success('Producto agregado al pedido.');
    },
    onError: (error) => {
      toast.error(error instanceof ApiError ? error.message : 'No se pudo agregar el producto.');
    },
  });

  const itemMutation = useMutation({
    mutationFn: ({ item, quantity }: { item: OrderItem; quantity: number }) => quantity === 0
      ? deleteOrderItem(token, order!.id, item.id)
      : updateOrderItem(token, order!.id, item.id, { quantity }),
    onSuccess: async (updatedOrder) => {
      setOrder(updatedOrder);
      queryClient.setQueryData(['order', updatedOrder.id], updatedOrder);
      await queryClient.invalidateQueries({ queryKey: ['orders', workdayId] });
    },
    onError: (error) => {
      toast.error(error instanceof ApiError ? error.message : 'No se pudo actualizar el pedido.');
    },
  });

  const visibleProducts = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase('es');
    return (productsQuery.data ?? []).filter((product) =>
      (!normalizedSearch || product.name.toLocaleLowerCase('es').includes(normalizedSearch))
      && (typeFilter === 'all' || product.typeId.toString() === typeFilter),
    );
  }, [productsQuery.data, search, typeFilter]);

  const handleClose = () => {
    if (addMutation.isPending || itemMutation.isPending) return;
    onClose();
  };

  const composerType = order?.orderType ?? createRequest?.orderType;
  const composerTable = order?.tableNumber ?? createRequest?.tableNumber;
  const composerTitle = order ? `Pedido #${order.id}` : 'Añadir productos';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-espresso-950/55 p-3 backdrop-blur-md sm:p-5">
      <section aria-label="Armar pedido" className="shadow-warm flex h-[min(92dvh,900px)] w-full max-w-[90rem] flex-col overflow-hidden rounded-[1.7rem] border border-white/80 bg-cream-50 sm:rounded-[2rem]">
        <header className="flex items-center justify-between gap-4 border-b border-espresso-900/8 bg-white/65 px-4 py-3 sm:px-6 sm:py-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-espresso-900 text-oven-300"><Croissant className="size-5" /></div>
            <div className="min-w-0">
              <p className="text-[0.62rem] font-bold uppercase tracking-[0.16em] text-oven-700">{composerType ? orderTypeLabel(composerType) : 'Nuevo pedido'}{composerType === 'DINE_IN' && composerTable ? ` · Mesa ${composerTable}` : ''}</p>
              <h2 className="truncate font-display text-xl font-semibold text-espresso-950 sm:text-2xl">{composerTitle}</h2>
            </div>
          </div>
          <button type="button" onClick={handleClose} aria-label="Terminar pedido y volver a caja" className="flex size-10 shrink-0 items-center justify-center rounded-2xl text-espresso-700/55 transition hover:bg-espresso-900/5 hover:text-espresso-900"><X className="size-5" /></button>
        </header>

        <div className="grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)_minmax(12rem,0.45fr)] lg:grid-rows-1 lg:grid-cols-[minmax(0,1.6fr)_minmax(19rem,0.8fr)]">
          <section className="flex min-h-0 flex-col border-b border-espresso-900/8 lg:border-b-0 lg:border-r">
            <div className="space-y-3 px-4 py-4 sm:px-6">
              <div>
                <p className="font-display text-xl font-semibold text-espresso-950">Inventario</p>
                <p className="mt-1 text-xs text-espresso-700/55">Selecciona un producto para indicar la cantidad.</p>
              </div>
              <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(10rem,0.42fr)]">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-espresso-700/40" />
                  <Input aria-label="Buscar productos" className="h-11 pl-10" placeholder="Buscar productos..." value={search} onChange={(event) => setSearch(event.target.value)} />
                </div>
                <select aria-label="Filtrar por tipo" value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)} className="h-11 w-full rounded-2xl border border-espresso-900/15 bg-white/80 px-3 text-sm text-espresso-900 outline-none focus:border-oven-500 focus:ring-4 focus:ring-oven-500/15">
                  <option value="all">Todos los tipos</option>
                  {(typesQuery.data ?? []).map((type: ProductType) => <option key={type.id} value={type.id}>{type.name}</option>)}
                </select>
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4 sm:px-6 sm:pb-6">
              {productsQuery.isLoading ? (
                <div className="flex h-48 items-center justify-center gap-2 text-sm text-espresso-700/55"><LoaderCircle className="size-5 animate-spin" /> Cargando productos...</div>
              ) : productsQuery.error ? (
                <div className="flex min-h-48 flex-col items-center justify-center text-center"><AlertCircle className="size-7 text-red-500" /><p className="mt-2 text-sm font-semibold">No se pudo cargar el inventario</p><Button variant="outline" className="mt-3" onClick={() => { void productsQuery.refetch(); }}>Reintentar</Button></div>
              ) : visibleProducts.length ? (
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 xl:grid-cols-4 2xl:grid-cols-5">
                  {visibleProducts.map((product) => (
                    <button key={product.id} type="button" onClick={() => setSelectedProduct(product)} className="group flex min-h-40 flex-col items-center justify-center rounded-2xl border border-white bg-white/70 p-3 text-center shadow-[0_14px_32px_-28px_rgba(45,29,19,0.4)] transition hover:-translate-y-0.5 hover:border-oven-200 hover:bg-white sm:min-h-44">
                      <ProductIllustration typeId={product.typeId} typeName={product.typeName} />
                      <span className="mt-2 line-clamp-2 text-xs font-semibold leading-4 text-espresso-900">{product.name}</span>
                      <span className="mt-1 text-xs font-medium text-oven-700">{money(product.price)}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="flex min-h-48 flex-col items-center justify-center text-center"><ShoppingBag className="size-8 text-oven-600/60" /><p className="mt-3 text-sm font-semibold text-espresso-800">No encontramos productos</p><p className="mt-1 text-xs text-espresso-700/55">Prueba otra búsqueda o cambia el tipo.</p></div>
              )}
            </div>
          </section>

          <aside className="flex min-h-0 flex-col bg-white/45">
            <div className="flex items-start justify-between gap-3 border-b border-espresso-900/8 px-4 py-4 sm:px-5">
              <div>
                <p className="font-display text-xl font-semibold text-espresso-950">Tu pedido</p>
                <p className="mt-1 text-xs text-espresso-700/55">{order?.items.length ?? 0} productos distintos</p>
              </div>
              {order ? <span className={`rounded-full border px-2.5 py-1 text-[0.65rem] font-bold ${orderStateClasses(order.state)}`}>{orderStateLabel(order.state)}</span> : null}
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3 sm:px-5">
              {order?.items.length ? (
                <div className="space-y-3">
                  {order.items.map((item) => (
                    <div key={item.id} className="rounded-2xl border border-espresso-900/8 bg-white/85 p-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-espresso-900">{item.productName}</p>
                          <p className="mt-1 text-[0.68rem] text-espresso-700/50">{money(item.unitPrice)} c/u</p>
                        </div>
                        <p className="shrink-0 text-sm font-bold text-espresso-900">{money(item.subtotal)}</p>
                      </div>
                      <div className="mt-3 flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <button type="button" aria-label={`Disminuir ${item.productName}`} onClick={() => itemMutation.mutate({ item, quantity: item.quantity - 1 })} disabled={itemMutation.isPending} className="flex size-8 items-center justify-center rounded-xl border border-espresso-900/10 text-espresso-700 hover:bg-cream-100 disabled:opacity-50">{item.quantity === 1 ? <Trash2 className="size-3.5" /> : <Minus className="size-3.5" />}</button>
                          <span className="min-w-7 text-center text-sm font-bold tabular-nums">{item.quantity}</span>
                          <button type="button" aria-label={`Aumentar ${item.productName}`} onClick={() => itemMutation.mutate({ item, quantity: item.quantity + 1 })} disabled={itemMutation.isPending} className="flex size-8 items-center justify-center rounded-xl border border-espresso-900/10 text-espresso-700 hover:bg-cream-100 disabled:opacity-50"><Plus className="size-3.5" /></button>
                        </div>
                        <span className="text-[0.65rem] font-medium uppercase tracking-wide text-espresso-700/45">{item.typeName}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex h-full min-h-40 flex-col items-center justify-center rounded-2xl border border-dashed border-espresso-900/12 px-5 text-center">
                  <div className="flex size-11 items-center justify-center rounded-2xl bg-oven-100 text-oven-700"><HandCoins className="size-5" /></div>
                  <p className="mt-3 text-sm font-semibold text-espresso-800">Aún no agregas productos</p>
                  <p className="mt-1 max-w-xs text-xs leading-5 text-espresso-700/55">Elige algo del inventario. El pedido se guardará al agregar el primer producto.</p>
                </div>
              )}
            </div>

            <div className="border-t border-espresso-900/8 bg-white/75 px-4 py-4 sm:px-5">
              {order ? (
                <>
                  {order.orderType === 'DELIVERY' ? <div className="mb-2 flex items-center justify-between text-xs text-espresso-700/55"><span>Domicilio</span><span>{money(order.deliveryFee)}</span></div> : null}
                  <div className="flex items-center justify-between"><span className="text-sm font-semibold text-espresso-800">Total del pedido</span><span className="font-display text-2xl font-semibold text-oven-700">{money(order.total)}</span></div>
                </>
              ) : <p className="text-xs text-espresso-700/50">El total aparece al agregar el primer producto.</p>}
              <Button className="mt-4 w-full" variant={order?.items.length ? 'primary' : 'outline'} onClick={handleClose} disabled={addMutation.isPending || itemMutation.isPending}>
                <Check className="size-4" /> {order?.items.length ? 'Terminar pedido' : 'Volver a caja'}
              </Button>
            </div>
          </aside>
        </div>
      </section>

      {selectedProduct ? (
        <ProductQuantityDialog
          product={selectedProduct}
          saving={addMutation.isPending}
          onClose={() => setSelectedProduct(null)}
          onAdd={(quantity) => addMutation.mutate({ productId: selectedProduct.id, quantity })}
        />
      ) : null}
    </div>
  );
}

function OrderDetailsDialog({ order, onClose }: { order: Order; onClose: () => void }) {
  const TypeIcon = orderTypeIcon(order.orderType);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-espresso-950/45 p-4 backdrop-blur-sm" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section role="dialog" aria-modal="true" aria-labelledby="order-details-title" className="shadow-warm max-h-[calc(100dvh-2rem)] w-full max-w-xl overflow-y-auto rounded-[2rem] border border-white/80 bg-cream-50 p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[0.65rem] font-bold uppercase tracking-[0.18em] text-oven-700">Detalle del pedido</p>
            <h2 id="order-details-title" className="mt-2 font-display text-3xl font-semibold text-espresso-950">Pedido #{order.id}</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Cerrar detalle" className="flex size-10 items-center justify-center rounded-2xl text-espresso-700/55 hover:bg-espresso-900/5"><X className="size-5" /></button>
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-2 text-xs">
          <span className={`rounded-full border px-3 py-1 font-bold ${orderStateClasses(order.state)}`}>{orderStateLabel(order.state)}</span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 font-semibold text-espresso-700"><TypeIcon className="size-3.5" />{orderTypeLabel(order.orderType)}</span>
          {order.tableNumber ? <span className="rounded-full bg-white px-3 py-1 font-semibold text-espresso-700">Mesa {order.tableNumber}</span> : null}
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 font-medium text-espresso-700/60"><Clock3 className="size-3.5" />{orderTime(order.createdAt)}</span>
        </div>
        <div className="mt-5 divide-y divide-espresso-900/8 rounded-2xl border border-white bg-white/70 px-4">
          {order.items.map((item) => (
            <div key={item.id} className="flex items-center justify-between gap-4 py-3">
              <div><p className="text-sm font-semibold text-espresso-900">{item.quantity} × {item.productName}</p><p className="mt-0.5 text-xs text-espresso-700/50">{money(item.unitPrice)} por unidad</p></div>
              <p className="text-sm font-bold text-espresso-900">{money(item.subtotal)}</p>
            </div>
          ))}
          {order.orderType === 'DELIVERY' ? <div className="flex justify-between py-3 text-sm text-espresso-700/65"><span>Domicilio</span><span>{money(order.deliveryFee)}</span></div> : null}
        </div>
        <div className="mt-4 flex items-center justify-between rounded-2xl bg-oven-50 px-4 py-3"><span className="font-semibold text-espresso-800">Total</span><span className="font-display text-xl font-semibold text-oven-700">{money(order.total)}</span></div>
        {order.customerLabel ? <p className="mt-3 text-xs text-espresso-700/55">Cliente: {order.customerLabel}</p> : null}
        <div className="mt-5 flex justify-end"><Button variant="outline" onClick={onClose}>Cerrar</Button></div>
      </section>
    </div>
  );
}

function PaymentDialog({ order, onClose, onConfirm, saving }: { order: OrderSummary; onClose: () => void; onConfirm: () => void; saving: boolean }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-espresso-950/45 p-4 backdrop-blur-sm">
      <section role="dialog" aria-modal="true" aria-labelledby="pay-order-title" className="shadow-warm w-full max-w-md rounded-[2rem] border border-white/80 bg-cream-50 p-6 sm:p-8">
        <div className="flex size-12 items-center justify-center rounded-2xl bg-sage-500/10 text-sage-600"><DollarSign className="size-6" /></div>
        <h2 id="pay-order-title" className="mt-4 font-display text-2xl font-semibold text-espresso-950">Confirmar pago en efectivo</h2>
        <p className="mt-2 text-sm leading-6 text-espresso-700/65">¿Marcar el pedido #{order.id} como pagado?</p>
        <div className="mt-5 flex items-center justify-between rounded-2xl bg-white px-4 py-3"><span className="text-sm font-semibold text-espresso-700">Total a cobrar</span><span className="font-display text-xl font-semibold text-oven-700">{money(order.total)}</span></div>
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={onClose} disabled={saving}>Volver</Button>
          <Button onClick={onConfirm} disabled={saving || order.total <= 0}>{saving ? <LoaderCircle className="size-4 animate-spin" /> : <Check className="size-4" />} Confirmar pago</Button>
        </div>
      </section>
    </div>
  );
}

function CloseWorkdayDialog({
  openOrders,
  onClose,
  onConfirm,
  saving,
}: {
  openOrders: number;
  onClose: () => void;
  onConfirm: (phrase: string) => void;
  saving: boolean;
}) {
  const [confirmation, setConfirmation] = useState('');
  const expectedPhrase = 'CERRAR JORNADA';

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (confirmation === expectedPhrase && openOrders === 0) onConfirm(confirmation);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-espresso-950/45 p-4 backdrop-blur-sm">
      <section role="dialog" aria-modal="true" aria-labelledby="close-workday-title" className="shadow-warm w-full max-w-lg rounded-[2rem] border border-white/80 bg-cream-50 p-6 sm:p-8">
        <div className="flex size-12 items-center justify-center rounded-2xl bg-oven-100 text-oven-700"><Clock3 className="size-6" /></div>
        <h2 id="close-workday-title" className="mt-4 font-display text-2xl font-semibold text-espresso-950">Cerrar jornada</h2>
        <p className="mt-2 text-sm leading-6 text-espresso-700/65">Al cerrar, no se podrán agregar ni modificar pedidos de hoy.</p>
        {openOrders > 0 ? <p className="mt-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">Quedan {openOrders} pedidos abiertos. Cobra o cancela todos antes de cerrar.</p> : null}
        <form className="mt-5 space-y-2" onSubmit={handleSubmit}>
          <Label htmlFor="close-workday-confirmation">Escribe exactamente {expectedPhrase}</Label>
          <Input id="close-workday-confirmation" autoFocus value={confirmation} onChange={(event) => setConfirmation(event.target.value)} disabled={saving || openOrders > 0} />
          <div className="flex flex-col-reverse gap-3 pt-4 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={onClose} disabled={saving}>Cancelar</Button>
            <Button type="submit" disabled={saving || openOrders > 0 || confirmation !== expectedPhrase}>{saving ? <LoaderCircle className="size-4 animate-spin" /> : <Check className="size-4" />} Cerrar jornada</Button>
          </div>
        </form>
      </section>
    </div>
  );
}

function OrderCard({
  order,
  onOpen,
  onPay,
  onCancel,
}: {
  order: OrderSummary;
  onOpen: () => void;
  onPay: () => void;
  onCancel: () => void;
}) {
  const TypeIcon = orderTypeIcon(order.orderType);
  return (
    <article className="group relative overflow-hidden rounded-[1.65rem] border border-white/85 bg-white/75 p-4 shadow-[0_18px_38px_-30px_rgba(45,29,19,0.4)] transition-all hover:-translate-y-0.5 hover:border-oven-200 hover:bg-white hover:shadow-[0_22px_42px_-28px_rgba(45,29,19,0.4)]">
      <div className={`absolute inset-x-0 top-0 h-1 ${order.state === 'OPEN' ? 'bg-oven-400' : order.state === 'PAID' ? 'bg-sage-500' : 'bg-red-300'}`} />
      <button type="button" onClick={onOpen} className="w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-oven-500 focus-visible:ring-offset-2">
        <div className="flex items-start justify-between gap-3 pt-1">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-cream-100 text-espresso-700"><TypeIcon className="size-5" /></span>
            <div className="min-w-0"><p className="font-display text-lg font-semibold text-espresso-950">Pedido #{order.id}</p><p className="mt-0.5 truncate text-xs text-espresso-700/55">{orderTypeLabel(order.orderType)}{order.tableNumber ? ` · Mesa ${order.tableNumber}` : ' · Particular'}</p></div>
          </div>
          <span className={`shrink-0 rounded-full border px-2 py-1 text-[0.62rem] font-bold ${orderStateClasses(order.state)}`}>{orderStateLabel(order.state)}</span>
        </div>
        <div className="mt-4 flex items-end justify-between border-t border-dashed border-espresso-900/10 pt-3">
          <span className="inline-flex items-center gap-1.5 text-xs text-espresso-700/50"><Clock3 className="size-3.5" />{orderTime(order.createdAt)}</span>
          <span className="font-display text-xl font-semibold text-oven-700">{money(order.total)}</span>
        </div>
      </button>
      {order.state === 'OPEN' ? (
        <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] gap-2">
          <Button size="default" className="h-10" onClick={onPay} disabled={order.total <= 0}><DollarSign className="size-4" /> Cobrar</Button>
          <button type="button" onClick={onCancel} aria-label={`Cancelar pedido ${order.id}`} title="Cancelar pedido" className="flex size-10 items-center justify-center rounded-xl border border-espresso-900/10 text-espresso-700/50 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"><X className="size-4" /></button>
        </div>
      ) : order.state === 'PAID' ? (
        <div className="mt-3 flex items-center gap-2">
          <button type="button" onClick={onOpen} className="flex-1 rounded-xl py-2 text-xs font-semibold text-espresso-700/55 transition hover:bg-cream-100 hover:text-espresso-900">Ver detalle</button>
          <button type="button" onClick={onCancel} aria-label={`Cancelar pedido pagado ${order.id}`} title="Cancelar pedido" className="flex size-9 items-center justify-center rounded-xl text-espresso-700/45 transition hover:bg-red-50 hover:text-red-600"><X className="size-4" /></button>
        </div>
      ) : (
        <button type="button" onClick={onOpen} className="mt-3 w-full rounded-xl py-2 text-xs font-semibold text-espresso-700/55 transition hover:bg-cream-100 hover:text-espresso-900">Ver detalle</button>
      )}
    </article>
  );
}

export function CashierPage({ embedded = false }: { embedded?: boolean }) {
  const token = useAuthStore((state) => state.token);
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const isAdmin = user?.roleName === 'ADMIN';
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [setupOpen, setSetupOpen] = useState(false);
  const [composer, setComposer] = useState<{ request: CreateOrderRequest | null; order: Order | null } | null>(null);
  const [detailOrder, setDetailOrder] = useState<Order | null>(null);
  const [loadingOrderId, setLoadingOrderId] = useState<number | null>(null);
  const [payingOrder, setPayingOrder] = useState<OrderSummary | null>(null);
  const [closeDialogOpen, setCloseDialogOpen] = useState(false);
  const [now, setNow] = useState(() => new Date());

  const accessQuery = useQuery({
    queryKey: ['workday-access'],
    queryFn: () => getWorkdayAccess(token!),
    enabled: Boolean(token),
    refetchInterval: 15_000,
  });
  const workdayAccess: WorkdayAccess | undefined = accessQuery.data;
  const canUseWorkday = workdayAccess?.canEnterCashier === true && workdayAccess.workdayState === 'OPEN';
  const workdayQuery = useQuery({
    queryKey: ['current-workday'],
    queryFn: () => getCurrentWorkday(token!),
    enabled: Boolean(token && canUseWorkday),
    refetchInterval: 30_000,
  });
  const workdayId = workdayQuery.data?.id;
  const ordersQuery = useQuery({
    queryKey: ['orders', workdayId],
    queryFn: () => getOrders(token!, workdayId!),
    enabled: Boolean(token && canUseWorkday && workdayId),
    refetchInterval: 5_000,
  });
  const wasWorkdayOpen = useRef(false);

  useEffect(() => {
    const intervalId = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(intervalId);
  }, []);

  useEffect(() => {
    if (canUseWorkday) {
      wasWorkdayOpen.current = true;
      return;
    }
    if (wasWorkdayOpen.current && workdayAccess?.workdayState === 'CLOSED') {
      toast('La jornada ya fue cerrada.');
      if (isAdmin) {
        navigate('/admin', { replace: true });
      } else {
        logout();
        navigate('/login', { replace: true });
      }
    }
  }, [canUseWorkday, workdayAccess?.workdayState, isAdmin, logout, navigate]);

  const invalidateOrders = async () => {
    await queryClient.invalidateQueries({ queryKey: ['orders', workdayId] });
  };

  const startMutation = useMutation({
    mutationFn: () => startCurrentWorkday(token!),
    onSuccess: async (workday) => {
      queryClient.setQueryData(['current-workday'], workday);
      toast.success('La jornada está abierta.');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['workday-access'] }),
        queryClient.invalidateQueries({ queryKey: ['current-workday'] }),
      ]);
    },
    onError: (error) => toast.error(error instanceof ApiError ? error.message : 'No se pudo iniciar la jornada.'),
  });

  const payMutation = useMutation({
    mutationFn: (orderId: number) => payOrder(token!, orderId),
    onSuccess: async (order) => {
      toast.success(`Pedido #${order.id} pagado en efectivo.`);
      setPayingOrder(null);
      await invalidateOrders();
    },
    onError: (error) => toast.error(error instanceof ApiError ? error.message : 'No se pudo registrar el pago.'),
  });

  const cancelMutation = useMutation({
    mutationFn: (orderId: number) => cancelOrder(token!, orderId),
    onSuccess: async (order) => {
      toast.success(`Pedido #${order.id} cancelado.`);
      await invalidateOrders();
    },
    onError: (error) => toast.error(error instanceof ApiError ? error.message : 'No se pudo cancelar el pedido.'),
  });

  const closeMutation = useMutation({
    mutationFn: (phrase: string) => closeCurrentWorkday(token!, phrase),
    onSuccess: () => {
      toast.success('Jornada cerrada.');
      setCloseDialogOpen(false);
      if (isAdmin) {
        navigate('/admin', { replace: true });
      } else {
        logout();
        navigate('/login', { replace: true });
      }
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 409) {
        toast.error('No se puede cerrar la jornada: revisa que todos los pedidos estén pagados o cancelados y que ya sea la hora de cierre.');
        void invalidateOrders();
        return;
      }
      toast.error(error instanceof ApiError ? error.message : 'No se pudo cerrar la jornada.');
    },
  });

  const orders = ordersQuery.data ?? [];
  const openOrders = orders.filter((order) => order.state === 'OPEN');
  const paidOrders = orders.filter((order) => order.state === 'PAID');
  const cancelledOrders = orders.filter((order) => order.state === 'CANCELLED');
  const allOrders = [...openOrders, ...paidOrders, ...cancelledOrders];
  const closeMinute = parseClockLabel(workdayAccess?.closeTime ?? '8:00pm');
  const closureTimeReached = bogotaMinutesNow(now) >= closeMinute;
  const adminNeedsToStart = isAdmin && workdayAccess?.workdayState === null;

  const handleOpenOrder = async (summary: OrderSummary) => {
    if (!token) return;
    setLoadingOrderId(summary.id);
    try {
      const order = await queryClient.fetchQuery({
        queryKey: ['order', summary.id],
        queryFn: () => getOrder(token, summary.id),
      });
      if (order.state === 'OPEN') {
        setComposer({ request: null, order });
      } else {
        setDetailOrder(order);
      }
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : 'No se pudo abrir el pedido.');
    } finally {
      setLoadingOrderId(null);
    }
  };

  const handleCancelOrder = (order: OrderSummary) => {
    if (window.confirm(`¿Cancelar el pedido #${order.id}?`)) cancelMutation.mutate(order.id);
  };

  const handleLogout = () => {
    const closeTimeReachedNow = bogotaMinutesNow() >= closeMinute;
    if (!isAdmin && closeTimeReachedNow && workdayAccess?.workdayState === 'OPEN' && workdayQuery.data?.state === 'OPEN') {
      setCloseDialogOpen(true);
      return;
    }
    logout();
    navigate('/login', { replace: true });
  };

  const handleExit = () => {
    if (embedded && isAdmin) {
      navigate('/admin/inventario');
    } else {
      handleLogout();
    }
  };

  if (accessQuery.isLoading || (canUseWorkday && workdayQuery.isLoading)) {
    return <div className={`flex items-center justify-center gap-3 bg-cream-50 text-sm font-medium text-espresso-700/60 ${embedded ? 'min-h-[35vh]' : 'min-h-screen'}`}><LoaderCircle className="size-5 animate-spin text-oven-600" /> Preparando la caja...</div>;
  }

  if (accessQuery.error || (canUseWorkday && workdayQuery.error)) {
    const error = accessQuery.error ?? workdayQuery.error;
    return (
      <div className={`flex items-center justify-center bg-cream-50 p-5 ${embedded ? 'min-h-[40vh]' : 'min-h-screen'}`}>
        <div className="shadow-warm max-w-lg rounded-[2rem] border border-white bg-white/80 p-8 text-center">
          <AlertCircle className="mx-auto size-8 text-red-500" />
          <h1 className="mt-4 font-display text-2xl font-semibold text-espresso-950">No pudimos abrir la caja</h1>
          <p className="mt-2 text-sm leading-6 text-espresso-700/65">{error instanceof Error ? error.message : 'Verifica que el gateway esté disponible.'}</p>
          <div className="mt-5 flex justify-center gap-3"><Button variant="outline" onClick={handleExit}>{embedded ? 'Volver al panel' : 'Salir'}</Button><Button onClick={() => { if (canUseWorkday) void workdayQuery.refetch(); void accessQuery.refetch(); }}>Reintentar</Button></div>
        </div>
      </div>
    );
  }

  if (adminNeedsToStart && workdayAccess) {
    return (
      <div className={`flex items-center justify-center bg-cream-50 p-5 ${embedded ? 'min-h-[45vh]' : 'min-h-screen'}`}>
        <div className="shadow-warm max-w-lg rounded-[2rem] border border-white bg-white/80 p-8 text-center">
          <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-oven-100 text-oven-700"><Clock3 className="size-6" /></div>
          <p className="mt-5 text-[0.65rem] font-bold uppercase tracking-[0.18em] text-oven-700">Panel de administración</p>
          <h1 className="mt-2 font-display text-3xl font-semibold text-espresso-950">Iniciar jornada</h1>
          <p className="mt-2 text-sm leading-6 text-espresso-700/65">{workdayAccess.canStart ? 'Aún no hay una jornada abierta hoy. Puedes iniciarla para que caja y administración compartan los pedidos.' : workdayAccess.message ?? `La jornada se habilitará a las ${workdayAccess.startTime}.`}</p>
          <Button className="mt-6" size="lg" onClick={() => startMutation.mutate()} disabled={!workdayAccess.canStart || startMutation.isPending}>
            {startMutation.isPending ? <LoaderCircle className="size-4 animate-spin" /> : <Clock3 className="size-4" />}
            Iniciar jornada
          </Button>
          {!workdayAccess.canStart ? <p className="mt-3 text-xs text-espresso-700/45">El inicio se habilita a las {workdayAccess.startTime}.</p> : null}
        </div>
      </div>
    );
  }

  if (workdayAccess?.workdayState === 'CLOSED') {
    return (
      <div className={`flex items-center justify-center bg-cream-50 p-5 ${embedded ? 'min-h-[40vh]' : 'min-h-screen'}`}>
        <div className="shadow-warm max-w-lg rounded-[2rem] border border-white bg-white/80 p-8 text-center">
          <Clock3 className="mx-auto size-8 text-espresso-700/40" />
          <h1 className="mt-4 font-display text-2xl font-semibold text-espresso-950">La jornada está cerrada</h1>
          <p className="mt-2 text-sm leading-6 text-espresso-700/65">No se puede reabrir la caja hoy. Los pedidos de esta jornada quedan disponibles en el historial.</p>
          {embedded ? <Button className="mt-5" variant="outline" onClick={handleExit}>Volver al panel</Button> : <Button className="mt-5" variant="outline" onClick={handleLogout}>Cerrar sesión</Button>}
        </div>
      </div>
    );
  }

  if (!canUseWorkday || !workdayQuery.data) {
    const accessMessage = workdayAccess?.message ?? 'La jornada actual no está abierta.';
    return (
      <div className={`flex items-center justify-center bg-cream-50 p-5 ${embedded ? 'min-h-[40vh]' : 'min-h-screen'}`}>
        <div className="shadow-warm max-w-lg rounded-[2rem] border border-white bg-white/80 p-8 text-center">
          <Clock3 className="mx-auto size-8 text-oven-600" />
          <h1 className="mt-4 font-display text-2xl font-semibold text-espresso-950">La caja no está disponible</h1>
          <p className="mt-2 text-sm leading-6 text-espresso-700/65">{accessMessage}</p>
          {!isAdmin ? <Button className="mt-5" variant="outline" onClick={handleLogout}>Cerrar sesión</Button> : null}
        </div>
      </div>
    );
  }

  return (
    <div className={`relative text-espresso-900 ${embedded ? 'w-full' : 'min-h-screen overflow-hidden bg-cream-50'}`}>
      {!embedded ? <div className="pointer-events-none fixed inset-0"><div className="absolute -right-32 -top-40 size-[34rem] rounded-full bg-oven-200/45 blur-3xl" /><div className="absolute -bottom-52 -left-40 size-[34rem] rounded-full bg-oven-100/75 blur-3xl" /><div className="bg-grain absolute inset-0 opacity-25" /></div> : null}
      <div className={embedded ? 'w-full' : 'relative mx-auto flex min-h-screen w-full max-w-[100rem] flex-col px-4 py-4 sm:px-7 sm:py-6'}>
        {!embedded ? <header className="flex items-center justify-between gap-4 rounded-[1.6rem] border border-white/80 bg-white/55 px-4 py-3 backdrop-blur sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-espresso-900 text-oven-300"><Croissant className="size-5" /></div>
            <div className="min-w-0"><p className="font-display text-lg font-semibold leading-tight text-espresso-950">La Panadería</p><p className="mt-0.5 text-[0.63rem] font-semibold uppercase tracking-[0.16em] text-espresso-700/50">Caja · {workdayQuery.data?.date}</p></div>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden text-right sm:block"><p className="text-sm font-semibold text-espresso-900">{user?.name}</p><p className="text-xs text-espresso-700/50">{openOrders.length} pedidos abiertos</p></div>
            <button type="button" onClick={handleLogout} aria-label={!isAdmin && closureTimeReached ? 'Cerrar jornada y salir' : 'Cerrar sesión'} title={!isAdmin && closureTimeReached ? 'Debes cerrar la jornada antes de salir' : 'Cerrar sesión'} className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-espresso-900/10 bg-white/70 text-espresso-700/60 transition hover:bg-red-50 hover:text-red-700"><LogOut className="size-4.5" /></button>
          </div>
        </header> : null}

        <main className={embedded ? 'py-0' : 'flex-1 py-6 sm:py-9'}>
          <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div><p className="inline-flex items-center gap-2 rounded-full border border-oven-200 bg-white/70 px-3 py-1.5 text-[0.63rem] font-bold uppercase tracking-[0.16em] text-oven-700"><Utensils className="size-3.5" /> Mostrador</p><h1 className="mt-3 font-display text-3xl font-semibold tracking-[-0.03em] text-espresso-950 sm:text-4xl">Pedidos de hoy</h1><p className="mt-1.5 text-sm text-espresso-700/60">Jornada {workdayQuery.data?.date} · {openOrders.length} abiertos · {paidOrders.length} pagados</p></div>
            <div className="flex items-center gap-3">
              {ordersQuery.isFetching ? <span className="inline-flex items-center gap-2 text-xs font-medium text-espresso-700/45"><LoaderCircle className="size-3.5 animate-spin" /> Actualizando</span> : null}
            </div>
          </div>

          {ordersQuery.error ? <div className="mb-5 flex items-center justify-between gap-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"><span>No se pudo actualizar el tablero.</span><Button variant="outline" size="default" onClick={() => { void ordersQuery.refetch(); }}>Reintentar</Button></div> : null}

          {allOrders.length ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
              {allOrders.map((order) => (
                <div key={order.id} className="relative">
                  {loadingOrderId === order.id ? <div className="absolute inset-0 z-10 flex items-center justify-center rounded-[1.65rem] bg-white/65 backdrop-blur-[1px]"><LoaderCircle className="size-6 animate-spin text-oven-700" /></div> : null}
                  <OrderCard order={order} onOpen={() => { void handleOpenOrder(order); }} onPay={() => setPayingOrder(order)} onCancel={() => handleCancelOrder(order)} />
                </div>
              ))}
            </div>
          ) : !ordersQuery.isLoading ? (
            <section className="flex min-h-[55vh] flex-col items-center justify-center rounded-[2rem] border border-dashed border-espresso-900/15 bg-white/40 px-6 py-10 text-center">
              <div className="flex size-16 items-center justify-center rounded-[1.4rem] bg-oven-100 text-oven-700"><HandCoins className="size-7" /></div>
              <p className="mt-5 text-[0.65rem] font-bold uppercase tracking-[0.18em] text-oven-700">Jornada en marcha</p>
              <h2 className="mt-2 font-display text-3xl font-semibold text-espresso-950">Todavía no hay pedidos</h2>
              <p className="mt-2 max-w-md text-sm leading-6 text-espresso-700/60">Cuando llegue el primer cliente, inicia un pedido y agrega los productos que va a llevar.</p>
              <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
                <Button size="lg" onClick={() => setSetupOpen(true)}><Plus className="size-4.5" /> Añadir nuevo pedido</Button>
                {closureTimeReached && workdayQuery.data?.state === 'OPEN' ? <Button size="lg" variant="outline" onClick={() => setCloseDialogOpen(true)}><Clock3 className="size-4" /> Cerrar jornada</Button> : null}
              </div>
            </section>
          ) : <div className="min-h-48" />}

          {allOrders.length > 0 ? (
            <div className="fixed bottom-5 right-5 z-20 flex flex-col items-end gap-2.5 sm:bottom-8 sm:right-8 sm:flex-row">
              <Button size="lg" className="shadow-warm" onClick={() => setSetupOpen(true)}><Plus className="size-4.5" /> Añadir nuevo pedido</Button>
              {closureTimeReached && workdayQuery.data?.state === 'OPEN' ? <Button size="lg" variant="outline" className="shadow-warm" onClick={() => setCloseDialogOpen(true)}><Clock3 className="size-4" /> Cerrar jornada</Button> : null}
            </div>
          ) : null}
        </main>
      </div>

      {setupOpen ? <OrderTypeSetupDialog orders={orders} onClose={() => setSetupOpen(false)} onContinue={(request) => { setSetupOpen(false); setComposer({ request, order: null }); }} /> : null}
      {composer && workdayId ? <OrderComposerDialog token={token!} workdayId={workdayId} createRequest={composer.request} initialOrder={composer.order} onClose={() => setComposer(null)} /> : null}
      {detailOrder ? <OrderDetailsDialog order={detailOrder} onClose={() => setDetailOrder(null)} /> : null}
      {payingOrder ? <PaymentDialog order={payingOrder} onClose={() => setPayingOrder(null)} onConfirm={() => payMutation.mutate(payingOrder.id)} saving={payMutation.isPending} /> : null}
      {closeDialogOpen ? <CloseWorkdayDialog openOrders={openOrders.length} onClose={() => setCloseDialogOpen(false)} onConfirm={(phrase) => closeMutation.mutate(phrase)} saving={closeMutation.isPending} /> : null}
    </div>
  );
}
