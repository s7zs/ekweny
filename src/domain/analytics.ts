import { addDays, startOfDay } from './orders';
import { round2 } from './pricing';
import type { DB, Expense, Order, Transaction } from './types';

/** Every dashboard and report number comes from these functions over stored rows. */
export interface Range { from: number; to: number }
export type Preset = 'today' | '7d' | '30d' | '90d' | 'month' | 'year' | 'all' | 'custom';
export function presetRange(p: Preset, now = Date.now()): Range {
  const end = addDays(startOfDay(now), 1).getTime();
  const back = (n: number) => ({ from: addDays(startOfDay(now), -(n - 1)).getTime(), to: end });
  const d = new Date(now);
  switch (p) {
    case 'today': return back(1);
    case '7d': return back(7);
    case '90d': return back(90);
    case 'month': return { from: new Date(d.getFullYear(), d.getMonth(), 1).getTime(), to: end };
    case 'year': return { from: addDays(startOfDay(now), -364).getTime(), to: end };
    case 'all': return { from: 0, to: end };
    default: return back(30);
  }
}
export const inRange = (t: number, r: Range) => t >= r.from && t < r.to;
export const previous = (r: Range): Range => ({ from: r.from - (r.to - r.from), to: r.from });
export const sum = <T,>(a: T[], f: (x: T) => number) => round2(a.reduce((s, x) => s + f(x), 0));
/** null when there is no base to compare with. */
export const change = (now: number, before: number) => (before > 0 ? (now - before) / before : null);

export function money(tx: Transaction[], expenses: Expense[]) {
  const paid = tx.filter((t) => t.status === 'paid');
  const gross = sum(paid.filter((t) => t.kind === 'payment'), (t) => t.amount);
  const refunds = sum(paid.filter((t) => t.kind === 'refund'), (t) => t.amount);
  const pending = sum(tx.filter((t) => t.status === 'pending' && t.kind === 'payment'), (t) => t.amount);
  const spent = sum(expenses, (e) => e.amount);
  // Without recorded expenses profit is unknown, so it is reported as null, not as revenue.
  return { gross, refunds, pending, expenses: spent, net: expenses.length ? round2(gross - refunds - spent) : null };
}
export const goodOrders = (o: Order[]) => o.filter((x) => x.status !== 'cancelled' && x.status !== 'rejected');

export interface Bucket { from: number; to: number; unit: 'day' | 'week' | 'month' | 'year' }
export function buckets(r: Range, firstAt: number, unit?: Bucket['unit']): Bucket[] {
  const from = startOfDay(Math.max(r.from, firstAt)).getTime();
  const days = Math.max(1, Math.round((r.to - from) / 86400000));
  const u = unit ?? (days <= 31 ? 'day' : days <= 120 ? 'week' : 'month');
  const out: Bucket[] = [];
  let t = u === 'year' ? new Date(new Date(from).getFullYear(), 0, 1).getTime() : u === 'month' ? new Date(new Date(from).getFullYear(), new Date(from).getMonth(), 1).getTime() : from;
  while (t < r.to && out.length < 400) {
    const d = new Date(t);
    const n = u === 'day' ? addDays(d, 1) : u === 'week' ? addDays(d, 7) : u === 'month' ? new Date(d.getFullYear(), d.getMonth() + 1, 1) : new Date(d.getFullYear() + 1, 0, 1);
    out.push({ from: t, to: Math.min(n.getTime(), r.to), unit: u });
    t = n.getTime();
  }
  return out;
}
export const series = <T,>(b: Bucket[], rows: T[], at: (x: T) => number, val: (x: T) => number) => b.map((k) => sum(rows.filter((x) => inRange(at(x), k)), val));

export interface Rank { id: string; name: { en: string; ar: string }; revenue: number; qty: number; orders: number }
/** Item-level ranking from order snapshots, net of each item's discount. */
export function rank(orders: Order[], by: 'product' | 'service'): Rank[] {
  const m = new Map<string, Rank>();
  for (const o of goodOrders(orders)) for (const i of o.items) {
    const id = by === 'product' ? i.productId : i.serviceId;
    const r = m.get(id) ?? { id, name: by === 'product' ? i.productName : i.serviceName, revenue: 0, qty: 0, orders: 0 };
    r.revenue = round2(r.revenue + i.total - i.discount); r.qty += i.qty; r.orders += 1; m.set(id, r);
  }
  return [...m.values()].sort((a, b) => b.revenue - a.revenue);
}
export interface CustomerStat { id: string; name: string; phone: string; email: string; avatar?: string; orders: number; spent: number; last: number; first: number; aov: number; status: 'new' | 'active' | 'repeat' | 'dormant' }
export function customerStats(db: DB, shopId: string, now = Date.now()): CustomerStat[] {
  const by = new Map<string, Order[]>();
  for (const o of db.orders) if (o.shopId === shopId) by.set(o.customerId, [...(by.get(o.customerId) ?? []), o]);
  const net = new Map<string, number>();
  for (const t of db.transactions) if (t.shopId === shopId && t.status === 'paid') net.set(t.customerId, (net.get(t.customerId) ?? 0) + (t.kind === 'payment' ? t.amount : -t.amount));
  return [...by].map(([id, os]) => {
    const u = db.users.find((x) => x.id === id); const good = goodOrders(os);
    const last = Math.max(...os.map((o) => o.createdAt)); const first = Math.min(...os.map((o) => o.createdAt)); const spent = round2(net.get(id) ?? 0);
    const status: CustomerStat['status'] = now - last > 45 * 86400000 ? 'dormant' : good.length >= 3 ? 'repeat' : now - first < 30 * 86400000 ? 'new' : 'active';
    return { id, name: u?.name ?? os[0].customerName, phone: u?.phone ?? os[0].customerPhone, email: u?.email ?? '', avatar: u?.avatar, orders: os.length, spent, last, first, aov: good.length ? round2(sum(good, (o) => o.totals.total) / good.length) : 0, status };
  }).sort((a, b) => b.last - a.last);
}
export function rating(reviews: { rating: number }[]) {
  const dist = [5, 4, 3, 2, 1].map((s) => ({ stars: s, count: reviews.filter((r) => r.rating === s).length }));
  return { avg: reviews.length ? Math.round((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length) * 10) / 10 : 0, count: reviews.length, dist };
}
