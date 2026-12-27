import { describe, expect, it } from 'vitest';
import { evaluateCoupon, orderTotals, priceLine, resolveLine, startingPrice } from '@/domain/pricing';
import type { Coupon, PriceRule, Unit } from '@/domain/types';
import { makeCatalog } from '@/data/factory';

const cat = makeCatalog('s1', ['tshirt', 'suit', 'carpet', 'basket', 'blanket'], ['washing', 'ironing', 'dry_cleaning', 'carpet', 'wash_fold', 'stain'], { now: 0 });
const line = (p: string, s: string, x = {}) => ({ id: 'l', productId: `s1_p_${p}`, serviceId: `s1_s_${s}`, qty: 1, addonIds: [], note: '', stain: '', ...x });
const res = (l: ReturnType<typeof line>, c = cat) => resolveLine(l, c);

describe('pricing units', () => {
  it.each<[Unit, object, number]>([
    ['piece', { qty: 3 }, 60], ['pair', { qty: 2 }, 40], ['set', { qty: 1 }, 20], ['panel', { qty: 4 }, 80],
    ['kg', { qty: 5, measure: { weight: 2.5 } }, 50], ['sqm', { qty: 2, measure: { width: 2, length: 3 } }, 240], ['fixed', { qty: 9 }, 20],
  ])('%s', (unit, x, total) => expect(priceLine({ unit, unitPrice: 20, qty: 1, ...x }).total).toBe(total));
  it('adds variants per unit, add-ons per piece and one extra charge', () =>
    expect(priceLine({ unit: 'piece', unitPrice: 90, qty: 2, variantDelta: 40, addons: [{ price: 5 }], extraCharge: 7 })).toMatchObject({ unitPrice: 130, base: 260, addons: 10, extra: 7, total: 277 }));
  it('does not drift on decimals', () => expect(priceLine({ unit: 'kg', unitPrice: 0.1, qty: 1, measure: { weight: 3 } }).total).toBe(0.3));
});
describe('product × service', () => {
  it('prices each combination independently', () => {
    const t = (s: string) => { const r = res(line('tshirt', s)); return r.ok && r.item.total; };
    expect([t('washing'), t('ironing'), t('dry_cleaning')]).toEqual([25, 15, 45]);
  });
  it('rejects a service the product does not support', () => expect(res(line('carpet', 'ironing'))).toEqual({ ok: false, problem: 'unavailable' }));
  it('rejects a disabled combination', () => {
    const prices = cat.prices.map((p) => (p.serviceId === 's1_s_washing' ? { ...p, enabled: false } : p));
    expect(res(line('tshirt', 'washing'), { ...cat, prices })).toEqual({ ok: false, problem: 'unavailable' });
  });
  it('needs a size for square-metre pricing and flags it as an estimate', () => {
    expect(res(line('carpet', 'carpet'))).toEqual({ ok: false, problem: 'needs_measure' });
    expect(res(line('carpet', 'carpet', { measure: { width: 2, length: 3 } }))).toMatchObject({ ok: true, item: { total: 480, estimated: true } });
  });
  it('never turns a quotation into a price without approval', () => {
    expect(res(line('carpet', 'stain'))).toEqual({ ok: false, problem: 'needs_quote' });
    expect(resolveLine(line('carpet', 'stain', { quoteId: 'q' }), { ...cat, quotePrice: () => null })).toEqual({ ok: false, problem: 'needs_quote' });
    expect(resolveLine(line('carpet', 'stain', { quoteId: 'q' }), { ...cat, quotePrice: () => 180 })).toMatchObject({ ok: true, item: { total: 180 } });
  });
  it('starting price ignores quotes and disabled rows', () => {
    const r = (price: number | null, o = {}) => ({ enabled: true, unit: 'piece', price, ...o }) as PriceRule;
    expect(startingPrice([r(null, { unit: 'quote' }), r(5, { enabled: false }), r(30), r(20)])?.price).toBe(20);
    expect(startingPrice([r(null, { unit: 'quote' })])).toBeNull();
  });
});
describe('coupons and totals', () => {
  const c = (o: Partial<Coupon> = {}): Coupon => ({ id: 'c', shopId: 's1', code: 'X', description: { en: '', ar: '' }, type: 'percent', value: 10, startAt: 0, endAt: 100, minOrder: 0, maxDiscount: null, usageLimit: null, perCustomer: null, firstOrder: false, productIds: [], serviceIds: [], active: true, ...o });
  const items = [{ productId: 'a', serviceId: 'w', total: 100 }, { productId: 'b', serviceId: 'i', total: 50 }];
  const none = { total: 0, byCustomer: 0, customerOrders: 0 };
  const ev = (o: Partial<Coupon>, u = none, now = 50) => evaluateCoupon(c(o), items, u, now);
  it('applies percent, cap and scope', () => {
    expect(ev({})).toMatchObject({ amount: 15 });
    expect(ev({ value: 50, maxDiscount: 20 })).toMatchObject({ amount: 20 });
    expect(ev({ serviceIds: ['i'] })).toMatchObject({ amount: 5, perItem: [0, 5] });
    expect(ev({ type: 'fixed', value: 500, productIds: ['b'] })).toMatchObject({ amount: 50 });
  });
  it('splits the discount without losing a piastre', () => {
    const r = evaluateCoupon(c({ type: 'fixed', value: 10 }), [1, 2, 3].map((n) => ({ productId: `${n}`, serviceId: 's', total: 33.33 })), none, 50);
    expect(r.ok && Math.round(r.perItem.reduce((a, b) => a + b, 0) * 100)).toBe(1000);
  });
  it.each([[{ active: false }, none, 50, 'inactive'], [{}, none, 200, 'expired'], [{ startAt: 60 }, none, 50, 'not_started'], [{ minOrder: 151 }, none, 50, 'min_order'], [{ usageLimit: 1 }, { ...none, total: 1 }, 50, 'used_up'], [{ perCustomer: 1 }, { ...none, byCustomer: 1 }, 50, 'per_customer'], [{ firstOrder: true }, { ...none, customerOrders: 1 }, 50, 'first_order'], [{ productIds: ['z'] }, none, 50, 'no_items']])('refuses %j', (o, u, now, problem) => expect(ev(o as Partial<Coupon>, u as typeof none, now as number)).toEqual({ ok: false, problem }));
  const shop = { pickupFee: 15, deliveryFee: 20, freeDeliveryOver: 200, taxPercent: 14 };
  it('adds fees, handling and tax', () => expect(orderTotals({ items, discount: 50, extra: 10, inbound: 'pickup', outbound: 'delivery', shop })).toEqual({ subtotal: 150, discount: 50, pickupFee: 15, deliveryFee: 20, extra: 10, tax: 15.4, total: 160.4 }));
  it('waives delivery over the threshold, measured after discount', () => {
    const big = [{ total: 210 }];
    expect(orderTotals({ items: big, discount: 0, inbound: 'dropoff', outbound: 'delivery', shop }).deliveryFee).toBe(0);
    expect(orderTotals({ items: big, discount: 20, inbound: 'dropoff', outbound: 'delivery', shop }).deliveryFee).toBe(20);
  });
});
