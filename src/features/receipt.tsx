import { View } from 'react-native';
import type { Order, Shop } from '@/domain/types';
import { useI18n, type I18n } from '@/i18n';
import { esc, htmlDoc } from '@/lib/doc';
import { C, Card, Col, Divider, KV, LogoMark, Row, T } from '@/ui';
import { Breakdown, ItemRow, PayBadge, priceText, qtyText, shopAddress, StatusBadge } from './shared';

const net = (o: Order) => o.items.some((x) => x.estimated);
/** Printable receipt or invoice, built from the order snapshot only. */
export function receiptHtml(i: I18n, o: Order, shop?: Shop) {
  const { t, money, loc } = i; const m = o.totals; const line = (k: string, v: string, c = '') => `<tr class="${c}"><td>${esc(k)}</td><td class="end">${esc(v)}</td></tr>`;
  return htmlDoc(i, `${t('receipt.title')} ${o.number}`, `<div class="row"><div><h1>${esc(loc(o.shopName))}</h1><div class="muted">${esc(shop ? shopAddress(i, shop) : '')}<br>${esc(shop?.phone ? i.phone(shop.phone) : '')}</div></div><div class="end"><b>${esc(t('receipt.title'))}</b><br>${esc(o.number)}<br><span class="muted">${esc(i.dateTime(o.createdAt))}</span></div></div>
<h2>${esc(t('receipt.customer'))}</h2><div>${esc(o.customerName)}<br><span class="muted">${esc(i.phone(o.customerPhone))}</span></div><h2>${esc(t('receipt.items'))}</h2>
<table><thead><tr><th>${esc(t('col.product'))}</th><th>${esc(t('col.service'))}</th><th>${esc(t('qty'))}</th><th>${esc(t('col.unit_price'))}</th><th class="end">${esc(t('sum.total'))}</th></tr></thead><tbody>${o.items.map((x) => `<tr><td>${esc(loc(x.productName))}${x.variant ? `<br><span class="muted">${esc(loc(x.variant.name))}</span>` : ''}${x.addons.map((a) => `<br><span class="muted">+ ${esc(loc(a.name))} ${esc(money(a.price))}</span>`).join('')}</td><td>${esc(loc(x.serviceName))}</td><td>${esc(qtyText(i, x))}</td><td>${esc(x.unit === 'quote' ? t('price.approved_quote') : priceText(i, { price: x.unitPrice, unit: x.unit }))}</td><td class="end">${esc(money(x.total))}</td></tr>`).join('')}</tbody></table>
<table class="sum">${line(t('sum.subtotal'), money(m.subtotal))}${m.discount ? line(t('sum.discount'), `-${money(m.discount)}`) : ''}${line(t('sum.pickup'), money(m.pickupFee))}${line(t('sum.delivery'), money(m.deliveryFee))}${m.extra ? line(t('sum.extra'), money(m.extra)) : ''}${m.tax ? line(t('sum.tax', { p: o.taxPercent }), money(m.tax)) : ''}${line(t(net(o) ? 'sum.total_est' : 'sum.total'), money(m.total), 'total')}</table>
<p class="muted">${esc(t(`pay.${o.payMethod}`))} · ${esc(t(`paystatus.${o.payStatus}`))}</p>`);
}
export function ReceiptCard({ o, shop }: { o: Order; shop?: Shop }) {
  const i = useI18n(); const { t, loc } = i;
  return (
    <Card style={{ width: '100%', maxWidth: 720, alignSelf: 'center' }} pad={22}><Col gap={16}>
      <Row between center={false} wrap><Row gap={12}><LogoMark size={44} /><Col gap={0}><T v="h3">{loc(o.shopName)}</T>{shop && <T v="c">{shopAddress(i, shop)}</T>}{shop && <T v="c">{i.phone(shop.phone)}</T>}</Col></Row><Col gap={2}><T w={700} color={C.to}>{o.number}</T><T v="c">{i.dateTime(o.createdAt)}</T></Col></Row>
      <Divider /><Col gap={0}><KV k={t('receipt.customer')} v={o.customerName} /><KV k={t('auth.phone')} v={i.phone(o.customerPhone)} /></Col><Divider />
      {o.items.map((x) => <ItemRow key={x.id} x={x} />)}<Divider />
      <Breakdown t={o.totals} couponCode={o.coupon?.code} taxPercent={o.taxPercent} estimated={net(o)} />
      <Row between wrap><T v="s" color={C.sub}>{t(`pay.${o.payMethod}`)}</T><Row><PayBadge s={o.payStatus} /><StatusBadge s={o.status} collect={o.outbound === 'collect'} /></Row></Row><View />
    </Col></Card>
  );
}
