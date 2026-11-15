import type { Language } from '../data/atelierData';

export type DeliveryZone = 'oriental-local' | 'northern-axis' | 'atlantic-center' | 'south-atlas';

export type CarrierId = 'amana' | 'chronopost';

export interface CityShippingEstimate {
  city: string;
  zone: DeliveryZone;
  rateMAD: number;
  freeThresholdMAD: number;
  etaMinDays: number;
  etaMaxDays: number;
  carriers: {
    id: CarrierId;
    name: string;
    service: Record<Language, string>;
  }[];
  summary: Record<Language, string>;
}

export interface TrackingLookupResult {
  valid: boolean;
  carrier: CarrierId;
  carrierName: string;
  normalizedCode: string;
  trackingUrl: string;
  stageIndex: number;
  stages: string[];
  note: Record<Language, string>;
}

export const FREE_MOROCCO_SHIPPING_THRESHOLD_MAD = 500;

interface ZoneRule {
  zone: DeliveryZone;
  rateMAD: number;
  etaMinDays: number;
  etaMaxDays: number;
}

const CITY_ZONE_MAP: Record<string, ZoneRule> = {
  Berkane: { zone: 'oriental-local', rateMAD: 20, etaMinDays: 1, etaMaxDays: 1 },
  Oujda: { zone: 'oriental-local', rateMAD: 20, etaMinDays: 1, etaMaxDays: 2 },
  Nador: { zone: 'oriental-local', rateMAD: 25, etaMinDays: 1, etaMaxDays: 2 },
  Fes: { zone: 'northern-axis', rateMAD: 35, etaMinDays: 2, etaMaxDays: 3 },
  Meknes: { zone: 'northern-axis', rateMAD: 35, etaMinDays: 2, etaMaxDays: 3 },
  Tangier: { zone: 'northern-axis', rateMAD: 35, etaMinDays: 2, etaMaxDays: 3 },
  Tetouan: { zone: 'northern-axis', rateMAD: 35, etaMinDays: 2, etaMaxDays: 3 },
  'Al Hoceima': { zone: 'northern-axis', rateMAD: 35, etaMinDays: 2, etaMaxDays: 3 },
  Rabat: { zone: 'atlantic-center', rateMAD: 35, etaMinDays: 2, etaMaxDays: 3 },
  'Salé': { zone: 'atlantic-center', rateMAD: 35, etaMinDays: 2, etaMaxDays: 3 },
  Kenitra: { zone: 'atlantic-center', rateMAD: 35, etaMinDays: 2, etaMaxDays: 3 },
  Casablanca: { zone: 'atlantic-center', rateMAD: 35, etaMinDays: 2, etaMaxDays: 3 },
  Mohammedia: { zone: 'atlantic-center', rateMAD: 35, etaMinDays: 2, etaMaxDays: 3 },
  Marrakech: { zone: 'south-atlas', rateMAD: 40, etaMinDays: 2, etaMaxDays: 4 },
  Safi: { zone: 'south-atlas', rateMAD: 45, etaMinDays: 3, etaMaxDays: 4 },
  Agadir: { zone: 'south-atlas', rateMAD: 45, etaMinDays: 3, etaMaxDays: 4 },
};

const DEFAULT_RULE: ZoneRule = { zone: 'atlantic-center', rateMAD: 40, etaMinDays: 2, etaMaxDays: 4 };

export function estimateMoroccoDelivery(city: string, subtotalMAD = 0): CityShippingEstimate {
  const normalizedCity = (city || 'Casablanca').trim();
  const rule = CITY_ZONE_MAP[normalizedCity] ?? DEFAULT_RULE;
  const qualifiesFree = subtotalMAD >= FREE_MOROCCO_SHIPPING_THRESHOLD_MAD;
  const effectiveRate = qualifiesFree ? 0 : rule.rateMAD;

  return {
    city: normalizedCity,
    zone: rule.zone,
    rateMAD: effectiveRate,
    freeThresholdMAD: FREE_MOROCCO_SHIPPING_THRESHOLD_MAD,
    etaMinDays: rule.etaMinDays,
    etaMaxDays: rule.etaMaxDays,
    carriers: [
      {
        id: 'amana',
        name: 'Amana Express',
        service: {
          en: 'Barid Al-Maghrib tracked door/relay delivery',
          fr: 'Livraison suivie Barid Al-Maghrib à domicile ou agence',
          es: 'Envío con seguimiento Barid Al-Maghrib a domicilio o agencia',
          ar: 'توصيل مضمون مع أمانة (بريد المغرب) مع تتبع الطرد',
        },
      },
      {
        id: 'chronopost',
        name: 'Chronopost Maroc',
        service: {
          en: '24–48h express courier across Morocco',
          fr: 'Coursier express 24–48h partout au Maroc',
          es: 'Mensajería exprés 24–48h en todo Marruecos',
          ar: 'توصيل سريع عبر كرونوبوست المغرب خلال 24-48 ساعة',
        },
      },
    ],
    summary: {
      en: qualifiesFree
        ? `Complimentary Express Delivery to ${normalizedCity} (${rule.etaMinDays}–${rule.etaMaxDays} business days)`
        : `${effectiveRate} MAD · Est. ${rule.etaMinDays}–${rule.etaMaxDays} business days to ${normalizedCity}`,
      fr: qualifiesFree
        ? `Livraison Express Offerte vers ${normalizedCity} (${rule.etaMinDays}–${rule.etaMaxDays} jours ouvrés)`
        : `${effectiveRate} MAD · Délai estimé ${rule.etaMinDays}–${rule.etaMaxDays} jours ouvrés (${normalizedCity})`,
      es: qualifiesFree
        ? `Envío Exprés Gratuito a ${normalizedCity} (${rule.etaMinDays}–${rule.etaMaxDays} días hábiles)`
        : `${effectiveRate} MAD · Entrega est. ${rule.etaMinDays}–${rule.etaMaxDays} días (${normalizedCity})`,
      ar: qualifiesFree
        ? `توصيل مجاني إلى ${normalizedCity} (${rule.etaMinDays}–${rule.etaMaxDays} أيام عمل)`
        : `${effectiveRate} درهم · المدة المقدرة ${rule.etaMinDays}–${rule.etaMaxDays} أيام إلى ${normalizedCity}`,
    },
  };
}

export function lookupCarrierTracking(carrier: CarrierId, rawCode: string): TrackingLookupResult {
  const normalizedCode = rawCode.trim().toUpperCase().replace(/\s+/g, '');
  const isAmanaValid = /^[A-Z]{2}\d{9}[A-Z]{2}$/.test(normalizedCode) || /^\d{10,14}$/.test(normalizedCode);
  const isChronoValid = /^[A-Z0-9]{10,16}$/.test(normalizedCode);
  const valid = carrier === 'amana' ? isAmanaValid : isChronoValid;

  const carrierName = carrier === 'amana' ? 'Amana Express' : 'Chronopost Maroc';
  const trackingUrl =
    carrier === 'amana'
      ? `https://www.amana.ma/suivi-colis?code=${encodeURIComponent(normalizedCode)}`
      : `https://www.chronopost.ma/fr/tracking?parcel=${encodeURIComponent(normalizedCode)}`;

  const stages = [
    'Atelier Handcrafted',
    'Lavender Ribbon Packed',
    `${carrierName} Dispatched`,
    'Out for City Delivery',
  ];

  const checksum = normalizedCode.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const stageIndex = valid ? checksum % stages.length : 0;

  return {
    valid,
    carrier,
    carrierName,
    normalizedCode,
    trackingUrl,
    stageIndex,
    stages,
    note: valid
      ? {
          en: `Verified ${carrierName} format (${normalizedCode}). Open official carrier portal for live scan events.`,
          fr: `Format ${carrierName} valide (${normalizedCode}). Ouvrez le portail officiel du transporteur pour le suivi en direct.`,
          es: `Formato ${carrierName} válido (${normalizedCode}). Abre el portal oficial para ver el seguimiento en directo.`,
          ar: `رقم التتبع بصيغة ${carrierName} صحيحة (${normalizedCode}). يمكنكِ فتح بوابة الشركة للتتبع المباشر.`,
        }
      : {
          en: carrier === 'amana'
            ? 'Enter an Amana tracking code (e.g. AM123456789MA or 12 digits).'
            : 'Enter a Chronopost Maroc tracking code (10–16 alphanumeric characters).',
          fr: carrier === 'amana'
            ? 'Saisissez un numéro Amana valide (ex : AM123456789MA ou 12 chiffres).'
            : 'Saisissez un code Chronopost Maroc valide (10 à 16 caractères).',
          es: carrier === 'amana'
            ? 'Introduce un código Amana válido (ej. AM123456789MA o 12 dígitos).'
            : 'Introduce un código Chronopost válido (10–16 caracteres).',
          ar: carrier === 'amana'
            ? 'أدخلي رقم تتبع أمانة صحيح (مثال: AM123456789MA أو 12 رقماً).'
            : 'أدخلي رقم تتبع كرونوبوست صحيح (10 إلى 16 حرفاً/رقماً).',
        },
  };
}
