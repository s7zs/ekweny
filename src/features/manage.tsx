import { useMemo, type ReactNode } from 'react';
import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';
import { store } from '@/data/store';
import { presetRange, type Preset, type Range } from '@/domain/analytics';
import { can, shopIdsFor } from '@/domain/authz';
import type { DB, Permission, Shop } from '@/domain/types';
import { digits, useI18n, type I18n, type Key } from '@/i18n';
import { goTop } from '@/lib/nav';
import { DateField, Empty, isoToMs, Panel, Row, Select, type IconName } from '@/ui';
import { toISO } from '@/domain/orders';
import { useDb, useMe } from './shared';

export interface NavItem { path: string; icon: IconName; label: Key; perm: Permission[] }
export const NAV: { group: Key; items: NavItem[] }[] = [
  { group: 'mnav.main', items: [
    { path: '/manage', icon: 'layout-dashboard', label: 'm.dashboard', perm: ['dashboard'] }, { path: '/manage/orders', icon: 'shopping-bag', label: 'm.orders', perm: ['orders.view'] },
    { path: '/manage/quotes', icon: 'message-circle', label: 'm.quotes', perm: ['orders.manage'] }, { path: '/manage/deliveries', icon: 'truck', label: 'm.deliveries', perm: ['deliveries', 'deliveries.assigned'] }] },
  { group: 'mnav.catalog', items: [
    { path: '/manage/products', icon: 'shirt', label: 'm.products', perm: ['catalog'] }, { path: '/manage/categories', icon: 'layers', label: 'm.categories', perm: ['catalog'] },
    { path: '/manage/services', icon: 'washing-machine', label: 'm.services', perm: ['catalog'] }, { path: '/manage/pricing', icon: 'tags', label: 'm.pricing', perm: ['catalog'] }, { path: '/manage/inventory', icon: 'boxes', label: 'm.inventory', perm: ['inventory'] }] },
  { group: 'mnav.people', items: [
    { path: '/manage/customers', icon: 'users', label: 'm.customers', perm: ['customers'] }, { path: '/manage/employees', icon: 'user-cog', label: 'm.employees', perm: ['employees'] },
    { path: '/manage/reviews', icon: 'star', label: 'm.reviews', perm: ['reviews'] }, { path: '/manage/coupons', icon: 'ticket-percent', label: 'm.coupons', perm: ['promotions'] }] },
  { group: 'mnav.money', items: [
    { path: '/manage/transactions', icon: 'credit-card', label: 'm.transactions', perm: ['payments'] }, { path: '/manage/invoices', icon: 'receipt', label: 'm.invoices', perm: ['payments'] },
    { path: '/manage/finance', icon: 'wallet', label: 'm.finance', perm: ['finance'] }, { path: '/manage/reports', icon: 'chart-line', label: 'm.reports', perm: ['reports'] }] },
  { group: 'mnav.shop', items: [
    { path: '/manage/shop-profile', icon: 'store', label: 'm.shop_profile', perm: ['settings'] }, { path: '/manage/settings', icon: 'settings', label: 'm.settings', perm: [] }] },
];
export const useMyShops = (): Shop[] => { const db = useDb(); const me = useMe(); return useMemo(() => { const ids = shopIdsFor(db, me); return db.shops.filter((s) => ids.includes(s.id)); }, [db, me]); };
/** Only shops this person may open; a stale or foreign id falls back to their first one. */
export function useShop(): Shop | undefined { const mine = useMyShops(); const id = useStore(store, (s) => s.shopId); return mine.find((s) => s.id === id) ?? mine.find((s) => s.status === 'published') ?? mine[0]; }
export function useCan() { const db = useDb(); const me = useMe(); const shop = useShop(); return (...p: Permission[]) => !!shop && p.some((x) => can(db, me, shop.id, x)); }
export function useNav() { const allow = useCan(); const shop = useShop(); return NAV.map((g) => ({ ...g, items: g.items.filter((x) => (!x.perm.length || allow(...x.perm)) && (x.path !== '/manage/inventory' || shop?.inventoryEnabled)) })).filter((g) => g.items.length); }

/** Management screen: resolves the shop, checks the permission, draws the page. */
export function Manage({ perm, title, sub, actions, backTo, children }: { perm: Permission[]; title: string; sub?: string; actions?: ReactNode; backTo?: string; children: (shop: Shop) => ReactNode }) {
  const { t } = useI18n(); const shop = useShop(); const allow = useCan(); const nav = useNav();
  if (!shop) return null;
  if (perm.length && !allow(...perm)) return <Panel load={false} title={backTo ? t('denied.title') : title}><Empty art="suit" title={t('denied.title')} body={t('denied.perm')} action={nav[0] ? t(nav[0].items[0].label) : undefined} onAction={() => goTop(nav[0].items[0].path)} /></Panel>;
  return <Panel key={shop.id} title={title} sub={sub} actions={actions} backTo={backTo}>{children(shop)}</Panel>;
}
/** Looks a record up inside the current shop only, so another shop's id finds nothing at all. */
export function useOwn<K extends 'products' | 'services' | 'employees' | 'coupons'>(table: K, id: string) {
  const db = useDb(); const shop = useShop();
  return (db[table] as { id: string; shopId: string }[]).find((x) => x.id === id && x.shopId === shop?.id) as DB[K][number] | undefined;
}
export function useNames(db: DB) { const { t } = useI18n(); return (id: string) => db.users.find((u) => u.id === id)?.name ?? t('someone'); }

// --- one date range for dashboard, finance and reports --------------------
const rangeStore = createStore<{ preset: Preset; from: string; to: string }>()(() => ({ preset: '30d', from: '', to: '' }));
export function useRange(): Range & { preset: Preset } {
  const r = useStore(rangeStore);
  return useMemo(() => ({ preset: r.preset, ...(r.preset === 'custom' && r.from && r.to ? { from: isoToMs(r.from), to: isoToMs(r.to, true) + 1 } : presetRange(r.preset === 'custom' ? '30d' : r.preset)) }), [r]);
}
const PRESETS: Preset[] = ['today', '7d', '30d', '90d', 'month', 'year', 'all', 'custom'];
export function RangePicker() {
  const { t } = useI18n(); const r = useStore(rangeStore); const today = toISO(new Date());
  return <Row wrap><Row style={{ minWidth: 170 }}><Row style={{ flex: 1, alignItems: 'stretch' }} center={false}><Sel t={t} preset={r.preset} onChange={(preset) => rangeStore.setState({ preset, ...(preset === 'custom' && !r.from ? { from: toISO(presetRange('30d').from), to: today } : {}) })} /></Row></Row>{r.preset === 'custom' && <><Row style={{ minWidth: 150 }}><DateField value={r.from} onChange={(from) => rangeStore.setState({ from, to: r.to < from ? from : r.to })} placeholder={t('filter.from')} /></Row><Row style={{ minWidth: 150 }}><DateField value={r.to} from={r.from} onChange={(to) => rangeStore.setState({ to })} placeholder={t('filter.to')} /></Row></>}</Row>;
}
const Sel = ({ t, preset, onChange }: { t: (k: Key) => string; preset: Preset; onChange: (p: Preset) => void }) => <Select compact icon="calendar" label={t('range.label')} value={preset} onChange={onChange} options={PRESETS.map((p) => ({ key: p, label: t(`range.${p}`) }))} />;
export const bucketLabel = (i: I18n, b: { from: number; unit: string }) => (b.unit === 'year' ? digits(new Date(b.from).getFullYear(), i.lang) : b.unit === 'month' ? i.date(b.from, 'month') : i.date(b.from));
