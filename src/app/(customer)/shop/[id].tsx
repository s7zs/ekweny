import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { acceptsOrders } from '@/domain/orders';
import { useCart, useDb } from '@/features/shared';
import { ShopView, type ShopTab } from '@/features/shop-view';
import { useI18n } from '@/i18n';
import { go, goTop } from '@/lib/nav';
import { useParam } from '@/lib/params';
import { Button, Empty, IconButton, Page } from '@/ui';
export default function ShopScreen() {
  const p = useLocalSearchParams<{ id: string; tab?: ShopTab }>(); const { t, loc, count } = useI18n(); const db = useDb(); const cart = useCart(); const [tab, setTab] = useState<ShopTab>(p.tab ?? 'overview');
  useParam(p.tab, setTab);
  const shop = db.shops.find((s) => s.id === p.id && s.status === 'published');
  if (!shop) return <Page title="" backTo="/shops"><Empty title={t('shops.none')} action={t('shops.browse')} onAction={() => goTop('/shops')} /></Page>;
  const mine = cart?.shopId === shop.id && cart.lines.length > 0;
  return <Page load title={loc(shop.name)} backTo="/shops" actions={<IconButton icon="shopping-bag" label={t('cart.title')} badge={cart?.lines.length} onPress={() => go('/cart')} />} footer={mine ? <Button full icon="shopping-bag" title={`${t('cart.view')} · ${count(cart.lines.length, 'item')}`} onPress={() => go('/cart')} /> : tab !== 'products' ? <Button full disabled={!acceptsOrders(shop)} title={t(acceptsOrders(shop) ? 'shop.start' : 'open.paused')} onPress={() => setTab('products')} /> : undefined}><ShopView shop={shop} tab={tab} setTab={setTab} /></Page>;
}
