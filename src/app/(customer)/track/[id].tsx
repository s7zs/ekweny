import { View } from 'react-native';
import { customerCanCancel, isActive, progress, taskOpen } from '@/domain/orders';
import { useCancel } from '@/features/cancel';
import { MyOrder } from '@/features/my-order';
import { OrderTimeline } from '@/features/order-timeline';
import { ContactButtons, statusText, useDb } from '@/features/shared';
import { useI18n } from '@/i18n';
import { go } from '@/lib/nav';
import { Avatar, Bar, Button, C, Card, Col, Grow, Icon, Page, Row, T } from '@/ui';
export default function Track() {
  const i = useI18n(); const { t, loc } = i; const db = useDb(); const cancel = useCancel();
  return <MyOrder>{(o, shop) => { const task = db.tasks.find((x) => x.orderId === o.id && x.status === 'on_the_way' && taskOpen(x)); const driver = db.employees.find((e) => e.id === task?.employeeId); return (
    <Page load title={t('track.title')} sub={o.number} backTo={`/order/${o.id}`}><Row wrap gap={18} center={false}>
      <Col gap={16} style={{ flexGrow: 1, flexShrink: 1, flexBasis: 300 }}><Card><Col gap={12}><Row gap={12}><View style={{ width: 50, height: 50, borderRadius: 16, backgroundColor: isActive(o.status) || o.status === 'delivered' ? C.soft : C.badSoft, alignItems: 'center', justifyContent: 'center' }}><Icon name={o.status === 'delivered' ? 'package-check' : !isActive(o.status) ? 'circle-x' : o.status === 'out_for_delivery' ? 'truck' : 'washing-machine'} color={isActive(o.status) || o.status === 'delivered' ? C.to : C.bad} size={25} /></View><Grow><T v="h3">{statusText(i, o.status, o.outbound)}</T><T v="s" color={C.sub}>{t(`status.${o.status}_sub`)}</T></Grow></Row>{isActive(o.status) && <><Bar value={progress(o)} /><T v="s">{t('order.eta', { d: `${i.date(o.eta, 'long')} · ${i.slot(o.deliverySlot)}` })}</T></>}{!!o.reason && <T v="s" color={C.sub}>{`${t('order.reason')}: ${o.reason}`}</T>}</Col></Card>
        {driver && <Card><Row gap={12} style={{ marginBottom: 12 }}><Avatar name={driver.name} /><Grow><T w={600}>{driver.name}</T><T v="c">{t(task?.kind === 'pickup' ? 'track.driver_pickup' : 'track.driver_delivery')}</T></Grow></Row><ContactButtons small phone={driver.phone} /></Card>}
        <Card><T w={600}>{loc(o.shopName)}</T><T v="c" style={{ marginBottom: 12 }}>{t('track.contact')}</T><ContactButtons small phone={shop?.phone} email={shop?.email} /></Card>
        <Row wrap><Button small kind="secondary" title={t('view_details')} onPress={() => go(`/order/${o.id}`)} />{customerCanCancel(o.status) && <Button small kind="ghost" icon="x" title={t('cancel.ok')} onPress={() => cancel(o)} />}</Row></Col>
      <Card style={{ flexGrow: 1, flexShrink: 1, flexBasis: 300 }}><T w={600} style={{ marginBottom: 14 }}>{t('track.timeline')}</T><OrderTimeline o={o} /></Card>
    </Row></Page>); }}</MyOrder>;
}
