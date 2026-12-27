import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ActivityIndicator, Animated, Image, Platform, Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type TextProps, type TextStyle, type ViewProps, type ViewStyle } from 'react-native';
import { useI18n, type Key } from '@/i18n';
import { Icon, type IconName } from './icon';
import { C, GRAD, R, shadow } from './theme';

export const native = Platform.OS !== 'web';
type W = 400 | 500 | 600 | 700;
const FAMILY = {
  en: { 400: 'PlusJakartaSans_400Regular', 500: 'PlusJakartaSans_500Medium', 600: 'PlusJakartaSans_600SemiBold', 700: 'PlusJakartaSans_700Bold' },
  ar: { 400: 'Cairo_400Regular', 500: 'Cairo_500Medium', 600: 'Cairo_600SemiBold', 700: 'Cairo_700Bold' },
} as const;
export function useFont(w: W = 400): TextStyle {
  const { lang, rtl } = useI18n();
  return { fontFamily: Platform.OS === 'web' ? `${FAMILY[lang][w]}, ${FAMILY[lang === 'en' ? 'ar' : 'en'][w]}, sans-serif` : FAMILY[lang][w], textAlign: rtl ? 'right' : 'left', writingDirection: rtl ? 'rtl' : 'ltr' };
}
const VARIANT = {
  h1: { fontSize: 28, lineHeight: 38, w: 700 }, h2: { fontSize: 24, lineHeight: 34, w: 600 }, h3: { fontSize: 18, lineHeight: 27, w: 600 },
  b: { fontSize: 15, lineHeight: 23, w: 400 }, s: { fontSize: 14, lineHeight: 21, w: 400 }, c: { fontSize: 12, lineHeight: 18, w: 400 },
} as const;
export function T({ v = 'b', w, color, center, style, ...p }: TextProps & { v?: keyof typeof VARIANT; w?: W; color?: string; center?: boolean }) {
  const { w: dw, ...size } = VARIANT[v];
  const font = useFont(w ?? dw);
  const heading = v === 'h1' || v === 'h2' || v === 'h3';
  return <Text accessibilityRole={heading ? 'header' : undefined} {...p} style={[font, size, { color: color ?? (v === 'c' ? C.sub : C.text) }, center && { textAlign: 'center' }, style]} />;
}
export function Row({ gap = 8, wrap, center = true, between, style, ...p }: ViewProps & { gap?: number; wrap?: boolean; center?: boolean; between?: boolean }) {
  return <View {...p} style={[{ flexDirection: 'row', gap }, center && { alignItems: 'center' }, wrap && { flexWrap: 'wrap' }, between && { justifyContent: 'space-between' }, style]} />;
}
export const Col = ({ gap = 8, style, ...p }: ViewProps & { gap?: number }) => <View {...p} style={[{ gap }, style]} />;
export const Grow = ({ style, ...p }: ViewProps) => <View {...p} style={[{ flex: 1, minWidth: 0 }, style]} />;
export const Divider = ({ style }: { style?: StyleProp<ViewStyle> }) => <View style={[{ height: 1, backgroundColor: C.border }, style]} />;

export interface PressState { pressed: boolean; hovered?: boolean; focused?: boolean }
const focusRing = (s: PressState): ViewStyle => (s.focused && !native ? ({ outlineColor: C.primary, outlineWidth: 2, outlineStyle: 'solid', outlineOffset: 2 } as ViewStyle) : {});
export function Tap({ children, style, onPress, label, disabled, selected, role = 'button' }: { children: ReactNode; style?: StyleProp<ViewStyle> | ((s: PressState) => StyleProp<ViewStyle>); onPress?: () => unknown; label?: string; disabled?: boolean; selected?: boolean; role?: 'button' | 'link' | 'tab' | 'radio' | 'checkbox' | 'switch' | 'menuitem' }) {
  const toggles = role === 'radio' || role === 'checkbox' || role === 'switch';
  return (
    <Pressable accessibilityRole={role} accessibilityLabel={label} {...(toggles ? { 'aria-checked': !!selected } : role === 'tab' ? { 'aria-selected': !!selected } : selected !== undefined ? { 'aria-pressed': selected, accessibilityState: { selected } } : {})} aria-disabled={disabled} disabled={disabled} onPress={() => void onPress?.()}
      style={(s) => { const st = s as PressState; return [{ opacity: disabled ? 0.5 : st.pressed ? 0.8 : 1 }, !native && ({ transitionProperty: 'background-color, border-color, opacity, box-shadow', transitionDuration: '140ms' } as ViewStyle), typeof style === 'function' ? style(st) : style, focusRing(st)]; }}>
      {children}
    </Pressable>
  );
}
export function Card({ children, style, onPress, pad = 16, label }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => unknown; pad?: number; label?: string }) {
  const base: ViewStyle = { backgroundColor: C.card, borderRadius: R.card, borderWidth: 1, borderColor: C.border, padding: pad, ...shadow };
  return onPress ? <Tap label={label} onPress={onPress} style={(s) => [base, s.hovered && { borderColor: C.mid }, style]}>{children}</Tap> : <View style={[base, style]}>{children}</View>;
}

export type BtnKind = 'primary' | 'secondary' | 'ghost' | 'danger' | 'soft';
/** Shows a spinner while an async `onPress` is running and blocks double submits. */
export function Button({ title, onPress, kind = 'primary', icon, trailing, disabled, loading, small, full, style }: { title: string; onPress?: () => unknown; kind?: BtnKind; icon?: IconName; trailing?: ReactNode; disabled?: boolean; loading?: boolean; small?: boolean; full?: boolean; style?: StyleProp<ViewStyle> }) {
  const [busy, setBusy] = useState(false);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const wait = busy || !!loading;
  const off = disabled || wait;
  const fg = kind === 'primary' || kind === 'danger' ? C.white : kind === 'ghost' ? C.sub : C.to;
  const press = async () => { const r = onPress?.(); if (r instanceof Promise) { setBusy(true); try { await r; } finally { if (alive.current) setBusy(false); } } };
  const h = small ? 38 : 50;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={title} accessibilityState={{ disabled: off, busy: wait }} disabled={off} onPress={press}
      style={(s) => { const st = s as PressState; return [{ minHeight: h, borderRadius: small ? 11 : R.btn, overflow: 'hidden', opacity: disabled ? 0.45 : st.pressed ? 0.86 : 1, alignSelf: full ? 'stretch' : 'flex-start' },
        kind === 'secondary' && { backgroundColor: st.hovered ? C.softer : C.card, borderWidth: 1, borderColor: st.hovered ? C.mid : C.border }, kind === 'soft' && { backgroundColor: st.hovered ? '#DAEFFA' : C.soft },
        kind === 'ghost' && st.hovered && { backgroundColor: C.softer }, kind === 'danger' && { backgroundColor: st.hovered ? '#B23333' : C.bad }, style, focusRing(st)]; }}>
      {(s) => <>
        {kind === 'primary' && <LinearGradient colors={GRAD} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[StyleSheet.absoluteFill, (s as PressState).hovered && { opacity: 0.92 }]} />}
        <Row gap={8} style={{ justifyContent: 'center', flex: 1, paddingHorizontal: small ? 14 : 20, paddingVertical: small ? 6 : 10 }}>
          {wait ? <ActivityIndicator size="small" color={fg} /> : icon ? <Icon name={icon} size={small ? 16 : 18} color={fg} /> : null}
          <T v="s" w={600} color={fg} center style={{ flexShrink: 1, fontSize: small ? 13 : 15 }}>{title}</T>
          {trailing}
        </Row>
      </>}
    </Pressable>
  );
}
export function IconButton({ icon, label, onPress, color = C.text, badge, bg, size = 42, disabled, children }: { icon?: IconName; label: string; onPress?: () => unknown; color?: string; badge?: number; bg?: string; size?: number; disabled?: boolean; children?: ReactNode }) {
  const { num } = useI18n();
  return (
    <Tap label={label} disabled={disabled} onPress={onPress} style={(s) => ({ width: size, height: size, borderRadius: size / 3, alignItems: 'center', justifyContent: 'center', backgroundColor: s.hovered ? C.soft : bg ?? 'transparent' })}>
      {children ?? <Icon name={icon!} color={color} size={size < 38 ? 17 : 20} />}
      {!!badge && <View style={{ position: 'absolute', top: 2, end: 2, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: C.to, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4, borderWidth: 1.5, borderColor: C.card }}><T v="c" w={700} color={C.white} style={{ fontSize: 10, lineHeight: 14 }}>{badge > 99 ? `${num(99)}+` : num(badge)}</T></View>}
    </Tap>
  );
}
export type Tone = 'blue' | 'gray' | 'ok' | 'bad' | 'solid';
const TONE: Record<Tone, [string, string]> = { blue: [C.soft, C.to], gray: ['#EEF3F7', '#5A6B7D'], ok: [C.okSoft, C.ok], bad: [C.badSoft, C.bad], solid: [C.to, C.white] };
export function Badge({ text, tone = 'blue', icon, style }: { text: string; tone?: Tone; icon?: IconName; style?: StyleProp<ViewStyle> }) {
  const [bg, fg] = TONE[tone];
  return <Row gap={4} style={[{ backgroundColor: bg, borderRadius: R.pill, paddingHorizontal: 10, paddingVertical: 3, alignSelf: 'flex-start' }, style]}>{icon && <Icon name={icon} size={12} color={fg} />}<T v="c" w={600} color={fg}>{text}</T></Row>;
}
export function Chip({ text, on, onPress, icon }: { text: string; on?: boolean; onPress: () => unknown; icon?: IconName }) {
  return <Tap selected={on} onPress={onPress} label={text} style={(s) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, minHeight: 38, borderRadius: R.pill, borderWidth: 1, borderColor: on ? C.primary : s.hovered ? C.mid : C.border, backgroundColor: on ? C.soft : C.card })}>{icon && <Icon name={icon} size={15} color={on ? C.to : C.sub} />}<T v="s" w={on ? 600 : 500} color={on ? C.to : C.text} style={{ fontSize: 13 }}>{text}</T></Tap>;
}
export function Avatar({ name, uri, size = 44 }: { name: string; uri?: string; size?: number }) {
  return <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>{uri ? <Image source={{ uri }} accessibilityIgnoresInvertColors style={{ width: size, height: size }} /> : <T w={700} color={C.to} style={{ fontSize: size * 0.36, lineHeight: size * 0.6 }}>{name.trim().split(/\s+/).slice(0, 2).map((x) => x[0]).join('').toUpperCase()}</T>}</View>;
}
export function Stars({ value, size = 14, onChange }: { value: number; size?: number; onChange?: (n: number) => void }) {
  const { t, num } = useI18n();
  const star = (n: number) => <Icon key={n} name="star" size={size} color={n <= Math.round(value) ? C.primary : '#C9D7E2'} fill={n <= Math.round(value) ? C.primary : 'none'} />;
  return <Row gap={onChange ? 4 : 2}>{[1, 2, 3, 4, 5].map((n) => (onChange ? <Tap key={n} role="radio" selected={value === n} label={t('a11y.stars', { n: num(n) })} onPress={() => onChange(n)} style={{ padding: 4 }}>{star(n)}</Tap> : star(n)))}</Row>;
}
export function Bar({ value, h = 8 }: { value: number; h?: number }) {
  return <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(value * 100) }} style={{ height: h, borderRadius: h, backgroundColor: C.soft, overflow: 'hidden' }}><View style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%`, height: h, borderRadius: h, backgroundColor: C.primary }} /></View>;
}
export function Tabs<K extends string>({ tabs, value, onChange, counts }: { tabs: { key: K; label: string }[]; value: K; onChange: (k: K) => void; counts?: Partial<Record<K, number>> }) {
  const { num } = useI18n();
  return (
    <View style={{ borderBottomWidth: 1, borderColor: C.border }}><ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: -1 }}><Row gap={4} accessibilityRole="tablist">
      {tabs.map((x) => { const on = x.key === value; return <Tap key={x.key} role="tab" selected={on} label={x.label} onPress={() => onChange(x.key)} style={(s) => ({ paddingHorizontal: 14, paddingVertical: 11, borderBottomWidth: 2, borderColor: on ? C.primary : s.hovered ? C.border : 'transparent' })}><T v="s" w={on ? 600 : 500} color={on ? C.to : C.sub}>{x.label}{counts?.[x.key] !== undefined ? ` (${num(counts[x.key]!)})` : ''}</T></Tap>; })}
    </Row></ScrollView></View>
  );
}
export function Segment<K extends string>({ options, value, onChange }: { options: { key: K; label?: string; icon?: IconName; a11y?: string }[]; value: K; onChange: (k: K) => void }) {
  return <Row gap={2} style={{ backgroundColor: '#EAF1F6', borderRadius: 12, padding: 3, alignSelf: 'flex-start' }}>{options.map((o) => { const on = o.key === value; return <Tap key={o.key} selected={on} label={o.label ?? o.a11y} onPress={() => onChange(o.key)} style={{ minHeight: 34, minWidth: 38, paddingHorizontal: 10, borderRadius: 10, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? C.card : 'transparent' }}>{o.icon && <Icon name={o.icon} size={17} color={on ? C.to : C.sub} />}{o.label && <T v="s" w={on ? 600 : 500} color={on ? C.to : C.sub} style={{ fontSize: 13 }}>{o.label}</T>}</Tap>; })}</Row>;
}
export function Switch({ value, onChange, label, hint, disabled }: { value: boolean; onChange: (v: boolean) => unknown; label?: string; hint?: string; disabled?: boolean }) {
  const track = <View style={{ width: 46, height: 28, borderRadius: 14, padding: 3, backgroundColor: value ? C.primary : '#CBD8E2', alignItems: value ? 'flex-end' : 'flex-start' }}><View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: C.white }} /></View>;
  return <Tap role="switch" selected={value} disabled={disabled} label={label} onPress={() => onChange(!value)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 40 }}>{label && <Grow><T v="s" w={500}>{label}</T>{hint && <T v="c">{hint}</T>}</Grow>}{track}</Tap>;
}
export function Check({ value, onChange, label, children }: { value: boolean; onChange: (v: boolean) => unknown; label?: string; children?: ReactNode }) {
  return <Row gap={10} style={{ minHeight: 36 }}><Tap role="checkbox" selected={value} label={label} onPress={() => onChange(!value)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexShrink: 1 }}><View style={{ width: 22, height: 22, borderRadius: 7, borderWidth: 1.5, borderColor: value ? C.primary : '#B9C9D6', backgroundColor: value ? C.primary : C.card, alignItems: 'center', justifyContent: 'center' }}>{value && <Icon name="check" size={14} color={C.white} stroke={3} />}</View>{label && <T v="s" style={{ flexShrink: 1 }}>{label}</T>}</Tap>{children}</Row>;
}
export function Radio({ on, onPress, title, sub, end, icon, disabled }: { on: boolean; onPress: () => unknown; title: string; sub?: string; end?: ReactNode; icon?: IconName; disabled?: boolean }) {
  return (
    <Tap role="radio" selected={on} disabled={disabled} label={title} onPress={onPress} style={(s) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: R.btn, borderWidth: on ? 1.5 : 1, borderColor: on ? C.primary : s.hovered ? C.mid : C.border, backgroundColor: on ? C.softer : C.card })}>
      <View style={{ width: 20, height: 20, borderRadius: 10, borderWidth: on ? 6 : 1.5, borderColor: on ? C.primary : '#B9C9D6' }} />
      {icon && <Icon name={icon} size={20} color={on ? C.to : C.sub} />}
      <Grow><T v="s" w={600}>{title}</T>{!!sub && <T v="c">{sub}</T>}</Grow>{end}
    </Tap>
  );
}
export function Stepper({ value, onChange, min = 1, max = 999, small, label }: { value: number; onChange: (n: number) => unknown; min?: number; max?: number; small?: boolean; label?: string }) {
  const { num, t } = useI18n(); const s = small ? 32 : 40;
  return <Row gap={6} accessibilityLabel={label}><IconButton icon="minus" label={t('a11y.less')} size={s} bg={C.soft} color={C.to} disabled={value <= min} onPress={() => onChange(value - 1)} /><T w={600} center style={{ minWidth: 30 }}>{num(value)}</T><IconButton icon="plus" label={t('a11y.more')} size={s} bg={C.soft} color={C.to} disabled={value >= max} onPress={() => onChange(value + 1)} /></Row>;
}
export function Skeleton({ h = 16, w = '100%', r = 8 }: { h?: number; w?: ViewStyle['width']; r?: number }) {
  const [a] = useState(() => new Animated.Value(0.5));
  useEffect(() => { const l = Animated.loop(Animated.sequence([Animated.timing(a, { toValue: 1, duration: 600, useNativeDriver: native }), Animated.timing(a, { toValue: 0.5, duration: 600, useNativeDriver: native })])); l.start(); return () => l.stop(); }, [a]);
  return <Animated.View style={{ height: h, width: w, borderRadius: r, backgroundColor: '#E3ECF3', opacity: a }} />;
}
export function SkeletonList({ n = 4 }: { n?: number }) {
  return <Col gap={12} accessibilityLabel="loading">{Array.from({ length: n }, (_, i) => <Card key={i}><Row gap={14}><Skeleton h={52} w={52} r={14} /><Grow style={{ gap: 10 }}><Skeleton w="55%" /><Skeleton h={12} w="80%" /></Grow></Row></Card>)}</Col>;
}
export function KV({ k, v, strong, tone }: { k: string; v: ReactNode; strong?: boolean; tone?: string }) {
  return <Row between gap={16} style={{ paddingVertical: 5 }} center={false}><T v="s" w={strong ? 600 : 400} color={strong ? C.text : C.sub} style={{ flexShrink: 1 }}>{k}</T>{typeof v === 'string' ? <T v={strong ? 'b' : 's'} w={strong ? 700 : 500} color={tone} style={{ flexShrink: 1, textAlign: undefined }}>{v}</T> : v}</Row>;
}
export function Section({ title, action, children, gap = 12, style }: { title?: string; action?: ReactNode; children: ReactNode; gap?: number; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ gap }, style]}>{(title || action) && <Row between style={{ minHeight: 34 }}>{title ? <T v="h3" style={{ flexShrink: 1 }}>{title}</T> : <View />}{action}</Row>}{children}</View>;
}
export const LinkText = ({ text, onPress, color = C.to }: { text: string; onPress: () => unknown; color?: string }) => <Tap role="link" label={text} onPress={onPress} style={{ paddingVertical: 6 }}><T v="s" w={600} color={color}>{text}</T></Tap>;
export function Notice({ text, tone = 'blue', icon = 'info', action }: { text: string; tone?: 'blue' | 'bad' | 'ok'; icon?: IconName; action?: ReactNode }) {
  const [bg, fg] = TONE[tone];
  return <Row gap={10} wrap style={{ backgroundColor: bg, borderRadius: 12, padding: 12 }}><Row gap={10} center={false} style={{ flex: 1, minWidth: 180 }}><View style={{ paddingTop: 2 }}><Icon name={icon} size={17} color={fg} /></View><T v="s" color={tone === 'blue' ? C.text : fg} style={{ flex: 1, fontSize: 13 }}>{text}</T></Row>{action}</Row>;
}
/** Marks functionality that is simulated on the device. */
export const DemoNote = ({ k }: { k: Key }) => { const { t } = useI18n(); return <Notice icon="info" text={`${t('demo.tag')}: ${t(k)}`} />; };
