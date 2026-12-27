import { View } from 'react-native';
import { useI18n } from '@/i18n';
import { AuthShell } from '@/features/auth-shell';
import { go } from '@/lib/nav';
import { Button, C, Col, Icon, LinkText, Row, Scene, T, useBp, type IconName } from '@/ui';
import type { Key } from '@/i18n';
const POINTS: [IconName, Key][] = [['store', 'welcome.p1'], ['calendar', 'welcome.p2'], ['truck', 'welcome.p3']];
export default function Welcome() {
  const { t } = useI18n(); const { desktop } = useBp();
  return (
    <AuthShell>
      {!desktop && <View style={{ alignItems: 'center' }}><Scene size={260} /></View>}
      <Col gap={8}><T v="h1" center={!desktop}>{t('welcome.title')}</T><T color={C.sub} center={!desktop}>{t('welcome.body')}</T></Col>
      <Col gap={12} style={{ marginVertical: 6 }}>{POINTS.map(([ic, k]) => <Row key={k} gap={12}><View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center' }}><Icon name={ic} size={18} color={C.to} /></View><T v="s" style={{ flex: 1 }}>{t(k)}</T></Row>)}</Col>
      <Button full title={t('welcome.start')} onPress={() => go('/sign-up')} />
      <Row gap={6} style={{ justifyContent: 'center' }}><T v="s" color={C.sub}>{t('auth.have_account')}</T><LinkText text={t('auth.sign_in')} onPress={() => go('/sign-in')} /></Row>
    </AuthShell>
  );
}
