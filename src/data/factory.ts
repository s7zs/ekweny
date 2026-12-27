
import type { Category, DayHours, PriceRule, Product, Service, Shop, Workflow } from '@/domain/types';
import { areaOf } from './areas';
import { CATEGORIES, PRODUCTS, serviceTpl } from './templates';

export const defaultWorkflow = (): Workflow => ({
  stages: ['received', 'washing', 'dry_cleaning', 'ironing', 'quality_check'],
  allowSkip: false,
  notify: ['confirmed', 'picked_up', 'washing', 'dry_cleaning', 'ironing', 'ready', 'out_for_delivery', 'delivered', 'cancelled', 'rejected'],
});
export const DEFAULT_SLOTS = ['09:00-12:00', '12:00-15:00', '15:00-18:00', '18:00-21:00'];
export const defaultHours = (from = '09:00', to = '22:00', off: number[] = []): DayHours[] =>
  Array.from({ length: 7 }, (_, d) => ({ open: !off.includes(d), from, to }));

export function blankShop(id: string, ownerId: string, o: Partial<Shop> = {}): Shop {
  const area = areaOf(o.area ?? 'nasr_city')!;
  return {
    id, ownerId, status: 'draft', setupStep: 0, prefix: 'SH', name: { en: '', ar: '' }, description: { en: '', ar: '' },
    businessType: 'laundry', coverArt: 0, phone: '', altPhone: '', email: '', country: 'EG', city: area.city, area: area.key,
    street: '', building: '', directions: '', lat: area.lat, lng: area.lng, hours: defaultHours(), holidays: [],
    pickup: true, delivery: true, dropoff: true, areas: [area.key], slots: [...DEFAULT_SLOTS], pickupFee: 15, deliveryFee: 15,
    freeDeliveryOver: null, minOrder: 0, taxPercent: 0, extraFee: 0, processingHours: 48,
    payments: { cod: true, cash_shop: true, card: false, instapay: false }, instapayAddress: '', autoAccept: false, paused: false, closed: false,
    workflow: defaultWorkflow(), inventoryEnabled: true, notifOff: [], createdAt: Date.now(), sampleCatalog: false, ...o,
  };
}

export const makeService = (shopId: string, kind: string, now: number): Service => {
  const t = serviceTpl(kind);
  return { id: `${shopId}_s_${kind}`, shopId, kind, name: { ...t.name }, description: { ...t.description }, icon: t.icon, stages: [...t.stages], hours: t.hours, active: true, requirements: '', extraCharge: 0 };
};

/** Copies templates into rows owned by one shop. */
export function makeCatalog(shopId: string, productKeys: string[], serviceKinds: string[], opts: { now: number; factor?: number; sample?: boolean; overrides?: Record<string, number> }) {
  const { now, factor = 1, sample = false, overrides = {} } = opts;
  const services = serviceKinds.map((k) => makeService(shopId, k, now));
  const products: Product[] = [];
  const prices: PriceRule[] = [];
  const catKeys = new Set<string>();
  for (const key of productKeys) {
    const t = PRODUCTS.find((p) => p.key === key)!;
    const rules = Object.entries(t.prices).filter(([k]) => serviceKinds.includes(k));
    if (!rules.length) continue;
    catKeys.add(t.category);
    const id = `${shopId}_p_${key}`;
    products.push({
      id, shopId, categoryId: `${shopId}_c_${t.category}`, name: { ...t.name }, description: { ...t.description }, art: t.art,
      active: true, archived: false, fabric: t.fabric, care: { ...t.care }, internalNotes: '',
      variants: (t.variants ?? []).map((v, i) => ({ id: `${id}_v${i}`, ...v })), addons: (t.addons ?? []).map((a, i) => ({ id: `${id}_a${i}`, ...a })),
      isSample: sample, createdAt: now, updatedAt: now,
    });
    for (const [kind, [unit, base]] of rules) {
      const price = base === null ? null : overrides[`${key}.${kind}`] ?? Math.max(5, Math.round((base * factor) / 5) * 5);
      prices.push({ id: `${id}_r_${kind}`, shopId, productId: id, serviceId: `${shopId}_s_${kind}`, enabled: true, unit, price, hours: null, note: '' });
    }
  }
  const categories: Category[] = CATEGORIES.filter((c) => catKeys.has(c.key)).map((c, i) => ({
    id: `${shopId}_c_${c.key}`, shopId, name: { ...c.name }, description: { ...c.description }, art: c.art, order: i, active: true,
  }));
  return { services, products, prices, categories };
}
