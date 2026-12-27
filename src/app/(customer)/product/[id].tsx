import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { customer } from '@/api';
import { acceptsOrders } from '@/domain/orders';
import { billableUnits, certainty, priceLine, usesQty } from '@/domain/pricing';
import type { CartLine } from '@/domain/types';
import { priceText, unitLabel, useCart, useDb } from '@/features/shared';
import { useI18n } from '@/i18n';
import { back, go, goTop, setDirty } from '@/lib/nav';
import { num } from '@/lib/validate';
import { ask, Badge, Button, C, Card, Check, Chip, Col, Empty, Input, ItemArt, KV, Notice, NumberInput, Page, Radio, Row, Section, Stepper, svcIcon, T, useBp, useRun } from '@/ui';

/** Product details, service selection and cart-line editing (?line=) share this screen. */
export default function ProductScreen() {
  const p = useLocalSearchParams<{ id: string; service?: string; line?: string }>(); const i = useI18n(); const { t, loc, money } = i; const db = useDb(); const cart = useCart(); const run = useRun(); const { mobile } = useBp();
  const line = cart?.lines.find((l) => l.id === p.line);
  const product = db.products.find((x) => x.id === p.id && x.active && !x.archived); const shop = db.shops.find((s) => s.id === product?.shopId && s.status === 'published');
  const rules = db.prices.filter((r) => r.productId === p.id && r.enabled && db.services.some((s) => s.id === r.serviceId && s.active));
  const [sid, setSid] = useState(line?.serviceId ?? (rules.some((r) => r.serviceId === p.service) ? p.service! : '')); const [qty, setQty] = useState(line?.qty ?? 1); const [variant, setVariant] = useState(line?.variantId ?? product?.variants[0]?.id); const [addons, setAddons] = useState<string[]>(line?.addonIds ?? []);
  const [note, setNote] = useState(line?.note ?? ''); const [stain, setStain] = useState(line?.stain ?? ''); const [w, setW] = useState(String(line?.measure?.width ?? '')); const [l, setL] = useState(String(line?.measure?.length ?? '')); const [kg, setKg] = useState(String(line?.measure?.weight ?? '')); const [tried, setTried] = useState(false);
  if (!product || !shop) return <Page title="" backTo="/shops"><Empty title={t('product.gone')} body={t('product.gone_sub')} action={t('shops.browse')} onAction={() => goTop('/shops')} /></Page>;
  const rule = rules.find((r) => r.serviceId === sid); const service = db.services.find((s) => s.id === sid); const unit = rule?.unit; const measured = unit === 'kg' || unit === 'sqm';
  const measure = unit === 'sqm' ? { width: num(w) || 0, length: num(l) || 0 } : unit === 'kg' ? { weight: num(kg) || 0 } : undefined;
  const need = !!unit && measured && billableUnits(unit, qty, measure) <= 0;
  const chosen = product.addons.filter((a) => addons.includes(a.id));
  const total = rule && rule.price !== null && unit !== 'quote' ? priceLine({ unit: rule.unit, unitPrice: rule.price, qty, measure, variantDelta: product.variants.find((v) => v.id === variant)?.delta, addons: chosen, extraCharge: service?.extraCharge }) : null;
  const data = (): Omit<CartLine, 'id'> => ({ productId: product.id, serviceId: sid, qty: usesQty(rule!.unit) ? qty : 1, measure, variantId: variant, addonIds: addons, note: note.trim(), stain: stain.trim() });
  const add = async () => {
    setTried(true); if (!rule || need) return;
    if (line) { const r = await run(() => customer.updateLine(line.id, { ...data() }), { ok: 'cart.updated' }); if (r.ok) await back('/cart'); return; }
    let r = await run(() => customer.addToCart(shop.id, data()), { ok: 'cart.added', onError: (c) => c === 'cart_other_shop' });
    if (!r.ok && r.code === 'cart_other_shop') {
      const other = db.shops.find((s) => s.id === cart?.shopId);
      if (!(await ask({ title: t('cart.other_title'), body: t('cart.other_body', { a: other?.name, b: shop.name }), ok: t('cart.other_ok') })).ok) return;
      r = await run(() => customer.addToCart(shop.id, data(), true), { ok: 'cart.added' });
    }
    if (r.ok) { setDirty(false); await back(`/shop/${shop.id}`); }
  };
  const quote = unit === 'quote' && !line?.quoteId; const open = acceptsOrders(shop);
  return (
    <Page load title={loc(product.name)} sub={loc(shop.name)} backTo={`/shop/${shop.id}`} footer={
      <Row between gap={16}><Col gap={0} style={{ flexShrink: 1 }}><T v="c">{t(rule ? (certainty(rule.unit) === 'estimated' ? 'sum.total_est' : quote ? 'price.type' : 'sum.item_total') : 'product.choose_service')}</T><T v="h3" w={700}>{quote ? t('price.on_quote') : total && !need ? money(total.total) : '—'}</T></Col>
        {quote ? <Button icon="message-circle" title={t('quote.request')} disabled={!open} onPress={() => go(`/quote?product=${product.id}&service=${sid}`)} /> : <Button icon={line ? 'check' : 'shopping-bag'} disabled={!sid || (!open && !line)} title={t(line ? 'save_changes' : open ? 'cart.add' : 'open.paused')} onPress={add} />}</Row>}>
      <Row wrap gap={18} center={false}>
        <Col gap={14} style={{ flexGrow: 1, flexShrink: 1, flexBasis: 300 }}><Card style={{ alignItems: 'center', backgroundColor: C.softer }}><ItemArt art={product.art} image={product.image} size={mobile ? 170 : 240} /></Card><Card><Col gap={6}><T v="h3">{loc(product.name)}</T><T v="s" color={C.sub}>{loc(product.description)}</T>{!!loc(product.care) && <Notice icon="info" text={`${t('product.care')}: ${loc(product.care)}`} />}</Col></Card></Col>
        <Col gap={20} style={{ flexGrow: 2, flexShrink: 1, flexBasis: 320 }}>
          <Section title={t('product.choose_service')} gap={10}>{rules.map((r) => { const s = db.services.find((x) => x.id === r.serviceId)!; return <Radio key={r.id} on={sid === r.serviceId} onPress={() => setSid(r.serviceId)} icon={svcIcon(s.icon)} title={loc(s.name)} sub={`${i.duration(r.hours ?? s.hours)}${r.note ? ` · ${r.note}` : ''}`} end={<Col gap={2} style={{ alignItems: 'flex-end' }}><T v="s" w={700} color={C.to}>{priceText(i, r)}</T>{certainty(r.unit) === 'estimated' && <Badge tone="gray" text={t('price.estimated')} />}</Col>} />; })}</Section>
          {rule && !quote && <>
            {product.variants.length > 0 && <Section title={t('product.option')} gap={8}><Row wrap>{product.variants.map((v) => <Chip key={v.id} on={variant === v.id} text={v.delta ? `${loc(v.name)} (+${money(v.delta)})` : loc(v.name)} onPress={() => setVariant(v.id)} />)}</Row></Section>}
            {unit === 'sqm' && <Section title={t('product.size')} gap={8}><Row gap={12} center={false}><View style={{ flex: 1 }}><NumberInput label={t('product.width')} suffix={t('unit.m')} value={w} onChange={setW} error={tried && !(num(w) > 0) ? t('v.positive') : undefined} /></View><View style={{ flex: 1 }}><NumberInput label={t('product.length')} suffix={t('unit.m')} value={l} onChange={setL} error={tried && !(num(l) > 0) ? t('v.positive') : undefined} /></View></Row><Notice icon="ruler" text={t('product.size_note')} /></Section>}
            {unit === 'kg' && <Section title={t('product.weight')} gap={8}><Row wrap>{[3, 5, 8, 12].map((n) => <Chip key={n} on={num(kg) === n} text={`${i.num(n)} ${t('unit.kg')}`} onPress={() => setKg(String(n))} />)}</Row><NumberInput label={t('product.weight_est')} suffix={t('unit.kg')} value={kg} onChange={setKg} error={tried && need ? t('v.positive') : undefined} /><Notice icon="scale" text={t('product.weight_note')} /></Section>}
            {usesQty(rule.unit) && <Row between><Col gap={0}><T w={600}>{t('qty')}</T><T v="c">{unitLabel(i, rule.unit)}</T></Col><Stepper value={qty} onChange={setQty} label={t('qty')} /></Row>}
            {product.addons.length > 0 && <Section title={t('product.addons')} gap={2}>{product.addons.map((a) => <Check key={a.id} value={addons.includes(a.id)} label={`${loc(a.name)} (+${money(a.price)})`} onChange={(v) => setAddons(v ? [...addons, a.id] : addons.filter((x) => x !== a.id))} />)}</Section>}
            <Input multiline label={t('item.stains')} placeholder={t('item.stains_ph')} value={stain} onChange={setStain} max={300} /><Input multiline label={t('item.note')} placeholder={t('item.note_ph')} value={note} onChange={setNote} max={300} />
            {total && !need && <Card><KV k={`${loc(service?.name)} · ${priceText(i, { price: total.unitPrice, unit: rule.unit })}`} v={money(total.base)} />{total.addons > 0 && <KV k={t('product.addons')} v={money(total.addons)} />}{total.extra > 0 && <KV k={t('sum.extra')} v={money(total.extra)} />}<KV strong k={t('sum.item_total')} v={money(total.total)} /></Card>}
          </>}
          {quote && <Notice icon="message-circle" text={t('quote.explain')} />}
          {!open && <Notice icon="circle-pause" text={t('shop.paused_note')} />}
        </Col>
      </Row>
    </Page>
  );
}
