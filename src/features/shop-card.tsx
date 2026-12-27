import { View , Image } from 'react-native';
import { customer } from '@/api';
import { useI18n } from '@/i18n';
import { isActive, progress } from '@/domain/orders';
import type { Order , Shop } from '@/domain/types';
import { go } from '@/lib/nav';
import { ask, Badge, Bar, Button, C, Card, Col, Cover, Garment, Grow, Icon, IconButton, Row, T, useRun, ItemArt } from '@/ui';
import { areaName, priceText, statusText, StatusBadge, useMe, type ShopView } from './shared';

export function ShopLogo({ shop, size = 52 }: { shop: Shop; size?: number }) {
  const art = ['washer', 'shirt', 'carpet', 'suit', 'trousers'][shop.coverArt % 5];
  return <View style={{ width: size, height: size, borderRadius: size * 0.28, backgroundColor: C.card, borderWidth: 2, borderColor: C.card, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>{shop.logo ? <Image source={{ uri: shop.logo }} style={{ width: size, height: size }} /> : <View style={{ width: '100%', height: '100%', backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center' }}><Garment art={art} size={size * 0.7} /></View>}</View>;
}
export const OpenBadge = ({ state }: { state: ShopView['state'] }) => { const { t } = useI18n(); return <Badge text={t(`open.${state}`)} tone={state === 'open' ? 'ok' : 'gray'} />; };
export function FavButton({ id, bg }: { id: string; bg?: string }) {
  const { t } = useI18n(); const me = useMe(); const run = useRun(); const on = !!me?.favorites.includes(id);
  return <IconButton size={38} bg={bg} label={t(on ? 'fav.remove' : 'fav.add')} onPress={() => run(() => customer.toggleFavorite(id), { ok: on ? 'fav.removed' : 'fav.added' })}><Icon name="heart" size={19} color={on ? C.primary : C.sub} fill={on ? C.primary : 'none'} /></IconButton>;
}
export function Rating({ avg, count }: { avg: number; count: number }) {
  const i = useI18n();
  return count ? <Row gap={4}><Icon name="star" size={14} color={C.primary} fill={C.primary} /><T v="s" w={600} style={{ fontSize: 13 }}>{i.num(avg, 1)}</T><T v="c">{`(${i.num(count)})`}</T></Row> : <T v="c">{i.t('rating.none')}</T>;
}
export function ShopCard({ v, width }: { v: ShopView; width?: number }) {
  const i = useI18n(); const { t, loc } = i; const s = v.shop;
  return (
    <View style={width ? { width } : { flexGrow: 1, flexShrink: 1, flexBasis: 300, maxWidth: 520 }}><Card pad={0} label={loc(s.name)} onPress={() => go(`/shop/${s.id}`)} style={{ overflow: 'hidden', flex: 1 }}>
      <Cover art={s.coverArt} image={s.cover} h={104} />
      <View style={{ padding: 14, gap: 7 }}>
        <View style={{ marginTop: -40 }}><ShopLogo shop={s} /></View>
        <Row between><T w={700} numberOfLines={1} style={{ flex: 1 }}>{loc(s.name)}</T><OpenBadge state={v.state} /></Row>
        <Row gap={12} wrap><Rating avg={v.avg} count={v.count} /><Row gap={4}><Icon name="map-pin" size={13} color={C.sub} /><T v="c">{v.km !== null ? `${areaName(i, s.area)} · ${t('km', { n: v.km })}` : areaName(i, s.area)}</T></Row></Row>
        <T v="c" numberOfLines={1}>{i.list(v.serviceNames.slice(0, 4))}</T>
        <Row between gap={8}><Row gap={4}><Icon name="clock" size={13} color={C.sub} /><T v="c">{i.duration(s.processingHours)}</T></Row>{v.from && <T v="s" w={600} color={C.to} style={{ fontSize: 13 }}>{t('from_price', { p: priceText(i, v.from) })}</T>}</Row>
      </View>
    </Card><View style={{ position: 'absolute', top: 10, end: 10 }}><FavButton id={s.id} bg={C.card} /></View></View>
  );
}
export const ShopGrid = ({ list }: { list: ShopView[] }) => <Row wrap gap={14} center={false}>{list.map((v) => <ShopCard key={v.shop.id} v={v} />)}</Row>;

/** Reorder at today's prices, asking before replacing a cart that has items. */
export function useReorder() {
  const run = useRun(); const { t } = useI18n();
  return async (o: Order) => {
    const go2 = async (replace: boolean) => { const r = await run(() => customer.reorder(o.id, replace), { onError: (c) => { if (c === 'cart_other_shop' || c === 'cart_not_empty') return true; } }); if (r.ok) await go('/cart'); return r; };
    const r = await go2(false);
    if (!r.ok && (r.code === 'cart_other_shop' || r.code === 'cart_not_empty') && (await ask({ title: t('cart.replace_title'), body: t('cart.replace_body'), ok: t('cart.replace_ok') })).ok) await go2(true);
  };
}
export function OrderCard({ o }: { o: Order }) {
  const i = useI18n(); const { t, loc } = i; const again = useReorder(); const live = isActive(o.status);
  return (
    <Card label={`${o.number} ${loc(o.shopName)}`}>
      <Col gap={10}>
        <Row gap={12}><ItemArt art={o.items[0]?.art} image={o.items[0]?.image} size={50} /><Grow><T w={600} numberOfLines={1}>{loc(o.shopName)}</T><T v="c">{`${o.number} · ${i.date(o.createdAt)} · ${i.count(o.items.length, 'item')}`}</T></Grow><Col gap={4} style={{ alignItems: 'flex-end' }}><T w={700}>{i.money(o.totals.total)}</T></Col></Row>
        <Row between><StatusBadge s={o.status} collect={o.outbound === 'collect'} />{live && <T v="c">{t('order.eta', { d: i.date(o.eta) })}</T>}</Row>
        {live && <Bar value={progress(o)} />}
        <Row gap={8} wrap><Button small kind="secondary" title={t('view_details')} onPress={() => go(`/order/${o.id}`)} />{live ? <Button small kind="soft" icon="truck" title={t('order.track')} onPress={() => go(`/track/${o.id}`)} /> : <Button small kind="soft" icon="rotate-ccw" title={t('order.reorder')} onPress={() => again(o)} />}</Row>
      </Col>
    </Card>
  );
}
export const statusLine = statusText;
