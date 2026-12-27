import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { isActive, STATUS_GROUPS } from '@/domain/orders';
import { useDb, useUser } from '@/features/shared';
import { OrderCard } from '@/features/shop-card';
import { useI18n, type Key } from '@/i18n';
import { goTop } from '@/lib/nav';
import { Button, Chip, Col, DateField, Empty, isoToMs, Loaded, Page, Pager, Row, Search, Select, Sheet, Tabs } from '@/ui';
type Tab = 'active' | 'completed' | 'cancelled';
const SIZE = 8;
export default function Orders() {
  const { t } = useI18n(); const db = useDb(); const me = useUser(); const [tab, setTab] = useState<Tab>('active'); const [q, setQ] = useState(''); const [open, setOpen] = useState(false); const [f, setF] = useState({ from: '', to: '', status: '' }); const [newest, setNewest] = useState(true); const [page, setPage] = useState(0);
  const mine = useMemo(() => db.orders.filter((o) => o.customerId === me.id), [db.orders, me.id]);
  const by = { active: mine.filter((o) => isActive(o.status)), completed: mine.filter((o) => o.status === 'delivered'), cancelled: mine.filter((o) => o.status === 'cancelled' || o.status === 'rejected') };
  const w = q.trim().toLowerCase();
  const list = by[tab].filter((o) => (!w || `${o.number} ${o.shopName.en} ${o.shopName.ar}`.toLowerCase().includes(w)) && (!f.from || o.createdAt >= isoToMs(f.from)) && (!f.to || o.createdAt <= isoToMs(f.to, true)) && (!f.status || tab !== 'active' || STATUS_GROUPS[f.status].includes(o.status))).sort((a, b) => (newest ? b.createdAt - a.createdAt : a.createdAt - b.createdAt));
  const n = [f.from, f.to, tab === 'active' && f.status].filter(Boolean).length; const pages = Math.ceil(list.length / SIZE); const p = Math.min(page, Math.max(0, pages - 1));
  return (
    <Page title={t('orders.title')}>
      <Tabs value={tab} onChange={(k) => { setTab(k); setPage(0); }} counts={{ active: by.active.length }} tabs={(['active', 'completed', 'cancelled'] as const).map((k) => ({ key: k, label: t(`orders.${k}`) }))} />
      <Row><View style={{ flex: 1 }}><Search value={q} onChange={setQ} placeholder={t('orders.search')} /></View><Button kind={n ? 'soft' : 'secondary'} icon="sliders-horizontal" title={n ? t('filters_n', { n }) : t('filters')} onPress={() => setOpen(true)} /></Row>
      <Row><Chip on={newest} text={t('sort.newest')} onPress={() => setNewest(true)} /><Chip on={!newest} text={t('sort.oldest')} onPress={() => setNewest(false)} /></Row>
      <Loaded>{list.length ? <Col gap={12}>{list.slice(p * SIZE, p * SIZE + SIZE).map((o) => <OrderCard key={o.id} o={o} />)}<Pager page={p} pages={pages} total={list.length} size={SIZE} onChange={setPage} /></Col> : by[tab].length ? <Empty title={t('no_results')} action={t('filters_clear')} onAction={() => { setQ(''); setF({ from: '', to: '', status: '' }); }} /> : <Empty title={t(`orders.none_${tab}`)} body={t('orders.none_sub')} action={t('shops.browse')} onAction={() => goTop('/shops')} />}</Loaded>
      <Sheet open={open} onClose={() => setOpen(false)} title={t('filters')} footer={<Row><Button kind="secondary" title={t('clear')} onPress={() => setF({ from: '', to: '', status: '' })} /><View style={{ flex: 1 }}><Button full title={t('done')} onPress={() => { setPage(0); setOpen(false); }} /></View></Row>}><DateField label={t('filter.from')} value={f.from} onChange={(from) => setF({ ...f, from })} /><DateField label={t('filter.to')} value={f.to} from={f.from || undefined} onChange={(to) => setF({ ...f, to })} />{tab === 'active' && <Select label={t('col.status')} value={f.status} onChange={(status) => setF({ ...f, status })} options={[{ key: '', label: t('all') }, ...['pending', 'confirmed', 'processing', 'ready', 'out_for_delivery'].map((k) => ({ key: k, label: t(`group.${k}` as Key) }))]} />}</Sheet>
    </Page>
  );
}
