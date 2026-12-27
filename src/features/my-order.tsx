import { useLocalSearchParams } from 'expo-router';
import type { ReactNode } from 'react';
import type { Order, Shop } from '@/domain/types';
import { useI18n } from '@/i18n';
import { goTop } from '@/lib/nav';
import { Empty, Page } from '@/ui';
import { useDb, useUser } from './shared';
/** Resolves :id only among the signed-in customer's own orders. */
export function MyOrder({ children }: { children: (o: Order, shop: Shop | undefined) => ReactNode }) {
  const { id } = useLocalSearchParams<{ id: string }>(); const db = useDb(); const me = useUser(); const { t } = useI18n(); const o = db.orders.find((x) => x.id === id && x.customerId === me.id);
  return o ? <>{children(o, db.shops.find((s) => s.id === o.shopId))}</> : <Page title="" backTo="/orders"><Empty title={t('order.not_found')} body={t('order.not_found_sub')} action={t('orders.title')} onAction={() => goTop('/orders')} /></Page>;
}
