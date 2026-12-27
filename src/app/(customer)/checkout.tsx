import type { ReactNode } from 'react';
import { useState } from 'react';
import { View } from 'react-native';
import { customer } from '@/api';
import { priceCart } from '@/api/customer';
import { addDays, fromISO, toISO } from '@/domain/orders';
import type { PayMethod } from '@/domain/types';
import { addressLabel, addressLines, areaName, Breakdown, ChoiceTile, FulfilRow, ItemRow, PAY_ICON, shopAddress, useCart, useDb, useUser } from '@/features/shared';
import { SlotPicker } from '@/features/slot-picker';
import { useI18n, type Key } from '@/i18n';
import { go, goTop, reset } from '@/lib/nav';
import { useParam } from '@/lib/params';
import { Bar, Button, C, Card, Check, Col, Divider, Empty, Input, LinkText, NetworkError, Notice, Page, Radio, Row, T, useBp, useRun } from '@/ui';

const STEPS = ['cart', 'pickup', 'pickup_time', 'delivery', 'payment', 'summary', 'confirm'] as const;
export default function CheckoutScreen() {
  const i = useI18n(); const { t, loc, money } = i; const db = useDb(); const me = useUser(); const cart = useCart(); const run = useRun(); const { desktop } = useBp();
  const shop = db.shops.find((s) => s.id === cart?.shopId); const mine = db.addresses.filter((a) => a.userId === me.id); const def = mine.find((a) => a.isDefault)?.id ?? '';
  const [step, setStep] = useState(0); const [tried, setTried] = useState(false); const [failed, setFailed] = useState<'' | 'payment' | 'network'>(''); const [agree, setAgree] = useState(false);
  const [f, setF] = useState({ inbound: (shop?.pickup ? 'pickup' : 'dropoff') as 'pickup' | 'dropoff', outbound: (shop?.delivery ? 'delivery' : 'collect') as 'delivery' | 'collect', pickupAddressId: def, deliveryAddressId: '', pickupDate: '', pickupSlot: '', deliveryDate: '', deliverySlot: '', instructions: mine.find((a) => a.id === def)?.instructions ?? '', deliveryInstructions: '', method: '' as PayMethod | '', cardId: db.cards.find((c) => c.userId === me.id && c.isDefault)?.id ?? '', payRef: '' });
  const set = (p: Partial<typeof f>) => setF((o) => ({ ...o, ...p }));
  // A card or address added on the way through is the one the customer wants to use.
  useParam(db.cards.filter((c) => c.userId === me.id).at(-1)?.id, (cardId) => set({ cardId }));
  useParam(mine.at(-1)?.id, (id) => set(step === 1 ? { pickupAddressId: id } : { deliveryAddressId: id }));
  if (!cart?.lines.length || !shop) return <Page title={t('checkout.title')} backTo="/cart"><Empty title={t('cart.empty')} action={t('shops.browse')} onAction={() => goTop('/shops')} /></Page>;
  const p = priceCart(db, cart, f); const cards = db.cards.filter((c) => c.userId === me.id);
  const pickId = mine.some((a) => a.id === f.pickupAddressId) ? f.pickupAddressId : def; const dropId = mine.some((a) => a.id === f.deliveryAddressId) ? f.deliveryAddressId : pickId || def; const cardId = cards.some((c) => c.id === f.cardId) ? f.cardId : cards[0]?.id ?? '';
  const pick = mine.find((a) => a.id === pickId); const drop = mine.find((a) => a.id === dropId); const covers = (a?: typeof pick) => !!a && shop.areas.includes(a.area);
  const hours = Math.max(0, ...cart.lines.map((l) => db.prices.find((r) => r.productId === l.productId && r.serviceId === l.serviceId)?.hours ?? db.services.find((s) => s.id === l.serviceId)?.hours ?? shop.processingHours));
  const ready = f.pickupDate ? toISO(addDays(fromISO(f.pickupDate), Math.max(1, Math.ceil(hours / 24)))) : undefined;
  const allowed = (m: PayMethod) => (m === 'cod' ? f.outbound === 'delivery' : m === 'cash_shop' ? f.inbound === 'dropoff' || f.outbound === 'collect' : true);
  const methods = (Object.keys(shop.payments) as PayMethod[]).filter((m) => shop.payments[m]); const method = f.method && allowed(f.method) ? f.method : '';
  const problem: Key | undefined = [
    !p.valid ? 'cart.invalid' : p.totals.subtotal < shop.minOrder ? 'checkout.below_min' : p.couponProblem ? 'checkout.coupon' : undefined,
    f.inbound === 'pickup' ? (!pick ? 'err.address_required' : !covers(pick) ? 'err.area_not_covered' : undefined) : undefined,
    !f.pickupDate ? 'v.date' : !f.pickupSlot ? 'v.slot' : undefined,
    f.outbound === 'delivery' && !drop ? 'err.address_required' : f.outbound === 'delivery' && !covers(drop) ? 'err.area_not_covered' : !f.deliveryDate ? 'v.date' : !f.deliverySlot ? 'v.slot' : undefined,
    !method ? 'v.method' : method === 'card' && !cardId ? 'err.card_required' : method === 'instapay' && !f.payRef.trim() ? 'err.payref_required' : undefined,
    undefined, !agree ? 'v.confirm_order' : undefined,
  ][step] as Key | undefined;
  const move = (n: number) => { setTried(false); setStep(n); };
  const place = async () => {
    const r = await run(() => customer.placeOrder({ ...f, pickupAddressId: pickId, deliveryAddressId: dropId, cardId, method: method as PayMethod, expectedTotal: p.totals.total }), { onError: (c) => { if (c === 'payment_failed') { setFailed('payment'); return true; } if (c === 'network') { setFailed('network'); return true; } if (c === 'total_changed' || c === 'cart_changed') move(0); if (c === 'slot_unavailable') move(2); } });
    if (r.ok) reset(`/confirmed/${r.value}`);
  };
  const next = () => { setTried(true); if (problem) return; if (step === 6) return place(); move(step + 1); };
  if (failed === 'network') return <Page title={t('checkout.title')}><Notice tone="bad" icon="circle-x" text={t('checkout.not_placed')} /><NetworkError onRetry={() => { setFailed(''); return place(); }} /><Row style={{ justifyContent: 'center' }}><Button kind="ghost" title={t('checkout.back')} onPress={() => setFailed('')} /></Row></Page>;
  if (failed === 'payment') return <Page title={t('checkout.title')}><Empty art="bag" title={t('payfail.title')} body={t('payfail.body')} action={t('retry')} icon="refresh-cw" onAction={() => { setFailed(''); return place(); }} /><Row style={{ justifyContent: 'center' }}><Button kind="secondary" icon="credit-card" title={t('payfail.change')} onPress={() => { setFailed(''); move(4); }} /></Row></Page>;
  const addressList = (value: string, onPick: (id: string) => void) => <Col gap={10}>{mine.map((a) => <Radio key={a.id} icon={a.type === 'home' ? 'house' : a.type === 'work' ? 'briefcase' : 'map-pin'} on={value === a.id} title={addressLabel(i, a)} sub={covers(a) ? addressLines(i, a).join(' · ') : `${addressLines(i, a)[0]} · ${t('checkout.not_covered')}`} onPress={() => onPick(a.id)} />)}{!mine.length && <Empty compact title={t('addr.none')} body={t('addr.none_sub')} />}<Button kind="soft" icon="plus" title={t('addr.add')} onPress={() => go('/address')} /></Col>;
  const collectAt = <Card><FulfilRow icon="store" title={loc(shop.name)} lines={[shopAddress(i, shop), i.phone(shop.phone)]} /></Card>;
  const row = (title: string, to: number, body: ReactNode) => <Card><Row between><T w={600}>{title}</T><LinkText text={t('edit')} onPress={() => move(to)} /></Row>{body}</Card>;
  return (
    <Page title={t('checkout.title')} sub={loc(shop.name)} backTo="/cart" footer={<Row between gap={12}>{step > 0 ? <Button kind="secondary" title={t('back')} onPress={() => move(step - 1)} /> : <Col gap={0}><T v="c">{t(p.estimated ? 'sum.total_est' : 'sum.total')}</T><T w={700}>{money(p.totals.total)}</T></Col>}<Button title={step === 6 ? t('checkout.place', { m: money(p.totals.total) }) : t('next')} onPress={next} /></Row>}>
      <Col gap={8}><Row between><T v="h3">{t(`checkout.s.${STEPS[step]}`)}</T><T v="c">{t('step_of', { n: step + 1, m: 7 })}</T></Row><Bar value={(step + 1) / 7} h={6} /></Col>
      {tried && problem && <Notice tone="bad" icon="circle-alert" text={t(problem, { m: money(shop.minOrder) })} />}
      <Row wrap gap={18} center={false}><Col gap={16} style={{ flexGrow: 2, flexShrink: 1, flexBasis: 320 }}>
        {step === 0 && <><Card><Col gap={14}>{p.lines.map((l, k) => <View key={l.line.id} style={{ gap: 14 }}>{k > 0 && <Divider />}{l.item ? <ItemRow x={{ ...l.item, id: l.line.id, discount: p.perItem[k] ?? 0 }} /> : <T color={C.bad}>{t('cart.unavailable')}</T>}</View>)}</Col></Card><LinkText text={t('cart.edit')} onPress={() => go('/cart')} /></>}
        {step === 1 && <><Row gap={12} center={false} wrap>{shop.pickup && <ChoiceTile on={f.inbound === 'pickup'} icon="truck" title={t('ful.pickup')} body={shop.pickupFee ? t('ful.pickup_sub', { m: money(shop.pickupFee) }) : t('ful.pickup_free')} onPress={() => set({ inbound: 'pickup' })} />}{shop.dropoff && <ChoiceTile on={f.inbound === 'dropoff'} icon="store" title={t('ful.dropoff')} body={t('ful.dropoff_sub')} onPress={() => set({ inbound: 'dropoff' })} />}</Row>{f.inbound === 'pickup' ? <>{addressList(pickId, (id) => set({ pickupAddressId: id, instructions: mine.find((a) => a.id === id)?.instructions ?? '' }))}<T v="c">{t('checkout.covers', { a: i.list(shop.areas.map((a) => areaName(i, a))) })}</T></> : collectAt}</>}
        {step === 2 && <><SlotPicker shop={shop} label={t(f.inbound === 'pickup' ? 'checkout.pickup_date' : 'checkout.dropoff_date')} from={toISO(new Date())} date={f.pickupDate} slot={f.pickupSlot} onChange={(pickupDate, pickupSlot) => set({ pickupDate, pickupSlot, deliveryDate: '', deliverySlot: '' })} /><Input multiline label={t('checkout.instructions')} placeholder={t('checkout.instructions_ph')} value={f.instructions} onChange={(instructions) => set({ instructions })} max={300} /></>}
        {step === 3 && <><Row gap={12} center={false} wrap>{shop.delivery && <ChoiceTile on={f.outbound === 'delivery'} icon="package" title={t('ful.delivery')} body={p.totals.deliveryFee || f.outbound !== 'delivery' ? t('ful.delivery_sub', { m: money(shop.deliveryFee) }) : t('ful.delivery_free')} onPress={() => set({ outbound: 'delivery' })} />}<ChoiceTile on={f.outbound === 'collect'} icon="store" title={t('ful.collect')} body={t('ful.collect_sub')} onPress={() => set({ outbound: 'collect' })} /></Row>{f.outbound === 'delivery' ? addressList(dropId, (id) => set({ deliveryAddressId: id })) : collectAt}<Notice icon="clock" text={t('checkout.ready', { d: i.duration(hours) })} /><SlotPicker shop={shop} label={t(f.outbound === 'delivery' ? 'checkout.delivery_date' : 'checkout.collect_date')} from={ready} date={f.deliveryDate} slot={f.deliverySlot} onChange={(deliveryDate, deliverySlot) => set({ deliveryDate, deliverySlot })} /><Input multiline label={t('checkout.delivery_instructions')} value={f.deliveryInstructions} onChange={(deliveryInstructions) => set({ deliveryInstructions })} max={300} /></>}
        {step === 4 && <>{methods.map((m) => <Radio key={m} icon={PAY_ICON[m]} on={method === m} disabled={!allowed(m)} title={t(`pay.${m}`)} sub={t(allowed(m) ? `pay.${m}_sub` : `pay.${m}_na` as Key)} onPress={() => set({ method: m })} />)}
          {method === 'card' && <Col gap={10}><Notice text={`${t('demo.tag')}: ${t('demo.card')}`} />{cards.map((c) => <Radio key={c.id} icon="credit-card" on={cardId === c.id} title={`${t(`card.${c.brand}`)} \u2066•••• ${c.last4}\u2069`} sub={t('card.exp', { e: c.expiry })} onPress={() => set({ cardId: c.id })} />)}<Button kind="soft" icon="plus" title={t('card.add')} onPress={() => go('/payments?add=1')} /></Col>}
          {method === 'instapay' && <Card><Col gap={12}><T v="s">{t('pay.instapay_steps', { m: money(p.totals.total) })}</T><T w={700} selectable>{`\u2066${shop.instapayAddress}\u2069`}</T><Input required ltr label={t('pay.ref')} value={f.payRef} onChange={(payRef) => set({ payRef })} hint={t('pay.ref_hint')} /></Col></Card>}</>}
        {step === 5 && <>{row(t('checkout.s.cart'), 0, <Col gap={12} style={{ marginTop: 6 }}>{p.lines.map((l, k) => l.item && <ItemRow key={l.line.id} x={{ ...l.item, id: l.line.id, discount: p.perItem[k] ?? 0 }} />)}</Col>)}
          {row(t(f.inbound === 'pickup' ? 'ful.pickup' : 'ful.dropoff'), 1, <Col gap={0}><T v="s">{`${i.date(f.pickupDate, 'long')} · ${i.slot(f.pickupSlot)}`}</T><T v="s" color={C.sub}>{f.inbound === 'pickup' && pick ? addressLines(i, pick).join(' · ') : shopAddress(i, shop)}</T>{!!f.instructions && <T v="c">{f.instructions}</T>}</Col>)}
          {row(t(f.outbound === 'delivery' ? 'ful.delivery' : 'ful.collect'), 3, <Col gap={0}><T v="s">{`${i.date(f.deliveryDate, 'long')} · ${i.slot(f.deliverySlot)}`}</T><T v="s" color={C.sub}>{f.outbound === 'delivery' && drop ? addressLines(i, drop).join(' · ') : shopAddress(i, shop)}</T></Col>)}
          {row(t('checkout.s.payment'), 4, <T v="s">{method ? t(`pay.${method}`) : ''}</T>)}</>}
        {step === 6 && <><Card><Col gap={8} style={{ alignItems: 'center' }}><T v="s" color={C.sub}>{t(p.estimated ? 'sum.total_est' : 'sum.total')}</T><T v="h1">{money(p.totals.total)}</T><T v="s">{method ? t(`pay.${method}`) : ''}</T></Col></Card>{p.estimated && <Notice icon="scale" text={t('sum.est_note')} />}<Notice text={t('checkout.cancel_note')} /><Check value={agree} onChange={setAgree} label={t('checkout.agree')} /></>}
      </Col>{(desktop || step === 5) && <Col style={{ flexGrow: 1, flexShrink: 1, flexBasis: 290 }}><Card><T w={600} style={{ marginBottom: 8 }}>{t('sum.title')}</T><Breakdown t={p.totals} couponCode={p.coupon?.code} taxPercent={shop.taxPercent} estimated={p.estimated} /></Card></Col>}</Row>
    </Page>
  );
}
