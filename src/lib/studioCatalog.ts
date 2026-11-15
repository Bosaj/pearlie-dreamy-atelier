import type { Language, ProductCategory, ProductItem } from '../data/atelierData';

export interface CatalogOverrides {
  priceOverridesMAD: Record<string, number>;
  customProducts: ProductItem[];
}

export const CATALOG_OVERRIDES_STORAGE_KEY = 'pearlie_catalog_overrides_v1';

// Default workshop passcode SHA-256 digest for local artisan preview mode ('pearlie-atelier-ihsane')
// Overridable at build time via VITE_STUDIO_ADMIN_PASSKEY_HASH without storing plaintext secrets.
export const DEFAULT_WORKSHOP_PASSKEY_HASH =
  'd5e70c6f7f685fde197de19a90c845674ae33dd2f7b1e3f9372ab8c88145092f';

export async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function verifyStudioPasskey(passkey: string, expectedHash = DEFAULT_WORKSHOP_PASSKEY_HASH): Promise<boolean> {
  if (!passkey.trim()) return false;
  const computed = await sha256Hex(passkey.trim());
  return computed === expectedHash.trim().toLowerCase();
}

export function loadCatalogOverrides(): CatalogOverrides {
  try {
    const raw = globalThis.localStorage?.getItem(CATALOG_OVERRIDES_STORAGE_KEY);
    if (!raw) return { priceOverridesMAD: {}, customProducts: [] };
    const parsed = JSON.parse(raw) as Partial<CatalogOverrides>;
    return {
      priceOverridesMAD: parsed.priceOverridesMAD ?? {},
      customProducts: Array.isArray(parsed.customProducts) ? parsed.customProducts : [],
    };
  } catch {
    return { priceOverridesMAD: {}, customProducts: [] };
  }
}

export function saveCatalogOverrides(overrides: CatalogOverrides): void {
  try {
    globalThis.localStorage?.setItem(CATALOG_OVERRIDES_STORAGE_KEY, JSON.stringify(overrides));
  } catch {
    // Ignore storage quota or SSR errors
  }
}

export function mergeCatalogWithOverrides(
  baseProducts: ProductItem[],
  overrides: CatalogOverrides
): ProductItem[] {
  const mergedBase = baseProducts.map((item) => {
    const updatedPrice = overrides.priceOverridesMAD[item.id];
    return typeof updatedPrice === 'number' && Number.isFinite(updatedPrice) && updatedPrice > 0
      ? { ...item, priceMAD: updatedPrice }
      : item;
  });

  return [...overrides.customProducts, ...mergedBase];
}

export interface NewProductDraft {
  code: string;
  titleEn: string;
  titleFr: string;
  titleAr: string;
  subtitleEn: string;
  category: Exclude<ProductCategory, 'all'>;
  collectionTag: string;
  priceMAD: number;
  beadCount: number;
  craftHours: number;
  dimensions: string;
  imageDataUrl: string;
  descriptionEn: string;
}

export function createProductFromDraft(draft: NewProductDraft): ProductItem {
  const cleanCode = (draft.code || 'PRL-NEW').trim().toUpperCase();
  const slug = cleanCode.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const titleEn = draft.titleEn.trim() || 'Untitled Pearlie Creation';
  const titleFr = draft.titleFr.trim() || titleEn;
  const titleAr = draft.titleAr.trim() || titleEn;
  const subtitleEn = draft.subtitleEn.trim() || 'Handcrafted Limited Edition';
  const descEn = draft.descriptionEn.trim() || 'Custom creation crafted in our Pearlie Atelier.';
  const img = draft.imageDataUrl || './images/pearlie_dom_00.jpg';

  const makeLocalized = (en: string, fr: string, ar: string): Record<Language, string> => ({
    en,
    fr,
    es: fr,
    ar,
  });

  return {
    id: `${slug}-${Date.now()}`,
    code: cleanCode,
    shortcode: `STUDIO-${cleanCode}`,
    instagramUrl: 'https://www.instagram.com/_pearlie.dreamy/',
    date: new Date().toISOString().slice(0, 7),
    category: draft.category,
    collectionTag: draft.collectionTag.trim() || 'Atelier Capsule',
    badge: 'NEW DROP',
    image: img,
    gallery: [img],
    beadCount: Math.max(20, Math.round(draft.beadCount || 320)),
    craftHours: Math.max(1, Math.round(draft.craftHours || 6)),
    dimensions: draft.dimensions.trim() || '16 × 12 × 6 cm',
    paletteHex: ['#E5D4ED', '#F9D5E5', '#F3E5AB'],
    priceMAD: Math.max(20, Math.round(draft.priceMAD || 240)),
    customizable: true,
    originalCaption: descEn,
    title: makeLocalized(titleEn, titleFr, titleAr),
    subtitle: makeLocalized(subtitleEn, subtitleEn, subtitleEn),
    description: makeLocalized(descEn, descEn, descEn),
    materials: {
      en: ['Nacre pearls', 'Hand-knotted monofilament'],
      fr: ['Perles nacrées', 'Tissage artisanal à la main'],
      es: ['Perlas nacaradas', 'Tejido artesanal a mano'],
      ar: ['لؤلؤ ناعم', 'شغل يدوي متقن'],
    },
  };
}

export function exportProductAsTypeScript(product: ProductItem): string {
  return JSON.stringify(product, null, 2);
}
