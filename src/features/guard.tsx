import { Redirect, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { useEffect } from 'react';
import { useStore } from 'zustand';
import { auth } from '@/api';
import { patch, store } from '@/data/store';
import type { Role } from '@/domain/types';
import { useI18n } from '@/i18n';
import { reset } from '@/lib/nav';
import { Empty, Page } from '@/ui';
import { homeFor } from './session';
import { useMe } from './shared';

/** Route guard. The API layer repeats every check, so this is convenience, not the lock. */
export function Guard({ roles, children }: { roles: Role[]; children: ReactNode }) {
  const me = useMe(); const session = useStore(store, (s) => s.session); const { t } = useI18n();
  const live = useStore(store, (s) => !s.session || s.db.sessions.some((x) => x.id === s.session!.id));
  useEffect(() => { if (!live) { auth.signOut(); patch({ sessionExpired: true }); } }, [live]);
  if (!session || !me || !live) return <Redirect href={'/sign-in' as Href} />;
  if (!roles.includes(me.role)) return <Page><Empty art="suit" title={t('denied.title')} body={t(me.role === 'customer' ? 'denied.customer' : 'denied.shop')} action={t('back_home')} onAction={() => reset(homeFor(me))} /></Page>;
  return <>{children}</>;
}
