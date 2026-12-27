import { useLocalSearchParams } from 'expo-router';
import { shopApi } from '@/api';
import { Manage, useCan } from '@/features/manage';
import { PayBadge, useDb } from '@/features/shared';
import { useI18n } from '@/i18n';
import { go } from '@/lib/nav';
import { Button, Card, Col, confirm, Empty, KV, Notice, Row, T, useRun } from '@/ui';
export default function Transaction() {
  const { id } = useLocalSearchParams<{ id: string }>(); const i = useI18n(); const { t, money } = i; const db = useDb(); const run = useRun(); const allow = useCan(); const x = db.transactions.find((y) => y.id === id); const o = db.orders.find((y) => y.id === x?.orderId);
  return <Manage perm={['payments']} title={t('mt.details')} backTo="/manage/transactions">{(s) => !x || !o || x.shopId !== s.id ? <Empty title={t('mt.missing')} action={t('m.transactions')} onAction={() => go('/manage/transactions')} /> : <Card style={{ maxWidth: 640 }}><Col gap={6}><Row between><T v="h3">{x.number}</T><PayBadge s={x.status} /></Row><T v="h1">{money(x.kind === 'refund' ? -x.amount : x.amount)}</T><KV k={t('col.type')} v={t(`txkind.${x.kind}`)} /><KV k={t('mt.method')} v={t(`pay.${x.method}`)} /><KV k={t('col.order')} v={o.number} /><KV k={t('col.customer')} v={o.customerName} /><KV k={t('col.date')} v={i.dateTime(x.at)} />{!!x.ref && <KV k={t(x.kind === 'refund' ? 'order.reason' : 'pay.ref')} v={x.ref} />}{x.method === 'card' && <Notice text={`${t('demo.tag')}: ${t('demo.gateway')}`} />}<Row wrap style={{ marginTop: 10 }}>{x.status === 'pending' && x.kind === 'payment' && <Button small icon="circle-check" title={t('mt.confirm')} onPress={async () => { if (await confirm({ title: t('mo.mark_paid_q', { m: money(x.amount) }), ok: t('confirm') })) await run(() => shopApi.markPaid(o.id), { ok: 'saved' }); }} />}{allow('orders.view') && <Button small kind="secondary" title={t('md.open_order')} onPress={() => go(`/manage/orders/${o.id}`)} />}<Button small kind="secondary" title={t('receipt.title')} onPress={() => go(`/manage/invoices/${o.id}`)} /></Row></Col></Card>}</Manage>;
}
