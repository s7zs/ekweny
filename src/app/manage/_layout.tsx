import { Slot, usePathname } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from 'zustand';
import { shopApi } from '@/api';
import { patch, store } from '@/data/store';
import { useSignOut } from '@/features/account';
import { Guard } from '@/features/guard';
import { useCan, useMyShops, useNav, useShop } from '@/features/manage';
import { Brand, useDb, useMe } from '@/features/shared';
import { OpenBadge, ShopLogo } from '@/features/shop-card';
import { useI18n } from '@/i18n';
import { openState } from '@/domain/orders';
import { go, goTop } from '@/lib/nav';
import { Avatar, Button, C, Dir, DirView, Empty, Icon, IconButton, Notice, Radio, Row, Search, Sheet, Switch, T, Tap, useBp, useRun, Col, Page, LinkText } from '@/ui';

function Side({ slim, onPick }: { slim?: boolean; onPick?: () => void }) {
  const { t } = useI18n(); const nav = useNav(); const path = usePathname(); const db = useDb(); const shop = useShop(); const inset = useSafeAreaInsets();
  const badge: Record<string, number> = { '/manage/orders': db.orders.filter((o) => o.shopId === shop?.id && o.status === 'pending').length, '/manage/quotes': db.quotes.filter((q) => q.shopId === shop?.id && q.status === 'requested').length };
  return <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: slim ? 10 : 14, paddingTop: 16 + inset.top, gap: 16 }}><Row style={{ justifyContent: slim ? 'center' : 'flex-start', paddingHorizontal: slim ? 0 : 6 }}><Brand size={34} name={!slim} /></Row>
    {nav.map((g) => <Col key={g.group} gap={2}>{!slim && <T v="c" w={600} style={{ paddingHorizontal: 10, marginBottom: 4 }}>{t(g.group)}</T>}{g.items.map((x) => { const on = x.path === '/manage' ? path === '/manage' : path.startsWith(x.path); return <Tap key={x.path} role="link" label={t(x.label)} selected={on} onPress={() => { onPick?.(); return goTop(x.path); }} style={(s) => ({ flexDirection: 'row', alignItems: 'center', justifyContent: slim ? 'center' : 'flex-start', gap: 11, minHeight: 42, paddingHorizontal: slim ? 0 : 10, borderRadius: 12, backgroundColor: on ? C.soft : s.hovered ? C.softer : 'transparent' })}><Icon name={x.icon} size={19} color={on ? C.primary : C.sub} />{!slim && <T v="s" w={on ? 600 : 500} color={on ? C.to : C.text} style={{ flex: 1 }}>{t(x.label)}</T>}{!slim && !!badge[x.path] && <Count n={badge[x.path]} />}</Tap>; })}</Col>)}</ScrollView>;
}
const Count = ({ n }: { n: number }) => { const { num } = useI18n(); return <View style={{ minWidth: 22, height: 20, borderRadius: 10, paddingHorizontal: 6, backgroundColor: C.to, alignItems: 'center', justifyContent: 'center' }}><T v="c" w={700} color={C.white} style={{ fontSize: 11 }}>{num(n)}</T></View>; };

function Shell() {
  const i = useI18n(); const { t, loc } = i; const { desktop, mobile } = useBp(); const slim = useStore(store, (s) => s.sidebarCollapsed); const offline = useStore(store, (s) => s.sim.offline); const [drawer, setDrawer] = useState(false); const [shops, setShops] = useState(false); const [menu, setMenu] = useState(false); const [find, setFind] = useState(false); const [q, setQ] = useState('');
  const mine = useMyShops(); const shop = useShop(); const me = useMe()!; const db = useDb(); const run = useRun(); const allow = useCan(); const out = useSignOut(); const inset = useSafeAreaInsets();
  if (!shop) return <Page title={t('brand')} actions={<Button small kind="ghost" icon="log-out" title={t('logout.ok')} onPress={out} />}>{me.role === 'owner' ? <Empty title={t('noshop.title')} body={t('noshop.body')} action={t('noshop.create')} onAction={async () => { const r = await run(() => shopApi.createShop()); if (r.ok) await go(`/setup?shop=${r.value}`); }} /> : <Empty art="suit" title={t('noaccess.title')} body={t('noaccess.body')} />}</Page>;
  const unread = db.notifications.filter((n) => n.userId === me.id && !n.read && (!n.shopId || n.shopId === shop.id)).length; const w = q.trim().toLowerCase();
  const hits = w.length < 2 ? [] : [
    ...(allow('orders.view') ? db.orders.filter((o) => o.shopId === shop.id && `${o.number} ${o.customerName} ${o.customerPhone}`.toLowerCase().includes(w)).slice(0, 6).map((o) => ({ id: o.id, icon: 'shopping-bag' as const, title: `${o.number} · ${o.customerName}`, sub: i.date(o.createdAt), to: `/manage/orders/${o.id}` })) : []),
    ...(allow('catalog') ? db.products.filter((p) => p.shopId === shop.id && !p.archived && `${p.name.en} ${p.name.ar}`.toLowerCase().includes(w)).slice(0, 5).map((p) => ({ id: p.id, icon: 'shirt' as const, title: loc(p.name), sub: t('m.products'), to: `/manage/products/${p.id}` })) : []),
    ...(allow('customers') ? [...new Map(db.orders.filter((o) => o.shopId === shop.id && `${o.customerName} ${o.customerPhone}`.toLowerCase().includes(w)).map((o) => [o.customerId, o])).values()].slice(0, 5).map((o) => ({ id: o.customerId, icon: 'users' as const, title: o.customerName, sub: i.phone(o.customerPhone), to: `/manage/customers/${o.customerId}` })) : [])];
  return (
    <Row gap={0} center={false} style={{ flex: 1, backgroundColor: C.bg }}>
      {desktop && <View style={{ width: slim ? 68 : 236, backgroundColor: C.card, borderEndWidth: 1, borderColor: C.border }}><Side slim={slim} /><Tap label={t(slim ? 'a11y.expand' : 'a11y.collapse')} onPress={() => patch({ sidebarCollapsed: !slim })} style={{ flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: slim ? 'center' : 'flex-start', padding: 16, borderTopWidth: 1, borderColor: C.border }}><Dir to={slim ? 'forward' : 'back'} size={18} color={C.sub} />{!slim && <T v="s" color={C.sub}>{t('a11y.collapse')}</T>}</Tap></View>}
      <View style={{ flex: 1, minWidth: 0 }}>
        <Row gap={8} between style={{ backgroundColor: C.card, borderBottomWidth: 1, borderColor: C.border, minHeight: 64 + (desktop ? 0 : inset.top), paddingTop: desktop ? 0 : inset.top, paddingHorizontal: mobile ? 8 : 20 }}>
          <Row gap={4} style={{ flexShrink: 1 }}>{!desktop && <IconButton icon="menu" label={t('a11y.menu')} onPress={() => setDrawer(true)} />}
            <Tap label={`${t('topbar.shop')}: ${loc(shop.name)}`} onPress={() => setShops(true)} style={(s) => ({ flexDirection: 'row', alignItems: 'center', gap: 9, padding: 6, borderRadius: 12, flexShrink: 1, backgroundColor: s.hovered ? C.softer : 'transparent' })}><ShopLogo shop={shop} size={34} /><T v="s" w={600} numberOfLines={1} style={{ flexShrink: 1 }}>{loc(shop.name) || t('shop.unnamed')}</T><Icon name="chevron-down" size={16} color={C.sub} /></Tap></Row>
          <Row gap={2}>{!mobile && allow('settings') && shop.status === 'published' && <Row gap={8} style={{ marginEnd: 8 }}><T v="s" color={C.sub}>{t(shop.paused ? 'topbar.paused' : 'topbar.accepting')}</T><Switch value={!shop.paused} onChange={() => run(() => shopApi.updateShop(shop.id, { paused: !shop.paused }), { ok: shop.paused ? 'topbar.resumed' : 'topbar.now_paused' })} /></Row>}<IconButton icon="search" label={t('search')} onPress={() => { setQ(''); setFind(true); }} /><IconButton icon="bell" label={t('notif.title')} badge={unread} onPress={() => go('/manage/notifications')} /><Tap label={me.name} onPress={() => setMenu(true)} style={{ padding: 4 }}><Avatar name={me.name} uri={me.avatar} size={36} /></Tap></Row>
        </Row>
        {offline && <View style={{ backgroundColor: C.text, padding: 6 }}><T v="c" color={C.white} center>{t('net.sim_on')}</T></View>}
        {shop.status === 'draft' && allow('settings') && <View style={{ padding: 12, paddingBottom: 0 }}><Notice icon="hourglass" text={t('draft.banner')} action={<LinkText text={t('draft.continue')} onPress={() => go(`/setup?shop=${shop.id}`)} />} /></View>}
        <View style={{ flex: 1 }}><Slot /></View>
      </View>
      {!desktop && drawer && <Modal visible transparent animationType="fade" onRequestClose={() => setDrawer(false)} statusBarTranslucent><DirView style={{ flexDirection: 'row' }}><View style={{ width: 280, backgroundColor: C.card }}><Side onPick={() => setDrawer(false)} /></View><Pressable accessibilityLabel={t('close')} onPress={() => setDrawer(false)} style={{ flex: 1, backgroundColor: C.overlay }} /></DirView></Modal>}
      <Sheet open={shops} onClose={() => setShops(false)} title={t('topbar.shop')}>{mine.map((s) => <Radio key={s.id} on={s.id === shop.id} title={loc(s.name) || t('shop.unnamed')} sub={t(s.status === 'draft' ? 'shop.draft' : 'shop.published')} end={<OpenBadge state={openState(s)} />} onPress={() => { patch({ shopId: s.id }); setShops(false); return goTop('/manage'); }} />)}{me.role === 'owner' && <Button full kind="soft" icon="plus" title={t('noshop.create')} onPress={async () => { const r = await run(() => shopApi.createShop()); if (r.ok) { setShops(false); await go(`/setup?shop=${r.value}`); } }} />}</Sheet>
      <Sheet open={find} onClose={() => setFind(false)} title={t('search')}><Search autoFocus value={q} onChange={setQ} placeholder={t('topbar.search')} />{hits.map((h) => <Tap key={h.icon + h.id} role="link" label={h.title} onPress={() => { setFind(false); return go(h.to); }} style={(s) => ({ flexDirection: 'row', gap: 12, alignItems: 'center', padding: 10, borderRadius: 12, backgroundColor: s.hovered ? C.softer : 'transparent' })}><Icon name={h.icon} size={18} color={C.to} /><Col gap={0} style={{ flex: 1 }}><T v="s" w={600}>{h.title}</T><T v="c">{h.sub}</T></Col></Tap>)}{w.length >= 2 && !hits.length && <T v="s" center color={C.sub}>{t('no_results')}</T>}</Sheet>
      <Sheet open={menu} onClose={() => setMenu(false)} title={me.name}><T v="s" color={C.sub}>{me.email}</T>{mobile && allow('settings') && shop.status === 'published' && <Switch label={t('topbar.accepting')} value={!shop.paused} onChange={() => run(() => shopApi.updateShop(shop.id, { paused: !shop.paused }))} />}<Button full kind="secondary" icon="settings" title={t('m.settings')} onPress={() => { setMenu(false); return goTop('/manage/settings'); }} /><Button full kind="ghost" icon="log-out" title={t('logout.ok')} onPress={() => { setMenu(false); return out(); }} /></Sheet>
    </Row>
  );
}
export default function ManageLayout() { return <Guard roles={['owner', 'employee']}><Shell /></Guard>; }
