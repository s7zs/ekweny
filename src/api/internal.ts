/** Side effects shared by customer and shop endpoints. Not callable from screens. */
import type { DB, Order, OrderStatus } from '@/domain/types';
import { uid } from '@/lib/ids';
import { notify, notifyShop } from './core';

export function applyStatus(db: DB, o: Order, to: OrderStatus, by: string, now: number, note?: string) {
  const shop = db.shops.find((s) => s.id === o.shopId)!;
  o.status = to; o.updatedAt = now;
  o.history.push({ status: to, at: now, by, note });
  const tasks = db.tasks.filter((t) => t.orderId === o.id);
  const task = (kind: 'pickup' | 'delivery', date: string, slot: string) => { if (!tasks.some((t) => t.kind === kind)) db.tasks.push({ id: uid('k'), shopId: o.shopId, orderId: o.id, kind, date, slot, employeeId: null, status: 'scheduled', attempts: [], notes: '' }); };
  if (to === 'confirmed') {
    if (o.inbound === 'pickup') task('pickup', o.pickupDate, o.pickupSlot);
    if (o.outbound === 'delivery') task('delivery', o.deliveryDate, o.deliverySlot);
  }
  const past = (s: OrderStatus) => o.flow.includes(to) && o.flow.includes(s) && o.flow.indexOf(to) >= o.flow.indexOf(s);
  for (const t of tasks) {
    if (t.status === 'done' || t.status === 'cancelled') continue;
    if (to === 'cancelled' || to === 'rejected') t.status = 'cancelled';
    else if ((t.kind === 'pickup' && past('picked_up')) || (t.kind === 'delivery' && to === 'delivered')) { t.status = 'done'; t.doneAt = now; }
    else if (t.kind === 'delivery' && to === 'out_for_delivery') t.status = 'on_the_way';
  }
  // Cash is collected at handover.
  if (to === 'delivered' && (o.payMethod === 'cod' || o.payMethod === 'cash_shop')) settle(db, o, now);
  if (shop.workflow.notify.includes(to) && by !== o.customerId) notify(db, o.customerId, 'orders', `status.${to}`, { number: o.number, shop: { ...o.shopName } }, `/order/${o.id}`);
}
export function settle(db: DB, o: Order, now: number) {
  let sum = 0;
  for (const t of db.transactions) if (t.orderId === o.id && t.kind === 'payment' && t.status === 'pending') { t.status = 'paid'; t.at = now; sum += t.amount; }
  if (o.payStatus === 'paid') return;
  o.payStatus = 'paid';
  notify(db, o.customerId, 'payments', 'payment_confirmed', { number: o.number, amount: o.totals.total }, `/order/${o.id}`);
  notifyShop(db, o.shopId, 'payments', 'payment_received', { number: o.number, amount: sum }, '/manage/transactions', 'payments');
}
/** Unpaid payments are voided; paid ones are refunded in full. */
export function voidPayments(db: DB, o: Order, now: number) {
  let paid = 0;
  for (const t of db.transactions) if (t.orderId === o.id) {
    if (t.kind === 'payment' && t.status === 'pending') t.status = 'failed';
    else if (t.status === 'paid') paid += t.kind === 'payment' ? t.amount : -t.amount;
  }
  if (paid > 0.009) {
    db.transactions.push({ id: uid('t'), number: `TX-${10000 + db.transactions.length}`, shopId: o.shopId, orderId: o.id, customerId: o.customerId, method: o.payMethod, kind: 'refund', amount: Math.round(paid * 100) / 100, status: 'paid', at: now });
    o.payStatus = 'refunded';
  } else o.payStatus = 'unpaid';
}
