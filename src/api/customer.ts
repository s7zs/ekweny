import { acceptsOrders, availableSlots, buildFlow, customerCanCancel } from '@/domain/orders';
import { evaluateCoupon, orderTotals, resolveLine, type CouponProblem } from '@/domain/pricing';
import type { Address, Cart, CartLine, DB, Order, OrderItem, PayMethod, SavedCard, Shop, Totals } from '@/domain/types';
import { uid } from '@/lib/ids';
import { call, drop, fail, need, notifyShop, put } from './core';
import { applyStatus, voidPayments } from './internal';

export const toggleFavorite = (shopId: string) => call(({ user }) => { user.favorites = user.favorites.includes(shopId) ? user.favorites.filter((x) => x !== shopId) : [...user.favorites, shopId]; });

// --- addresses & cards ----------------------------------------------------
export const saveAddress = (a: Omit<Address, 'userId'>) => call(({ db, user }) => {
  need(a.area); need(a.street); need(a.building);
  const old = db.addresses.find((x) => x.id === a.id);
  if (old && old.userId !== user.id) fail('forbidden');
  const first = !db.addresses.some((x) => x.userId === user.id && x.id !== a.id);
  if (a.isDefault || first) for (const x of db.addresses) if (x.userId === user.id) x.isDefault = false;
  put(db.addresses, { ...a, userId: user.id, isDefault: a.isDefault || first });
  return a.id;
});
export const deleteAddress = (id: string) => call(({ db, user }) => {
  const a = db.addresses.find((x) => x.id === id && x.userId === user.id) ?? fail('forbidden');
  const was = a.isDefault;
  drop(db.addresses, id);
  if (was) { const n = db.addresses.find((x) => x.userId === user.id); if (n) n.isDefault = true; }
});
export const setDefaultAddress = (id: string) => call(({ db, user }) => { for (const x of db.addresses) if (x.userId === user.id) x.isDefault = x.id === id; });

/** MOCK gateway: the number is exchanged for a token here and then discarded. */
export const addCard = (c: { number: string; expiry: string; holder: string }) => call(({ db, user }) => {
  const n = c.number.replace(/\D/g, '');
  const luhn = [...n].reverse().reduce((s, d, i) => { let v = +d; if (i % 2) { v *= 2; if (v > 9) v -= 9; } return s + v; }, 0) % 10 === 0;
  if (n.length !== 16 || !luhn) fail('bad_card');
  const m = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(c.expiry);
  if (!m || new Date(2000 + +m[2], +m[1], 1) <= new Date()) fail('bad_expiry');
  need(c.holder);
  const id = uid('card');
  const card: SavedCard = { id, userId: user.id, brand: n[0] === '4' ? 'visa' : n[0] === '5' && n[1] !== '0' ? 'mastercard' : 'meeza', last4: n.slice(-4), expiry: c.expiry, holder: c.holder.toUpperCase(), token: uid('tok'), declines: n === '4000000000000002', isDefault: !db.cards.some((x) => x.userId === user.id) };
  db.cards.push(card);
  return id;
});
export const removeCard = (id: string) => call(({ db, user }) => { const c = db.cards.find((x) => x.id === id && x.userId === user.id) ?? fail('forbidden'); const was = c.isDefault; drop(db.cards, id); if (was) { const n = db.cards.find((x) => x.userId === user.id); if (n) n.isDefault = true; } });
export const setDefaultCard = (id: string) => call(({ db, user }) => { for (const x of db.cards) if (x.userId === user.id) x.isDefault = x.id === id; });

// --- cart -----------------------------------------------------------------
export interface PricedCart {
  shop: Shop; lines: { line: CartLine; item: Omit<OrderItem, 'id'> | null; problem?: string }[];
  totals: Totals; couponProblem?: CouponProblem; coupon?: { id: string; code: string; amount: number }; estimated: boolean; valid: boolean; perItem: number[];
}
/** Always priced live from the shop's catalog, so the cart can never hold a stale price. */
export function priceCart(db: DB, cart: Cart, ful: { inbound: 'pickup' | 'dropoff'; outbound: 'delivery' | 'collect' }, now = Date.now()): PricedCart {
  const shop = db.shops.find((s) => s.id === cart.shopId)!;
  const ctx = {
    products: db.products.filter((p) => p.shopId === shop.id), services: db.services.filter((p) => p.shopId === shop.id), prices: db.prices.filter((p) => p.shopId === shop.id),
    quotePrice: (id: string) => db.quotes.find((q) => q.id === id && q.customerId === cart.userId && q.status === 'accepted')?.price ?? null,
  };
  const lines = cart.lines.map((line) => { const r = resolveLine(line, ctx); return r.ok ? { line, item: r.item } : { line, item: null, problem: r.problem }; });
  const items = lines.flatMap((l) => (l.item ? [l.item] : []));
  let discount = 0; let perItem = items.map(() => 0); let couponProblem: CouponProblem | undefined; let coupon: PricedCart['coupon'];
  if (cart.couponCode) {
    const c = db.coupons.find((x) => x.shopId === shop.id && x.code === cart.couponCode);
    const live = db.orders.filter((o) => o.shopId === shop.id && o.status !== 'cancelled' && o.status !== 'rejected');
    const ev = evaluateCoupon(c, items, { total: live.filter((o) => o.coupon?.id === c?.id).length, byCustomer: live.filter((o) => o.coupon?.id === c?.id && o.customerId === cart.userId).length, customerOrders: live.filter((o) => o.customerId === cart.userId).length }, now);
    if (ev.ok) { discount = ev.amount; perItem = ev.perItem; coupon = { id: c!.id, code: c!.code, amount: ev.amount }; } else couponProblem = ev.problem;
  }
  return { shop, lines, totals: orderTotals({ items, discount, extra: items.length ? shop.extraFee : 0, ...ful, shop }), couponProblem, coupon, perItem, estimated: items.some((i) => i.estimated), valid: items.length > 0 && lines.every((l) => l.item) };
}

export const addToCart = (shopId: string, l: Omit<CartLine, 'id'>, replace = false) => call(({ db, user }) => {
  const shop = db.shops.find((s) => s.id === shopId && s.status === 'published') ?? fail('forbidden');
  if (!acceptsOrders(shop)) fail('shop_not_accepting');
  let cart = db.carts.find((c) => c.userId === user.id);
  if (cart && cart.lines.length && cart.shopId !== shopId) { if (!replace) fail('cart_other_shop'); db.carts = db.carts.filter((c) => c.userId !== user.id); cart = undefined; }
  if (!cart || cart.shopId !== shopId) { db.carts = db.carts.filter((c) => c.userId !== user.id); db.carts.push({ userId: user.id, shopId, lines: [] }); cart = db.carts.at(-1)!; }
  const r = resolveLine({ ...l, id: '' }, { products: db.products.filter((p) => p.shopId === shopId), services: db.services, prices: db.prices, quotePrice: (id) => db.quotes.find((q) => q.id === id && q.customerId === user.id && q.status === 'accepted')?.price ?? null });
  if (!r.ok) fail(`line_${r.problem}`);
  // Identical configurations merge instead of creating a second row.
  const sig = (x: Omit<CartLine, 'id'>) => JSON.stringify([x.productId, x.serviceId, x.variantId ?? '', [...x.addonIds].sort(), x.measure ?? '', x.note, x.stain, x.quoteId ?? '']);
  const same = cart.lines.find((x) => sig(x) === sig(l));
  if (same && !l.quoteId && !l.measure) same.qty += l.qty; else if (!same) cart.lines.push({ ...l, id: uid('l') });
  else if (l.measure?.weight) same.measure = { weight: (same.measure?.weight ?? 0) + l.measure.weight }; else if (l.measure) same.qty += l.qty;
});
export const updateLine = (id: string, p: Partial<CartLine>) => call(({ db, user }) => {
  const line = db.carts.find((c) => c.userId === user.id)?.lines.find((l) => l.id === id) ?? fail('forbidden');
  if (p.qty !== undefined && (!Number.isInteger(p.qty) || p.qty < 1 || p.qty > 999)) fail('line_bad_qty');
  Object.assign(line, p, { id });
});
export const removeLine = (id: string) => call(({ db, user }) => { const c = db.carts.find((x) => x.userId === user.id); if (c) { drop(c.lines, id); if (!c.lines.length) db.carts = db.carts.filter((x) => x.userId !== user.id); } });
export const clearCart = () => call(({ db, user }) => { db.carts = db.carts.filter((x) => x.userId !== user.id); });
export const applyCoupon = (code: string) => call(({ db, user }) => {
  const cart = db.carts.find((c) => c.userId === user.id) ?? fail('empty_cart');
  const p = priceCart(db, { ...cart, couponCode: code.trim().toUpperCase() }, { inbound: 'pickup', outbound: 'delivery' });
  if (p.couponProblem) fail(`coupon_${p.couponProblem}`, { min: db.coupons.find((c) => c.shopId === cart.shopId && c.code === code.trim().toUpperCase())?.minOrder ?? 0 });
  cart.couponCode = code.trim().toUpperCase();
});
export const removeCoupon = () => call(({ db, user }) => { const c = db.carts.find((x) => x.userId === user.id); if (c) c.couponCode = undefined; });

// --- quotations -----------------------------------------------------------
export const requestQuote = (q: { shopId: string; productId: string; serviceId: string; qty: number; description: string; images: string[] }) => call(({ db, user, now }) => {
  need(q.description);
  const rule = db.prices.find((r) => r.shopId === q.shopId && r.productId === q.productId && r.serviceId === q.serviceId && r.enabled) ?? fail('line_unavailable');
  if (rule.unit !== 'quote') fail('line_unavailable');
  const p = db.products.find((x) => x.id === q.productId)!; const s = db.services.find((x) => x.id === q.serviceId)!;
  const id = uid('q');
  db.quotes.push({ id, ...q, customerId: user.id, productName: { ...p.name }, serviceName: { ...s.name }, status: 'requested', price: null, shopNote: '', createdAt: now });
  notifyShop(db, q.shopId, 'orders', 'quote_requested', { customer: user.name, product: { ...p.name } }, '/manage/quotes', 'orders.manage');
  return id;
});
export const answerQuote = (id: string, accept: boolean) => call(({ db, user }) => {
  const q = db.quotes.find((x) => x.id === id && x.customerId === user.id) ?? fail('forbidden');
  if (q.status !== 'priced') fail('quote_not_priced');
  q.status = accept ? 'accepted' : 'declined';
  notifyShop(db, q.shopId, 'orders', accept ? 'quote_accepted' : 'quote_declined', { customer: user.name, product: { ...q.productName } }, '/manage/quotes', 'orders.manage');
});

// --- orders ---------------------------------------------------------------
export interface Checkout {
  inbound: 'pickup' | 'dropoff'; outbound: 'delivery' | 'collect'; pickupAddressId?: string; deliveryAddressId?: string;
  pickupDate: string; pickupSlot: string; deliveryDate: string; deliverySlot: string; instructions: string; deliveryInstructions: string;
  method: PayMethod; cardId?: string; payRef?: string; expectedTotal: number;
}
export const placeOrder = (c: Checkout) => call(({ db, user, now }) => {
  const cart = db.carts.find((x) => x.userId === user.id);
  if (!cart?.lines.length) return fail('empty_cart');
  const p = priceCart(db, cart, c, now);
  const { shop, totals } = p;
  if (!acceptsOrders(shop)) fail('shop_not_accepting');
  if (!p.valid) fail('cart_changed');
  if (p.couponProblem) fail(`coupon_${p.couponProblem}`, { min: 0 });
  // Refuse silently changed totals: the customer must confirm what they actually saw.
  if (Math.abs(totals.total - c.expectedTotal) > 0.009) fail('total_changed');
  if (totals.subtotal < shop.minOrder) fail('below_minimum', { min: shop.minOrder });
  if (c.inbound === 'pickup' ? !shop.pickup : !shop.dropoff) fail('fulfilment_unavailable');
  if (c.outbound === 'delivery' && !shop.delivery) fail('fulfilment_unavailable');
  if (!shop.payments[c.method]) fail('method_unavailable');
  if ((c.method === 'cod' && c.outbound !== 'delivery') || (c.method === 'cash_shop' && c.inbound !== 'dropoff' && c.outbound !== 'collect')) fail('method_unavailable');
  const addr = (id?: string): Address => {
    const a = db.addresses.find((x) => x.id === id && x.userId === user.id) ?? fail('address_required');
    if (!shop.areas.includes(a.area)) fail('area_not_covered');
    return JSON.parse(JSON.stringify(a));
  };
  const pickupAddress = c.inbound === 'pickup' ? addr(c.pickupAddressId) : undefined;
  const deliveryAddress = c.outbound === 'delivery' ? addr(c.deliveryAddressId) : undefined;
  if (!availableSlots(shop, c.pickupDate, new Date(now)).includes(c.pickupSlot) || !availableSlots(shop, c.deliveryDate, new Date(now)).includes(c.deliverySlot)) fail('slot_unavailable');
  if (`${c.deliveryDate} ${c.deliverySlot}` <= `${c.pickupDate} ${c.pickupSlot}`) fail('delivery_before_pickup');
  const card = c.method === 'card' ? db.cards.find((x) => x.id === c.cardId && x.userId === user.id) ?? fail('card_required') : undefined;
  if (card?.declines) fail('payment_failed');
  if (c.method === 'instapay') need(c.payRef, 'payref_required');

  const stages = db.services.filter((s) => p.lines.some((l) => l.item?.serviceId === s.id)).flatMap((s) => [...s.stages]);
  const id = uid('o');
  const seq = Math.max(1000, ...db.orders.filter((o) => o.shopId === shop.id).map((o) => +o.number.split('-')[1])) + 1;
  const firstOrder = !db.orders.some((o) => o.shopId === shop.id && o.customerId === user.id);
  const order: Order = {
    id, number: `${shop.prefix}-${seq}`, shopId: shop.id, shopName: { ...shop.name }, customerId: user.id, customerName: user.name, customerPhone: user.phone, createdAt: now, updatedAt: now, status: 'pending',
    flow: buildFlow(shop.workflow, stages, c.inbound, c.outbound),
    items: p.lines.map((l, i) => ({ id: uid('i'), ...JSON.parse(JSON.stringify(l.item!)), discount: p.perItem[i] })), totals, taxPercent: shop.taxPercent,
    coupon: p.coupon && { id: p.coupon.id, code: p.coupon.code }, inbound: c.inbound, outbound: c.outbound, pickupAddress, deliveryAddress,
    pickupDate: c.pickupDate, pickupSlot: c.pickupSlot, deliveryDate: c.deliveryDate, deliverySlot: c.deliverySlot, instructions: c.instructions, deliveryInstructions: c.deliveryInstructions,
    payMethod: c.method, payStatus: c.method === 'card' ? 'paid' : c.method === 'instapay' ? 'pending' : 'unpaid', payRef: c.payRef || undefined,
    history: [{ status: 'pending', at: now, by: user.id }], assignees: [], notes: [], eta: new Date(`${c.deliveryDate}T${c.deliverySlot.slice(0, 5)}:00`).getTime(),
  };
  db.orders.push(order);
  db.transactions.push({ id: uid('t'), number: `TX-${10000 + db.transactions.length}`, shopId: shop.id, orderId: id, customerId: user.id, method: c.method, kind: 'payment', amount: totals.total, status: c.method === 'card' ? 'paid' : 'pending', at: now, ref: c.payRef || undefined });
  for (const l of cart.lines) if (l.quoteId) { const q = db.quotes.find((x) => x.id === l.quoteId); if (q) q.status = 'ordered'; }
  db.carts = db.carts.filter((x) => x.userId !== user.id);
  notifyShop(db, shop.id, 'orders', 'new_order', { number: order.number, customer: user.name }, `/manage/orders/${id}`, 'orders.manage');
  if (firstOrder) notifyShop(db, shop.id, 'customers', 'new_customer', { customer: user.name }, `/manage/customers/${user.id}`, 'customers');
  if (c.method === 'card') notifyShop(db, shop.id, 'payments', 'payment_received', { number: order.number, amount: totals.total }, '/manage/transactions', 'payments');
  if (shop.autoAccept) applyStatus(db, db.orders.at(-1)!, 'confirmed', shop.ownerId, now);
  return id;
});
export const cancelMyOrder = (id: string, reason: string) => call(({ db, user, now }) => {
  const o = db.orders.find((x) => x.id === id && x.customerId === user.id) ?? fail('forbidden');
  if (!customerCanCancel(o.status)) fail('cannot_cancel');
  o.reason = reason;
  applyStatus(db, o, 'cancelled', user.id, now, reason);
  voidPayments(db, o, now);
  notifyShop(db, o.shopId, 'orders', 'order_cancelled', { number: o.number, customer: user.name }, `/manage/orders/${o.id}`, 'orders.manage');
});
/** Rebuilds the cart from a past order at today's prices; returns how many items are gone. */
export const reorder = (id: string, replace: boolean) => call(({ db, user }) => {
  const o = db.orders.find((x) => x.id === id && x.customerId === user.id) ?? fail('forbidden');
  const shop = db.shops.find((s) => s.id === o.shopId)!;
  if (!acceptsOrders(shop)) fail('shop_not_accepting');
  const cart = db.carts.find((c) => c.userId === user.id);
  if (cart?.lines.length && !replace) fail(cart.shopId === o.shopId ? 'cart_not_empty' : 'cart_other_shop');
  const lines: CartLine[] = [];
  for (const i of o.items) {
    const p = db.products.find((x) => x.id === i.productId && x.active && !x.archived);
    const r = db.prices.find((x) => x.productId === i.productId && x.serviceId === i.serviceId && x.enabled && x.unit !== 'quote');
    if (!p || !r || !db.services.some((s) => s.id === i.serviceId && s.active)) continue;
    lines.push({ id: uid('l'), productId: p.id, serviceId: i.serviceId, qty: i.qty, measure: i.measure && { ...i.measure }, variantId: p.variants.find((v) => v.name.en === i.variant?.name.en)?.id, addonIds: p.addons.filter((a) => i.addons.some((b) => b.name.en === a.name.en)).map((a) => a.id), note: i.note, stain: i.stain });
  }
  if (!lines.length) fail('nothing_to_reorder');
  db.carts = db.carts.filter((c) => c.userId !== user.id);
  db.carts.push({ userId: user.id, shopId: o.shopId, lines });
  return o.items.length - lines.length;
});
export const submitReview = (r: { orderId: string; rating: number; service: number; cleaning: number; delivery: number; text: string; images: string[] }) => call(({ db, user, now }) => {
  const o = db.orders.find((x) => x.id === r.orderId && x.customerId === user.id) ?? fail('forbidden');
  if (o.status !== 'delivered') fail('review_not_allowed');
  if (db.reviews.some((x) => x.orderId === o.id)) fail('already_reviewed');
  if (![r.rating, r.service, r.cleaning, r.delivery].every((n) => n >= 1 && n <= 5)) fail('rating_required');
  db.reviews.push({ id: uid('rv'), shopId: o.shopId, customerId: user.id, customerName: user.name, at: now, ...r });
  notifyShop(db, o.shopId, 'reviews', 'new_review', { customer: user.name, rating: r.rating }, '/manage/reviews', 'reviews');
});
