import { View } from 'react-native';
import { customerCanCancel, isActive } from '@/domain/orders';
import { useCancel } from '@/features/cancel';
import { MyOrder } from '@/features/my-order';
import { Breakdown, CancelText, ContactButtons, Fulfilment, ItemRow, PayBadge, PAY_ICON, StatusBadge, useDb } from '@/features/shared';
import { useReorder } from '@/features/shop-card';
import { useI18n } from '@/i18n';
import { go } from '@/lib/nav';
import { Button, C, Card, Col, Divider, Icon, Page, Row, Stars, T } from '@/ui';
export default function OrderScreen() {
  const i = useI18n(); const { t, loc } = i; const db = useDb(); const cancel = useCancel(); const again = useReorder();
  return <MyOrder>{(o, shop) => { const live = isActive(o.status); const review = db.reviews.find((r) => r.orderId === o.id); return (
    <Page load title={o.number} sub={i.dateTime(o.createdAt)} backTo="/orders"><Row wrap gap={18} center={false}>
      <Col gap={16} style={{ flexGrow: 2, flexShrink: 1, flexBasis: 320 }}>
        <Card><Row between wrap><Col gap={2}><T w={700}>{loc(o.shopName)}</T>{live && <T v="c">{t('order.eta', { d: i.date(o.eta, 'long') })}</T>}<CancelText o={o} /></Col><StatusBadge s={o.status} collect={o.outbound === 'collect'} /></Row></Card>
        <Card><T w={600} style={{ marginBottom: 12 }}>{i.count(o.items.length, 'item')}</T><Col gap={14}>{o.items.map((x, k) => <View key={x.id} style={{ gap: 14 }}>{k > 0 && <Divider />}<ItemRow x={x} /></View>)}</Col></Card>
        <Card><Fulfilment o={o} shop={shop} /></Card>
        {review && <Card><Row between><T w={600}>{t('review.yours')}</T><Stars value={review.rating} /></Row>{!!review.text && <T v="s" color={C.sub}>{review.text}</T>}{review.reply && <T v="s" style={{ marginTop: 8 }}>{`${t('review.shop_reply')}: ${review.reply.text}`}</T>}</Card>}
      </Col>
      <Col gap={16} style={{ flexGrow: 1, flexShrink: 1, flexBasis: 290 }}>
        <Card><Row between style={{ marginBottom: 10 }}><Row><Icon name={PAY_ICON[o.payMethod]} size={18} color={C.to} /><T v="s" w={600}>{t(`pay.${o.payMethod}`)}</T></Row><PayBadge s={o.payStatus} /></Row><Breakdown t={o.totals} couponCode={o.coupon?.code} taxPercent={o.taxPercent} estimated={o.items.some((x) => x.estimated)} /></Card>
        <Col gap={10}>{live ? <Button full icon="truck" title={t('order.track')} onPress={() => go(`/track/${o.id}`)} /> : <Button full icon="rotate-ccw" title={t('order.reorder')} onPress={() => again(o)} />}{o.status === 'delivered' && !review && <Button full kind="secondary" icon="star" title={t('review.write')} onPress={() => go(`/review/${o.id}`)} />}<Button full kind="secondary" icon="receipt" title={t('receipt.title')} onPress={() => go(`/receipt/${o.id}`)} /><Button full kind="ghost" icon="flag" title={t('support.report')} onPress={() => go(`/support?order=${o.id}`)} />{customerCanCancel(o.status) && <Button full kind="ghost" icon="x" title={t('cancel.ok')} onPress={() => cancel(o)} />}</Col>
        <Card><T w={600} style={{ marginBottom: 10 }}>{t('shop.contact')}</T><ContactButtons small phone={shop?.phone} email={shop?.email} /></Card>
      </Col></Row></Page>); }}</MyOrder>;
}
