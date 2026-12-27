import { useEffect, useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from 'zustand';
import { patch, store } from '@/data/store';
import { useI18n } from '@/i18n';
import { back } from '@/lib/nav';
import { Scene } from './art';
import { Button, Col, IconButton, Row, SkeletonList, T } from './core';
import { Dir, type IconName } from './icon';
import { C, useBp } from './theme';

/** Explains what happened and offers the next step. */
export function Empty({ title, body, action, onAction, art = 'basket', icon, compact }: { title: string; body?: string; action?: string; onAction?: () => unknown; art?: string; icon?: IconName; compact?: boolean }) {
  return <Col gap={8} style={{ alignItems: 'center', paddingVertical: compact ? 16 : 32, paddingHorizontal: 20 }}><Scene size={compact ? 120 : 180} art={art} /><T v="h3" center>{title}</T>{body && <T v="s" color={C.sub} center style={{ maxWidth: 380 }}>{body}</T>}{action && <View style={{ marginTop: 8 }}><Button title={action} icon={icon} onPress={onAction} /></View>}</Col>;
}
export function NetworkError({ onRetry }: { onRetry: () => unknown }) {
  const { t } = useI18n(); const sim = useStore(store, (s) => s.sim);
  return <Col gap={6} style={{ alignItems: 'center' }}><Empty art="washer" title={t('net.title')} body={t('net.body')} action={t('retry')} icon="refresh-cw" onAction={onRetry} />{sim.offline && <Button small kind="ghost" title={t('net.sim_off')} onPress={() => { patch({ sim: { ...sim, offline: false } }); onRetry(); }} />}</Col>;
}
/** First-load state of a data screen. The delay stands in for a network request. */
export function useLoad(): { state: 'loading' | 'ready' | 'error'; retry: () => void } {
  const [n, setN] = useState(0); const [state, set] = useState<'loading' | 'ready' | 'error'>('loading');
  useEffect(() => { const id = setTimeout(() => set(store.getState().sim.offline ? 'error' : 'ready'), 280); return () => clearTimeout(id); }, [n]);
  return { state, retry: () => { set('loading'); setN(n + 1); } };
}
export function Loaded({ children, skeleton }: { children: ReactNode; skeleton?: ReactNode }) {
  const l = useLoad();
  return l.state === 'loading' ? <>{skeleton ?? <SkeletonList />}</> : l.state === 'error' ? <NetworkError onRetry={l.retry} /> : <>{children}</>;
}
export function Page({ title, sub, backTo, actions, children, footer, load, max = 1080, flush, bg = C.bg, gap = 18, head }: { title?: string; sub?: string; backTo?: string; actions?: ReactNode; children: ReactNode; footer?: ReactNode; load?: boolean; max?: number; flush?: boolean; bg?: string; gap?: number; head?: ReactNode }) {
  const inset = useSafeAreaInsets(); const { t } = useI18n(); const { mobile } = useBp(); const pad = mobile ? 16 : 24;
  const col = { width: '100%', maxWidth: max, alignSelf: 'center' } as const;
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: bg }}>
      {(title !== undefined || backTo) && <View style={{ backgroundColor: C.card, borderBottomWidth: 1, borderColor: C.border, paddingTop: inset.top }}><Row gap={8} style={[col, { minHeight: 60, paddingHorizontal: mobile ? 8 : 20 }]}>{backTo ? <IconButton label={t('back')} onPress={() => back(backTo)}><Dir to="back" arrow size={22} /></IconButton> : <View style={{ width: 8 }} />}<View style={{ flex: 1, paddingVertical: 8 }}><T v="h3" numberOfLines={1}>{title}</T>{!!sub && <T v="c" numberOfLines={1}>{sub}</T>}</View>{actions}</Row></View>}
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 32 + (footer ? 0 : inset.bottom), flexGrow: 1 }} keyboardShouldPersistTaps="handled">
        {head}
        <View style={[col, { paddingHorizontal: flush ? 0 : pad, paddingTop: flush ? 0 : 18, gap }]}>{load ? <Loaded>{children}</Loaded> : children}</View>
      </ScrollView>
      {footer && <View style={{ backgroundColor: C.card, borderTopWidth: 1, borderColor: C.border, paddingBottom: inset.bottom }}><View style={[col, { padding: 14, paddingHorizontal: pad }]}>{footer}</View></View>}
    </KeyboardAvoidingView>
  );
}
/** Page body inside the management shell. */
export function Panel({ title, sub, actions, children, load = true, backTo }: { title: string; sub?: string; actions?: ReactNode; children: ReactNode; load?: boolean; backTo?: string }) {
  const { mobile } = useBp(); const { t } = useI18n(); const inset = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: mobile ? 16 : 24, paddingBottom: 40 + inset.bottom, gap: 18, maxWidth: 1440, width: '100%', alignSelf: 'center' }} keyboardShouldPersistTaps="handled">
        <Row between wrap gap={12}><Row gap={6} style={{ flexShrink: 1 }}>{backTo && <IconButton label={t('back')} onPress={() => back(backTo)}><Dir to="back" arrow size={22} /></IconButton>}<View style={{ flexShrink: 1 }}><T v="h2">{title}</T>{!!sub && <T v="s" color={C.sub}>{sub}</T>}</View></Row>{actions && <Row wrap gap={8}>{actions}</Row>}</Row>
        {load ? <Loaded>{children}</Loaded> : children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
