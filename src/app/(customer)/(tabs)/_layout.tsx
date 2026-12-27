import { Tabs, usePathname } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TABS } from '@/features/customer-nav';
import { useI18n } from '@/i18n';
import { goTop } from '@/lib/nav';
import { C, Icon, Row, T, Tap, useBp } from '@/ui';
function BottomBar() {
  const { t } = useI18n(); const path = usePathname(); const inset = useSafeAreaInsets();
  return <Row gap={0} accessibilityRole="tablist" style={{ backgroundColor: C.card, borderTopWidth: 1, borderColor: C.border, paddingBottom: inset.bottom, minHeight: 64 + inset.bottom }}>{TABS.map((x) => { const on = path === x.path; return <Tap key={x.path} role="tab" selected={on} label={t(x.label)} onPress={() => goTop(x.path)} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3, minHeight: 62 }}><Icon name={x.icon} size={22} color={on ? C.primary : C.sub} fill={on ? C.soft : 'none'} /><T v="c" w={on ? 700 : 500} color={on ? C.primary : C.sub} style={{ fontSize: 11 }}>{t(x.label)}</T></Tap>; })}</Row>;
}
export default function TabLayout() {
  const { mobile } = useBp();
  return <Tabs screenOptions={{ headerShown: false }} tabBar={() => (mobile ? <BottomBar /> : null)}>{TABS.map((x) => <Tabs.Screen key={x.name} name={x.name} />)}</Tabs>;
}
