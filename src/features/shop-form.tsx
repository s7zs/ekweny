import { View } from 'react-native';
import { AREAS, areaOf, CITIES } from '@/data/areas';
import { BUSINESS_TYPES } from '@/data/templates';
import type { PayMethod, Shop } from '@/domain/types';
import { useI18n, type Key } from '@/i18n';
import { isEmail, normalizeShopPhone, num } from '@/lib/validate';
import { BiInput, Button, C, Card, Check, Chip, Col, Cover, Field, DateField, Divider, IconButton, ImageField, Input, MultiSelect, Notice, NumberInput, Phone, Row, Select, Switch, T, Tap, TimeField, toast, useForm, Badge } from '@/ui';
import { useState } from 'react';

const s = (n: number | null) => (n === null ? '' : String(n)); const n = (x: string) => num(x || '0');
/** Editable copy of a shop. Numbers are kept as text while typing. */
export const toDraft = (x: Shop) => ({
  name: x.name, description: x.description, businessType: x.businessType, logo: x.logo, cover: x.cover, coverArt: x.coverArt,
  phone: x.phone, altPhone: x.altPhone, email: x.email, city: x.city, area: x.area, street: x.street, building: x.building, directions: x.directions,
  hours: x.hours, holidays: x.holidays, pickup: x.pickup, delivery: x.delivery, dropoff: x.dropoff, areas: x.areas, slots: x.slots,
  pickupFee: s(x.pickupFee), deliveryFee: s(x.deliveryFee), free: s(x.freeDeliveryOver), processing: s(x.processingHours), minOrder: s(x.minOrder),
  payments: x.payments, instapayAddress: x.instapayAddress, paused: x.paused, closed: x.closed,
});
export type ShopDraft = ReturnType<typeof toDraft>;
export function fromDraft(v: ShopDraft): Partial<Shop> {
  const { free, processing, ...rest } = v; const a = areaOf(v.area);
  return { ...rest, lat: a?.lat, lng: a?.lng, pickupFee: n(v.pickupFee), deliveryFee: n(v.deliveryFee), minOrder: n(v.minOrder), freeDeliveryOver: free.trim() ? n(free) : null, processingHours: n(processing) };
}
type Errs = Partial<Record<keyof ShopDraft, Key | undefined>>;
export type SectionKey = 'general' | 'branding' | 'contact' | 'location' | 'hours' | 'fulfilment' | 'payments' | 'availability';
const amt = (x: string): Key | undefined => (n(x) >= 0 ? undefined : 'v.amount');
export const checkSection: Record<SectionKey, (v: ShopDraft) => Errs> = {
  general: (v) => ({ name: v.name.en.trim() && v.name.ar.trim() ? undefined : 'v.both_langs' }), branding: () => ({}),
  contact: (v) => ({ phone: normalizeShopPhone(v.phone) ? undefined : 'v.phone', altPhone: !v.altPhone || normalizeShopPhone(v.altPhone) ? undefined : 'v.phone', email: !v.email || isEmail(v.email) ? undefined : 'v.email' }),
  location: (v) => ({ street: v.street.trim() ? undefined : 'v.required', area: v.area ? undefined : 'v.required' }),
  hours: (v) => ({ hours: !v.hours.some((h) => h.open) ? 'v.open_day' : v.hours.some((h) => h.open && ((h.to <= h.from && h.to !== '00:00') || (h.breakFrom && h.breakTo && (h.breakTo <= h.breakFrom || h.breakFrom < h.from || (h.to !== '00:00' && h.breakTo > h.to))))) ? 'v.hours' : undefined }),
  fulfilment: (v) => ({ pickup: v.pickup || v.dropoff ? undefined : 'v.fulfilment', areas: (v.pickup || v.delivery) && !v.areas.length ? 'v.areas' : undefined, slots: (v.pickup || v.delivery) && !v.slots.length ? 'v.slots' : undefined, pickupFee: amt(v.pickupFee), deliveryFee: amt(v.deliveryFee), free: amt(v.free), processing: n(v.processing) > 0 ? undefined : 'v.positive', minOrder: amt(v.minOrder) }),
  payments: (v) => ({ payments: Object.values(v.payments).some(Boolean) ? undefined : 'v.payments', instapayAddress: v.payments.instapay && !v.instapayAddress.trim() ? 'v.required' : undefined }), availability: () => ({}),
};
export const useShopForm = (shop: Shop, sections: SectionKey[], fill: Partial<ShopDraft> = {}) => useForm<ShopDraft>({ ...toDraft(shop), ...fill }, (v) => Object.assign({}, ...sections.map((k) => checkSection[k](v))));
type F = { f: ReturnType<typeof useShopForm> };

export function General({ f }: F) { const { t, loc } = useI18n(); return <Col gap={14}><BiInput required label={t('sp.name')} {...f.bind('name')} /><BiInput multiline label={t('shop.description')} {...f.bind('description')} /><Select label={t('sp.type')} {...f.bind('businessType')} options={Object.entries(BUSINESS_TYPES).map(([key, l]) => ({ key, label: loc(l) }))} /></Col>; }
export function Branding({ f }: F) { const { t } = useI18n(); return <Col gap={14}><ImageField label={t('sp.logo')} value={f.v.logo} onChange={(x) => f.set('logo', x)} /><ImageField wide label={t('sp.cover')} hint={t('sp.cover_sub')} value={f.v.cover} onChange={(x) => f.set('cover', x)} />{!f.v.cover && <Field label={t('sp.cover_art')}><Row wrap>{[0, 1, 2, 3, 4].map((k) => <Tap key={k} role="radio" selected={f.v.coverArt === k} label={t('sp.cover_n', { n: k + 1 })} onPress={() => f.set('coverArt', k)} style={{ width: 130, borderRadius: 14, overflow: 'hidden', borderWidth: 2, borderColor: f.v.coverArt === k ? C.primary : 'transparent' }}><Cover art={k} h={64} /></Tap>)}</Row></Field>}</Col>; }
export function Contact({ f }: F) { const { t } = useI18n(); return <Col gap={14}><Phone required label={t('sp.phone')} {...f.bind('phone')} /><Phone label={t('sp.alt_phone')} {...f.bind('altPhone')} /><Input ltr icon="mail" keyboard="email-address" label={t('auth.email')} {...f.bind('email')} /></Col>; }
/** Until the owner chooses areas, the shop covers the area it is in. */
const own = (v: ShopDraft) => !v.areas.length || (v.areas.length === 1 && v.areas[0] === v.area);
export function Location({ f }: F) {
  const { t, loc } = useI18n(); const cell = { flex: 1, minWidth: 150 } as const;
  return <Col gap={14}><Row gap={12} wrap center={false}><View style={cell}><Select label={t('addr.city')} value={f.v.city} options={CITIES.map((c) => ({ key: c.key, label: loc(c.name) }))} onChange={(city) => f.setV((v) => ({ ...v, city, area: '', areas: own(v) ? [] : v.areas }))} /></View><View style={cell}><Select required label={t('addr.area')} value={f.v.area} error={f.err('area')} options={AREAS.filter((a) => a.city === f.v.city).map((a) => ({ key: a.key, label: loc(a.name) }))} onChange={(area) => f.setV((v) => ({ ...v, area, areas: own(v) ? [area] : v.areas }))} /></View></Row><Row gap={12} wrap center={false}><View style={{ flex: 2, minWidth: 200 }}><Input required label={t('addr.street')} {...f.bind('street')} /></View><View style={cell}><Input label={t('addr.building')} {...f.bind('building')} /></View></Row><Input multiline label={t('sp.directions')} {...f.bind('directions')} /><Notice text={t('sp.map_note')} /></Col>;
}
export function Hours({ f }: F) {
  const i = useI18n(); const { t } = i; const [day, setDay] = useState('');
  const up = (d: number, p: Partial<ShopDraft['hours'][number]>) => f.set('hours', f.v.hours.map((h, k) => (k === d ? { ...h, ...p } : h)));
  return <Col gap={10}>{f.err('hours') && <T v="s" color={C.bad}>{f.err('hours')}</T>}{[6, 0, 1, 2, 3, 4, 5].map((d) => { const h = f.v.hours[d]; return <Col key={d} gap={8} style={{ paddingVertical: 8, borderBottomWidth: 1, borderColor: C.border }}><Row wrap gap={12}><View style={{ width: 150 }}><Switch label={i.dayName(d)} value={h.open} onChange={(open) => up(d, { open })} /></View>{h.open ? <><View style={{ width: 136 }}><TimeField compact label={t('hours.opens')} value={h.from} onChange={(from) => up(d, { from })} /></View><View style={{ width: 136 }}><TimeField compact label={t('hours.closes')} value={h.to} onChange={(to) => up(d, { to })} /></View><Check label={t('hours.break')} value={!!h.breakFrom} onChange={(on) => up(d, on ? { breakFrom: '15:00', breakTo: '16:00' } : { breakFrom: undefined, breakTo: undefined })} />{h.breakFrom && <><View style={{ width: 136 }}><TimeField compact label={t('hours.break_from')} value={h.breakFrom} onChange={(breakFrom) => up(d, { breakFrom })} /></View><View style={{ width: 136 }}><TimeField compact label={t('hours.break_to')} value={h.breakTo ?? ''} onChange={(breakTo) => up(d, { breakTo })} /></View></>}</> : <T v="s" color={C.sub}>{t('open.closed')}</T>}</Row></Col>; })}
    <Button small kind="ghost" title={t('hours.copy')} onPress={() => { const src = f.v.hours.find((h) => h.open) ?? f.v.hours[0]; f.set('hours', f.v.hours.map((h) => (h.open ? { ...src } : h))); toast(t('hours.copied')); }} />
    <T v="s" w={600}>{t('hours.holidays')}</T><Row wrap><View style={{ minWidth: 180 }}><DateField value={day} onChange={(x) => { setDay(''); if (!f.v.holidays.includes(x)) f.set('holidays', [...f.v.holidays, x].sort()); }} placeholder={t('hours.add_holiday')} /></View>{f.v.holidays.map((x) => <Chip key={x} icon="x" text={i.date(x)} onPress={() => f.set('holidays', f.v.holidays.filter((y) => y !== x))} />)}</Row></Col>;
}
export function FulfilmentForm({ f }: F) {
  const i = useI18n(); const { t, loc } = i; const [from, setFrom] = useState('09:00'); const [to, setTo] = useState('12:00'); const cell = { flexGrow: 1, flexShrink: 1, flexBasis: 200 } as const; const moves = f.v.pickup || f.v.delivery;
  return <Col gap={14}><Switch label={t('sp.pickup')} hint={t('sp.pickup_sub')} value={f.v.pickup} onChange={(x) => f.set('pickup', x)} /><Switch label={t('sp.delivery')} hint={t('sp.delivery_sub')} value={f.v.delivery} onChange={(x) => f.set('delivery', x)} /><Switch label={t('sp.dropoff')} hint={t('sp.dropoff_sub')} value={f.v.dropoff} onChange={(x) => f.set('dropoff', x)} />{f.err('pickup') && <T v="s" color={C.bad}>{f.err('pickup')}</T>}
    {moves && <><Divider /><MultiSelect label={t('shop.areas')} {...f.bind('areas')} options={AREAS.map((a) => ({ key: a.key, label: `${loc(a.name)} · ${loc(CITIES.find((c) => c.key === a.city)?.name)}` }))} /><Field label={t('sp.slots')} error={f.err('slots')}><Row wrap>{f.v.slots.map((x) => <Chip key={x} on icon="x" text={i.slot(x)} onPress={() => f.set('slots', f.v.slots.filter((y) => y !== x))} />)}</Row><Row wrap><View style={{ width: 136 }}><TimeField compact label={t('filter.from')} value={from} onChange={setFrom} /></View><View style={{ width: 136 }}><TimeField compact label={t('filter.to')} value={to} onChange={setTo} /></View><IconButton icon="plus" bg={C.soft} color={C.to} label={t('sp.add_slot')} onPress={() => { const x = `${from}-${to}`; if (to <= from) return toast(t('v.hours'), 'bad'); if (!f.v.slots.includes(x)) f.set('slots', [...f.v.slots, x].sort()); }} /></Row></Field>
      <Row wrap gap={12} center={false}><View style={cell}><NumberInput label={t('fee.pickupFee')} suffix={t('egp')} {...f.bind('pickupFee')} /></View><View style={cell}><NumberInput label={t('fee.deliveryFee')} suffix={t('egp')} {...f.bind('deliveryFee')} /></View><View style={cell}><NumberInput label={t('fee.free')} hint={t('fee.free_sub')} suffix={t('egp')} {...f.bind('free')} /></View></Row></>}
    <Row wrap gap={12} center={false}><View style={cell}><NumberInput label={t('fee.minOrder')} suffix={t('egp')} {...f.bind('minOrder')} /></View><View style={cell}><NumberInput required label={t('sp.processing')} hint={t('sp.processing_sub')} {...f.bind('processing')} /></View></Row></Col>;
}
export function Payments({ f }: F) {
  const { t } = useI18n();
  return <Col gap={8}>{(['cod', 'cash_shop', 'card', 'instapay'] as PayMethod[]).map((m) => <Switch key={m} label={t(`pay.${m}`)} hint={t(`pay.${m}_shop`)} value={f.v.payments[m]} onChange={(on) => f.set('payments', { ...f.v.payments, [m]: on })} />)}{f.err('payments') && <T v="s" color={C.bad}>{f.err('payments')}</T>}{f.v.payments.instapay && <Input required ltr label={t('sp.instapay')} placeholder="shopname@instapay" {...f.bind('instapayAddress')} />}{f.v.payments.card && <Notice text={`${t('needs_integration')}: ${t('demo.gateway')}`} />}</Col>;
}
export function Availability({ f }: F) { const { t } = useI18n(); return <Col gap={8}><Switch label={t('sp.paused')} hint={t('sp.paused_sub')} value={f.v.paused} onChange={(x) => f.set('paused', x)} /><Switch label={t('sp.closed')} hint={t('sp.closed_sub')} value={f.v.closed} onChange={(x) => f.set('closed', x)} /><Row><Badge tone={f.v.closed || f.v.paused ? 'gray' : 'ok'} text={t(f.v.closed ? 'open.closed' : f.v.paused ? 'open.paused' : 'topbar.accepting')} /></Row></Col>; }
export const SECTION_VIEW: Record<SectionKey, (p: F) => React.ReactNode> = { general: General, branding: Branding, contact: Contact, location: Location, hours: Hours, fulfilment: FulfilmentForm, payments: Payments, availability: Availability };
export const Boxed = ({ children }: { children: React.ReactNode }) => <Card pad={20}>{children}</Card>;
