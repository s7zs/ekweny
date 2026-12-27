import { getState } from '@/data/store';
import type { DB, User } from '@/domain/types';

/** Where each role lands after signing in. */
export function homeFor(u: User | undefined, db: DB = getState().db): string {
  if (!u) return '/welcome';
  if (u.role === 'customer') return '/home';
  if (u.role === 'owner') {
    const mine = db.shops.filter((s) => s.ownerId === u.id);
    if (!mine.some((s) => s.status === 'published')) return mine[0] ? `/setup?shop=${mine[0].id}` : '/manage';
  }
  return '/manage';
}
