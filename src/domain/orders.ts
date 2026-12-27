import type { DayHours, OrderStatus, ServiceStage, Shop, Task, Workflow } from './types';

/** Canonical order of every stage. An individual order uses a subset (its `flow`). */
export const ALL_STAGES: OrderStatus[] = [
  'pending', 'confirmed', 'picked_up', 'received', 'processing', 'washing', 'dry_cleaning', 'ironing',
  'quality_check', 'ready', 'out_for_delivery', 'delivered',
];
/** Stages a shop may switch off in its workflow settings. */
export const OPTIONAL_STAGES: OrderStatus[] = ['received', 'processing', 'washing', 'dry_cleaning', 'ironing', 'quality_check'];
export const TERMINAL: OrderStatus[] = ['delivered', 'cancelled', 'rejected'];
export const isActive = (s: OrderStatus) => !TERMINAL.includes(s);

export const KANBAN: { key: string; statuses: OrderStatus[] }[] = [
  { key: 'pending', statuses: ['pending'] },
  { key: 'confirmed', statuses: ['confirmed'] },
  { key: 'picked_up', statuses: ['picked_up', 'received'] },
  { key: 'processing', statuses: ['processing', 'washing', 'dry_cleaning', 'ironing'] },
  { key: 'quality_check', statuses: ['quality_check'] },
  { key: 'ready', statuses: ['ready'] },
  { key: 'out_for_delivery', statuses: ['out_for_delivery'] },
  { key: 'delivered', statuses: ['delivered'] },
];
/** Filter buckets shown to owners. */
export const STATUS_GROUPS: Record<string, OrderStatus[]> = {
  pending: ['pending'], confirmed: ['confirmed'],
  processing: ['picked_up', 'received', 'processing', 'washing', 'dry_cleaning', 'ironing', 'quality_check'],
  ready: ['ready'], out_for_delivery: ['out_for_delivery'], delivered: ['delivered'], cancelled: ['cancelled', 'rejected'],
};

/** The timeline adapts to the shop's workflow, the services ordered and the fulfilment choice. */
export function buildFlow(w: Workflow, stages: ServiceStage[], inbound: 'pickup' | 'dropoff', outbound: 'delivery' | 'collect'): OrderStatus[] {
  return ALL_STAGES.filter((s) => {
    if (s === 'picked_up') return inbound === 'pickup';
    if (s === 'out_for_delivery') return outbound === 'delivery';
    if (s === 'washing' || s === 'dry_cleaning' || s === 'ironing') return stages.includes(s) && w.stages.includes(s);
    // A dropped-off order needs at least one stage proving the shop has it.
    if (s === 'received' && inbound === 'dropoff') return true;
    return !OPTIONAL_STAGES.includes(s) || w.stages.includes(s);
  });
}

export function nextStatuses(o: { status: OrderStatus; flow: OrderStatus[] }, w: Pick<Workflow, 'allowSkip'>): OrderStatus[] {
  if (!isActive(o.status)) return [];
  if (o.status === 'pending') return ['confirmed'];
  const rest = o.flow.slice(o.flow.indexOf(o.status) + 1);
  return w.allowSkip ? rest : rest.slice(0, 1);
}
export const canTransition = (o: { status: OrderStatus; flow: OrderStatus[] }, to: OrderStatus, w: Pick<Workflow, 'allowSkip'>) => nextStatuses(o, w).includes(to);

/** Customers may cancel until the shop has their items. */
export const customerCanCancel = (s: OrderStatus) => s === 'pending' || s === 'confirmed';
/** Shops may cancel until the order leaves for delivery. */
export const shopCanCancel = (s: OrderStatus) => isActive(s) && s !== 'pending' && s !== 'out_for_delivery';

export const progress = (o: { status: OrderStatus; flow: OrderStatus[] }) =>
  isActive(o.status) || o.status === 'delivered' ? o.flow.indexOf(o.status) / (o.flow.length - 1) : 0;

export const taskOpen = (t: Task) => t.status === 'scheduled' || t.status === 'on_the_way';

const DAY = 86400000;
export const toISO = (d: Date | number) => {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
};
export const fromISO = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (d: Date | number, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
export const startOfDay = (d: Date | number) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
export const daysBetween = (a: number, b: number) => Math.round((startOfDay(b).getTime() - startOfDay(a).getTime()) / DAY);
const mins = (hhmm: string) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };

export type OpenState = 'open' | 'closed' | 'paused' | 'break';
export function openState(shop: Pick<Shop, 'closed' | 'paused' | 'hours' | 'holidays'>, now = new Date()): OpenState {
  if (shop.closed || shop.holidays.includes(toISO(now))) return 'closed';
  const d: DayHours = shop.hours[now.getDay()];
  const t = now.getHours() * 60 + now.getMinutes();
  // "00:00" as closing time means midnight at the end of the day.
  const to = mins(d.to) || 1440;
  if (!d.open || t < mins(d.from) || t >= to) return 'closed';
  if (d.breakFrom && d.breakTo && t >= mins(d.breakFrom) && t < mins(d.breakTo)) return 'break';
  return shop.paused ? 'paused' : 'open';
}
/** Orders can be scheduled outside opening hours, but never while paused or closed. */
export const acceptsOrders = (s: Pick<Shop, 'closed' | 'paused' | 'status'>) => s.status === 'published' && !s.closed && !s.paused;

/** Slots ("09:00-12:00") that fall inside working hours and have not started yet. */
export function availableSlots(shop: Pick<Shop, 'hours' | 'holidays' | 'slots'>, iso: string, now = new Date()): string[] {
  if (shop.holidays.includes(iso) || iso < toISO(now)) return [];
  const day = shop.hours[fromISO(iso).getDay()];
  if (!day.open) return [];
  const nowM = iso === toISO(now) ? now.getHours() * 60 + now.getMinutes() : -1;
  return shop.slots.filter((s) => {
    const [a, b] = s.split('-').map(mins);
    return a >= mins(day.from) && (b || 1440) <= (mins(day.to) || 1440) && a > nowM;
  });
}

export function distanceKm(a: { lat?: number; lng?: number }, b: { lat?: number; lng?: number }): number | null {
  if (a.lat === undefined || a.lng === undefined || b.lat === undefined || b.lng === undefined) return null;
  const r = Math.PI / 180;
  const h = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lng - a.lng) * r) / 2) ** 2;
  return Math.round(12742 * Math.asin(Math.sqrt(h)) * 10) / 10;
}
