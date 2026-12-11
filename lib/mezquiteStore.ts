export type ProductCategory = 'Yogurt' | 'Cajeta' | 'Queso';

// Cambia este número por el WhatsApp real de Corazón Mezquite (código de país + número, sin + ni espacios)
export const WHATSAPP_PHONE = '524770000000';

export interface ProductItem {
  id: number;
  name: string;
  tagline: string;
  weight: string;
  category: ProductCategory;
  price: number;
  description: string;
  imageUrl: string;
  accentColor: string;
}

export interface ColorOption {
  name: string;
  hex: string;
  gradient: [string, string, string];
  titleColor: string;
}

export const COLOR_PALETTE: ColorOption[] = [
  { name: 'Naranja Mezquite', hex: '#EA580C', gradient: ['#F59E0B', '#EA580C', '#B45309'], titleColor: '#0284C7' },
  { name: 'Vino Cajeta', hex: '#881337', gradient: ['#BE123C', '#881337', '#4C0519'], titleColor: '#881337' },
  { name: 'Verde Fresco', hex: '#15803D', gradient: ['#16A34A', '#15803D', '#14532D'], titleColor: '#15803D' },
  { name: 'Azul Cielo', hex: '#0284C7', gradient: ['#38BDF8', '#0284C7', '#075985'], titleColor: '#0369A1' },
  { name: 'Caramelo Dorado', hex: '#D97706', gradient: ['#FBBF24', '#D97706', '#92400E'], titleColor: '#92400E' },
  { name: 'Morado Berry', hex: '#7E22CE', gradient: ['#A855F7', '#7E22CE', '#4C1D95'], titleColor: '#6B21A8' },
  { name: 'Coral Suave', hex: '#E11D48', gradient: ['#FB7185', '#E11D48', '#881337'], titleColor: '#9F1239' },
  { name: 'Bosque Profundo', hex: '#0F766E', gradient: ['#2DD4BF', '#0F766E', '#115E59'], titleColor: '#115E59' },
  { name: 'Mandarina Viva', hex: '#F97316', gradient: ['#FDBA74', '#F97316', '#9A3412'], titleColor: '#9A3412' },
  { name: 'Frambuesa', hex: '#DB2777', gradient: ['#F472B6', '#DB2777', '#831843'], titleColor: '#9D174D' },
  { name: 'Esmeralda', hex: '#059669', gradient: ['#34D399', '#059669', '#064E3B'], titleColor: '#065F46' },
  { name: 'Índigo Real', hex: '#4338CA', gradient: ['#818CF8', '#4338CA', '#1E1B4B'], titleColor: '#3730A3' },
  { name: 'Ámbar Miel', hex: '#B45309', gradient: ['#FCD34D', '#B45309', '#78350F'], titleColor: '#78350F' },
  { name: 'Lima Cítrica', hex: '#65A30D', gradient: ['#A3E635', '#65A30D', '#365314'], titleColor: '#3F6212' },
  { name: 'Turquesa', hex: '#0891B2', gradient: ['#22D3EE', '#0891B2', '#164E63'], titleColor: '#155E75' },
  { name: 'Ciruela Oscura', hex: '#6D28D9', gradient: ['#C084FC', '#6D28D9', '#3B0764'], titleColor: '#5B21B6' },
  { name: 'Terracota', hex: '#C2410C', gradient: ['#FB923C', '#C2410C', '#7C2D12'], titleColor: '#7C2D12' },
  { name: 'Cereza', hex: '#DC2626', gradient: ['#F87171', '#DC2626', '#7F1D1D'], titleColor: '#991B1B' },
  { name: 'Menta Fresca', hex: '#10B981', gradient: ['#6EE7B7', '#10B981', '#065F46'], titleColor: '#047857' },
  { name: 'Cobalto', hex: '#1D4ED8', gradient: ['#60A5FA', '#1D4ED8', '#1E3A8A'], titleColor: '#1E40AF' },
  { name: 'Mostaza', hex: '#CA8A04', gradient: ['#FDE047', '#CA8A04', '#713F12'], titleColor: '#854D0E' },
  { name: 'Rosa Pastel Intenso', hex: '#EC4899', gradient: ['#F9A8D4', '#EC4899', '#831843'], titleColor: '#9D174D' },
  { name: 'Pizarra Azul', hex: '#334155', gradient: ['#94A3B8', '#334155', '#0F172A'], titleColor: '#1E293B' },
  { name: 'Cacao Tostado', hex: '#5C2C16', gradient: ['#A16207', '#5C2C16', '#271108'], titleColor: '#451A03' },
];

export const DEFAULT_PRODUCTS: ProductItem[] = [
  {
    id: 1,
    name: 'Yogurt Natural Artesanal',
    tagline: 'Cultivos Vivos & Cremoso',
    weight: '1 L',
    category: 'Yogurt',
    price: 68,
    description: 'Leche fresca con cultivos vivos, textura cremosa y sin endulzantes artificiales.',
    imageUrl: '/hero/yogurt-main.png',
    accentColor: '#EA580C',
  },
  {
    id: 2,
    name: 'Cajeta Quemada Tradicional',
    tagline: 'Cocción Lenta en Cazo',
    weight: '660 GR',
    category: 'Cajeta',
    price: 115,
    description: 'Cocida lentamente en cazo con sabor caramelizado profundo y consistencia sedosa.',
    imageUrl: '/hero/cajeta-main.png',
    accentColor: '#881337',
  },
  {
    id: 3,
    name: 'Queso Fresco de Rancho',
    tagline: 'Sabor Suave y Fresco',
    weight: '500 GR',
    category: 'Queso',
    price: 89,
    description: 'Sabor suave y limpio, ideal para desayunos, antojitos y cocina diaria.',
    imageUrl: '/hero/queso-main.png',
    accentColor: '#15803D',
  },
];

export const DEFAULT_FEATURED_IDS: [number, number, number] = [1, 2, 3];

const PRODUCTS_KEY = 'mezquite_products_v1';
const FEATURED_KEY = 'mezquite_featured_ids_v1';

export function getColorTheme(hex: string): ColorOption {
  const normalized = hex.trim().toUpperCase();
  const found = COLOR_PALETTE.find((c) => c.hex.toUpperCase() === normalized);
  if (found) return found;
  return {
    name: 'Personalizado',
    hex: normalized || '#EA580C',
    gradient: ['#F59E0B', normalized || '#EA580C', '#4C0519'],
    titleColor: '#14171F',
  };
}

export function loadProducts(): ProductItem[] {
  if (typeof window === 'undefined') return DEFAULT_PRODUCTS;
  try {
    const raw = window.localStorage.getItem(PRODUCTS_KEY);
    if (!raw) return DEFAULT_PRODUCTS;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
    return DEFAULT_PRODUCTS;
  } catch {
    return DEFAULT_PRODUCTS;
  }
}

export function saveProducts(products: ProductItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PRODUCTS_KEY, JSON.stringify(products));
    window.dispatchEvent(new Event('mezquite-store-updated'));
  } catch {
    // Ignorar errores de cuota si ocurre
  }
}

export function loadFeaturedIds(products: ProductItem[] = DEFAULT_PRODUCTS): number[] {
  const validIds = new Set(products.map((p) => p.id));
  const fallback = products.slice(0, 3).map((p) => p.id);

  if (typeof window === 'undefined') return fallback.length ? fallback : DEFAULT_FEATURED_IDS;
  try {
    const raw = window.localStorage.getItem(FEATURED_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      const cleaned = Array.from(
        new Set(parsed.map((n) => Number(n)).filter((n) => validIds.has(n)))
      ).slice(0, 3);
      if (cleaned.length > 0) return cleaned;
    }
    return fallback;
  } catch {
    return fallback;
  }
}

export function saveFeaturedIds(ids: number[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(FEATURED_KEY, JSON.stringify(ids.slice(0, 3)));
    window.dispatchEvent(new Event('mezquite-store-updated'));
  } catch {
    // Ignorar errores de cuota si ocurre
  }
}
