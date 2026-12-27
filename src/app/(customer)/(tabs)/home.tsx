import { LinearGradient } from 'expo-linear-gradient';
import { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BROWSE } from '@/data/templates';
import { isActive, progress } from '@/domain/orders';
import { Brand, addressLabel, areaName, useCart, useDb, useShops, useUser } from '@/features/shared';
import { ShopCard, ShopGrid, statusLine, useReorder } from '@/features/shop-card';
import { useI18n } from '@/i18n';
import { go, goTop } from '@/lib/nav';
import { Bar, Button, C, Card, Col, Garment, GRAD, Grow, Icon, IconButton, ItemArt, LinkText, Loaded, Page, Row, Search, Section, svcIcon, T, Tap, useBp } from '@/ui';
import { useNow } from '@/lib/clock';

export default function Home() {
  const i = useI18n(); const { t, loc } = i; const me = useUser(); const db = useDb(); const shops = useShops(); const cart = useCart(); const { mobile, width } = useBp(); const inset = useSafeAreaInsets(); const now = useNow(); const [q, setQ] = useState(''); const again = useReorder();
  const addr = db.addresses.find((a) => a.userId === me.id && a.isDefault); const unread = db.notifications.filter((n) => n.userId === me.id && !n.read).length;
  const mine = useMemo(() => db.orders.filter((o) => o.customerId === me.id).sort((a, b) => b.createdAt - a.createdAt), [db.orders, me.id]);
  const active = mine.find((o) => isActive(o.status)); const past = mine.filter((o) => o.status === 'delivered').slice(0, 4);
  const coupon = db.coupons.find((c) => c.active && c.startAt <= now && c.endAt > now && c.type === 'percent' && !c.productIds.length && !c.serviceIds.length && shops.some((s) => s.shop.id === c.shopId)); const cs = shops.find((s) => s.shop.id === coupon?.shopId);
  const featured = [...shops].sort((a, b) => b.avg * Math.log(b.count + 2) - a.avg * Math.log(a.count + 2)).slice(0, 4);
  const near = [...shops].sort((a, b) => (a.km ?? 99) - (b.km ?? 99)).slice(0, 3);
  const used = new Set(mine.map((o) => o.shopId)); const rec = shops.filter((s) => !used.has(s.shop.id)).slice(0, 3);
  const hour = new Date().getHours(); const hello = t(hour < 12 ? 'home.morning' : hour < 17 ? 'home.afternoon' : 'home.evening', { name: me.name.split(' ')[0] });
  const search = () => go(`/shops?q=${encodeURIComponent(q.trim())}`);
  return (
    <Page head={<View style={{ backgroundColor: C.card, paddingTop: mobile ? inset.top + 10 : 22, paddingBottom: 16, borderBottomWidth: 1, borderColor: C.border }}><Col gap={14} style={{ width: '100%', maxWidth: 1080, alignSelf: 'center', paddingHorizontal: mobile ? 16 : 24 }}>
      {mobile && <Row between><Brand size={32} /><Row gap={0}><IconButton icon="shopping-bag" label={t('cart.title')} badge={cart?.lines.length} onPress={() => go('/cart')} /><IconButton icon="bell" label={t('notif.title')} badge={unread} onPress={() => go('/notifications')} /></Row></Row>}
      <Row between wrap><T v="h2">{hello}</T><Tap label={t('addr.change')} onPress={() => go('/addresses')} style={{ flexDirection: 'row', gap: 6, alignItems: 'center', paddingVertical: 4 }}><Icon name="map-pin" size={16} color={C.primary} /><T v="s" w={500}>{addr ? `${addressLabel(i, addr)} · ${areaName(i, addr.area)}` : t('addr.add')}</T><Icon name="chevron-down" size={15} color={C.sub} /></Tap></Row>
      <Search value={q} onChange={setQ} placeholder={t('home.search')} onSubmit={search} />{!!q.trim() && <Button small title={t('home.search_for', { q: q.trim() })} icon="search" onPress={search} />}
    </Col></View>}>
      <Loaded><Col gap={24}>
        <LinearGradient colors={GRAD} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 20, overflow: 'hidden', padding: mobile ? 20 : 30 }}>
          <View style={{ position: 'absolute', end: mobile ? -14 : 40, bottom: mobile ? -10 : 0, opacity: mobile ? 0.35 : 0.95 }}><Garment art="basket" size={mobile ? 150 : 180} /></View>
          <Col gap={8} style={{ maxWidth: 440 }}><T v="h2" w={700} color={C.white}>{coupon ? t('home.promo', { p: coupon.value, shop: cs?.shop.name }) : t('welcome.title')}</T><T v="s" color={C.white}>{coupon ? `${loc(coupon.description)} · ${t('coupon.use_code', { code: coupon.code })}` : t('home.banner')}</T><Row gap={8} wrap style={{ marginTop: 6 }}><Button kind="secondary" icon="calendar" title={t('home.book')} onPress={() => goTop('/shops')} /></Row></Col>
        </LinearGradient>
        {active && <Section title={t('home.active')} action={<LinkText text={t('see_all')} onPress={() => goTop('/orders')} />}><Card label={active.number} onPress={() => go(`/track/${active.id}`)}><Col gap={12}><Row gap={12}><ItemArt art={active.items[0].art} /><Grow><T w={600}>{loc(active.shopName)}</T><T v="c">{active.number}</T><T v="s" w={600} color={C.to}>{statusLine(i, active.status, active.outbound)}</T></Grow></Row><Bar value={progress(active)} /><Row between><T v="c">{t('order.eta', { d: i.date(active.eta, 'long') })}</T><T v="s" w={600} color={C.to}>{t('order.track')}</T></Row></Col></Card></Section>}
        <Section title={t('home.services')} action={<LinkText text={t('see_all')} onPress={() => go('/categories')} />}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingVertical: 2 }}>{BROWSE.filter((b) => ['washing', 'ironing', 'dry_cleaning', 'carpet', 'curtain', 'blanket', 'shoes'].includes(b.key)).map((b) => <Tap key={b.key} label={loc(b.name)} onPress={() => go(`/category/${b.key}`)} style={(s) => ({ width: 108, minHeight: 112, padding: 12, gap: 10, borderRadius: 16, backgroundColor: C.card, borderWidth: 1, borderColor: s.hovered ? C.mid : C.border, alignItems: 'center' })}><View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center' }}><Icon name={svcIcon(b.icon)} color={C.to} size={22} /></View><T v="c" w={600} color={C.text} center>{loc(b.name)}</T></Tap>)}</ScrollView>
        </Section>
        <Section title={t('home.featured')} action={<LinkText text={t('see_all')} onPress={() => goTop('/shops')} />}><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 14, paddingBottom: 6 }}>{featured.map((v) => <ShopCard key={v.shop.id} v={v} width={Math.min(300, width * 0.78)} />)}</ScrollView></Section>
        {past.length > 0 && <Section title={t('home.recent')}><Row wrap gap={12} center={false}>{past.map((o) => <Card key={o.id} pad={12} style={{ flexGrow: 1, flexShrink: 1, flexBasis: 250 }}><Row gap={12}><ItemArt art={o.items[0].art} size={48} /><Grow><T v="s" w={600} numberOfLines={1}>{i.list(o.items.map((x) => loc(x.productName)))}</T><T v="c" numberOfLines={1}>{i.list([...new Set(o.items.map((x) => loc(x.serviceName)))])}</T><T v="c">{loc(o.shopName)}</T></Grow><IconButton icon="rotate-ccw" bg={C.soft} color={C.to} label={t('order.reorder')} onPress={() => again(o)} /></Row></Card>)}</Row></Section>}
        <Section title={t('home.nearby')}><ShopGrid list={near} /></Section>
        {rec.length > 0 && <Section title={t('home.recommended')}><ShopGrid list={rec} /></Section>}
      </Col></Loaded>
    </Page>
  );
}
