/**
 * Mock server boundary.
 *
 * Screens never write to the store; they call these async functions. Each one
 * authenticates, authorizes against `shopId`, validates, then mutates. To go
 * live, keep the signatures and replace the bodies with HTTP calls.
 */
import { produce } from 'immer';
import { getState, store } from '@/data/store';
import { can } from '@/domain/authz';
import type { DB, NotifCategory, NotifParams, Permission, Shop, User } from '@/domain/types';
import { uid } from '@/lib/ids';

export class ApiError extends Error {
  constructor(public code: string, public params: Record<string, string | number> = {}) { super(code); }
}
export const fail = (code: string, params?: Record<string, string | number>): never => { throw new ApiError(code, params); };

export const config = { latency: 260 };
const wait = () => new Promise((r) => setTimeout(r, config.latency));

export interface Ctx { db: DB; user: User; now: number }

/** All-or-nothing: if `fn` throws, nothing is written. */
export async function call<T>(fn: (c: Ctx) => T): Promise<T> {
  await wait();
  const s = getState();
  if (s.sim.offline) fail('network');
  if (!s.session) return fail('unauthenticated');
  let out!: T;
  const db = produce(s.db, (d) => {
    const user = d.users.find((u) => u.id === s.session!.userId);
    if (!user) return void fail('unauthenticated');
    out = clone(fn({ db: d as DB, user: user as User, now: Date.now() }));
  });
  store.setState({ db });
  return out;
}
/** Detach results from the immer draft. */
const clone = <T,>(v: T): T => (v && typeof v === 'object' ? JSON.parse(JSON.stringify(v)) : v);
export const guest = async () => { await wait(); if (getState().sim.offline) fail('network'); };

export function shopOf(c: Ctx, shopId: string, ...perms: Permission[]): Shop {
  const shop = c.db.shops.find((s) => s.id === shopId);
  // Same error for "missing" and "not yours" so ids cannot be probed.
  if (!shop || !perms.some((p) => can(c.db, c.user, shopId, p))) return fail('forbidden');
  return shop;
}
/** Loads a row and proves it belongs to a shop the caller may act on. */
export function owned<K extends keyof DB>(c: Ctx, table: K, id: string, ...perms: Permission[]): DB[K][number] & { shopId: string } {
  const row = (c.db[table] as { id?: string; shopId?: string }[]).find((x) => x.id === id);
  if (!row?.shopId) return fail('forbidden');
  shopOf(c, row.shopId, ...perms);
  return row as DB[K][number] & { shopId: string };
}

export function notify(db: DB, userId: string, category: NotifCategory, key: string, params: NotifParams, link?: string, shopId?: string) {
  const u = db.users.find((x) => x.id === userId);
  if (!u || u.notifOff.includes(category)) return;
  db.notifications.push({ id: uid('n'), userId, shopId, category, key, params, at: Date.now(), read: false, link });
}
export function notifyShop(db: DB, shopId: string, category: NotifCategory, key: string, params: NotifParams, link: string, perm: Permission) {
  const shop = db.shops.find((s) => s.id === shopId);
  if (!shop || shop.notifOff.includes(category)) return;
  notify(db, shop.ownerId, category, key, params, link, shopId);
  for (const e of db.employees) if (e.shopId === shopId && e.status === 'active' && e.permissions.includes(perm)) notify(db, e.userId, category, key, params, link, shopId);
}
export const put = <T extends { id: string }>(rows: T[], row: T) => { const i = rows.findIndex((r) => r.id === row.id); if (i < 0) rows.push(row); else rows[i] = row; };
export const drop = <T extends { id: string }>(rows: T[], id: string) => { const i = rows.findIndex((r) => r.id === id); if (i >= 0) rows.splice(i, 1); };
export const need = (v: unknown, code = 'required') => { if (v === undefined || v === null || v === '' || (typeof v === 'string' && !v.trim())) fail(code); };
export const amount = (n: number, code = 'bad_amount') => { if (!Number.isFinite(n) || n < 0) fail(code); };
