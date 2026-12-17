import {
  AlertCircle,
  Check,
  Clock3,
  Cookie,
  Coffee,
  Croissant,
  DollarSign,
  GlassWater,
  LoaderCircle,
  Pencil,
  Plus,
  Search,
  Sandwich,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ApiError, createProduct, createProductType, deleteProduct, getProductTypes, getProducts, updateProduct, updateProductType } from '@/lib/api';
import { getIconComponent, getProductTypeIcon, getProductTypeIconId, productTypeIcons, saveProductTypeIcon, type ProductTypeIconId } from '@/lib/product-icons';
import { isPriceChangeAllowed } from '@/lib/price-policy';
import { useAuthStore } from '@/store/auth-store';
import type { Product, ProductType } from '@/types/catalog';

const currencyFormatter = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
});

function formatPrice(price: number) {
  return currencyFormatter.format(price);
}

function defaultProductTypeIcon(typeName: string) {
  const normalizedType = typeName.toLocaleLowerCase('es');
  return normalizedType.includes('jugo') || normalizedType.includes('limonada')
    ? GlassWater
    : normalizedType.includes('desayuno')
      ? Sandwich
      : normalizedType.includes('bebida')
        ? Coffee
        : normalizedType === 'pan'
          ? Croissant
        : Cookie;
}

function ProductIllustration({ typeId, typeName }: { typeId: number; typeName: string }) {
  const Icon = getProductTypeIcon(typeId) ?? defaultProductTypeIcon(typeName);

  return (
    <div className="relative flex size-[5.25rem] items-center justify-center rounded-[1.55rem] border border-white/80 bg-white/70 text-oven-700 shadow-[0_12px_28px_-20px_rgba(45,29,19,0.5)] transition-transform duration-300 group-hover:-translate-y-1 group-hover:rotate-[-3deg]">
      <div className="absolute inset-2 rounded-[1.15rem] bg-oven-100/70" />
      <Icon className="relative size-9" strokeWidth={1.45} />
    </div>
  );
}

function ProductTypeIconPicker({
  selectedIcon,
  onSelect,
  onClose,
}: {
  selectedIcon?: ProductTypeIconId;
  onSelect: (iconId: ProductTypeIconId) => void;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-espresso-950/55 p-4 backdrop-blur-sm">
      <section role="dialog" aria-modal="true" aria-labelledby="type-icon-title" className="shadow-warm max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto rounded-[2rem] border border-white/80 bg-cream-50 p-6 sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[0.65rem] font-bold uppercase tracking-[0.18em] text-oven-700">Personaliza el catálogo</p>
            <h3 id="type-icon-title" className="mt-2 font-display text-2xl font-semibold text-espresso-950">Elige un icono</h3>
            <p className="mt-1 text-sm text-espresso-700/60">Se mostrará en los productos de este tipo.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Cerrar selector de iconos" className="flex size-9 shrink-0 items-center justify-center rounded-xl text-espresso-700/50 transition hover:bg-espresso-900/5 hover:text-espresso-900">
            <X className="size-4.5" />
          </button>
        </div>
        <div className="mt-6 grid grid-cols-4 gap-2 sm:gap-3">
          {productTypeIcons.map(({ id, icon: Icon }) => {
            const isSelected = selectedIcon === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={isSelected}
                aria-label={`Seleccionar icono ${id}`}
                onClick={() => onSelect(id)}
                className={`relative flex aspect-square items-center justify-center rounded-2xl border p-2 transition ${isSelected ? 'border-oven-500 bg-oven-100/80 text-oven-800 ring-2 ring-oven-500/15' : 'border-espresso-900/10 bg-white/70 text-espresso-700 hover:border-oven-300 hover:bg-oven-50'}`}
              >
                {isSelected ? <span className="absolute right-2 top-2 flex size-5 items-center justify-center rounded-full bg-oven-600 text-white"><Check className="size-3.5" /></span> : null}
                <Icon className="size-8" strokeWidth={1.6} aria-hidden="true" />
              </button>
            );
          })}
        </div>
        <div className="mt-5 flex justify-end">
          <Button onClick={onClose}>Listo</Button>
        </div>
      </section>
    </div>
  );
}

function ProductCard({
  product,
  onDelete,
  onEditPrice,
  deleting,
  canChangePrice,
}: {
  product: Product;
  onDelete: (product: Product) => void;
  onEditPrice: (product: Product) => void;
  deleting: boolean;
  canChangePrice: boolean;
}) {
  return (
    <article className="group relative flex min-h-[13.25rem] flex-col items-center overflow-hidden rounded-[1.7rem] border border-white/85 bg-white/75 px-4 pb-4 pt-5 text-center shadow-[0_18px_38px_-30px_rgba(45,29,19,0.35)] transition-all duration-300 hover:-translate-y-1 hover:border-oven-200 hover:bg-white hover:shadow-[0_24px_44px_-28px_rgba(45,29,19,0.35)]">
      <div className="pointer-events-none absolute -right-8 -top-10 size-24 rounded-full bg-oven-100/70 blur-2xl transition-colors group-hover:bg-oven-200/70" />
      <button
        type="button"
        onClick={() => onDelete(product)}
        disabled={deleting}
        aria-label={`Quitar ${product.name} del catálogo`}
        title="Quitar producto"
        className="absolute right-3 top-3 z-10 flex size-8 items-center justify-center rounded-xl border border-espresso-900/5 bg-white/85 text-espresso-700/45 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:cursor-wait disabled:opacity-50"
      >
        {deleting ? <LoaderCircle className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
      </button>

      <ProductIllustration typeId={product.typeId} typeName={product.typeName} />
      <div className="relative mt-4 w-full">
        <p className="line-clamp-2 min-h-10 text-sm font-bold leading-5 text-espresso-900" title={product.name}>
          {product.name}
        </p>
        <p className="mt-1 text-[0.7rem] font-medium uppercase tracking-[0.13em] text-espresso-700/45">
          {product.typeName}
        </p>
        <p className="mt-2 font-display text-lg font-semibold tracking-tight text-oven-700">
          {formatPrice(product.price)}
        </p>
        <button
          type="button"
          onClick={() => onEditPrice(product)}
          disabled={!canChangePrice}
          title={canChangePrice ? 'Cambiar precio' : 'No puedes cambiar el precio hasta que se cierre la jornada.'}
          className="mt-2 inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-oven-700 transition hover:bg-oven-50 hover:text-oven-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-oven-500 disabled:cursor-not-allowed disabled:bg-espresso-900/5 disabled:text-espresso-700/40"
        >
          <DollarSign className="size-3.5" /> Cambiar precio
        </button>
        {!canChangePrice ? (
          <p className="mt-1 flex items-start justify-center gap-1 text-[0.65rem] leading-4 text-espresso-700/50">
            <Clock3 className="mt-0.5 size-3 shrink-0" />
            <span>No puedes cambiar el precio hasta que se cierre la jornada.</span>
          </p>
        ) : null}
      </div>
    </article>
  );
}

function EditProductPriceDialog({
  product,
  token,
  canChangePrice,
  onClose,
  onSaved,
}: {
  product: Product;
  token: string;
  canChangePrice: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [price, setPrice] = useState(product.price.toString());
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: () => updateProduct(token, product.id, {
      name: product.name,
      price: Number(price),
      typeId: product.typeId,
    }),
    onSuccess: async (updatedProduct) => {
      toast.success(`Precio de ${updatedProduct.name} actualizado.`);
      await queryClient.invalidateQueries({ queryKey: ['products'] });
      onSaved();
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 409) {
        toast.error('No puedes cambiar el precio hasta que se cierre la jornada.');
        return;
      }
      toast.error(error instanceof ApiError ? error.message : 'No se pudo cambiar el precio.');
    },
  });

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canChangePrice || Number(price) <= 0 || Number(price) === product.price) return;
    mutation.mutate();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-espresso-950/45 p-4 backdrop-blur-sm" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !mutation.isPending) onClose();
    }}>
      <section role="dialog" aria-modal="true" aria-labelledby="edit-price-title" className="shadow-warm w-full max-w-md rounded-[2rem] border border-white/80 bg-cream-50 p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[0.65rem] font-bold uppercase tracking-[0.18em] text-oven-700">Actualizar catálogo</p>
            <h2 id="edit-price-title" className="mt-2 font-display text-3xl font-semibold tracking-tight text-espresso-950">Cambiar precio</h2>
            <p className="mt-2 text-sm leading-6 text-espresso-700/65">{product.name}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Cerrar" disabled={mutation.isPending} className="flex size-10 shrink-0 items-center justify-center rounded-2xl text-espresso-700/55 transition hover:bg-espresso-900/5 hover:text-espresso-900 disabled:opacity-50">
            <X className="size-5" />
          </button>
        </div>

        {!canChangePrice ? (
          <p role="status" className="mt-6 rounded-2xl border border-oven-200 bg-oven-50 px-4 py-3 text-sm leading-5 text-espresso-700">
            No puedes cambiar el precio hasta que se cierre la jornada.
          </p>
        ) : null}

        <form className="mt-6 space-y-5" onSubmit={handleSubmit}>
          <div className="space-y-2">
            <Label htmlFor="updated-product-price">Nuevo precio (COP)</Label>
            <Input id="updated-product-price" autoFocus required type="number" min="1" step="1" inputMode="numeric" value={price} onChange={(event) => setPrice(event.target.value)} disabled={!canChangePrice || mutation.isPending} />
          </div>
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={onClose} disabled={mutation.isPending}>Cancelar</Button>
            <Button type="submit" disabled={!canChangePrice || mutation.isPending || Number(price) <= 0 || Number(price) === product.price}>
              {mutation.isPending ? <LoaderCircle className="size-4 animate-spin" /> : <Check className="size-4" />}
              Guardar precio
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
}

function EditProductTypeForm({
  productType,
  token,
  onBack,
}: {
  productType: ProductType;
  token: string;
  onBack: () => void;
}) {
  const queryClient = useQueryClient();
  const [name, setName] = useState(productType.name);
  const [selectedIcon, setSelectedIcon] = useState<ProductTypeIconId>();
  const [showIconPicker, setShowIconPicker] = useState(false);

  const mutation = useMutation({
    mutationFn: () => updateProductType(token, productType.id, { name: name.trim() }),
    onSuccess: async (updatedType) => {
      if (selectedIcon) saveProductTypeIcon(updatedType.id, selectedIcon);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['product-types'] }),
        queryClient.invalidateQueries({ queryKey: ['products'] }),
      ]);
      toast.success(`El tipo “${updatedType.name}” se actualizó.`);
      onBack();
    },
    onError: (error) => {
      toast.error(error instanceof ApiError ? error.message : 'No se pudo actualizar el tipo.');
    },
  });

  const CurrentIcon = selectedIcon
    ? getIconComponent(selectedIcon)
    : getProductTypeIcon(productType.id) ?? defaultProductTypeIcon(productType.name);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!name.trim()) return;
    mutation.mutate();
  };

  return (
    <>
      <form className="mt-6 space-y-5" onSubmit={handleSubmit}>
        <div className="space-y-2">
          <Label htmlFor="edit-product-type-name">Nombre del tipo</Label>
          <Input id="edit-product-type-name" required maxLength={50} value={name} onChange={(event) => setName(event.target.value)} />
        </div>
        <div className="space-y-2">
          <Label>Icono del tipo</Label>
          <button type="button" onClick={() => setShowIconPicker(true)} className="flex w-full items-center gap-4 rounded-2xl border border-oven-200/70 bg-oven-50/70 p-3 text-left transition hover:border-oven-400 hover:bg-oven-100/80">
            <span className="flex size-14 items-center justify-center rounded-2xl border border-white bg-white/80 text-oven-700 shadow-sm">
              <CurrentIcon className="size-7" strokeWidth={1.6} />
            </span>
            <span className="flex-1 text-sm font-semibold text-espresso-800">Elegir otro icono</span>
            <Pencil className="size-4 text-oven-700" />
          </button>
        </div>
        <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:justify-between">
          <Button type="button" variant="ghost" onClick={onBack} disabled={mutation.isPending}>Volver</Button>
          <Button type="submit" disabled={mutation.isPending || !name.trim()}>
            {mutation.isPending ? <LoaderCircle className="size-4 animate-spin" /> : <Check className="size-4" />}
            Guardar cambios
          </Button>
        </div>
      </form>
      {showIconPicker ? (
        <ProductTypeIconPicker
          selectedIcon={selectedIcon ?? getProductTypeIconId(productType.id)}
          onSelect={(iconId) => {
            setSelectedIcon(iconId);
            setShowIconPicker(false);
          }}
          onClose={() => setShowIconPicker(false)}
        />
      ) : null}
    </>
  );
}

function ProductTypesDialog({
  productTypes,
  token,
  onClose,
}: {
  productTypes: ProductType[];
  token: string;
  onClose: () => void;
}) {
  const [editingType, setEditingType] = useState<ProductType | null>(null);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-espresso-950/45 p-4 backdrop-blur-sm" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section role="dialog" aria-modal="true" aria-labelledby="manage-types-title" className="shadow-warm max-h-[calc(100dvh-2rem)] w-full max-w-xl overflow-y-auto rounded-[2rem] border border-white/80 bg-cream-50 p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[0.65rem] font-bold uppercase tracking-[0.18em] text-oven-700">Catálogo de productos</p>
            <h2 id="manage-types-title" className="mt-2 font-display text-3xl font-semibold tracking-tight text-espresso-950">{editingType ? 'Editar tipo' : 'Editar tipos'}</h2>
            <p className="mt-2 text-sm leading-6 text-espresso-700/65">{editingType ? 'Actualiza el nombre o el icono del tipo.' : 'Selecciona un tipo para cambiar su nombre o icono.'}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="flex size-10 shrink-0 items-center justify-center rounded-2xl text-espresso-700/55 transition hover:bg-espresso-900/5 hover:text-espresso-900">
            <X className="size-5" />
          </button>
        </div>

        {editingType ? (
          <EditProductTypeForm productType={editingType} token={token} onBack={() => setEditingType(null)} />
        ) : productTypes.length > 0 ? (
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {productTypes.map((productType) => (
              <button key={productType.id} type="button" onClick={() => setEditingType(productType)} className="group flex items-center gap-3 rounded-2xl border border-white bg-white/75 p-3 text-left transition hover:-translate-y-0.5 hover:border-oven-200 hover:bg-white">
                <ProductIllustration typeId={productType.id} typeName={productType.name} />
                <span className="min-w-0 flex-1 truncate text-sm font-semibold text-espresso-900">{productType.name}</span>
                <Pencil className="size-4 shrink-0 text-espresso-700/40 transition group-hover:text-oven-700" />
              </button>
            ))}
          </div>
        ) : (
          <p className="mt-6 rounded-2xl border border-dashed border-espresso-900/15 p-5 text-center text-sm text-espresso-700/60">Aún no hay tipos de producto.</p>
        )}
      </section>
    </div>
  );
}

function AddProductDialog({
  productTypes,
  token,
  onClose,
  onCreated,
}: {
  productTypes: ProductType[];
  token: string;
  onClose: () => void;
  onCreated: () => void;
}) {
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [types, setTypes] = useState(productTypes);
  const [typeId, setTypeId] = useState(productTypes[0]?.id.toString() ?? '');
  const [showCreateType, setShowCreateType] = useState(false);
  const [newTypeName, setNewTypeName] = useState('');
  const [typeIcon, setTypeIcon] = useState<ProductTypeIconId>('apple');
  const [showIconPicker, setShowIconPicker] = useState(false);

  const typeMutation = useMutation({
    mutationFn: () => createProductType(token, { name: newTypeName.trim() }),
    onSuccess: async (productType) => {
      saveProductTypeIcon(productType.id, typeIcon);
      setTypes((currentTypes) => [...currentTypes, productType]);
      setTypeId(productType.id.toString());
      setNewTypeName('');
      setShowCreateType(false);
      toast.success(`Tipo “${productType.name}” creado.`);
      await queryClient.invalidateQueries({ queryKey: ['product-types'] });
    },
    onError: (error) => {
      toast.error(error instanceof ApiError ? error.message : 'No se pudo crear el tipo de producto.');
    },
  });

  const mutation = useMutation({
    mutationFn: () => createProduct(token, {
      name: name.trim(),
      price: Number(price),
      typeId: Number(typeId),
    }),
    onSuccess: (product) => {
      toast.success(`${product.name} se agregó al inventario.`);
      onCreated();
    },
    onError: (error) => {
      toast.error(error instanceof ApiError ? error.message : 'No se pudo agregar el producto.');
    },
  });

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!name.trim() || Number(price) <= 0 || !typeId) return;
    mutation.mutate();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-espresso-950/45 p-4 backdrop-blur-sm" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !mutation.isPending) onClose();
    }}>
      <section role="dialog" aria-modal="true" aria-labelledby="add-product-title" className="shadow-warm w-full max-w-lg overflow-hidden rounded-[2rem] border border-white/80 bg-cream-50 p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[0.65rem] font-bold uppercase tracking-[0.18em] text-oven-700">Catálogo de productos</p>
            <h2 id="add-product-title" className="mt-2 font-display text-3xl font-semibold tracking-tight text-espresso-950">Agregar producto</h2>
            <p className="mt-2 text-sm leading-6 text-espresso-700/65">Completa los datos para sumarlo al inventario.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="flex size-10 shrink-0 items-center justify-center rounded-2xl text-espresso-700/55 transition hover:bg-espresso-900/5 hover:text-espresso-900" disabled={mutation.isPending}>
            <X className="size-5" />
          </button>
        </div>

        <form className="mt-7 space-y-5" onSubmit={handleSubmit}>
          <div className="space-y-2">
            <Label htmlFor="product-name">Nombre</Label>
            <Input id="product-name" autoFocus required maxLength={100} placeholder="Ej. Buñuelo" value={name} onChange={(event) => setName(event.target.value)} />
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="product-price">Precio en pesos (COP)</Label>
              <Input id="product-price" required type="number" min="1" step="1" inputMode="numeric" placeholder="3400" value={price} onChange={(event) => setPrice(event.target.value)} />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="product-type">Tipo</Label>
                <button type="button" onClick={() => setShowCreateType((visible) => !visible)} className="text-xs font-semibold text-oven-700 transition hover:text-oven-900">
                  {showCreateType ? 'Elegir existente' : '+ Crear tipo'}
                </button>
              </div>
              {showCreateType ? (
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <Input autoFocus aria-label="Nombre del nuevo tipo" maxLength={50} placeholder="Nombre del tipo" value={newTypeName} onChange={(event) => setNewTypeName(event.target.value)} />
                    <Button type="button" size="icon" aria-label="Guardar nuevo tipo" disabled={!newTypeName.trim() || typeMutation.isPending} onClick={() => typeMutation.mutate()}>
                      {typeMutation.isPending ? <LoaderCircle className="size-4 animate-spin" /> : <Check className="size-4" />}
                    </Button>
                  </div>
                  <button type="button" onClick={() => setShowIconPicker(true)} className="flex h-11 w-full items-center gap-3 rounded-2xl border border-oven-200/70 bg-oven-50/70 px-3 text-left text-xs font-semibold text-espresso-700 transition hover:border-oven-400 hover:bg-oven-100/80">
                    {(() => {
                      const SelectedIcon = productTypeIcons.find((icon) => icon.id === typeIcon)?.icon ?? Croissant;
                      return <SelectedIcon className="size-5 text-oven-700" strokeWidth={1.6} />;
                    })()}
                    <span className="flex-1">Icono para este tipo</span>
                    <span className="text-oven-700">Elegir</span>
                  </button>
                </div>
              ) : (
                <select id="product-type" required value={typeId} onChange={(event) => setTypeId(event.target.value)} className="h-12 w-full rounded-2xl border border-espresso-900/15 bg-white/80 px-4 text-sm text-espresso-900 outline-none transition focus:border-oven-500 focus:ring-4 focus:ring-oven-500/15">
                  {types.map((type) => <option key={type.id} value={type.id}>{type.name}</option>)}
                </select>
              )}
            </div>
          </div>
          <p className="rounded-2xl border border-oven-200/70 bg-oven-50/70 px-4 py-3 text-xs leading-5 text-espresso-700/65">
            El precio inicial se registra al crear el producto. El backend valida los datos y evita nombres duplicados.
          </p>
          <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={onClose} disabled={mutation.isPending}>Cancelar</Button>
            <Button type="submit" disabled={mutation.isPending || typeMutation.isPending || types.length === 0 || showCreateType}>
              {mutation.isPending ? <LoaderCircle className="size-4 animate-spin" /> : <Check className="size-4" />}
              Guardar producto
            </Button>
          </div>
        </form>
      </section>
      {showIconPicker ? (
        <ProductTypeIconPicker
          selectedIcon={typeIcon}
          onSelect={(iconId) => {
            setTypeIcon(iconId);
            setShowIconPicker(false);
          }}
          onClose={() => setShowIconPicker(false)}
        />
      ) : null}
    </div>
  );
}

export function InventoryPage() {
  const token = useAuthStore((state) => state.token);
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [selectedType, setSelectedType] = useState('all');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [showTypesDialog, setShowTypesDialog] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [canChangePrices, setCanChangePrices] = useState(() => isPriceChangeAllowed());

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setCanChangePrices(isPriceChangeAllowed());
    }, 30_000);

    return () => window.clearInterval(intervalId);
  }, []);

  const productsQuery = useQuery({
    queryKey: ['products'],
    queryFn: () => getProducts(token!),
    enabled: Boolean(token),
  });
  const typesQuery = useQuery({
    queryKey: ['product-types'],
    queryFn: () => getProductTypes(token!),
    enabled: Boolean(token),
  });

  const deleteMutation = useMutation({
    mutationFn: (product: Product) => deleteProduct(token!, product.id),
    onSuccess: async (_, product) => {
      toast.success(`${product.name} se quitó del catálogo.`);
      await queryClient.invalidateQueries({ queryKey: ['products'] });
    },
    onError: (error) => {
      toast.error(error instanceof ApiError ? error.message : 'No se pudo quitar el producto.');
    },
  });

  const visibleProducts = useMemo(() => {
    const products = productsQuery.data ?? [];
    const normalizedSearch = search.trim().toLocaleLowerCase('es');
    const min = minPrice === '' ? null : Number(minPrice);
    const max = maxPrice === '' ? null : Number(maxPrice);

    return products.filter((product) => {
      const matchesSearch = !normalizedSearch || product.name.toLocaleLowerCase('es').includes(normalizedSearch);
      const matchesType = selectedType === 'all' || product.typeId.toString() === selectedType;
      const matchesMin = min === null || product.price >= min;
      const matchesMax = max === null || product.price <= max;
      return matchesSearch && matchesType && matchesMin && matchesMax;
    });
  }, [productsQuery.data, search, selectedType, minPrice, maxPrice]);

  const handleDelete = (product: Product) => {
    if (window.confirm(`¿Quieres quitar “${product.name}” del catálogo?`)) {
      deleteMutation.mutate(product);
    }
  };

  const handleCreated = async () => {
    setShowAddDialog(false);
    await queryClient.invalidateQueries({ queryKey: ['products'] });
  };

  const hasActiveFilters = search.length > 0 || selectedType !== 'all' || minPrice !== '' || maxPrice !== '';
  const isLoading = productsQuery.isLoading || typesQuery.isLoading;
  const loadError = productsQuery.error ?? typesQuery.error;

  return (
    <div className="mx-auto max-w-[92rem]">
      <div className="mb-7 flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-oven-200 bg-white/75 px-3 py-1.5 text-[0.65rem] font-bold uppercase tracking-[0.16em] text-oven-700 shadow-sm">
            <Croissant className="size-3.5" /> Catálogo de la panadería
          </div>
          <h2 className="mt-4 font-display text-3xl font-semibold tracking-[-0.03em] text-espresso-950 sm:text-4xl">Productos y precios</h2>
          <p className="mt-2 text-sm leading-6 text-espresso-700/65 sm:text-base">
            Organiza lo que ofrece la panadería y mantén el catálogo al día.
          </p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button variant="outline" size="lg" onClick={() => setShowTypesDialog(true)} disabled={typesQuery.isLoading}>
            <Pencil className="size-4" /> Editar tipos
          </Button>
          <Button size="lg" onClick={() => setShowAddDialog(true)} disabled={typesQuery.isLoading}>
            <Plus className="size-4.5" /> Agregar producto
          </Button>
        </div>
      </div>

      <section className="mb-7 rounded-[1.8rem] border border-white/85 bg-white/65 p-4 shadow-[0_16px_36px_-30px_rgba(45,29,19,0.3)] backdrop-blur sm:p-5">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(15rem,1.5fr)_minmax(10rem,0.8fr)_minmax(8rem,0.6fr)_minmax(8rem,0.6fr)_auto] xl:items-end">
          <div className="space-y-2">
            <Label htmlFor="inventory-search">Buscar por nombre</Label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-espresso-700/40" />
              <Input id="inventory-search" className="pl-11" placeholder="Ej. pandebono, café..." value={search} onChange={(event) => setSearch(event.target.value)} />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="inventory-type">Tipo de producto</Label>
            <select id="inventory-type" value={selectedType} onChange={(event) => setSelectedType(event.target.value)} className="h-12 w-full rounded-2xl border border-espresso-900/15 bg-white/80 px-4 text-sm text-espresso-900 outline-none transition focus:border-oven-500 focus:ring-4 focus:ring-oven-500/15">
              <option value="all">Todos los tipos</option>
              {(typesQuery.data ?? []).map((type) => <option key={type.id} value={type.id}>{type.name}</option>)}
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="inventory-min-price">Precio desde</Label>
            <Input id="inventory-min-price" type="number" min="0" step="500" placeholder="$ 0" value={minPrice} onChange={(event) => setMinPrice(event.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="inventory-max-price">Precio hasta</Label>
            <Input id="inventory-max-price" type="number" min="0" step="500" placeholder="Sin límite" value={maxPrice} onChange={(event) => setMaxPrice(event.target.value)} />
          </div>
          <div className="flex h-12 items-center justify-between gap-3 rounded-2xl bg-cream-100/80 px-4 text-sm sm:col-span-2 xl:col-span-1">
            <span className="font-medium text-espresso-700/60">Mostrando</span>
            <span className="font-bold tabular-nums text-espresso-900">{isLoading ? '—' : visibleProducts.length}</span>
          </div>
        </div>
      </section>

      {isLoading ? (
        <div className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-[1.8rem] border border-dashed border-espresso-900/10 bg-white/35 text-espresso-700/55">
          <LoaderCircle className="size-7 animate-spin text-oven-600" />
          <p className="text-sm font-medium">Cargando el catálogo...</p>
        </div>
      ) : loadError ? (
        <div className="flex min-h-64 flex-col items-center justify-center rounded-[1.8rem] border border-red-200/70 bg-red-50/55 px-6 text-center">
          <div className="flex size-12 items-center justify-center rounded-2xl bg-red-100 text-red-600"><AlertCircle className="size-5" /></div>
          <h3 className="mt-4 font-display text-xl font-semibold text-espresso-950">No pudimos cargar el inventario</h3>
          <p className="mt-2 max-w-md text-sm leading-6 text-espresso-700/65">{loadError instanceof Error ? loadError.message : 'Verifica que el gateway esté activo y vuelve a intentarlo.'}</p>
          <Button variant="outline" className="mt-5" onClick={() => { void productsQuery.refetch(); void typesQuery.refetch(); }}>Reintentar</Button>
        </div>
      ) : visibleProducts.length > 0 ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-7">
          {visibleProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onDelete={handleDelete}
              onEditPrice={setEditingProduct}
              deleting={deleteMutation.isPending && deleteMutation.variables?.id === product.id}
              canChangePrice={canChangePrices}
            />
          ))}
        </div>
      ) : (
        <div className="flex min-h-64 flex-col items-center justify-center rounded-[1.8rem] border border-dashed border-espresso-900/15 bg-white/35 px-6 text-center">
          <div className="flex size-14 items-center justify-center rounded-2xl bg-oven-100 text-oven-700"><Search className="size-6" /></div>
          <h3 className="mt-4 font-display text-xl font-semibold text-espresso-950">{hasActiveFilters ? 'No encontramos productos' : 'El catálogo está vacío'}</h3>
          <p className="mt-2 max-w-md text-sm leading-6 text-espresso-700/60">{hasActiveFilters ? 'Prueba con otro nombre o ajusta los filtros de tipo y precio.' : 'Agrega el primer producto para empezar a organizar el inventario.'}</p>
          {hasActiveFilters ? <Button variant="ghost" className="mt-3" onClick={() => { setSearch(''); setSelectedType('all'); setMinPrice(''); setMaxPrice(''); }}>Limpiar filtros</Button> : null}
        </div>
      )}

      {typesQuery.data?.length === 0 ? (
        <p className="mt-5 rounded-2xl border border-oven-200 bg-oven-50 px-4 py-3 text-sm text-espresso-700">Aún no hay tipos de producto. Puedes crear el primero desde el formulario “Agregar producto”.</p>
      ) : null}

      {showAddDialog && token && typesQuery.data ? <AddProductDialog productTypes={typesQuery.data} token={token} onClose={() => setShowAddDialog(false)} onCreated={handleCreated} /> : null}
      {showTypesDialog && token && typesQuery.data ? <ProductTypesDialog productTypes={typesQuery.data} token={token} onClose={() => setShowTypesDialog(false)} /> : null}
      {editingProduct && token ? (
        <EditProductPriceDialog
          product={editingProduct}
          token={token}
          canChangePrice={canChangePrices}
          onClose={() => setEditingProduct(null)}
          onSaved={() => setEditingProduct(null)}
        />
      ) : null}
    </div>
  );
}
