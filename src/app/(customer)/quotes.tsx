import { Image } from 'react-native';
import { customer } from '@/api';
import type { Quote } from '@/domain/types';
import { useDb, useUser } from '@/features/shared';
import { useI18n } from '@/i18n';
import { go, goTop } from '@/lib/nav';
import { ask, Badge, Button, C, Card, Col, confirm, Empty, Grow, ItemArt, Page, Row, T, useRun } from '@/ui';
export default function Quotes() {
  const i = useI18n(); const { t, loc } = i; const db = useDb(); const me = useUser(); const run = useRun(); const list = db.quotes.filter((q) => q.customerId === me.id).sort((a, b) => b.createdAt - a.createdAt);
  const order = async (q: Quote) => { const l = { productId: q.productId, serviceId: q.serviceId, qty: 1, addonIds: [], note: q.description, stain: '', quoteId: q.id }; let r = await run(() => customer.addToCart(q.shopId, l), { onError: (c) => c === 'cart_other_shop' }); if (!r.ok && r.code === 'cart_other_shop') { if (!(await ask({ title: t('cart.replace_title'), body: t('cart.replace_body'), ok: t('cart.replace_ok') })).ok) return; r = await run(() => customer.addToCart(q.shopId, l, true)); } if (r.ok) await go('/cart'); };
  return <Page load title={t('quote.title')} backTo="/profile" max={760}>{list.length ? list.map((q) => <Card key={q.id}><Col gap={12}><Row gap={12} center={false}><ItemArt art={db.products.find((p) => p.id === q.productId)?.art ?? 'basket'} size={52} /><Grow><T w={600}>{`${loc(q.productName)} · ${loc(q.serviceName)}`}</T><T v="c">{`${loc(db.shops.find((s) => s.id === q.shopId)?.name)} · ${i.date(q.createdAt)}`}</T></Grow><Badge text={t(`qstatus.${q.status}`)} tone={q.status === 'priced' ? 'solid' : q.status === 'declined' ? 'gray' : 'blue'} /></Row><T v="s">{q.description}</T>{q.images.length > 0 && <Row>{q.images.map((u, k) => <Image key={k} source={{ uri: u }} style={{ width: 64, height: 64, borderRadius: 10 }} />)}</Row>}
    {q.price !== null && <Col gap={2} style={{ backgroundColor: C.softer, borderRadius: 12, padding: 12 }}><T v="h3">{i.money(q.price)}</T>{!!q.shopNote && <T v="s" color={C.sub}>{q.shopNote}</T>}</Col>}
    {q.status === 'priced' && <Row wrap><Button small title={t('quote.accept')} onPress={async () => { const r = await run(() => customer.answerQuote(q.id, true), { ok: 'quote.accepted' }); if (r.ok) await order(q); }} /><Button small kind="secondary" title={t('quote.decline')} onPress={async () => { if (await confirm({ title: t('quote.decline_q'), ok: t('quote.decline'), danger: true })) await run(() => customer.answerQuote(q.id, false)); }} /></Row>}{q.status === 'accepted' && <Button small icon="shopping-bag" title={t('cart.add')} onPress={() => order(q)} />}</Col></Card>) : <Empty title={t('quote.none')} body={t('quote.none_sub')} action={t('shops.browse')} onAction={() => goTop('/shops')} />}</Page>;
}
