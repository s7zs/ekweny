import { useLocalSearchParams } from 'expo-router';
import { BROWSE } from '@/data/templates';
import { priceText, useDb, useShops } from '@/features/shared';
import { OpenBadge, Rating, ShopLogo } from '@/features/shop-card';
import { useI18n } from '@/i18n';
import { go, goTop } from '@/lib/nav';
import { Button, C, Card, Col, Empty, Grow, ItemArt, Page, Row, T, Tap } from '@/ui';
import { matchKind } from '../categories';
/** Shops offering one type of service, each with its own prices for it. */
export default function CategoryShops() {
  const { key } = useLocalSearchParams<{ key: string }>(); const i = useI18n(); const { t, loc } = i; const db = useDb(); const shops = useShops(); const b = BROWSE.find((x) => x.key === key);
  const rows = shops.map((v) => ({ v, items: db.products.filter((p) => p.shopId === v.shop.id && p.active && !p.archived && (key !== 'mats' || p.art === 'mat')).flatMap((p) => { const r = db.prices.find((x) => x.productId === p.id && x.enabled && db.services.some((s) => s.id === x.serviceId && s.active && (key === 'mats' || matchKind(key, s.kind)))); return r ? [{ p, r }] : []; }) })).filter((x) => x.items.length);
  return <Page load title={b ? loc(b.name) : t('home.services')} sub={b && loc(b.description)} backTo="/categories">{rows.length ? rows.map(({ v, items }) => <Card key={v.shop.id}><Col gap={14}><Row gap={12}><ShopLogo shop={v.shop} /><Grow><T w={700}>{loc(v.shop.name)}</T><Rating avg={v.avg} count={v.count} /></Grow><OpenBadge state={v.state} /></Row><Row wrap gap={10}>{items.slice(0, 6).map(({ p, r }) => <Tap key={p.id} label={loc(p.name)} onPress={() => go(`/product/${p.id}?service=${r.serviceId}`)} style={(s) => ({ flexDirection: 'row', gap: 10, alignItems: 'center', padding: 8, borderRadius: 12, borderWidth: 1, borderColor: s.hovered ? C.mid : C.border, flexGrow: 1, flexShrink: 1, flexBasis: 200 })}><ItemArt art={p.art} image={p.image} size={44} /><Grow><T v="s" w={600}>{loc(p.name)}</T><T v="c" color={C.to} w={600}>{priceText(i, r)}</T></Grow></Tap>)}</Row><Button small kind="secondary" title={t('view_shop')} onPress={() => go(`/shop/${v.shop.id}?tab=products`)} /></Col></Card>) : <Empty title={t('cat.no_shops')} body={t('cat.no_shops_sub')} action={t('shops.browse')} onAction={() => goTop('/shops')} />}</Page>;
}
