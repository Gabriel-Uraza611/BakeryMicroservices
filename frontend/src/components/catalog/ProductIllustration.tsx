import { Coffee, Cookie, Croissant, GlassWater, Sandwich } from 'lucide-react';
import { getProductTypeIcon } from '@/lib/product-icons';

export function getDefaultProductTypeIcon(typeName: string) {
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

export function ProductIllustration({ typeId, typeName }: { typeId: number; typeName: string }) {
  const Icon = getProductTypeIcon(typeId) ?? getDefaultProductTypeIcon(typeName);

  return (
    <div className="relative flex size-[5.25rem] shrink-0 items-center justify-center rounded-[1.55rem] border border-white/80 bg-white/70 text-oven-700 shadow-[0_12px_28px_-20px_rgba(45,29,19,0.5)] transition-transform duration-300 group-hover:-translate-y-1 group-hover:rotate-[-3deg]">
      <div className="absolute inset-2 rounded-[1.15rem] bg-oven-100/70" />
      <Icon className="relative size-9" strokeWidth={1.45} />
    </div>
  );
}
