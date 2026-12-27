import { useFocusEffect, router, type Href } from 'expo-router';
import { useCallback, useEffect } from 'react';
import { BackHandler, Platform } from 'react-native';
import { i18nNow } from '@/i18n';
import { confirm } from '@/ui/overlay';

/** Forms mark themselves dirty; every in-app navigation goes through this guard. */
let dirty = false;
export const setDirty = (v: boolean) => { dirty = v; };
async function leave(): Promise<boolean> {
  if (!dirty) return true;
  const { t } = i18nNow();
  const ok = await confirm({ title: t('unsaved.title'), body: t('unsaved.body'), ok: t('unsaved.leave'), danger: true });
  if (ok) dirty = false;
  return ok;
}
export const go = async (href: string, o: { replace?: boolean } = {}) => { if (await leave()) (o.replace ? router.replace : router.push)(href as Href); };
/** Sidebar and tab destinations: do not pile up copies of the same screen. */
export const goTop = async (href: string) => { if (await leave()) router.navigate(href as Href); };
export const back = async (fallback: string) => { if (await leave()) { if (router.canGoBack()) router.back(); else router.replace(fallback as Href); } };
export const reset = (href: string) => { dirty = false; if (router.canDismiss()) router.dismissAll(); router.replace(href as Href); };

export function useDirty(v: boolean) {
  useEffect(() => { setDirty(v); return () => setDirty(false); }, [v]);
  useEffect(() => {
    if (!v || Platform.OS !== 'web') return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [v]);
  useFocusEffect(useCallback(() => {
    if (!v || Platform.OS === 'web') return;
    const s = BackHandler.addEventListener('hardwareBackPress', () => { void leave().then((ok) => { if (ok) router.back(); }); return true; });
    return () => s.remove();
  }, [v]));
}
