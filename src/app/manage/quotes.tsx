import { useState } from 'react';
import { Image } from 'react-native';
import { shopApi } from '@/api';
import type { Quote, Shop } from '@/domain/types';
import { Manage } from '@/features/manage';
import { ContactButtons, useDb } from '@/features/shared';
import { useI18n } from '@/i18n';
import { num } from '@/lib/validate';
import { Badge, Button, C, Card, Col, Empty, Grow, Input, ItemArt, NumberInput, Row, Sheet, T, Tabs, useRun } from '@/ui';
function Body({ shop }: { shop: Shop }) {
  const i = useI18n(); const { t, loc } = i; const db = useDb(); const run = useRun(); const [tab, setTab] = useState<'open' | 'all'>('open'); const [q, setQ] = useState<Quote | null>(null); const [price, setPrice] = useState(''); const [note, setNote] = useState('');
  const all = db.quotes.filter((x) => x.shopId === shop.id).sort((a, b) => b.createdAt - a.createdAt); const open = all.filter((x) => x.status === 'requested'); const list = tab === 'open' ? open : all;
  return <Col gap={14}><Tabs value={tab} onChange={setTab} counts={{ open: open.length }} tabs={[{ key: 'open', label: t('mq.waiting') }, { key: 'all', label: t('all') }]} />{list.length ? <Row wrap gap={14} center={false}>{list.map((x) => { const u = db.users.find((y) => y.id === x.customerId); return <Card key={x.id} style={{ flexGrow: 1, flexShrink: 1, flexBasis: 320, maxWidth: 560 }}><Col gap={12}><Row gap={12} center={false}><ItemArt art={db.products.find((p) => p.id === x.productId)?.art ?? 'basket'} size={50} /><Grow><T w={600}>{`${loc(x.productName)} · ${loc(x.serviceName)}`}</T><T v="c">{`${u?.name ?? ''} · ${i.ago(x.createdAt)} · ${i.count(x.qty, 'item')}`}</T></Grow><Badge text={t(`qstatus.${x.status}`)} tone={x.status === 'requested' ? 'solid' : 'gray'} /></Row><T v="s">{x.description}</T>{x.images.length > 0 && <Row>{x.images.map((s, k) => <Image key={k} source={{ uri: s }} style={{ width: 70, height: 70, borderRadius: 10 }} />)}</Row>}{x.price !== null && <T w={700} color={C.to}>{i.money(x.price)}</T>}<Row wrap>{(x.status === 'requested' || x.status === 'priced') && <Button small title={t(x.price === null ? 'mq.price' : 'mq.reprice')} onPress={() => { setQ(x); setPrice(x.price === null ? '' : String(x.price)); setNote(x.shopNote); }} />}<ContactButtons small phone={u?.phone} /></Row></Col></Card>; })}</Row> : <Empty title={t('mq.none')} body={t('mq.none_sub')} />}
    <Sheet open={!!q} onClose={() => setQ(null)} title={t('mq.price')} footer={<Button full icon="send" title={t('mq.send')} onPress={async () => { const r = await run(() => shopApi.priceQuote(q!.id, num(price), note), { ok: 'mq.sent' }); if (r.ok) setQ(null); }} />}><T v="s" color={C.sub}>{q?.description}</T><NumberInput required label={t('col.price')} suffix={t('egp')} value={price} onChange={setPrice} /><Input multiline label={t('mq.note')} value={note} onChange={setNote} /></Sheet></Col>;
}
export default function Quotes() { const { t } = useI18n(); return <Manage perm={['orders.manage']} title={t('m.quotes')} sub={t('mq.sub')}>{(s) => <Body shop={s} />}</Manage>; }
