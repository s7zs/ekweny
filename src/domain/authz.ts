import type { DB, ID, JobRole, Permission, User } from './types';

export const ALL_PERMISSIONS: Permission[] = [
  'dashboard', 'orders.view', 'orders.process', 'orders.manage', 'catalog', 'customers', 'employees',
  'deliveries', 'deliveries.assigned', 'payments', 'finance', 'promotions', 'inventory', 'reviews', 'reports', 'settings',
];
export const ROLE_PRESETS: Record<JobRole, Permission[]> = {
  admin: ALL_PERMISSIONS,
  order_manager: ['dashboard', 'orders.view', 'orders.process', 'orders.manage', 'customers', 'deliveries', 'reviews'],
  laundry: ['orders.view', 'orders.process', 'inventory'],
  delivery: ['deliveries.assigned'],
  cashier: ['orders.view', 'payments'],
};
export const JOB_ROLES = Object.keys(ROLE_PRESETS) as JobRole[];

/** Shops this user may open at all. */
export function shopIdsFor(db: DB, user: User | undefined): ID[] {
  if (!user) return [];
  if (user.role === 'owner') return db.shops.filter((s) => s.ownerId === user.id).map((s) => s.id);
  if (user.role === 'employee') return db.employees.filter((e) => e.userId === user.id && e.status === 'active').map((e) => e.shopId);
  return [];
}
/** The single authorization question every shop-side read and write goes through. */
export function can(db: DB, user: User | undefined, shopId: ID, perm: Permission): boolean {
  if (!user) return false;
  if (user.role === 'owner') return db.shops.some((s) => s.id === shopId && s.ownerId === user.id);
  if (user.role === 'employee') {
    const e = db.employees.find((x) => x.userId === user.id && x.shopId === shopId && x.status === 'active');
    return !!e && (e.permissions.includes(perm) || (perm === 'deliveries.assigned' && e.permissions.includes('deliveries')));
  }
  return false;
}
