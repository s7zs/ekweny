import { useState } from 'react';
import { View } from 'react-native';
import { customer } from '@/api';
import { priceCart } from '@/api/customer';
import { usesQty } from '@/domain/pricing';
import type { CartLine } from '@/domain/types';
import { Breakdown, ItemRow, useCart, useDb } from '@/features/shared';
import { useI18n } from '@/i18n';
import { go, goTop } from '@/lib/nav';
import { Badge, Button, C, Card, Col, confirm, Divider, Empty, IconButton, Input, LinkText, Notice, Page, Row, Segment, Stepper, T, useRun } from '@/ui';
export default function CartScreen() {
  const i = useI18n(); const { t, loc, money } = i; const db = useDb(); const cart = useCart(); const run = useRun(); const [code, setCode] = useState(''); const [err, setErr] = useState<string>(); const [by, setBy] = useState<'product' | 'service'>('service');
  if (!cart?.lines.length) return <Page load title={t('cart.title')} backTo="/home"><Empty title={t('cart.empty')} body={t('cart.empty_sub')} action={t('shops.browse')} onAction={() => goTop('/shops')} /></Page>;
  const p = priceCart(db, cart, { inbound: 'pickup', outbound: 'delivery' }); const s = p.shop; const short = s.minOrder - p.totals.subtotal;
  const name = (l: CartLine) => loc(by === 'service' ? db.services.find((x) => x.id === l.serviceId)?.name : db.products.find((x) => x.id === l.productId)?.name);
  const groups = [...new Set(p.lines.map((l) => name(l.line)))].map((g) => ({ g, lines: p.lines.filter((l) => name(l.line) === g) }));
  const apply = async () => { setErr(undefined); if (!code.trim()) return setErr(t('v.required')); const r = await run(() => customer.applyCoupon(code), { ok: 'coupon.applied', onError: (c) => { if (c.startsWith('coupon_')) { setErr(t(`err.${c}` as 'err.coupon_expired', { min: money(db.coupons.find((x) => x.shopId === s.id && x.code === code.trim().toUpperCase())?.minOrder ?? 0) })); return true; } } }); if (r.ok) setCode(''); };
  return (
    <Page title={t('cart.title')} sub={loc(s.name)} backTo={`/shop/${s.id}`} actions={<Button small kind="ghost" title={t('cart.clear')} onPress={async () => { if (await confirm({ title: t('cart.clear_q'), body: t('cart.clear_sub'), ok: t('cart.clear'), danger: true })) await run(() => customer.clearCart()); }} />}
      footer={<Row between gap={16}><Col gap={0}><T v="c">{t(p.estimated ? 'sum.total_est' : 'sum.total')}</T><T v="h3" w={700}>{money(p.totals.total)}</T></Col><Button title={t('cart.checkout')} disabled={!p.valid || short > 0 || !!p.couponProblem} onPress={() => go('/checkout')} /></Row>}>
      {short > 0 && <Notice icon="info" text={t('cart.below_min', { m: money(s.minOrder), d: money(short) })} />}
      {!p.valid && <Notice tone="bad" icon="circle-alert" text={t('cart.invalid')} />}
      <Row wrap gap={18} center={false}>
        <Col gap={14} style={{ flexGrow: 2, flexShrink: 1, flexBasis: 340 }}>
          <Row between wrap><T v="s" color={C.sub}>{i.count(cart.lines.length, 'item')}</T><Segment value={by} onChange={setBy} options={[{ key: 'service', label: t('cart.by_service') }, { key: 'product', label: t('cart.by_product') }]} /></Row>
          {groups.map(({ g, lines }) => <Card key={g}><Col gap={14}><T v="s" w={600} color={C.to}>{g || t('cart.unavailable')}</T>{lines.map(({ line, item, problem }, k) => <View key={line.id} style={{ gap: 10 }}>{k > 0 && <Divider />}
            {item ? <ItemRow x={{ ...item, id: line.id }} /> : <Row between><T w={600}>{loc(db.products.find((x) => x.id === line.productId)?.name) || t('cart.unavailable')}</T><Badge tone="bad" text={t(`err.line_${problem}` as 'err.line_unavailable')} /></Row>}
            <Row between>{item && usesQty(item.unit) && !line.quoteId ? <Stepper small label={t('qty')} value={line.qty} onChange={(qty) => run(() => customer.updateLine(line.id, { qty }))} /> : <View />}<Row gap={2}>{item && !line.quoteId && <IconButton size={38} icon="pencil" color={C.sub} label={t('edit')} onPress={() => go(`/product/${line.productId}?line=${line.id}`)} />}<IconButton size={38} icon="trash-2" color={C.sub} label={t('remove')} onPress={() => run(() => customer.removeLine(line.id), { ok: 'cart.removed' })} /></Row></Row></View>)}</Col></Card>)}
          <LinkText text={t('cart.add_more')} onPress={() => go(`/shop/${s.id}?tab=products`)} />
        </Col>
        <Col gap={14} style={{ flexGrow: 1, flexShrink: 1, flexBasis: 290 }}>
          <Card><Col gap={10}><T w={600}>{t('coupon.title')}</T>{cart.couponCode ? <><Row between><Badge icon="ticket-percent" text={cart.couponCode} tone={p.couponProblem ? 'bad' : 'ok'} /><LinkText text={t('remove')} onPress={() => run(() => customer.removeCoupon())} /></Row>{p.couponProblem && <T v="c" color={C.bad}>{t(`err.coupon_${p.couponProblem}`, { min: '' })}</T>}</> : <Row center={false}><View style={{ flex: 1 }}><Input ltr value={code} onChange={(x) => setCode(x.toUpperCase())} placeholder={t('coupon.placeholder')} error={err} onSubmit={apply} /></View><Button kind="soft" title={t('apply')} onPress={apply} style={{ minHeight: 48 }} /></Row>}</Col></Card>
          <Card><Breakdown t={p.totals} couponCode={p.coupon?.code} taxPercent={s.taxPercent} estimated={p.estimated} /><T v="c" style={{ marginTop: 6 }}>{t('cart.fees_note')}</T></Card>
        </Col>
      </Row>
    </Page>
  );
}
