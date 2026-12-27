import { useLocalSearchParams } from 'expo-router';
import { customer } from '@/api';
import { useDb } from '@/features/shared';
import { useI18n } from '@/i18n';
import { go, goTop } from '@/lib/nav';
import { Button, Card, Col, Empty, Grow, ImagesField, Input, ItemArt, Notice, Page, Row, Stepper, T, useForm, useRun } from '@/ui';
export default function QuoteRequest() {
  const p = useLocalSearchParams<{ product: string; service: string }>(); const { t, loc } = useI18n(); const db = useDb(); const run = useRun(); const product = db.products.find((x) => x.id === p.product && x.active); const service = db.services.find((x) => x.id === p.service);
  const f = useForm({ qty: 1, description: '', images: [] as string[] }, (v) => ({ description: v.description.trim().length < 5 ? 'v.describe' : undefined }));
  if (!product || !service) return <Page title={t('quote.request')} backTo="/shops"><Empty title={t('product.gone')} action={t('shops.browse')} onAction={() => goTop('/shops')} /></Page>;
  return <Page title={t('quote.request')} sub={loc(db.shops.find((s) => s.id === product.shopId)?.name)} backTo={`/product/${product.id}`} max={640} footer={<Button full icon="send" title={t('quote.send')} onPress={() => f.submit(async (v) => { const r = await run(() => customer.requestQuote({ ...v, shopId: product.shopId, productId: product.id, serviceId: service.id }), { ok: 'quote.sent' }); if (r.ok) { f.commit(); await go('/quotes', { replace: true }); } })} />}>
    <Card><Row gap={12}><ItemArt art={product.art} image={product.image} /><Grow><T w={600}>{loc(product.name)}</T><T v="s">{loc(service.name)}</T></Grow><Col><Stepper small label={t('qty')} value={f.v.qty} onChange={(n) => f.set('qty', n)} /></Col></Row></Card><Notice text={t('quote.explain')} /><Input required multiline label={t('quote.describe')} placeholder={t('quote.describe_ph')} {...f.bind('description')} max={600} /><ImagesField label={t('photos')} value={f.v.images} onChange={(x) => f.set('images', x)} /></Page>;
}
