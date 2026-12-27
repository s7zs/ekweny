import { makeCatalog, makeService, blankShop } from '@/data/factory';
import { canTransition, isActive, shopCanCancel } from '@/domain/orders';
import { isMeasured, priceLine, round2 } from '@/domain/pricing';
import { can } from '@/domain/authz';
import type { Category, Coupon, Employee, Expense, InventoryItem, Measure, NotifCategory, Order, OrderStatus, PriceRule, Product, Service, Shop } from '@/domain/types';
import { hashPassword, uid } from '@/lib/ids';
import { isEmail, normalizePhone, normalizeShopPhone } from '@/lib/validate';
import { amount, call, drop, fail, need, notify, notifyShop, owned, put, shopOf, type Ctx } from './core';
import { applyStatus, settle, voidPayments } from './internal';

// --- shop -----------------------------------------------------------------
const PROTECTED: (keyof Shop)[] = ['id', 'ownerId', 'prefix', 'createdAt', 'status'];
export const updateShop = (id: string, p: Partial<Shop>) => call((c) => {
  const shop = shopOf(c, id, 'settings');
  p = { ...p };
  for (const k of PROTECTED) delete p[k];
  for (const k of ['pickupFee', 'deliveryFee', 'minOrder', 'taxPercent', 'extraFee', 'processingHours'] as const) if (p[k] !== undefined) amount(p[k]!);
  if (p.freeDeliveryOver != null) amount(p.freeDeliveryOver);
  if (p.phone) p.phone = normalizeShopPhone(p.phone) ?? fail('bad_phone');
  if (p.altPhone) p.altPhone = normalizeShopPhone(p.altPhone) ?? fail('bad_phone');
  if (p.email && !isEmail(p.email)) fail('bad_email');
  if (p.payments && shop.status === 'published' && !Object.values(p.payments).some(Boolean)) fail('need_payment');
  if ((p.payments ?? shop.payments).instapay && !(p.instapayAddress ?? shop.instapayAddress).trim()) fail('need_instapay');
  Object.assign(shop, p);
});
export const createShop = () => call(({ db, user }) => { if (user.role !== 'owner') fail('forbidden'); const id = uid('sh'); db.shops.push(blankShop(id, user.id)); return id; });

/** What still blocks publishing. Shown in the wizard and enforced here. */
export function publishBlockers(s: Shop, products: Product[], services: Service[]) {
  const b: string[] = [];
  if (!s.name.en.trim() || !s.name.ar.trim()) b.push('name');
  if (!s.phone) b.push('phone');
  if (!s.street.trim()) b.push('location');
  if (!s.hours.some((h) => h.open)) b.push('hours');
  if (!services.some((x) => x.active)) b.push('services');
  if (!s.pickup && !s.dropoff) b.push('fulfilment');
  if ((s.pickup || s.delivery) && (!s.areas.length || !s.slots.length)) b.push('areas');
  if (!Object.values(s.payments).some(Boolean)) b.push('payments');
  if (!products.some((p) => p.active && !p.archived)) b.push('catalog');
  return b;
}
/** Contact, location and name are mandatory. An empty catalog needs explicit confirmation. */
export const publishShop = (id: string, confirmIncomplete = false) => call((c) => {
  const s = shopOf(c, id, 'settings');
  const b = publishBlockers(s, c.db.products.filter((p) => p.shopId === id), c.db.services.filter((p) => p.shopId === id));
  if (b.some((x) => x !== 'catalog')) fail('publish_blocked');
  if (b.length && !confirmIncomplete) fail('publish_incomplete');
  s.status = 'published'; s.setupStep = 9;
});
export const setServices = (shopId: string, kinds: string[], custom: { en: string; ar: string }[]) => call((c) => {
  shopOf(c, shopId, 'catalog');
  for (const k of kinds) if (!c.db.services.some((s) => s.shopId === shopId && s.kind === k)) c.db.services.push(makeService(shopId, k, c.now));
  for (const n of custom) c.db.services.push({ id: uid('s'), shopId, kind: uid('custom'), name: n, description: { en: '', ar: '' }, icon: 'other', stages: ['washing'], hours: 24, active: true, requirements: '', extraCharge: 0 });
  // Unticked services that nothing uses yet are removed; used ones are only switched off.
  for (const s of c.db.services.filter((x) => x.shopId === shopId)) {
    const keep = kinds.includes(s.kind) || s.kind.startsWith('custom');
    if (!keep && !c.db.prices.some((p) => p.serviceId === s.id)) drop(c.db.services, s.id); else s.active = keep;
  }
});
export const loadSampleCatalog = (shopId: string) => call((c) => {
  const shop = shopOf(c, shopId, 'catalog');
  const kinds = c.db.services.filter((s) => s.shopId === shopId && s.active).map((s) => s.kind);
  const cat = makeCatalog(shopId, ['tshirt', 'shirt', 'trousers', 'suit', 'dress', 'abaya', 'blanket', 'curtain', 'carpet', 'shoes', 'basket'], kinds.filter((k) => !k.startsWith('custom')), { now: c.now, sample: true });
  if (!cat.products.length) fail('no_sample_match');
  for (const x of cat.categories) put(c.db.categories, x);
  for (const x of cat.products) put(c.db.products, x);
  for (const x of cat.prices) put(c.db.prices, x);
  shop.sampleCatalog = true;
});

// --- catalog --------------------------------------------------------------
export const saveCategory = (x: Category) => call((c) => {
  shopOf(c, x.shopId, 'catalog'); need(x.name.en); need(x.name.ar);
  if (c.db.categories.some((y) => y.id === x.id && y.shopId !== x.shopId)) fail('forbidden');
  put(c.db.categories, x);
});
export const deleteCategory = (id: string) => call((c) => {
  owned(c, 'categories', id, 'catalog');
  if (c.db.products.some((p) => p.categoryId === id && !p.archived)) fail('category_in_use');
  drop(c.db.categories, id);
});
export const moveCategory = (id: string, dir: -1 | 1) => call((c) => {
  const x = owned(c, 'categories', id, 'catalog') as Category;
  const all = c.db.categories.filter((y) => y.shopId === x.shopId).sort((a, b) => a.order - b.order);
  const i = all.findIndex((y) => y.id === id); const j = i + dir;
  if (j < 0 || j >= all.length) return;
  [all[i], all[j]] = [all[j], all[i]];
  all.forEach((y, k) => { y.order = k; });
});

function logPrice(c: Ctx, r: PriceRule, from: number | null) {
  if (from !== r.price) c.db.priceLog.push({ id: uid('pl'), shopId: r.shopId, productId: r.productId, serviceId: r.serviceId, from, to: r.price, unit: r.unit, at: c.now, by: c.user.id });
}
const checkRule = (r: PriceRule) => {
  if (!r.enabled) return;
  if (r.unit === 'quote') r.price = null;
  else if (r.price === null || !Number.isFinite(r.price) || r.price <= 0) fail('price_required');
  else r.price = round2(r.price);
  if (r.hours !== null) amount(r.hours);
};
/** Saves a product together with its full service × price matrix. */
export const saveProduct = (p: Product, rules: PriceRule[]) => call((c) => {
  shopOf(c, p.shopId, 'catalog');
  rules = rules.map((r) => ({ ...r }));
  need(p.name.en); need(p.name.ar);
  const old = c.db.products.find((x) => x.id === p.id);
  if (old && old.shopId !== p.shopId) fail('forbidden');
  if (p.categoryId && !c.db.categories.some((x) => x.id === p.categoryId && x.shopId === p.shopId)) fail('forbidden');
  if (p.active && !rules.some((r) => r.enabled)) fail('need_service');
  put(c.db.products, { ...p, isSample: false, updatedAt: c.now, createdAt: old?.createdAt ?? c.now });
  for (const r of rules) {
    if (r.productId !== p.id || r.shopId !== p.shopId || !c.db.services.some((s) => s.id === r.serviceId && s.shopId === p.shopId)) fail('forbidden');
    checkRule(r);
    const prev = c.db.prices.find((x) => x.productId === p.id && x.serviceId === r.serviceId);
    logPrice(c, r, prev ? prev.price : null);
    if (prev) Object.assign(prev, r, { id: prev.id }); else c.db.prices.push(r);
  }
  // Switching unit or price here never touches orders: they hold their own snapshot.
  return p.id;
});
export const setProductActive = (id: string, active: boolean) => call((c) => { const p = owned(c, 'products', id, 'catalog') as Product; if (active && !c.db.prices.some((r) => r.productId === id && r.enabled)) fail('need_service'); p.active = active; p.updatedAt = c.now; });
/** Products used by any order are archived so history and reports keep working. */
export const deleteProduct = (id: string) => call((c) => {
  const p = owned(c, 'products', id, 'catalog') as Product;
  const used = c.db.orders.some((o) => o.items.some((i) => i.productId === id));
  if (used) { p.archived = true; p.active = false; } else { drop(c.db.products, id); c.db.prices = c.db.prices.filter((r) => r.productId !== id); }
  return used;
});
export const saveService = (s: Service, link?: { productIds: string[]; unit: PriceRule['unit']; price: number | null }) => call((c) => {
  shopOf(c, s.shopId, 'catalog'); need(s.name.en); need(s.name.ar); amount(s.hours); amount(s.extraCharge);
  if (!s.stages.length) fail('need_stage');
  if (c.db.services.some((y) => y.id === s.id && y.shopId !== s.shopId)) fail('forbidden');
  put(c.db.services, s);
  if (!link) return;
  for (const r of c.db.prices) if (r.serviceId === s.id) r.enabled = link.productIds.includes(r.productId);
  for (const productId of link.productIds) {
    if (!c.db.products.some((p) => p.id === productId && p.shopId === s.shopId)) fail('forbidden');
    if (c.db.prices.some((r) => r.serviceId === s.id && r.productId === productId)) continue;
    const r: PriceRule = { id: uid('r'), shopId: s.shopId, productId, serviceId: s.id, enabled: true, unit: link.unit, price: link.price, hours: null, note: '' };
    checkRule(r); c.db.prices.push(r); logPrice(c, r, null);
  }
});
export const setServiceActive = (id: string, active: boolean) => call((c) => { (owned(c, 'services', id, 'catalog') as Service).active = active; });
export const deleteService = (id: string) => call((c) => {
  owned(c, 'services', id, 'catalog');
  if (c.db.prices.some((r) => r.serviceId === id && r.enabled && c.db.products.some((p) => p.id === r.productId && !p.archived))) fail('service_in_use');
  c.db.prices = c.db.prices.filter((r) => r.serviceId !== id);
  drop(c.db.services, id);
});
export const setPrice = (id: string, p: Partial<Pick<PriceRule, 'price' | 'unit' | 'enabled'>>) => call((c) => { const r = owned(c, 'prices', id, 'catalog') as PriceRule; const from = r.price; Object.assign(r, p); checkRule(r); logPrice(c, r, from); });
export const bulkPreview = (r: PriceRule, mode: 'percent' | 'fixed', value: number, roundTo: number) => {
  if (r.price === null) return null;
  const raw = mode === 'percent' ? r.price * (1 + value / 100) : r.price + value;
  return Math.max(roundTo || 0.5, roundTo ? Math.round(raw / roundTo) * roundTo : round2(raw));
};
export const bulkPrices = (shopId: string, ids: string[], mode: 'percent' | 'fixed', value: number, roundTo: number) => call((c) => {
  shopOf(c, shopId, 'catalog');
  if (!Number.isFinite(value) || value === 0 || (mode === 'percent' && value <= -100)) fail('bad_amount');
  let n = 0;
  for (const r of c.db.prices) if (r.shopId === shopId && ids.includes(r.id) && r.price !== null) { const from = r.price; r.price = bulkPreview(r, mode, value, roundTo); logPrice(c, r, from); n++; }
  return n;
});

// --- orders ---------------------------------------------------------------
const PROCESSING: OrderStatus[] = ['received', 'processing', 'washing', 'dry_cleaning', 'ironing', 'quality_check', 'ready'];
export const setOrderStatus = (id: string, to: OrderStatus, note?: string) => call((c) => {
  const o = owned(c, 'orders', id, 'orders.manage', 'orders.process') as Order;
  // Laundry staff move orders through processing; everything else needs order management.
  if (!can(c.db, c.user, o.shopId, 'orders.manage') && !PROCESSING.includes(to)) fail('forbidden');
  const shop = c.db.shops.find((s) => s.id === o.shopId)!;
  if (!canTransition(o, to, shop.workflow)) fail('bad_transition');
  if (o.items.some((i) => i.estimated) && ['ready', 'out_for_delivery', 'delivered'].includes(to)) fail('confirm_measure_first');
  applyStatus(c.db, o, to, c.user.id, c.now, note);
});
export const rejectOrder = (id: string, reason: string) => call((c) => {
  const o = owned(c, 'orders', id, 'orders.manage') as Order; need(reason);
  if (o.status !== 'pending') fail('bad_transition');
  o.reason = reason; applyStatus(c.db, o, 'rejected', c.user.id, c.now, reason); voidPayments(c.db, o, c.now);
});
export const cancelOrder = (id: string, reason: string) => call((c) => {
  const o = owned(c, 'orders', id, 'orders.manage') as Order; need(reason);
  if (!shopCanCancel(o.status)) fail('cannot_cancel');
  o.reason = reason; applyStatus(c.db, o, 'cancelled', c.user.id, c.now, reason); voidPayments(c.db, o, c.now);
});
export const assignOrder = (id: string, employeeIds: string[]) => call((c) => {
  const o = owned(c, 'orders', id, 'orders.manage') as Order;
  for (const e of employeeIds) {
    const x = c.db.employees.find((y) => y.id === e && y.shopId === o.shopId) ?? fail('forbidden');
    if (!o.assignees.includes(e)) notify(c.db, x.userId, 'staff', 'assigned', { number: o.number }, `/manage/orders/${o.id}`, o.shopId);
  }
  o.assignees = employeeIds;
});
export const setEta = (id: string, eta: number) => call((c) => {
  const o = owned(c, 'orders', id, 'orders.manage') as Order;
  if (!isActive(o.status) || eta < c.now) fail('bad_date');
  o.eta = eta; o.updatedAt = c.now;
  notify(c.db, o.customerId, 'orders', 'eta_changed', { number: o.number, date: eta }, `/order/${o.id}`);
});
export const addOrderNote = (id: string, text: string) => call((c) => { const o = owned(c, 'orders', id, 'orders.manage', 'orders.process') as Order; need(text); o.notes.push({ id: uid('on'), text: text.trim(), at: c.now, by: c.user.id }); });
/** Replaces the customer's estimate with the measured size, at the agreed unit price. */
export const confirmMeasure = (orderId: string, itemId: string, m: Measure) => call((c) => {
  const o = owned(c, 'orders', orderId, 'orders.manage', 'orders.process') as Order;
  const i = o.items.find((x) => x.id === itemId) ?? fail('forbidden');
  if (!isActive(o.status) || !isMeasured(i.unit)) fail('bad_transition');
  if (i.unit === 'kg' ? !(m.weight! > 0) : !(m.width! > 0 && m.length! > 0)) fail('line_needs_measure');
  const before = o.totals.total;
  // unitPrice in the snapshot already includes the variant.
  const p = priceLine({ unit: i.unit, unitPrice: i.unitPrice, qty: i.qty, measure: m, addons: i.addons, extraCharge: i.extraCharge });
  i.discount = i.total ? round2((i.discount * p.total) / i.total) : 0;
  i.measure = m; i.total = p.total; i.estimated = false;
  const t = o.totals;
  t.subtotal = round2(o.items.reduce((s, x) => s + x.total, 0));
  t.discount = round2(o.items.reduce((s, x) => s + x.discount, 0));
  const taxable = t.subtotal - t.discount + t.extra;
  t.tax = round2((taxable * o.taxPercent) / 100);
  t.total = round2(taxable + t.tax + t.pickupFee + t.deliveryFee);
  o.updatedAt = c.now;
  const diff = round2(t.total - before);
  if (!diff) return;
  const pending = c.db.transactions.find((x) => x.orderId === o.id && x.kind === 'payment' && x.status === 'pending');
  if (pending && round2(pending.amount + diff) > 0) pending.amount = round2(pending.amount + diff);
  else c.db.transactions.push({ id: uid('t'), number: `TX-${10000 + c.db.transactions.length}`, shopId: o.shopId, orderId: o.id, customerId: o.customerId, method: o.payMethod === 'card' ? 'cod' : o.payMethod, kind: diff > 0 ? 'payment' : 'refund', amount: Math.abs(diff), status: diff > 0 ? 'pending' : 'paid', at: c.now });
  if (diff > 0 && o.payStatus === 'paid') o.payStatus = 'pending';
  notify(c.db, o.customerId, 'orders', 'measure_confirmed', { number: o.number, amount: t.total }, `/order/${o.id}`);
});
export const markPaid = (orderId: string) => call((c) => { const o = owned(c, 'orders', orderId, 'payments', 'orders.manage') as Order; if (o.status === 'cancelled' || o.status === 'rejected') fail('bad_transition'); settle(c.db, o, c.now); });
export const refundOrder = (orderId: string, value: number, reason: string) => call((c) => {
  const o = owned(c, 'orders', orderId, 'payments') as Order; need(reason);
  const net = round2(c.db.transactions.filter((t) => t.orderId === o.id && t.status === 'paid').reduce((s, t) => s + (t.kind === 'payment' ? t.amount : -t.amount), 0));
  if (!(value > 0) || value > net) fail('refund_too_large', { max: net });
  c.db.transactions.push({ id: uid('t'), number: `TX-${10000 + c.db.transactions.length}`, shopId: o.shopId, orderId: o.id, customerId: o.customerId, method: o.payMethod, kind: 'refund', amount: round2(value), status: 'paid', at: c.now, ref: reason });
  if (round2(value) === net) o.payStatus = 'refunded';
  notify(c.db, o.customerId, 'payments', 'refunded', { number: o.number, amount: value }, `/order/${o.id}`);
});
export const priceQuote = (id: string, price: number, note: string) => call((c) => {
  const q = c.db.quotes.find((x) => x.id === id) ?? fail('forbidden');
  const shop = shopOf(c, q.shopId, 'orders.manage');
  if (q.status !== 'requested' && q.status !== 'priced') fail('bad_transition');
  if (!(price > 0)) fail('price_required');
  q.price = round2(price); q.shopNote = note; q.status = 'priced'; q.pricedAt = c.now;
  notify(c.db, q.customerId, 'orders', 'quote_priced', { shop: { ...shop.name }, price: q.price }, '/quotes');
});

// --- pickups & deliveries -------------------------------------------------
const myTask = (c: Ctx, id: string) => {
  const t = owned(c, 'tasks', id, 'deliveries', 'deliveries.assigned') as Ctx['db']['tasks'][number];
  if (!can(c.db, c.user, t.shopId, 'deliveries')) { const e = c.db.employees.find((x) => x.userId === c.user.id && x.shopId === t.shopId); if (t.employeeId !== e?.id) fail('forbidden'); }
  return { t, o: c.db.orders.find((x) => x.id === t.orderId)! };
};
export const updateTask = (id: string, p: { date?: string; slot?: string; employeeId?: string | null; notes?: string }) => call((c) => {
  const { t, o } = myTask(c, id);
  const manages = can(c.db, c.user, t.shopId, 'deliveries');
  if (!manages && (p.date || p.slot || p.employeeId !== undefined)) fail('forbidden');
  if (t.status === 'done' || t.status === 'cancelled') fail('bad_transition');
  if (p.employeeId) { const e = c.db.employees.find((x) => x.id === p.employeeId && x.shopId === t.shopId) ?? fail('forbidden'); if (p.employeeId !== t.employeeId) notify(c.db, e.userId, 'staff', t.kind === 'pickup' ? 'task_pickup' : 'task_delivery', { number: o.number }, `/manage/deliveries/${t.id}`, t.shopId); }
  if (p.date || p.slot) {
    const date = p.date ?? t.date; const slot = p.slot ?? t.slot;
    if (t.kind === 'pickup') { o.pickupDate = date; o.pickupSlot = slot; } else { o.deliveryDate = date; o.deliverySlot = slot; }
    notify(c.db, o.customerId, 'orders', t.kind === 'pickup' ? 'pickup_rescheduled' : 'delivery_rescheduled', { number: o.number, date: new Date(`${date}T00:00:00`).getTime(), slot }, `/order/${o.id}`);
  }
  Object.assign(t, p);
});
export const startTask = (id: string) => call((c) => {
  const { t, o } = myTask(c, id);
  if (t.status !== 'scheduled') fail('bad_transition');
  if (t.kind === 'delivery') { if (o.status !== 'ready') fail('not_ready'); applyStatus(c.db, o, 'out_for_delivery', c.user.id, c.now); }
  t.status = 'on_the_way';
});
export const completeTask = (id: string, note: string) => call((c) => {
  const { t, o } = myTask(c, id);
  if (t.status !== 'on_the_way') fail('bad_transition');
  if (t.kind === 'pickup' && o.status !== 'confirmed') fail('bad_transition');
  if (note) t.notes = note;
  applyStatus(c.db, o, t.kind === 'pickup' ? 'picked_up' : 'delivered', c.user.id, c.now, note);
});
/** Keeps the task open so it can be rescheduled, and records why it failed. */
export const failTask = (id: string, reason: string) => call((c) => {
  const { t, o } = myTask(c, id); need(reason);
  if (t.status !== 'scheduled' && t.status !== 'on_the_way') fail('bad_transition');
  t.attempts.push({ at: c.now, reason }); t.status = 'scheduled';
  if (t.kind === 'delivery' && o.status === 'out_for_delivery') { o.status = 'ready'; o.updatedAt = c.now; o.history.push({ status: 'ready', at: c.now, by: c.user.id, note: reason }); }
  notify(c.db, o.customerId, 'orders', t.kind === 'pickup' ? 'pickup_failed' : 'delivery_failed', { number: o.number }, `/order/${o.id}`);
  notifyShop(c.db, t.shopId, 'staff', 'attempt_failed', { number: o.number }, `/manage/deliveries/${t.id}`, 'deliveries');
});

// --- customers, staff -----------------------------------------------------
export const addCustomerNote = (shopId: string, customerId: string, text: string) => call((c) => { shopOf(c, shopId, 'customers'); need(text); if (!c.db.orders.some((o) => o.shopId === shopId && o.customerId === customerId)) fail('forbidden'); c.db.customerNotes.push({ id: uid('cn'), shopId, customerId, text: text.trim(), at: c.now, by: c.user.id }); });
export const deleteCustomerNote = (id: string) => call((c) => { owned(c, 'customerNotes', id, 'customers'); drop(c.db.customerNotes, id); });
/** MOCK invitation: returns a temporary password to pass on, since nothing is sent. */
export const saveEmployee = (e: Omit<Employee, 'userId' | 'status' | 'createdAt'> & { userId?: string }) => call((c) => {
  shopOf(c, e.shopId, 'employees'); need(e.name);
  if (!isEmail(e.email)) fail('bad_email');
  const phone = normalizePhone(e.phone) ?? fail('bad_phone');
  const old = c.db.employees.find((x) => x.id === e.id);
  if (old && old.shopId !== e.shopId) fail('forbidden');
  // Staff can never grant more than they hold themselves.
  if (c.user.role === 'employee' && e.permissions.some((p) => !can(c.db, c.user, e.shopId, p))) fail('forbidden');
  if (c.db.users.some((u) => u.id !== old?.userId && u.email.toLowerCase() === e.email.toLowerCase())) fail('email_taken');
  if (c.db.users.some((u) => u.id !== old?.userId && u.phone === phone)) fail('phone_taken');
  if (old) {
    const changed = old.role !== e.role || old.permissions.length !== e.permissions.length;
    Object.assign(old, e, { phone, userId: old.userId });
    Object.assign(c.db.users.find((u) => u.id === old.userId)!, { name: e.name, email: e.email, phone });
    if (changed) notify(c.db, old.userId, 'staff', 'access_changed', {}, '/manage', e.shopId);
    return null;
  }
  const userId = uid('u'); const temp = `Tmp${1000 + Math.floor(Math.random() * 9000)}ab`;
  c.db.users.push({ id: userId, role: 'employee', name: e.name, email: e.email, phone, passwordHash: hashPassword(userId, temp), createdAt: c.now, verified: true, favorites: [], notifOff: [] });
  c.db.employees.push({ ...e, phone, userId, status: 'invited', createdAt: c.now });
  return temp;
});
export const setEmployeeStatus = (id: string, status: 'active' | 'inactive') => call((c) => {
  const e = owned(c, 'employees', id, 'employees') as Employee;
  if (e.userId === c.user.id) fail('not_yourself');
  e.status = status;
  if (status === 'inactive') { c.db.sessions = c.db.sessions.filter((s) => s.userId !== e.userId); for (const t of c.db.tasks) if (t.employeeId === id && (t.status === 'scheduled' || t.status === 'on_the_way')) t.employeeId = null; }
});

// --- money, stock, promotions, reviews ------------------------------------
export const addExpense = (x: Omit<Expense, 'id'>) => call((c) => { shopOf(c, x.shopId, 'finance'); if (!(x.amount > 0)) fail('bad_amount'); need(x.category); c.db.expenses.push({ ...x, id: uid('x') }); });
export const deleteExpense = (id: string) => call((c) => { owned(c, 'expenses', id, 'finance'); drop(c.db.expenses, id); });
export const saveItem = (x: InventoryItem) => call((c) => {
  shopOf(c, x.shopId, 'inventory'); need(x.name.en); need(x.name.ar); amount(x.qty); amount(x.min);
  const old = c.db.inventory.find((y) => y.id === x.id);
  if (old && old.shopId !== x.shopId) fail('forbidden');
  if (old) Object.assign(old, { ...x, qty: old.qty, updatedAt: c.now });
  else { c.db.inventory.push({ ...x, updatedAt: c.now }); if (x.qty) c.db.moves.push({ id: uid('mv'), shopId: x.shopId, itemId: x.id, kind: 'adjust', qty: x.qty, balance: x.qty, note: '', at: c.now, by: c.user.id }); }
});
export const deleteItem = (id: string) => call((c) => { owned(c, 'inventory', id, 'inventory'); drop(c.db.inventory, id); c.db.moves = c.db.moves.filter((m) => m.itemId !== id); });
/** `qty` is the amount bought or used; for an adjustment it is the counted balance. */
export const moveStock = (id: string, kind: 'purchase' | 'usage' | 'adjust', qty: number, note: string, cost?: number, asExpense = false) => call((c) => {
  const x = owned(c, 'inventory', id, 'inventory') as InventoryItem; amount(qty);
  if (kind !== 'adjust' && qty === 0) fail('bad_amount');
  const delta = round2(kind === 'purchase' ? qty : kind === 'usage' ? -qty : qty - x.qty);
  if (x.qty + delta < 0) fail('not_enough_stock', { qty: x.qty });
  const wasOk = x.qty > x.min;
  x.qty = round2(x.qty + delta); x.updatedAt = c.now;
  c.db.moves.push({ id: uid('mv'), shopId: x.shopId, itemId: id, kind, qty: delta, balance: x.qty, cost, note, at: c.now, by: c.user.id });
  if (kind === 'purchase' && cost && asExpense) c.db.expenses.push({ id: uid('x'), shopId: x.shopId, category: 'supplies', amount: cost, date: c.now, note: x.name.en });
  if (wasOk && x.qty <= x.min) notifyShop(c.db, x.shopId, 'inventory', 'low_stock', { item: { ...x.name }, qty: x.qty }, '/manage/inventory', 'inventory');
});
export const saveCoupon = (x: Coupon) => call((c) => {
  shopOf(c, x.shopId, 'promotions');
  x = { ...x };
  x.code = x.code.trim().toUpperCase();
  if (!/^[A-Z0-9]{3,16}$/.test(x.code)) fail('bad_code');
  if (c.db.coupons.some((y) => y.id !== x.id && y.shopId === x.shopId && y.code === x.code)) fail('code_taken');
  if (!(x.value > 0) || (x.type === 'percent' && x.value > 100)) fail('bad_discount');
  if (x.endAt <= x.startAt) fail('bad_range');
  if (c.db.coupons.some((y) => y.id === x.id && y.shopId !== x.shopId)) fail('forbidden');
  put(c.db.coupons, x);
});
export const setCouponActive = (id: string, active: boolean) => call((c) => { (owned(c, 'coupons', id, 'promotions') as Coupon).active = active; });
export const deleteCoupon = (id: string) => call((c) => { owned(c, 'coupons', id, 'promotions'); if (c.db.orders.some((o) => o.coupon?.id === id)) fail('coupon_in_use'); drop(c.db.coupons, id); });
/** Tells every past customer of the shop who has promotions switched on. */
export const announceCoupon = (id: string) => call((c) => {
  const x = owned(c, 'coupons', id, 'promotions') as Coupon; const shop = c.db.shops.find((s) => s.id === x.shopId)!;
  const ids = [...new Set(c.db.orders.filter((o) => o.shopId === x.shopId).map((o) => o.customerId))];
  for (const u of ids) notify(c.db, u, 'promos', 'promo', { shop: { ...shop.name }, code: x.code }, `/shop/${shop.id}`);
  return ids.length;
});
export const replyReview = (id: string, text: string) => call((c) => { const r = c.db.reviews.find((x) => x.id === id) ?? fail('forbidden'); shopOf(c, r.shopId, 'reviews'); need(text); r.reply = { text: text.trim(), at: c.now }; notify(c.db, r.customerId, 'reviews', 'review_reply', { shop: { ...c.db.shops.find((s) => s.id === r.shopId)!.name } }, `/shop/${r.shopId}?tab=reviews`); });
export const toggleShopNotif = (shopId: string, k: NotifCategory) => call((c) => { const s = shopOf(c, shopId, 'settings'); s.notifOff = s.notifOff.includes(k) ? s.notifOff.filter((x) => x !== k) : [...s.notifOff, k]; });
