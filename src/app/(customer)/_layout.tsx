import { Stack, usePathname } from 'expo-router';
import { View } from 'react-native';
import { useStore } from 'zustand';
import { store } from '@/data/store';
import { TABS } from '@/features/customer-nav';
import { Guard } from '@/features/guard';
import { Brand, useCart, useDb, useMe } from '@/features/shared';
import { useI18n } from '@/i18n';
import { go, goTop } from '@/lib/nav';
import { Avatar, C, Icon, IconButton, Row, T, Tap, useBp } from '@/ui';

function TopNav() {
  const { t } = useI18n(); const path = usePathname(); const cart = useCart(); const me = useMe(); const db = useDb();
  const unread = db.notifications.filter((n) => n.userId === me?.id && !n.read).length;
  return (
    <View style={{ backgroundColor: C.card, borderBottomWidth: 1, borderColor: C.border }}><Row between style={{ width: '100%', maxWidth: 1128, alignSelf: 'center', paddingHorizontal: 24, minHeight: 68 }}>
      <Tap role="link" label={t('brand')} onPress={() => goTop('/home')}><Brand size={36} /></Tap>
      <Row gap={4}>{TABS.map((x) => { const on = path === x.path; return <Tap key={x.path} role="link" selected={on} label={t(x.label)} onPress={() => goTop(x.path)} style={(s) => ({ flexDirection: 'row', gap: 7, alignItems: 'center', paddingHorizontal: 13, minHeight: 42, borderRadius: 12, backgroundColor: on ? C.soft : s.hovered ? C.softer : 'transparent' })}><Icon name={x.icon} size={18} color={on ? C.primary : C.sub} /><T v="s" w={on ? 600 : 500} color={on ? C.to : C.sub}>{t(x.label)}</T></Tap>; })}</Row>
      <Row gap={4}><IconButton icon="shopping-bag" label={t('cart.title')} badge={cart?.lines.length} onPress={() => go('/cart')} /><IconButton icon="bell" label={t('notif.title')} badge={unread} onPress={() => go('/notifications')} /><Tap role="link" label={t('nav.profile')} onPress={() => goTop('/profile')}><Avatar name={me?.name ?? ''} uri={me?.avatar} size={38} /></Tap></Row>
    </Row></View>
  );
}
export default function CustomerLayout() {
  const { mobile } = useBp(); const sim = useStore(store, (s) => s.sim.offline); const { t } = useI18n();
  return <Guard roles={['customer']}><View style={{ flex: 1 }}>{!mobile && <TopNav />}{sim && <View style={{ backgroundColor: C.text, padding: 6 }}><T v="c" color={C.white} center>{t('net.sim_on')}</T></View>}<View style={{ flex: 1 }}><Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg } }} /></View></View></Guard>;
}
