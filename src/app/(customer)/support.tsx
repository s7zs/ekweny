import { useLocalSearchParams } from 'expo-router';
import { auth } from '@/api';
import { useDb, useUser } from '@/features/shared';
import { useI18n } from '@/i18n';
import { Badge, Button, Card, Col, ImagesField, Input, Notice, Page, Row, Section, Select, T, useForm, useRun } from '@/ui';
const CATS = ['late', 'damaged', 'missing', 'quality', 'payment', 'app', 'other'] as const;
export default function Support() {
  const p = useLocalSearchParams<{ order?: string }>(); const i = useI18n(); const { t, loc } = i; const db = useDb(); const me = useUser(); const run = useRun(); const orders = db.orders.filter((o) => o.customerId === me.id).sort((a, b) => b.createdAt - a.createdAt); const mine = db.tickets.filter((x) => x.userId === me.id).sort((a, b) => b.at - a.at);
  const blank = { category: '', orderId: '', text: '', images: [] as string[] }; const f = useForm({ ...blank, orderId: orders.some((o) => o.id === p.order) ? p.order! : '' }, (v) => ({ category: v.category ? undefined : 'v.required', text: v.text.trim().length < 10 ? 'v.describe' : undefined }));
  return <Page title={t('support.title')} backTo="/profile" max={680}><Card><Col gap={14}><Select required label={t('support.category')} {...f.bind('category')} options={CATS.map((k) => ({ key: k, label: t(`support.${k}`) }))} /><Select label={t('support.order')} {...f.bind('orderId')} options={[{ key: '', label: t('none') }, ...orders.slice(0, 30).map((o) => ({ key: o.id, label: `${o.number} · ${loc(o.shopName)}`, sub: i.date(o.createdAt) }))]} /><Input required multiline label={t('support.text')} {...f.bind('text')} max={1000} /><ImagesField label={t('photos')} value={f.v.images} onChange={(x) => f.set('images', x)} /><Button full icon="send" title={t('support.send')} onPress={() => f.submit(async (v) => { const r = await run(() => auth.addTicket({ ...v, orderId: v.orderId || undefined }), { ok: 'support.sent' }); if (r.ok) f.commit(blank); })} /><Notice text={`${t('demo.tag')}: ${t('demo.support')}`} /></Col></Card>
    {mine.length > 0 && <Section title={t('support.past')}>{mine.map((x) => <Card key={x.id}><Row between><T v="s" w={600}>{t(`support.${x.category as 'late'}`)}</T><Badge text={t(`ticket.${x.status}`)} /></Row><T v="c">{i.dateTime(x.at)}</T><T v="s" style={{ marginTop: 6 }}>{x.text}</T></Card>)}</Section>}</Page>;
}
