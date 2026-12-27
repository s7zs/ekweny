import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from 'zustand';
import { store } from '@/data/store';
import { useI18n } from '@/i18n';
import { back } from '@/lib/nav';
import { C, Col, Dir, GRAD, IconButton, Notice, Row, Scene, T, useBp } from '@/ui';
import { Brand, LangSwitch } from './shared';

export function AuthShell({ title, sub, children, backTo, wide }: { title?: string; sub?: string; children: ReactNode; backTo?: string; wide?: boolean }) {
  const { t } = useI18n(); const { desktop } = useBp(); const inset = useSafeAreaInsets();
  return (
    <Row gap={0} center={false} style={{ flex: 1, backgroundColor: C.card }}>
      {desktop && <LinearGradient colors={GRAD} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: '40%', padding: 48, justifyContent: 'space-between' }}><Brand size={44} light /><Col gap={14}><Scene size={300} /><T v="h1" color={C.white}>{t('welcome.title')}</T><T color={C.white}>{t('welcome.body')}</T></Col><T v="s" color={C.white}>{t('welcome.areas')}</T></LinearGradient>}
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, paddingTop: inset.top + 12, paddingBottom: inset.bottom + 32, paddingHorizontal: 20 }} keyboardShouldPersistTaps="handled">
          <Row between style={{ minHeight: 48 }}>{backTo ? <IconButton label={t('back')} onPress={() => back(backTo)}><Dir to="back" arrow size={22} /></IconButton> : desktop ? <View /> : <Brand size={34} />}<LangSwitch /></Row>
          <View style={{ width: '100%', maxWidth: wide ? 640 : 440, alignSelf: 'center', flex: 1, justifyContent: desktop && !wide ? 'center' : 'flex-start', paddingTop: 22, gap: 18 }}>
            {title && <Col gap={4}><T v="h1">{title}</T>{sub && <T color={C.sub}>{sub}</T>}</Col>}
            {children}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Row>
  );
}
/** MOCK delivery: with no SMS provider the code is shown here instead. */
export function OtpDemo() {
  const { t } = useI18n(); const otp = useStore(store, (s) => s.otp);
  return otp ? <Notice text={`${t('demo.tag')}: ${t('demo.otp')} \u2066${otp.code}\u2069`} /> : null;
}
