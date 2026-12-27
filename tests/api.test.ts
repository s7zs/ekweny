import { beforeEach, describe, expect, it } from 'vitest';
import { auth, customer, shopApi } from '@/api';
import { config } from '@/api/core';
import { getState, patch, store } from '@/data/store';
import { DEMO_PASSWORD, seed } from '@/data/seed';
import { addDays, availableSlots, toISO } from '@/domain/orders';
import type { Order } from '@/domain/types';

config.latency = 0;
const fresh = seed();
const db = () => getState().db;
const as = (email: string) => auth.signIn(email, DEMO_PASSWORD, true);
const err = (p: Promise<unknown>) => p.then(() => 'ok', (e) => e.code ?? String(e));
beforeEach(() => { store.setState({ db: fresh, session: null, otp: null }); });

const F = 'sh_fresh';
const line = (p: string, s: string, qty = 1, x = {}) => ({ productId: `${F}_p_${p}`, serviceId: `${F}_s_${s}`, qty, addonIds: [], note: '', stain: '', ...x });
const tomorrow = () => { const s = db().shops.find((x) => x.id === F)!; const d = toISO(addDays(Date.now(), 1)); return { d, s: availableSlots(s, d) }; };
async function checkout(x: Partial<customer.Checkout> = {}) {
  const { d, s } = tomorrow();
  const cart = db().carts.find((c) => c.userId === 'u_mohamed')!;
  const c = { inbound: 'pickup' as const, outbound: 'delivery' as const, pickupAddressId: 'a_home', deliveryAddressId: 'a_home', pickupDate: d, pickupSlot: s[0], deliveryDate: toISO(addDays(Date.now(), 4)), deliverySlot: s[1], instructions: '', deliveryInstructions: '', method: 'cod' as const, expectedTotal: 0, ...x };
  if (!x.expectedTotal) c.expectedTotal = customer.priceCart(db(), cart, c).totals.total;
  return customer.placeOrder(c);
}
const order = (id: string) => db().orders.find((o) => o.id === id)!;

describe('auth', () => {
  it('rejects wrong credentials and accepts phone sign-in', async () => {
    expect(await err(auth.signIn('mohamed@demo.com', 'nope', true))).toBe('bad_credentials');
    expect(await err(auth.signIn('0100 123 4567', DEMO_PASSWORD, true))).toBe('ok');
  });
  it('requires a valid, unexpired code to verify a sign-up', async () => {
    await auth.signUp({ name: 'Test User', email: 't@t.com', phone: '01012345678', password: 'Passw0rd', role: 'customer' });
    expect(getState().session).toBeNull();
    expect(await err(auth.verifyOtp('000000'))).toBe('otp_invalid');
    const otp = getState().otp!;
    patch({ otp: { ...otp, expiresAt: 0 } });
    expect(await err(auth.verifyOtp(otp.code))).toBe('otp_expired');
    await auth.resendOtp(); await auth.verifyOtp(getState().otp!.code);
    expect(getState().session).not.toBeNull();
  });
  it('resets a password only after verification', async () => {
    await auth.requestReset('mohamed@demo.com');
    expect(await err(auth.resetPassword('NewPass123'))).toBe('otp_missing');
    await auth.verifyOtp(getState().otp!.code); await auth.resetPassword('NewPass123');
    expect(await err(as('mohamed@demo.com'))).toBe('bad_credentials');
    expect(await err(auth.signIn('mohamed@demo.com', 'NewPass123', true))).toBe('ok');
  });
});

describe('shop isolation', () => {
  it('blocks every write on another shop, even with a known id', async () => {
    await as('sara@demo.com');
    const o = db().orders.find((x) => x.shopId === F && x.status === 'pending')!;
    const p = db().products.find((x) => x.shopId === F)!;
    const before = db();
    const tries = [
      shopApi.updateShop(F, { minOrder: 1 }), shopApi.setOrderStatus(o.id, 'confirmed'), shopApi.rejectOrder(o.id, 'x'), shopApi.deleteProduct(p.id), shopApi.saveProduct({ ...p }, []), shopApi.setPrice(db().prices.find((r) => r.shopId === F)!.id, { price: 1 }),
      shopApi.bulkPrices(F, [], 'percent', 5, 0), shopApi.setEmployeeStatus('e_ali', 'inactive'), shopApi.deleteExpense(db().expenses[0].id), shopApi.moveStock('inv_0', 'usage', 1, ''), shopApi.deleteCoupon('cp_fresh20'), shopApi.replyReview(db().reviews.find((r) => r.shopId === F)!.id, 'x'), shopApi.priceQuote('q_1', 10, ''), shopApi.markPaid(o.id), shopApi.startTask(db().tasks.find((t) => t.shopId === F && t.status === 'scheduled')!.id), shopApi.addCustomerNote(F, 'u_c0', 'x'),
    ];
    for (const t of tries) expect(await err(t)).toBe('forbidden');
    expect(db().shops).toEqual(before.shops); expect(db().orders).toEqual(before.orders);
  });
  it('cannot move a product into another shop by editing shopId', async () => {
    await as('sara@demo.com');
    const mine = db().products.find((x) => x.shopId === 'sh_blue')!;
    expect(await err(shopApi.saveProduct({ ...mine, id: `${F}_p_shirt` }, db().prices.filter((r) => r.productId === mine.id)))).toBe('forbidden');
  });
  it('customers cannot use shop endpoints or read into other customers', async () => {
    await as('mohamed@demo.com');
    expect(await err(shopApi.updateShop(F, {}))).toBe('forbidden');
    expect(await err(customer.cancelMyOrder(db().orders.find((o) => o.customerId !== 'u_mohamed')!.id, 'x'))).toBe('forbidden');
    expect(await err(customer.deleteAddress('a_c0'))).toBe('forbidden');
  });
  it('limits staff to their permissions', async () => {
    await as('laundry@demo.com');
    const at = (s: string) => db().orders.find((o) => o.shopId === F && o.status === s)!.id;
    expect(await err(shopApi.setOrderStatus(at('pending'), 'confirmed'))).toBe('forbidden');
    const w = db().orders.find((o) => o.shopId === F && o.status === 'washing' && !o.items.some((i) => i.estimated))!;
    expect(await err(shopApi.setOrderStatus(w.id, w.flow[w.flow.indexOf('washing') + 1]))).toBe('ok');
    expect(await err(shopApi.addExpense({ shopId: F, category: 'rent', amount: 1, date: 0, note: '' }))).toBe('forbidden');
    await as('delivery@demo.com');
    const other = db().tasks.find((t) => t.shopId === F && t.status === 'scheduled' && t.employeeId !== 'e_hassan')!;
    expect(await err(shopApi.startTask(other.id))).toBe('forbidden');
  });
});

describe('cart and checkout', () => {
  beforeEach(() => as('mohamed@demo.com'));
  it('keeps one shop per cart', async () => {
    await customer.addToCart(F, line('tshirt', 'ironing', 3));
    const other = { productId: 'sh_blue_p_shirt', serviceId: 'sh_blue_s_ironing', qty: 1, addonIds: [], note: '', stain: '' };
    expect(await err(customer.addToCart('sh_blue', other))).toBe('cart_other_shop');
    await customer.addToCart('sh_blue', other, true);
    expect(db().carts.filter((c) => c.userId === 'u_mohamed')).toMatchObject([{ shopId: 'sh_blue' }]);
  });
  it('matches the specification example', async () => {
    await customer.addToCart(F, line('tshirt', 'ironing', 3)); await customer.addToCart(F, line('tshirt', 'washing', 2)); await customer.addToCart(F, line('suit', 'dry_cleaning'));
    const p = customer.priceCart(db(), db().carts[0], { inbound: 'pickup', outbound: 'delivery' });
    expect(p.lines.map((l) => l.item!.total)).toEqual([45, 50, 120]);
    expect(p.totals).toMatchObject({ subtotal: 215, pickupFee: 15, deliveryFee: 20, total: 250 });
  });
  it('merges identical lines', async () => { await customer.addToCart(F, line('tshirt', 'ironing', 1)); await customer.addToCart(F, line('tshirt', 'ironing', 2)); expect(db().carts[0].lines).toMatchObject([{ qty: 3 }]); });
  it('enforces minimum, area, method, slot and declined cards', async () => {
    await customer.addToCart(F, line('tshirt', 'ironing', 1));
    expect(await err(checkout())).toBe('below_minimum');
    await customer.addToCart(F, line('suit', 'dry_cleaning', 2));
    expect(await err(checkout({ method: 'cash_shop' }))).toBe('method_unavailable');
    expect(await err(checkout({ pickupSlot: '02:00-03:00' }))).toBe('slot_unavailable');
    expect(await err(checkout({ deliveryDate: tomorrow().d, deliverySlot: tomorrow().s[0] }))).toBe('delivery_before_pickup');
    expect(await err(checkout({ expectedTotal: 1 }))).toBe('total_changed');
    const bad = await customer.addCard({ number: '4000 0000 0000 0002', expiry: '12/39', holder: 'a' });
    expect(await err(checkout({ method: 'card', cardId: bad }))).toBe('payment_failed');
    expect(db().carts).toHaveLength(1);
    await customer.saveAddress({ ...db().addresses.find((a) => a.id === 'a_home')!, area: 'zamalek' });
    expect(await err(checkout())).toBe('area_not_covered');
  });
  it('never stores a card number', async () => { await customer.addCard({ number: '5555555555554444', expiry: '12/39', holder: 'a' }); expect(JSON.stringify(db().cards)).not.toContain('5555555555554444'); });
  it('refuses orders while a shop is paused', async () => {
    await customer.addToCart(F, line('suit', 'dry_cleaning')); await as('owner@demo.com'); await shopApi.updateShop(F, { paused: true }); await as('mohamed@demo.com');
    expect(await err(checkout())).toBe('shop_not_accepting');
  });
});

describe('full order journey', () => {
  it('runs from cart to delivered, keeps agreed prices and reconciles money', async () => {
    await as('mohamed@demo.com');
    await customer.addToCart(F, line('shirt', 'wash_iron', 2)); await customer.addToCart(F, line('carpet', 'carpet', 1, { measure: { width: 2, length: 3 } }));
    await customer.applyCoupon('fresh20');
    const id = await checkout();
    expect(order(id)).toMatchObject({ status: 'pending', payStatus: 'unpaid', totals: { subtotal: 570, discount: 60, deliveryFee: 0, total: 525 } });
    expect(order(id).flow).toEqual(['pending', 'confirmed', 'picked_up', 'received', 'washing', 'ironing', 'quality_check', 'ready', 'out_for_delivery', 'delivered']);
    const snap = JSON.stringify(order(id).items);

    await as('owner@demo.com');
    expect(await err(shopApi.setOrderStatus(id, 'ready'))).toBe('bad_transition');
    await shopApi.setPrice(`${F}_p_shirt_r_wash_iron`, { price: 999 });
    await shopApi.deleteProduct(`${F}_p_carpet`);
    expect(db().products.find((p) => p.id === `${F}_p_carpet`)).toMatchObject({ archived: true });
    expect(JSON.stringify(order(id).items)).toBe(snap);
    expect(db().priceLog.at(-1)).toMatchObject({ from: 45, to: 999 });

    await shopApi.setOrderStatus(id, 'confirmed');
    const pickup = db().tasks.find((t) => t.orderId === id && t.kind === 'pickup')!;
    await shopApi.updateTask(pickup.id, { employeeId: 'e_hassan' });
    await as('delivery@demo.com'); await shopApi.startTask(pickup.id); await shopApi.completeTask(pickup.id, '');
    expect(order(id).status).toBe('picked_up');

    await as('owner@demo.com');
    for (const s of ['received', 'washing', 'ironing', 'quality_check'] as const) await shopApi.setOrderStatus(id, s);
    expect(await err(shopApi.setOrderStatus(id, 'ready'))).toBe('confirm_measure_first');
    const carpet = order(id).items.find((i) => i.unit === 'sqm')!;
    await shopApi.confirmMeasure(id, carpet.id, { width: 2, length: 2.5 });
    const o: Order = order(id);
    expect(o.items.find((i) => i.id === carpet.id)).toMatchObject({ total: 400, estimated: false });
    expect(Math.round((o.totals.subtotal - o.totals.discount + 15) * 100)).toBe(Math.round(o.totals.total * 100));
    await shopApi.setOrderStatus(id, 'ready');

    const drop = db().tasks.find((t) => t.orderId === id && t.kind === 'delivery')!;
    await shopApi.startTask(drop.id); await shopApi.failTask(drop.id, 'No answer');
    expect(order(id).status).toBe('ready');
    await shopApi.startTask(drop.id); await shopApi.completeTask(drop.id, '');
    expect(order(id)).toMatchObject({ status: 'delivered', payStatus: 'paid' });
    expect(db().transactions.filter((t) => t.orderId === id)).toMatchObject([{ status: 'paid', amount: order(id).totals.total }]);
    expect(db().notifications.filter((n) => n.userId === 'u_mohamed' && n.key === 'status.delivered')).toHaveLength(1);

    await as('mohamed@demo.com');
    const r = { orderId: id, rating: 5, service: 5, cleaning: 5, delivery: 5, text: '', images: [] };
    await customer.submitReview(r);
    expect(await err(customer.submitReview(r))).toBe('already_reviewed');
  });
  it('refunds a prepaid order when it is cancelled, but not after pickup', async () => {
    await as('mohamed@demo.com'); await customer.addToCart(F, line('suit', 'dry_cleaning'));
    const id = await checkout({ method: 'card', cardId: 'card_1' });
    expect(order(id).payStatus).toBe('paid');
    await customer.cancelMyOrder(id, 'x');
    expect(order(id)).toMatchObject({ status: 'cancelled', payStatus: 'refunded' });
    expect(await err(customer.cancelMyOrder(db().orders.find((o) => o.customerId === 'u_mohamed' && o.status === 'washing')!.id, 'x'))).toBe('cannot_cancel');
  });
  it('orders a quotation only at the approved price', async () => {
    await as('mohamed@demo.com');
    const q = line('carpet', 'stain', 1, { quoteId: 'q_2' });
    expect(await err(customer.addToCart(F, q))).toBe('line_needs_quote');
    await customer.answerQuote('q_2', true); await customer.addToCart(F, q);
    const id = await checkout();
    expect(order(id).items[0].total).toBe(180); expect(db().quotes.find((x) => x.id === 'q_2')!.status).toBe('ordered');
  });
});

describe('onboarding and staff', () => {
  it('blocks publishing until mandatory details exist', async () => {
    await auth.signUp({ name: 'New Owner', email: 'n@o.com', phone: '01112345678', password: 'Passw0rd', role: 'owner' }); await auth.verifyOtp(getState().otp!.code);
    const s = db().shops.at(-1)!;
    expect(await err(shopApi.publishShop(s.id))).toBe('publish_blocked');
    await shopApi.updateShop(s.id, { name: { en: 'New', ar: 'جديد' }, phone: '0224000000', street: 'x' }); await shopApi.setServices(s.id, ['washing', 'ironing'], [{ en: 'Dyeing', ar: 'صباغة' }]);
    expect(await err(shopApi.publishShop(s.id))).toBe('publish_incomplete');
    await shopApi.loadSampleCatalog(s.id);
    expect(db().products.filter((p) => p.shopId === s.id).every((p) => p.isSample)).toBe(true);
    await shopApi.publishShop(s.id);
    expect(db().shops.at(-1)!.status).toBe('published');
  });
  it('invited staff sign in with the temporary password and lose access when deactivated', async () => {
    await as('owner@demo.com');
    const temp = await shopApi.saveEmployee({ id: 'e_new', shopId: F, name: 'New Hire', email: 'new@h.com', phone: '01098765432', role: 'cashier', permissions: ['payments'], invitedVia: 'email' });
    await auth.signIn('new@h.com', temp!, true);
    expect(db().employees.at(-1)!.status).toBe('active');
    await as('owner@demo.com'); await shopApi.setEmployeeStatus('e_new', 'inactive');
    expect(await err(auth.signIn('new@h.com', temp!, true))).toBe('account_inactive');
  });
  it('seed money reconciles: every delivered order is paid exactly once', () => {
    for (const o of fresh.orders.filter((x) => x.status === 'delivered')) {
      const t = fresh.transactions.filter((x) => x.orderId === o.id);
      expect(t).toHaveLength(1); expect(t[0]).toMatchObject({ status: 'paid', amount: o.totals.total });
    }
  });
});
