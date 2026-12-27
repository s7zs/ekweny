import { produce } from 'immer';
import { createStore } from 'zustand/vanilla';
import type { DB, Lang } from '@/domain/types';
import { seed } from './seed';

export type OtpPurpose = 'signup' | 'reset' | 'contact';
export interface PendingOtp { purpose: OtpPurpose; userId: string; target: string; code: string; expiresAt: number; verified?: boolean; change?: { email?: string; phone?: string } }
export interface State {
  db: DB;
  session: { userId: string; id: string; remember: boolean } | null;
  otp: PendingOtp | null;
  lang: Lang;
  /** Shop currently open in the dashboard. */
  shopId: string | null;
  sidebarCollapsed: boolean;
  /** Demo switches that let every error state be reached on purpose. */
  sim: { offline: boolean; maintenance: boolean };
  sessionExpired: boolean;
  hydrated: boolean;
}
export const store = createStore<State>()(() => ({
  db: seed(), session: null, otp: null, lang: 'en', shopId: null, sidebarCollapsed: false, sim: { offline: false, maintenance: false }, sessionExpired: false, hydrated: false,
}));
export const getState = store.getState;
export const patch = (p: Partial<State>) => store.setState(p);
export const mutate = (fn: (db: DB) => void) => store.setState((s) => ({ db: produce(s.db, fn) }));
