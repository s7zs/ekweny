import { Cairo_400Regular } from '@expo-google-fonts/cairo/400Regular';
import { Cairo_500Medium } from '@expo-google-fonts/cairo/500Medium';
import { Cairo_600SemiBold } from '@expo-google-fonts/cairo/600SemiBold';
import { Cairo_700Bold } from '@expo-google-fonts/cairo/700Bold';
import { PlusJakartaSans_400Regular } from '@expo-google-fonts/plus-jakarta-sans/400Regular';
import { PlusJakartaSans_500Medium } from '@expo-google-fonts/plus-jakarta-sans/500Medium';
import { PlusJakartaSans_600SemiBold } from '@expo-google-fonts/plus-jakarta-sans/600SemiBold';
import { PlusJakartaSans_700Bold } from '@expo-google-fonts/plus-jakarta-sans/700Bold';
import { useFonts } from 'expo-font';
import { LocaleProvider, Slot } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { I18nManager, Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useStore } from 'zustand';
import { hydrate } from '@/data/persist';
import { patch, store } from '@/data/store';
import { useI18n } from '@/i18n';
import { Button, C, DirView, Empty, OverlayHost } from '@/ui';

SplashScreen.preventAutoHideAsync().catch(() => {});
// Direction is driven by the in-app language (instant switch, works in Expo Go),
// so the device locale must not flip the layout a second time.
if (Platform.OS !== 'web') { I18nManager.allowRTL(false); I18nManager.forceRTL(false); }
void hydrate();

export default function Root() {
  const [fonts, fontError] = useFonts({ Cairo_400Regular, Cairo_500Medium, Cairo_600SemiBold, Cairo_700Bold, PlusJakartaSans_400Regular, PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold });
  const hydrated = useStore(store, (s) => s.hydrated); const sim = useStore(store, (s) => s.sim);
  const { rtl, lang, t } = useI18n();
  const ready = (fonts || !!fontError) && hydrated;
  useEffect(() => { if (ready) SplashScreen.hideAsync().catch(() => {}); }, [ready]);
  useEffect(() => { if (Platform.OS === 'web') { document.documentElement.lang = lang; document.documentElement.dir = rtl ? 'rtl' : 'ltr'; document.title = t('brand'); } }, [lang, rtl, t]);
  if (!ready) return null;
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <LocaleProvider direction={rtl ? 'rtl' : 'ltr'}>
        <DirView style={{ backgroundColor: C.bg }}>
          {sim.maintenance ? <DirView style={{ justifyContent: 'center', alignItems: 'center' }}><Empty art="washer" title={t('maint.title')} body={t('maint.body')} /><Button small kind="ghost" title={t('maint.off')} onPress={() => patch({ sim: { ...sim, maintenance: false } })} /></DirView> : <Slot />}
          <OverlayHost />
        </DirView>
      </LocaleProvider>
    </SafeAreaProvider>
  );
}
