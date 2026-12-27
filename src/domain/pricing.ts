import type { Addon, CartLine, Coupon, Measure, OrderItem, PriceRule, Product, Service, Shop, Totals, Unit } from './types';

export const UNITS: Unit[] = ['piece', 'kg', 'sqm', 'pair', 'set', 'panel', 'fixed', 'quote'];
export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

/** Units whose real size is only known once the shop weighs or measures the item. */
export const isMeasured = (u: Unit) => u === 'kg' || u === 'sqm';
/** Weight and flat prices are not multiplied by a piece count. */
export const usesQty = (u: Unit) => u !== 'kg' && u !== 'fixed' && u !== 'quote';

export type PriceCertainty = 'fixed' | 'estimated' | 'quote';
export const certainty = (u: Unit): PriceCertainty => (u === 'quote' ? 'quote' : isMeasured(u) ? 'estimated' : 'fixed');

/** How many billable units a line represents. */
export function billableUnits(unit: Unit, qty: number, m?: Measure): number {
  if (unit === 'kg') return Math.max(0, m?.weight ?? 0);
  if (unit === 'sqm') return Math.max(0, (m?.width ?? 0) * (m?.length ?? 0)) * qty;
  if (unit === 'fixed' || unit === 'quote') return 1;
  return qty;
}

export interface LineInput {
  unit: Unit; unitPrice: number; qty: number; measure?: Measure;
  variantDelta?: number; addons?: Pick<Addon, 'price'>[]; extraCharge?: number;
}
/**
 * total = (unit price + variant delta) × billable units + (add-ons × pieces) + service extra charge.
 * Add-ons (stain treatment, perfume…) are charged per piece, or once for weight/flat prices.
 */
export function priceLine(i: LineInput) {
  const pieces = usesQty(i.unit) ? i.qty : 1;
  const unitPrice = round2(i.unitPrice + (i.unit === 'quote' ? 0 : i.variantDelta ?? 0));
  const base = round2(unitPrice * billableUnits(i.unit, i.qty, i.measure));
  const addons = round2((i.addons ?? []).reduce((s, a) => s + a.price, 0) * pieces);
  const extra = round2(i.extraCharge ?? 0);
  return { unitPrice, base, addons, extra, total: round2(base + addons + extra) };
}

export type LineProblem = 'unavailable' | 'needs_measure' | 'needs_quote' | 'bad_qty';
/** Prices a cart line against the *current* catalog of its shop. */
export function resolveLine(
  line: CartLine,
  ctx: { products: Product[]; services: Service[]; prices: PriceRule[]; quotePrice?: (id: string) => number | null },
): { ok: true; item: Omit<OrderItem, 'id'> } | { ok: false; problem: LineProblem } {
  const product = ctx.products.find((p) => p.id === line.productId && p.active && !p.archived);
  const service = ctx.services.find((s) => s.id === line.serviceId && s.active);
  const rule = ctx.prices.find((r) => r.productId === line.productId && r.serviceId === line.serviceId && r.enabled);
  if (!product || !service || !rule || product.shopId !== rule.shopId || service.shopId !== rule.shopId) return { ok: false, problem: 'unavailable' };
  if (!Number.isInteger(line.qty) || line.qty < 1 || line.qty > 999) return { ok: false, problem: 'bad_qty' };

  let unitPrice = rule.price;
  // An approved quotation always wins; the rule may have changed since.
  let unit = rule.unit;
  if (line.quoteId) { unitPrice = ctx.quotePrice?.(line.quoteId) ?? null; unit = 'quote'; }
  if (unitPrice === null || (unit === 'quote' && !line.quoteId)) return { ok: false, problem: 'needs_quote' };
  if (isMeasured(unit) && billableUnits(unit, line.qty, line.measure) <= 0) return { ok: false, problem: 'needs_measure' };

  const variant = product.variants.find((v) => v.id === line.variantId);
  const addons = product.addons.filter((a) => line.addonIds.includes(a.id));
  const p = priceLine({ unit, unitPrice, qty: line.qty, measure: line.measure, variantDelta: variant?.delta, addons, extraCharge: service.extraCharge });
  return {
    ok: true,
    item: {
      productId: product.id, serviceId: service.id, productName: product.name, serviceName: service.name,
      art: product.art, image: product.image, unit, qty: line.qty, measure: line.measure, unitPrice: p.unitPrice,
      variant: variant && { name: variant.name, delta: variant.delta }, addons: addons.map((a) => ({ name: a.name, price: a.price })),
      extraCharge: p.extra, discount: 0, total: p.total, estimated: isMeasured(unit), note: line.note, stain: line.stain,
    },
  };
}

export type CouponProblem = 'not_found' | 'inactive' | 'not_started' | 'expired' | 'min_order' | 'used_up' | 'per_customer' | 'first_order' | 'no_items';
export function evaluateCoupon(
  c: Coupon | undefined,
  items: Pick<OrderItem, 'productId' | 'serviceId' | 'total'>[],
  usage: { total: number; byCustomer: number; customerOrders: number },
  now = Date.now(),
): { ok: true; amount: number; perItem: number[] } | { ok: false; problem: CouponProblem } {
  if (!c) return { ok: false, problem: 'not_found' };
  if (!c.active) return { ok: false, problem: 'inactive' };
  if (now < c.startAt) return { ok: false, problem: 'not_started' };
  if (now > c.endAt) return { ok: false, problem: 'expired' };
  if (c.usageLimit !== null && usage.total >= c.usageLimit) return { ok: false, problem: 'used_up' };
  if (c.perCustomer !== null && usage.byCustomer >= c.perCustomer) return { ok: false, problem: 'per_customer' };
  if (c.firstOrder && usage.customerOrders > 0) return { ok: false, problem: 'first_order' };
  const subtotal = round2(items.reduce((s, i) => s + i.total, 0));
  if (subtotal < c.minOrder) return { ok: false, problem: 'min_order' };
  const eligible = items.map((i) => (!c.productIds.length || c.productIds.includes(i.productId)) && (!c.serviceIds.length || c.serviceIds.includes(i.serviceId)));
  const base = round2(items.reduce((s, i, k) => s + (eligible[k] ? i.total : 0), 0));
  if (base <= 0) return { ok: false, problem: 'no_items' };
  let amount = c.type === 'percent' ? (base * c.value) / 100 : c.value;
  if (c.maxDiscount !== null) amount = Math.min(amount, c.maxDiscount);
  amount = round2(Math.min(amount, base));
  // Spread across eligible items so each snapshot carries its own share; last one absorbs rounding.
  const perItem = items.map((i, k) => (eligible[k] ? round2((i.total / base) * amount) : 0));
  const last = eligible.lastIndexOf(true);
  perItem[last] = round2(perItem[last] + amount - perItem.reduce((a, b) => a + b, 0));
  return { ok: true, amount, perItem };
}

export function orderTotals(i: {
  items: { total: number }[]; discount: number; extra?: number;
  inbound: 'pickup' | 'dropoff'; outbound: 'delivery' | 'collect';
  shop: Pick<Shop, 'pickupFee' | 'deliveryFee' | 'freeDeliveryOver' | 'taxPercent'>;
}): Totals {
  const subtotal = round2(i.items.reduce((s, x) => s + x.total, 0));
  const discount = round2(Math.min(i.discount, subtotal));
  const free = i.shop.freeDeliveryOver !== null && subtotal - discount >= i.shop.freeDeliveryOver;
  const pickupFee = i.inbound === 'pickup' ? i.shop.pickupFee : 0;
  const deliveryFee = i.outbound === 'delivery' && !free ? i.shop.deliveryFee : 0;
  const extra = round2(i.extra ?? 0);
  const taxable = subtotal - discount + extra;
  const tax = round2((taxable * i.shop.taxPercent) / 100);
  return { subtotal, discount, pickupFee, deliveryFee, extra, tax, total: round2(taxable + pickupFee + deliveryFee + tax) };
}

/** Lowest fixed starting price of a product or shop; null when only quotations exist. */
export function startingPrice(rules: PriceRule[]): PriceRule | null {
  return rules.filter((r) => r.enabled && r.price !== null && r.unit !== 'quote')
    .reduce<PriceRule | null>((m, r) => (!m || r.price! < m.price! ? r : m), null);
}
