import * as Manipulator from 'expo-image-manipulator';
import * as Picker from 'expo-image-picker';
import { useMemo, useRef, useState } from 'react';
import { Image, Platform, TextInput, View } from 'react-native';
import { useI18n, type Key } from '@/i18n';
import { addDays, fromISO, startOfDay, toISO } from '@/domain/orders';
import type { L } from '@/domain/types';
import { setDirty, useDirty } from '@/lib/nav';
import { digits } from '@/i18n';
import { toLatin } from '@/lib/validate';
import { Badge, Button, Check, IconButton, Row, T, Tap, useFont } from './core';
import { Dir, Icon, type IconName } from './icon';
import { Field, Input, Search, boxStyle } from './input';
import { Sheet, toast } from './overlay';
import { C } from './theme';
export * from './input';

/** Form state with validation on submit, then live re-validation. */
export function useForm<V extends object>(initial: V, validate: (v: V) => Partial<Record<keyof V, Key | undefined>> = () => ({}), guard = true) {
  const { t } = useI18n();
  const [v, setV] = useState(initial); const [base, setBase] = useState(initial); const [tried, setTried] = useState(false);
  const dirty = useMemo(() => JSON.stringify(v) !== JSON.stringify(base), [v, base]);
  useDirty(guard && dirty);
  const errors = validate(v);
  const set = <K extends keyof V>(k: K, x: V[K]) => setV((o) => ({ ...o, [k]: x }));
  const err = (k: keyof V) => (tried && errors[k] ? t(errors[k]!) : undefined);
  return {
    v, set, setV, err, dirty, tried,
    bind: <K extends keyof V>(k: K) => ({ value: v[k], onChange: (x: V[K]) => set(k, x), error: err(k) }),
    /** Runs `fn` only when valid. */
    submit: async (fn: (v: V) => unknown) => { setTried(true); if (Object.values(errors).some(Boolean)) { toast(t('v.fix'), 'bad'); return; } await fn(v); },
    /** Accept the current (or given) values as saved. */
    commit: (n?: V) => { setDirty(false); setBase(n ?? v); if (n) setV(n); setTried(false); },
  };
}

export interface Opt<K> { key: K; label: string; sub?: string; icon?: IconName }
function Trigger({ text, placeholder, onPress, error, icon, disabled, label }: { text: string; placeholder?: string; onPress: () => void; error?: boolean; icon?: IconName; disabled?: boolean; label?: string }) {
  return <Tap label={[label, text || placeholder].filter(Boolean).join(': ')} disabled={disabled} onPress={onPress} style={(s) => boxStyle({ error, focus: s.hovered })}>{icon && <Icon name={icon} size={18} color={C.sub} />}<T style={{ flex: 1 }} numberOfLines={1} color={text ? C.text : C.faint}>{text || placeholder || ''}</T><Icon name="chevron-down" size={18} color={C.sub} /></Tap>;
}
export function Select<K extends string>({ label, value, options, onChange, placeholder, error, hint, required, icon, disabled, compact }: { label?: string; value: K | ''; options: Opt<K>[]; onChange: (k: K) => void; placeholder?: string; error?: string; hint?: string; required?: boolean; icon?: IconName; disabled?: boolean; compact?: boolean }) {
  const [open, setOpen] = useState(false); const [q, setQ] = useState(''); const { t } = useI18n();
  const list = options.filter((o) => o.label.toLowerCase().includes(q.toLowerCase()));
  const cur = options.find((o) => o.key === value);
  return (
    <Field label={compact ? undefined : label} error={error} hint={hint} required={required}>
      <Trigger label={label} text={cur?.label ?? ''} placeholder={placeholder ?? label} icon={icon} error={!!error} disabled={disabled} onPress={() => { setQ(''); setOpen(true); }} />
      <Sheet open={open} onClose={() => setOpen(false)} title={label ?? placeholder}>
        {options.length > 8 && <Search value={q} onChange={setQ} placeholder={t('search')} />}
        <View>{list.map((o) => { const on = o.key === value; return <Tap key={o.key} role="menuitem" selected={on} label={o.label} onPress={() => { onChange(o.key); setOpen(false); }} style={(s) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 12, backgroundColor: on ? C.soft : s.hovered ? C.softer : 'transparent' })}>{o.icon && <Icon name={o.icon} size={18} color={C.to} />}<View style={{ flex: 1 }}><T w={on ? 600 : 400}>{o.label}</T>{!!o.sub && <T v="c">{o.sub}</T>}</View>{on && <Icon name="check" size={18} color={C.to} />}</Tap>; })}{!list.length && <T v="s" color={C.sub} center>{t('no_results')}</T>}</View>
      </Sheet>
    </Field>
  );
}
export function MultiSelect<K extends string>({ label, value, options, onChange, placeholder, error, hint }: { label?: string; value: K[]; options: Opt<K>[]; onChange: (k: K[]) => void; placeholder?: string; error?: string; hint?: string }) {
  const [open, setOpen] = useState(false); const [q, setQ] = useState(''); const { t } = useI18n();
  const toggle = (k: K) => onChange(value.includes(k) ? value.filter((x) => x !== k) : [...value, k]);
  return (
    <Field label={label} error={error} hint={hint}>
      <Trigger label={label} text={value.length ? t('n_selected', { n: value.length }) : ''} placeholder={placeholder ?? t('choose')} error={!!error} onPress={() => { setQ(''); setOpen(true); }} />
      {value.length > 0 && <Row wrap gap={6}>{value.slice(0, 12).map((k) => <Badge key={k} text={options.find((o) => o.key === k)?.label ?? k} />)}</Row>}
      <Sheet open={open} onClose={() => setOpen(false)} title={label} footer={<Button full title={t('done')} onPress={() => setOpen(false)} />}>
        {options.length > 8 && <Search value={q} onChange={setQ} placeholder={t('search')} />}
        <Row gap={14}><Button small kind="soft" title={t('select_all')} onPress={() => onChange(options.map((o) => o.key))} /><Button small kind="ghost" title={t('clear')} onPress={() => onChange([])} /></Row>
        <View>{options.filter((o) => o.label.toLowerCase().includes(q.toLowerCase())).map((o) => <Check key={o.key} value={value.includes(o.key)} onChange={() => toggle(o.key)} label={o.label} />)}</View>
      </Sheet>
    </Field>
  );
}
export function Calendar({ value, onChange, enabled = () => true, from, start }: { value: string; onChange: (iso: string) => void; enabled?: (iso: string) => boolean; from?: string; start?: Date }) {
  const i = useI18n(); const [m, setM] = useState(() => { const d = value ? fromISO(value) : from ? fromISO(from) : start ?? new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  // Weeks start on Saturday in Egypt.
  const lead = (m.getDay() + 1) % 7; const days = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate(); const today = toISO(new Date());
  const cells = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, k) => toISO(new Date(m.getFullYear(), m.getMonth(), k + 1)))] as (string | null)[];
  while (cells.length % 7) cells.push(null);
  return (
    <View style={{ gap: 6 }}>
      <Row between><IconButton label={i.t('a11y.prev_month')} onPress={() => setM(new Date(m.getFullYear(), m.getMonth() - 1, 1))}><Dir to="back" /></IconButton><T w={600}>{i.date(m, 'month')}</T><IconButton label={i.t('a11y.next_month')} onPress={() => setM(new Date(m.getFullYear(), m.getMonth() + 1, 1))}><Dir to="forward" /></IconButton></Row>
      <Row gap={0}>{[6, 0, 1, 2, 3, 4, 5].map((d) => <T key={d} v="c" center style={{ flex: 1 }}>{i.dayName(d).slice(0, i.rtl ? undefined : 3).replace(/^ال/, '')}</T>)}</Row>
      {Array.from({ length: cells.length / 7 }, (_, w) => <Row key={w} gap={0}>{cells.slice(w * 7, w * 7 + 7).map((iso, k) => { const off = !iso || (from !== undefined && iso < from) || !enabled(iso); const on = !!iso && iso === value; return <View key={k} style={{ flex: 1, alignItems: 'center' }}>{iso ? <Tap label={i.date(iso, 'long')} selected={on} disabled={off} onPress={() => onChange(iso)} style={(s) => ({ width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? C.primary : s.hovered ? C.soft : 'transparent', borderWidth: iso === today && !on ? 1 : 0, borderColor: C.mid })}><T v="s" w={on ? 700 : 500} color={on ? C.white : off ? C.faint : C.text}>{i.num(+iso.slice(8))}</T></Tap> : null}</View>; })}</Row>)}
    </View>
  );
}
export function DateField({ label, value, onChange, error, from, enabled, required, placeholder }: { label?: string; value: string; onChange: (iso: string) => void; error?: string; from?: string; enabled?: (iso: string) => boolean; required?: boolean; placeholder?: string }) {
  const [open, setOpen] = useState(false); const i = useI18n();
  return <Field label={label} error={error} required={required}><Trigger label={label} icon="calendar" text={value ? i.date(value) : ''} placeholder={placeholder ?? i.t('choose_date')} error={!!error} onPress={() => setOpen(true)} /><Sheet open={open} onClose={() => setOpen(false)} title={label ?? i.t('choose_date')}><Calendar value={value} from={from} enabled={enabled} onChange={(x) => { onChange(x); setOpen(false); }} /></Sheet></Field>;
}
const TIMES = Array.from({ length: 48 }, (_, k) => `${String(Math.floor(k / 2)).padStart(2, '0')}:${k % 2 ? '30' : '00'}`);
export function TimeField({ label, value, onChange, error, compact }: { label: string; value: string; onChange: (t: string) => void; error?: string; compact?: boolean }) {
  const i = useI18n();
  return <Select compact={compact} label={label} icon="clock" value={value} error={error} onChange={onChange} options={TIMES.map((t) => ({ key: t, label: i.clock(t) }))} />;
}
/** Paired English and Arabic inputs for shop-authored content. */
export function BiInput({ label, value, onChange, required, multiline, error }: { label: string; value: L; onChange: (l: L) => void; required?: boolean; multiline?: boolean; error?: string }) {
  const { t } = useI18n(); const bad = (s: string) => (error && !s.trim() ? error : undefined);
  return <Row gap={12} wrap center={false}><View style={{ flex: 1, minWidth: 220 }}><Input label={`${label} · ${t('lang.en')}`} required={required} multiline={multiline} value={value.en} onChange={(en) => onChange({ ...value, en })} error={bad(value.en)} textRtl={false} /></View><View style={{ flex: 1, minWidth: 220 }}><Input label={`${label} · ${t('lang.ar')}`} required={required} multiline={multiline} value={value.ar} onChange={(ar) => onChange({ ...value, ar })} error={bad(value.ar)} textRtl /></View></Row>;
}
/** Images are resized before being kept, so local storage stays small. */
export async function pickImage(width = 640): Promise<string | null | 'denied'> {
  if (Platform.OS !== 'web') { const p = await Picker.requestMediaLibraryPermissionsAsync(); if (!p.granted) return 'denied'; }
  const r = await Picker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
  if (r.canceled || !r.assets?.[0]) return null;
  const a = r.assets[0];
  const ctx = Manipulator.ImageManipulator.manipulate(a.uri);
  if (!a.width || a.width > width) ctx.resize({ width });
  const out = await (await ctx.renderAsync()).saveAsync({ base64: true, compress: 0.6, format: Manipulator.SaveFormat.JPEG });
  return `data:image/jpeg;base64,${out.base64}`;
}
export function ImageField({ label, value, onChange, round, wide, hint }: { label: string; value?: string; onChange: (s: string | undefined) => void; round?: boolean; wide?: boolean; hint?: string }) {
  const { t } = useI18n(); const w = wide ? '100%' : 104; const h = 104;
  const pick = async () => { try { const x = await pickImage(wide ? 1000 : 480); if (x === 'denied') toast(t('err.photos_denied'), 'bad'); else if (x) onChange(x); } catch { toast(t('err.bad_image'), 'bad'); } };
  return <Field label={label} hint={hint}><View style={{ gap: 8 }}><Tap label={label} onPress={pick} style={(s) => ({ width: w, height: h, borderRadius: round ? h / 2 : 16, borderWidth: 1.5, borderStyle: value ? 'solid' : 'dashed', borderColor: s.hovered ? C.primary : C.mid, backgroundColor: C.softer, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' })}>{value ? <Image source={{ uri: value }} style={{ width: '100%', height: '100%' }} resizeMode="cover" /> : <View style={{ alignItems: 'center', gap: 4 }}><Icon name="image-plus" color={C.to} /><T v="c" color={C.to} w={600}>{t('upload')}</T></View>}</Tap>{value && <Button small kind="ghost" icon="trash-2" title={t('remove')} onPress={() => onChange(undefined)} />}</View></Field>;
}
export function ImagesField({ label, value, onChange, max = 3 }: { label: string; value: string[]; onChange: (s: string[]) => void; max?: number }) {
  const { t } = useI18n();
  const pick = async () => { try { const x = await pickImage(); if (x === 'denied') toast(t('err.photos_denied'), 'bad'); else if (x) onChange([...value, x]); } catch { toast(t('err.bad_image'), 'bad'); } };
  return <Field label={label}><Row wrap gap={10}>{value.map((u, k) => <View key={k}><Image source={{ uri: u }} style={{ width: 76, height: 76, borderRadius: 12 }} /><View style={{ position: 'absolute', top: -8, end: -8 }}><IconButton size={26} bg={C.text} color={C.white} icon="x" label={t('remove')} onPress={() => onChange(value.filter((_, j) => j !== k))} /></View></View>)}{value.length < max && <Tap label={t('add_photo')} onPress={pick} style={{ width: 76, height: 76, borderRadius: 12, borderWidth: 1.5, borderStyle: 'dashed', borderColor: C.mid, backgroundColor: C.softer, alignItems: 'center', justifyContent: 'center' }}><Icon name="camera" color={C.to} /></Tap>}</Row></Field>;
}
/** One hidden field behind six boxes, so paste and SMS autofill work. */
export function Otp({ value, onChange, error }: { value: string; onChange: (s: string) => void; error?: string }) {
  const ref = useRef<React.ComponentRef<typeof TextInput>>(null); const [focus, setFocus] = useState(false); const { lang, t } = useI18n(); const font = useFont(700);
  return (
    <Field error={error}>
      <View style={{ direction: 'ltr' }}>
        <Row gap={8} style={{ justifyContent: 'center' }}>{Array.from({ length: 6 }, (_, k) => <View key={k} style={{ flex: 1, maxWidth: 54, height: 58, borderRadius: 14, borderWidth: focus && k === Math.min(value.length, 5) ? 2 : 1, borderColor: error ? C.bad : (focus && k === Math.min(value.length, 5)) || value[k] ? C.primary : '#D5E1EA', backgroundColor: C.card, alignItems: 'center', justifyContent: 'center' }}><T v="h2" w={700}>{value[k] ? digits(value[k], lang) : ''}</T></View>)}</Row>
        <TextInput ref={ref} accessibilityLabel={t('otp.label')} value={value} onChangeText={(x) => onChange(toLatin(x).replace(/\D/g, '').slice(0, 6))} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)} keyboardType="number-pad" textContentType="oneTimeCode" autoComplete="one-time-code" autoFocus maxLength={6} caretHidden
          style={[font, { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, opacity: 0.01, fontSize: 24 }]} />
      </View>
    </Field>
  );
}
export const isoToMs = (iso: string, endOfDay = false) => (endOfDay ? addDays(startOfDay(fromISO(iso)), 1).getTime() - 1 : startOfDay(fromISO(iso)).getTime());
