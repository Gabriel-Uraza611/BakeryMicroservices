import {
  Apple,
  Banana,
  Bean,
  Beer,
  Cake,
  CakeSlice,
  Candy,
  Carrot,
  ChefHat,
  Cherry,
  Citrus,
  Coffee,
  Cookie,
  Croissant,
  CupSoda,
  Drumstick,
  Egg,
  Fish,
  GlassWater,
  Ham,
  IceCreamBowl,
  IceCreamCone,
  Milk,
  Pizza,
  Popcorn,
  Salad,
  Sandwich,
  Soup,
  Wheat,
  Wine,
  type LucideIcon,
} from 'lucide-react';

const iconComponents = {
  croissant: Croissant,
  cookie: Cookie,
  coffee: Coffee,
  'glass-water': GlassWater,
  sandwich: Sandwich,
  apple: Apple,
  banana: Banana,
  bean: Bean,
  beer: Beer,
  cake: Cake,
  'cake-slice': CakeSlice,
  candy: Candy,
  carrot: Carrot,
  'chef-hat': ChefHat,
  cherry: Cherry,
  citrus: Citrus,
  'cup-soda': CupSoda,
  drumstick: Drumstick,
  egg: Egg,
  fish: Fish,
  ham: Ham,
  'ice-cream-bowl': IceCreamBowl,
  'ice-cream-cone': IceCreamCone,
  milk: Milk,
  pizza: Pizza,
  popcorn: Popcorn,
  salad: Salad,
  soup: Soup,
  wheat: Wheat,
  wine: Wine,
} satisfies Record<string, LucideIcon>;

export type ProductTypeIconId = keyof typeof iconComponents;

// Seeded types already use the first five icons, so offer only additional food icons.
const pickerIconIds = [
  'apple',
  'banana',
  'bean',
  'beer',
  'cake',
  'cake-slice',
  'candy',
  'carrot',
  'chef-hat',
  'cherry',
  'citrus',
  'cup-soda',
  'drumstick',
  'egg',
  'fish',
  'ham',
  'ice-cream-bowl',
  'ice-cream-cone',
  'milk',
  'pizza',
  'popcorn',
  'salad',
  'soup',
  'wheat',
  'wine',
] as const satisfies readonly ProductTypeIconId[];

export const productTypeIcons = pickerIconIds.map((id) => ({ id, icon: iconComponents[id] }));

const STORAGE_KEY = 'bakery-product-type-icons';

function readIconPreferences(): Record<string, ProductTypeIconId> {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return {};

    const parsed: unknown = JSON.parse(stored);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return {};

    const knownIds = Object.keys(iconComponents) as ProductTypeIconId[];
    return Object.fromEntries(
      Object.entries(parsed).filter((entry): entry is [string, ProductTypeIconId] =>
        knownIds.includes(entry[1] as ProductTypeIconId),
      ),
    );
  } catch {
    return {};
  }
}

export function saveProductTypeIcon(typeId: number, iconId: ProductTypeIconId) {
  try {
    const preferences = readIconPreferences();
    preferences[typeId.toString()] = iconId;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
  } catch {
    // The catalog remains usable if browser storage is unavailable.
  }
}

export function getProductTypeIcon(typeId: number): LucideIcon | undefined {
  const selectedId = readIconPreferences()[typeId.toString()];
  return iconComponents[selectedId];
}

export function getProductTypeIconId(typeId: number): ProductTypeIconId | undefined {
  return readIconPreferences()[typeId.toString()];
}

export function getIconComponent(iconId: ProductTypeIconId): LucideIcon {
  return iconComponents[iconId];
}
