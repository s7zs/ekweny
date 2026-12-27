import { useEffect, useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';
import { useI18n, type Key, type Params } from '@/i18n';
import { Button, Col, IconButton, Row, T } from './core';
import { Icon, type IconName } from './icon';
import { C, lift, useBp } from './theme';
import { Input } from './input';

interface Confirm { title: string; body?: string; ok: string; danger?: boolean; prompt?: string; required?: boolean; icon?: IconName; info?: boolean; resolve: (v: { ok: boolean; text: string }) => void }
interface Ui { toasts: { id: number; text: string; tone: 'ok' | 'bad' | 'info' }[]; confirm: Confirm | null; hosts: number[] }
const ui = createStore<Ui>()(() => ({ toasts: [], confirm: null, hosts: [] }));
let seq = 0;
export function toast(text: string, tone: 'ok' | 'bad' | 'info' = 'ok') {
  const id = ++seq;
  ui.setState((s) => ({ toasts: [...s.toasts.filter((x) => x.text !== text).slice(-2), { id, text, tone }] }));
  setTimeout(() => ui.setState((s) => ({ toasts: s.toasts.filter((x) => x.id !== id) })), tone === 'bad' ? 5200 : 3200);
}
export const ask = (c: Omit<Confirm, 'resolve'>) => new Promise<{ ok: boolean; text: string }>((resolve) => ui.setState({ confirm: { ...c, resolve } }));
export const confirm = async (c: Omit<Confirm, 'resolve'>) => (await ask(c)).ok;

/** Native modals are separate windows, so the layout direction is set again inside each one. */
export function DirView({ children, style }: { children: ReactNode; style?: object }) {
  const { rtl } = useI18n();
  const dir = rtl ? 'rtl' : 'ltr';
  return <View {...(Platform.OS === 'web' ? ({ dir } as object) : {})} style={[{ flex: 1, direction: dir }, style]}>{children}</View>;
}
export function Sheet({ open, onClose, title, children, footer, wide }: { open: boolean; onClose: () => void; title?: string; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  const { mobile, height } = useBp(); const { t } = useI18n(); const inset = useSafeAreaInsets();
  if (!open) return null;
  return (
    <Modal visible transparent animationType={mobile ? 'slide' : 'fade'} onRequestClose={onClose} statusBarTranslucent>
      <DirView>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, justifyContent: mobile ? 'flex-end' : 'center', alignItems: 'center', padding: mobile ? 0 : 24 }}>
          <Pressable accessibilityLabel={t('close')} onPress={onClose} style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: C.overlay }} />
          <View accessibilityViewIsModal style={[{ backgroundColor: C.card, width: '100%', maxWidth: mobile ? undefined : wide ? 720 : 500, maxHeight: mobile ? height * 0.9 : height - 48, borderRadius: mobile ? 0 : 20, borderTopLeftRadius: 22, borderTopRightRadius: 22 }, lift]}>
            <Row between style={{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: 6 }}><T v="h3" style={{ flex: 1 }}>{title ?? ''}</T><IconButton icon="x" label={t('close')} onPress={onClose} color={C.sub} /></Row>
            <ScrollView style={{ flexGrow: 0, flexShrink: 1 }} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 6, paddingBottom: footer ? 14 : 24 + (mobile ? inset.bottom : 0), gap: 14 }} keyboardShouldPersistTaps="handled">{children}</ScrollView>
            {footer && <View style={{ padding: 16, paddingBottom: 16 + (mobile ? inset.bottom : 0), borderTopWidth: 1, borderColor: C.border }}>{footer}</View>}
          </View>
        </KeyboardAvoidingView>
        <OverlayHost />
      </DirView>
    </Modal>
  );
}
function ConfirmBox({ c }: { c: Confirm }) {
  const { t } = useI18n(); const [text, setText] = useState(''); const [tried, setTried] = useState(false);
  const done = (ok: boolean) => { if (ok && c.required && !text.trim()) return setTried(true); ui.setState({ confirm: null }); c.resolve({ ok, text: text.trim() }); };
  return (
    <Modal visible transparent animationType="fade" onRequestClose={() => done(false)} statusBarTranslucent>
      <DirView style={{ alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: C.overlay }}>
        <View accessibilityRole="alert" style={[{ backgroundColor: C.card, borderRadius: 20, padding: 22, width: '100%', maxWidth: 420, gap: 14 }, lift]}>
          <Row gap={12} center={false}><View style={{ width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: c.danger ? C.badSoft : C.soft }}><Icon name={c.icon ?? (c.danger ? 'triangle-alert' : 'info')} color={c.danger ? C.bad : C.to} /></View><Col gap={4} style={{ flex: 1 }}><T v="h3">{c.title}</T>{!!c.body && <T v="s" color={C.sub} selectable>{c.body}</T>}</Col></Row>
          {c.prompt && <Input label={c.prompt} value={text} onChange={setText} multiline error={tried && !text.trim() ? t('v.required') : undefined} />}
          <Row gap={10} style={{ justifyContent: 'flex-end' }}>{!c.info && <Button small kind="secondary" title={t('cancel')} onPress={() => done(false)} />}<Button small kind={c.danger ? 'danger' : 'primary'} title={c.ok} onPress={() => done(true)} /></Row>
        </View>
      </DirView>
    </Modal>
  );
}
/** Mounted at the root and inside every open sheet; only the topmost one draws. */
export function OverlayHost() {
  const [id] = useState(() => ++seq);
  const { toasts, confirm: c, hosts } = useStore(ui);
  const { mobile } = useBp(); const inset = useSafeAreaInsets();
  useEffect(() => { ui.setState((s) => ({ hosts: [...s.hosts, id] })); return () => ui.setState((s) => ({ hosts: s.hosts.filter((x) => x !== id) })); }, [id]);
  if (hosts.at(-1) !== id) return null;
  return <>
    {c && <ConfirmBox key={c.title} c={c} />}
    <View style={{ position: 'absolute', bottom: mobile ? 92 + inset.bottom : 28, left: 16, right: 16, alignItems: 'center', gap: 8, pointerEvents: 'none', zIndex: 99 }}>
      {toasts.map((x) => <Row key={x.id} gap={10} accessibilityLiveRegion="polite" accessibilityRole="alert" style={[{ backgroundColor: x.tone === 'bad' ? '#8F2525' : C.text, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 12, maxWidth: 480 }, lift]}><Icon name={x.tone === 'bad' ? 'circle-alert' : x.tone === 'ok' ? 'circle-check' : 'info'} size={18} color={C.white} /><T v="s" w={500} color={C.white} style={{ flexShrink: 1 }}>{x.text}</T></Row>)}
    </View>
  </>;
}
/** Runs an API call, turning failures into a translated message. Returns whether it worked. */
export function useRun() {
  const { t } = useI18n();
  return async <R,>(fn: () => Promise<R>, o: { ok?: Key; params?: Params; onError?: (code: string) => boolean | void } = {}): Promise<{ ok: true; value: R } | { ok: false; code: string }> => {
    try { const value = await fn(); if (o.ok) toast(t(o.ok, o.params)); return { ok: true, value }; }
    catch (e) {
      const { code, params } = e as { code?: string; params?: Params };
      if (!code) { console.error(e); toast(t('err.unknown'), 'bad'); return { ok: false, code: 'unknown' }; }
      if (!o.onError?.(code)) toast(t(`err.${code}` as Key, params), 'bad');
      return { ok: false, code };
    }
  };
}
