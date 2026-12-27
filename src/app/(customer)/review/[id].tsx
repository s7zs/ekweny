import { customer } from '@/api';
import { MyOrder } from '@/features/my-order';
import { useDb } from '@/features/shared';
import type { Order } from '@/domain/types';
import { useI18n } from '@/i18n';
import { go, reset } from '@/lib/nav';
import { Button, Card, Col, Empty, ImagesField, Input, Page, Row, Stars, T, useForm, useRun } from '@/ui';
function Form({ o }: { o: Order }) {
  const { t, loc } = useI18n(); const run = useRun(); const f = useForm({ rating: 0, service: 0, cleaning: 0, delivery: 0, text: '', images: [] as string[] }, (v) => ({ rating: v.rating ? undefined : 'v.rate_all', service: v.service ? undefined : 'v.rate_all', cleaning: v.cleaning ? undefined : 'v.rate_all', delivery: v.delivery ? undefined : 'v.rate_all' }));
  return <Page title={t('review.write')} sub={loc(o.shopName)} backTo={`/order/${o.id}`} max={620} footer={<Button full title={t('review.submit')} onPress={() => f.submit(async (v) => { const r = await run(() => customer.submitReview({ ...v, orderId: o.id }), { ok: 'review.thanks' }); if (r.ok) { f.commit(); reset(`/order/${o.id}`); } })} />}>
    <Card><Col gap={14}><Col gap={6} style={{ alignItems: 'center' }}><T w={600}>{t('review.overall')}</T><Stars size={34} value={f.v.rating} onChange={(n) => f.set('rating', n)} /></Col>{(['service', 'cleaning', 'delivery'] as const).map((k) => <Row key={k} between wrap><T v="s">{t(`review.${k}`)}</T><Stars size={22} value={f.v[k]} onChange={(n) => f.set(k, n)} /></Row>)}{f.err('rating') && <T v="c" color="#CC3D3D">{f.err('rating')}</T>}</Col></Card>
    <Input multiline label={t('review.text')} placeholder={t('review.text_ph')} {...f.bind('text')} max={600} /><ImagesField label={t('photos')} value={f.v.images} onChange={(x) => f.set('images', x)} /></Page>;
}
export default function Review() {
  const { t } = useI18n(); const db = useDb();
  return <MyOrder>{(o) => o.status !== 'delivered' || db.reviews.some((r) => r.orderId === o.id) ? <Page title={t('review.write')} backTo={`/order/${o.id}`}><Empty title={t(o.status === 'delivered' ? 'err.already_reviewed' : 'err.review_not_allowed')} action={t('view_details')} onAction={() => go(`/order/${o.id}`, { replace: true })} /></Page> : <Form o={o} />}</MyOrder>;
}
