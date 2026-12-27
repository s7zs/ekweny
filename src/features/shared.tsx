import { useMemo, type ReactNode } from 'react';
import { Linking, View } from 'react-native';
import { useStore } from 'zustand';
import { patch, store, getState } from '@/data/store';
import { areaOf, CITIES } from '@/data/areas';
import { useI18n, type I18n, type Key } from '@/i18n';
import { distanceKm, openState } from '@/domain/orders';
import { rating } from '@/domain/analytics';
import { startingPrice } from '@/domain/pricing';
import type { Address, DB, Order, OrderItem, OrderStatus, PayMethod, PayStatus, PriceRule, Shop, Totals, Unit, User } from '@/domain/types';
import { C, Badge, Button, Card, Col, Divider, Icon, ItemArt, KV, LogoMark, Row, Segment, T, Tap, toast, type IconName, type Tone } from '@/ui';

export const useDb = (): DB => useStore(store, (s) => s.db);
export const useMe = (): User | undefined => useStore(store, (s) => s.db.users.find((u) => u.id === s.session?.userId));
/** For screens behind a guard, where a user is guaranteed. */
export const useUser = (): User => useMe() ?? (GONE as User);
const GONE = { id: '', role: 'customer', name: '', email: '', phone: '', passwordHash: '', createdAt: 0, verified: true, favorites: [], notifOff: [] };
export const useCart = () => { const db = useDb(); const me = useMe(); return db.carts.find((c) => c.userId === me?.id); };

export function LangSwitch() {
  const { lang } = useI18n();
  return <Segment value={lang} onChange={(l) => patch({ lang: l })} options={[{ key: 'en', label: 'English' }, { key: 'ar', label: 'العربية' }]} />;
}
export function Brand({ size = 36, light, name = true }: { size?: number; light?: boolean; name?: boolean }) {
  const { t } = useI18n();
  return <Row gap={10}><LogoMark size={size} />{name && <T w={700} color={light ? C.white : C.text} style={{ fontSize: size * 0.47, lineHeight: size * 0.8 }}>{t('brand')}</T>}</Row>;
}

// --- labels ---------------------------------------------------------------
export const unitLabel = (i: I18n, u: Unit) => i.t(`unit.${u}`);
export const priceText = (i: I18n, r: Pick<PriceRule, 'price' | 'unit'>) => (r.unit === 'quote' || r.price === null ? i.t('price.on_quote') : r.unit === 'fixed' ? i.money(r.price) : `${i.money(r.price)} / ${i.t(`per.${r.unit}`)}`);
export function qtyText(i: I18n, x: Pick<OrderItem, 'unit' | 'qty' | 'measure'>) {
  if (x.unit === 'kg') return `${i.num(x.measure?.weight ?? 0)} ${i.t('unit.kg')}`;
  if (x.unit === 'sqm') return `${x.qty > 1 ? `${i.num(x.qty)} × ` : ''}${i.num((x.measure?.width ?? 0) * (x.measure?.length ?? 0))} ${i.t('per.sqm')}`;
  if (x.unit === 'fixed' || x.unit === 'quote') return i.t(`unit.${x.unit}`);
  return `× ${i.num(x.qty)}`;
}
export const STATUS_TONE: Record<OrderStatus, Tone> = { pending: 'solid', confirmed: 'blue', picked_up: 'blue', received: 'blue', processing: 'blue', washing: 'blue', dry_cleaning: 'blue', ironing: 'blue', quality_check: 'blue', ready: 'blue', out_for_delivery: 'blue', delivered: 'ok', cancelled: 'bad', rejected: 'bad' };
export const StatusBadge = ({ s, collect }: { s: OrderStatus; collect?: boolean }) => { const { t } = useI18n(); return <Badge text={t(s === 'delivered' && collect ? 'status.collected' : s === 'ready' && collect ? 'status.ready_collect' : `status.${s}`)} tone={STATUS_TONE[s]} />; };
export const PayBadge = ({ s }: { s: PayStatus }) => { const { t } = useI18n(); return <Badge text={t(`paystatus.${s}`)} tone={s === 'paid' ? 'ok' : s === 'failed' ? 'bad' : 'gray'} />; };
export const PAY_ICON: Record<PayMethod, IconName> = { cod: 'hand-coins', cash_shop: 'banknote', card: 'credit-card', instapay: 'smartphone' };
export const statusText = (i: I18n, s: OrderStatus, outbound?: Order['outbound']) => i.t(s === 'delivered' && outbound === 'collect' ? 'status.collected' : s === 'ready' && outbound === 'collect' ? 'status.ready_collect' : `status.${s}`);

export const areaName = (i: I18n, k: string) => i.loc(areaOf(k)?.name) || k;
export const cityName = (i: I18n, k: string) => i.loc(CITIES.find((c) => c.key === k)?.name) || k;
export function addressLines(i: I18n, a: Address): string[] {
  return [`${i.t('addr.building_n', { n: a.building })}، ${a.street}`.replace('،', i.lang === 'ar' ? '،' : ','), [a.floor && i.t('addr.floor_n', { n: a.floor }), a.apartment && i.t('addr.apartment_n', { n: a.apartment })].filter(Boolean).join(i.lang === 'ar' ? '، ' : ', '), `${areaName(i, a.area)}${i.lang === 'ar' ? '، ' : ', '}${cityName(i, a.city)}`, a.landmark].filter(Boolean);
}
export const addressLabel = (i: I18n, a: Address) => a.label || i.t(`addr.${a.type}`);
export const shopAddress = (i: I18n, s: Shop) => i.list([[s.building, s.street].filter(Boolean).join(' '), areaName(i, s.area), cityName(i, s.city)].filter(Boolean));

// --- outside the app ------------------------------------------------------
export async function open(url: string, t: I18n['t']) { try { await Linking.openURL(url); } catch { toast(t('err.cannot_open'), 'bad'); } }
export const mapsUrl = (o: { lat?: number; lng?: number }, text: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(o.lat !== undefined ? `${o.lat},${o.lng}` : text)}`;
export function ContactButtons({ phone, email, small }: { phone?: string; email?: string; small?: boolean }) {
  const { t } = useI18n(); if (!phone && !email) return null;
  return <Row wrap gap={8}>{phone && <Button small={small} kind="secondary" icon="phone" title={t('call')} onPress={() => open(`tel:${phone}`, t)} />}{phone && /^\+201/.test(phone) && <Button small={small} kind="secondary" icon="message-circle" title={t('whatsapp')} onPress={() => open(`https://wa.me/${phone.slice(1)}`, t)} />}{email && <Button small={small} kind="secondary" icon="mail" title={t('email')} onPress={() => open(`mailto:${email}`, t)} />}</Row>;
}

// --- marketplace view model -----------------------------------------------
export interface ShopView { shop: Shop; avg: number; count: number; from: PriceRule | null; km: number | null; state: ReturnType<typeof openState>; kinds: string[]; serviceNames: string[]; search: string; maxPrice: number }
/** Public projection of a shop: only what customers may see. */
export function useShops(): ShopView[] {
  const db = useDb(); const me = useMe(); const i = useI18n();
  return useMemo(() => {
    const here = db.addresses.find((a) => a.userId === me?.id && a.isDefault);
    return db.shops.filter((s) => s.status === 'published').map((shop) => {
      const r = rating(db.reviews.filter((x) => x.shopId === shop.id));
      const products = db.products.filter((p) => p.shopId === shop.id && p.active && !p.archived); const ids = new Set(products.map((p) => p.id));
      const services = db.services.filter((s) => s.shopId === shop.id && s.active); const sids = new Set(services.map((s) => s.id));
      const rules = db.prices.filter((x) => x.shopId === shop.id && x.enabled && ids.has(x.productId) && sids.has(x.serviceId));
      const kinds = services.map((s) => s.kind); if (products.some((p) => p.art === 'mat')) kinds.push('mats');
      return { shop, avg: r.avg, count: r.count, from: startingPrice(rules), km: here ? distanceKm(here, shop) : null, state: openState(shop), kinds, serviceNames: services.map((s) => i.loc(s.name)), maxPrice: Math.max(0, ...rules.map((x) => x.price ?? 0)),
        search: [shop.name.en, shop.name.ar, areaOf(shop.area)?.name.en, areaOf(shop.area)?.name.ar, ...services.flatMap((s) => [s.name.en, s.name.ar]), ...products.flatMap((p) => [p.name.en, p.name.ar])].join(' ').toLowerCase() };
    });
  }, [db.shops, db.reviews, db.products, db.services, db.prices, db.addresses, me?.id, i]);
}

// --- order pieces ---------------------------------------------------------
export function Breakdown({ t: x, estimated, couponCode, taxPercent = 0 }: { t: Totals; estimated?: boolean; couponCode?: string; taxPercent?: number }) {
  const i = useI18n(); const { t, money } = i;
  return <Col gap={0}><KV k={t('sum.subtotal')} v={money(x.subtotal)} />{x.discount > 0 && <KV k={couponCode ? t('sum.discount_code', { code: couponCode }) : t('sum.discount')} v={`-${money(x.discount)}`} tone={C.ok} />}<KV k={t('sum.pickup')} v={x.pickupFee ? money(x.pickupFee) : t('free')} /><KV k={t('sum.delivery')} v={x.deliveryFee ? money(x.deliveryFee) : t('free')} />{x.extra > 0 && <KV k={t('sum.extra')} v={money(x.extra)} />}{x.tax > 0 && <KV k={t('sum.tax', { p: taxPercent })} v={money(x.tax)} />}<Divider style={{ marginVertical: 8 }} /><KV strong k={t(estimated ? 'sum.total_est' : 'sum.total')} v={money(x.total)} />{estimated && <T v="c">{t('sum.est_note')}</T>}</Col>;
}
export function ItemRow({ x, end }: { x: OrderItem; end?: ReactNode }) {
  const i = useI18n(); const { t, loc, money } = i;
  const extra = [x.variant && loc(x.variant.name), ...x.addons.map((a) => `${loc(a.name)} +${money(a.price)}`), x.extraCharge > 0 && `${t('sum.extra')} +${money(x.extraCharge)}`].filter(Boolean) as string[];
  return (
    <Row gap={12} center={false}><ItemArt art={x.art} image={x.image} size={52} /><Col gap={1} style={{ flex: 1 }}><T w={600}>{loc(x.productName)}</T><T v="s" color={C.to} w={500}>{loc(x.serviceName)}</T><T v="c">{`${qtyText(i, x)} · ${x.unit === 'quote' ? t('price.approved_quote') : priceText(i, { price: x.unitPrice, unit: x.unit })}`}</T>{extra.length > 0 && <T v="c">{i.list(extra)}</T>}{!!x.stain && <T v="c">{`${t('item.stains')}: ${x.stain}`}</T>}{!!x.note && <T v="c">{`${t('item.note')}: ${x.note}`}</T>}{x.estimated && <Badge text={t('price.estimated')} tone="gray" style={{ marginTop: 4 }} />}</Col><Col gap={2} style={{ alignItems: 'flex-end' }}><T v="s" w={600}>{money(x.total)}</T>{x.discount > 0 && <T v="c" color={C.ok}>{`-${money(x.discount)}`}</T>}{end}</Col></Row>
  );
}
export const FulfilRow = ({ icon, title, lines }: { icon: IconName; title: string; lines: string[] }) => <Row gap={12} center={false}><View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} size={19} color={C.to} /></View><Col gap={1} style={{ flex: 1 }}><T v="s" w={600}>{title}</T>{lines.filter(Boolean).map((l, k) => <T key={k} v="s" color={C.sub} style={{ fontSize: 13 }}>{l}</T>)}</Col></Row>;
export function Fulfilment({ o, shop }: { o: Order; shop?: Shop }) {
  const i = useI18n(); const { t, date, slot } = i; const at = shop ? shopAddress(i, shop) : '';
  return <Col gap={14}><FulfilRow icon={o.inbound === 'pickup' ? 'truck' : 'store'} title={t(o.inbound === 'pickup' ? 'ful.pickup' : 'ful.dropoff')} lines={[`${date(o.pickupDate, 'long')} · ${slot(o.pickupSlot)}`, ...(o.pickupAddress ? addressLines(i, o.pickupAddress) : [at]), o.instructions]} /><FulfilRow icon={o.outbound === 'delivery' ? 'package' : 'store'} title={t(o.outbound === 'delivery' ? 'ful.delivery' : 'ful.collect')} lines={[`${date(o.deliveryDate, 'long')} · ${slot(o.deliverySlot)}`, ...(o.deliveryAddress ? addressLines(i, o.deliveryAddress) : [at]), o.deliveryInstructions]} /></Col>;
}
export const CancelText = ({ o }: { o: Order }) => { const { t } = useI18n(); return o.reason ? <T v="s" color={C.sub}>{`${t('order.reason')}: ${o.reason}`}</T> : null; };
export function ChoiceTile({ on, onPress, icon, title, body }: { on: boolean; onPress: () => void; icon: IconName; title: string; body: string }) {
  return <Tap role="radio" selected={on} label={title} onPress={onPress} style={(s) => ({ flex: 1, minWidth: 150, gap: 6, padding: 14, borderRadius: 16, borderWidth: on ? 2 : 1, borderColor: on ? C.primary : s.hovered ? C.mid : C.border, backgroundColor: on ? C.softer : C.card })}><Row between><View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: on ? C.primary : C.soft, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} size={19} color={on ? C.white : C.to} /></View>{on && <Icon name="circle-check" size={20} color={C.primary} />}</Row><T w={600}>{title}</T><T v="c">{body}</T></Tap>;
}
export const MiniLink = ({ k, onPress }: { k: Key; onPress: () => unknown }) => { const { t } = useI18n(); return <Tap role="link" label={t(k)} onPress={onPress} style={{ paddingVertical: 4 }}><T v="s" w={600} color={C.to} style={{ fontSize: 13 }}>{t(k)}</T></Tap>; };
export const SummaryCard = ({ children }: { children: ReactNode }) => <Card>{children}</Card>;
export { getState };
