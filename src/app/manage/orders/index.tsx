import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { isActive, KANBAN, STATUS_GROUPS, startOfDay } from '@/domain/orders';
import type { Order, PayStatus, Shop } from '@/domain/types';
import { Manage } from '@/features/manage';
import { useOrderActions } from '@/features/order-actions';
import { PayBadge, StatusBadge, statusText, useDb } from '@/features/shared';
import { useI18n, type Key } from '@/i18n';
import { go } from '@/lib/nav';
import { Badge, Button, C, Card, Chip, Col, DataTable, DateField, Empty, isoToMs, ItemArt, Row, Search, Segment, Select, Sheet, T, Tap, useBp, type Column } from '@/ui';
import { useNow } from '@/lib/clock';
import { useParam } from '@/lib/params';

const NONE = { from: '', to: '', pay: '', service: '', employee: '' };
function Actions({ o, shop }: { o: Order; shop: Shop }) {
  const { t } = useI18n(); const a = useOrderActions(shop); const n = a.next(o);
  if (!n.length) return null;
  return <Row gap={6} wrap><Button small kind={o.status === 'pending' ? 'primary' : 'soft'} title={a.label(o, n[0])} onPress={() => a.move(o, n[0])} />{o.status === 'pending' && <Button small kind="ghost" title={t('oact.reject')} onPress={() => a.reject(o)} />}</Row>;
}
function OrderTile({ o, shop }: { o: Order; shop: Shop }) {
  const i = useI18n(); const { loc } = i;
  return <Card pad={12}><Col gap={9}><Tap role="link" label={o.number} onPress={() => go(`/manage/orders/${o.id}`)} style={{ gap: 7 }}><Row between><T v="s" w={700} color={C.to}>{o.number}</T><T v="s" w={700}>{i.money(o.totals.total)}</T></Row><T v="s" w={600}>{o.customerName}</T><Row gap={6}>{o.items.slice(0, 4).map((x) => <ItemArt key={x.id} art={x.art} image={x.image} size={30} r={9} />)}<T v="c" numberOfLines={1} style={{ flex: 1 }}>{i.list([...new Set(o.items.map((x) => loc(x.serviceName)))])}</T></Row><Row between wrap><T v="c">{i.date(o.eta)}</T><StatusBadge s={o.status} collect={o.outbound === 'collect'} /></Row></Tap><Actions o={o} shop={shop} /></Col></Card>;
}
function Body({ shop }: { shop: Shop }) {
  const p = useLocalSearchParams<{ status?: string }>(); const i = useI18n(); const { t, loc, money } = i; const db = useDb(); const { mobile } = useBp(); const [q, setQ] = useState(''); const [status, setStatus] = useState(p.status ?? ''); const [view, setView] = useState<'table' | 'cards' | 'kanban'>(mobile ? 'cards' : 'table'); const [open, setOpen] = useState(false); const [f, setF] = useState(NONE); const [cards, setCards] = useState(24);
  useParam(p.status, setStatus); const clock = useNow();
  const all = useMemo(() => db.orders.filter((o) => o.shopId === shop.id).sort((a, b) => b.createdAt - a.createdAt), [db.orders, shop.id]); const w = q.trim().toLowerCase();
  const list = all.filter((o) => (!w || `${o.number} ${o.customerName} ${o.customerPhone}`.toLowerCase().includes(w)) && (!status || view === 'kanban' || STATUS_GROUPS[status]?.includes(o.status)) && (!f.from || o.createdAt >= isoToMs(f.from)) && (!f.to || o.createdAt <= isoToMs(f.to, true)) && (!f.pay || o.payStatus === f.pay) && (!f.service || o.items.some((x) => x.serviceId === f.service)) && (!f.employee || o.assignees.includes(f.employee)));
  const n = Object.values(f).filter(Boolean).length; const staff = db.employees.filter((e) => e.shopId === shop.id);
  const cols: Column<Order>[] = [
    { key: 'number', title: t('col.order'), main: true, w: 104, render: (o) => <T v="s" w={700} color={C.to}>{o.number}</T>, sort: (o) => o.createdAt },
    { key: 'customer', title: t('col.customer'), flex: 1.3, render: (o) => o.customerName, sort: (o) => o.customerName },
    { key: 'items', title: t('col.items'), flex: 1.4, hideMobile: true, render: (o) => <T v="s" color={C.sub} numberOfLines={1}>{i.list(o.items.map((x) => loc(x.productName)))}</T> },
    { key: 'date', title: t('col.date'), render: (o) => i.date(o.createdAt), sort: (o) => o.createdAt }, { key: 'total', title: t('sum.total'), render: (o) => <T v="s" w={600}>{money(o.totals.total)}</T>, sort: (o) => o.totals.total },
    { key: 'pay', title: t('col.payment'), render: (o) => <PayBadge s={o.payStatus} /> }, { key: 'status', title: t('col.status'), flex: 1.3, render: (o) => <StatusBadge s={o.status} collect={o.outbound === 'collect'} />, sort: (o) => o.status }, { key: 'act', title: '', w: 200, actions: true, render: (o) => <Actions o={o} shop={shop} /> }];
  const empty = all.length ? <Empty compact title={t('no_results')} action={t('filters_clear')} onAction={() => { setQ(''); setStatus(''); setF(NONE); }} /> : <Empty title={t('mo.none')} body={t('mo.none_sub')} />;
  // Finished orders would swamp the board, so only today's completions stay on it.
  const day = startOfDay(clock).getTime(); const board = KANBAN.map((k) => ({ ...k, rows: list.filter((o) => k.statuses.includes(o.status) && (isActive(o.status) || o.updatedAt >= day)) }));
  return <Col gap={14}>
    <Row wrap><View style={{ flex: 1, minWidth: 220 }}><Search value={q} onChange={setQ} placeholder={t('mo.search')} /></View><Button kind={n ? 'soft' : 'secondary'} icon="sliders-horizontal" title={n ? t('filters_n', { n }) : t('filters')} onPress={() => setOpen(true)} /><Segment value={view} onChange={setView} options={[{ key: 'table', icon: 'list', a11y: t('view.table') }, { key: 'cards', icon: 'layout-grid', a11y: t('view.cards') }, { key: 'kanban', icon: 'kanban', a11y: t('view.board') }]} /></Row>
    {view !== 'kanban' && <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}><Chip on={!status} text={`${t('all')} · ${i.num(all.length)}`} onPress={() => setStatus('')} />{Object.entries(STATUS_GROUPS).map(([k, v]) => <Chip key={k} on={status === k} text={`${t(`group.${k}` as Key)} · ${i.num(all.filter((o) => v.includes(o.status)).length)}`} onPress={() => setStatus(status === k ? '' : k)} />)}</ScrollView>}
    {view === 'table' ? <DataTable rows={list} columns={cols} empty={empty} onPress={(o) => go(`/manage/orders/${o.id}`)} initialSort={{ key: 'number', desc: true }} /> : view === 'cards' ? (list.length ? <Col><Row wrap gap={12} center={false}>{list.slice(0, cards).map((o) => <View key={o.id} style={{ flexGrow: 1, flexShrink: 1, flexBasis: 280, maxWidth: 460 }}><OrderTile o={o} shop={shop} /></View>)}</Row>{list.length > cards && <Button kind="secondary" title={t('show_more')} onPress={() => setCards(cards + 24)} />}</Col> : empty)
      : <ScrollView horizontal contentContainerStyle={{ gap: 12, paddingBottom: 10 }}>{board.map((k) => <View key={k.key} style={{ width: 272, backgroundColor: '#EDF3F8', borderRadius: 16, padding: 10, gap: 10 }}><Row between><T v="s" w={600}>{statusText(i, k.statuses[0])}</T><Badge tone="gray" text={i.num(k.rows.length)} /></Row>{k.rows.slice(0, 30).map((o) => <OrderTile key={o.id} o={o} shop={shop} />)}{!k.rows.length && <T v="c" center style={{ paddingVertical: 24 }}>{t('mo.col_empty')}</T>}</View>)}</ScrollView>}
    <Sheet open={open} onClose={() => setOpen(false)} title={t('filters')} footer={<Row><Button kind="secondary" title={t('clear')} onPress={() => setF(NONE)} /><View style={{ flex: 1 }}><Button full title={t('done')} onPress={() => setOpen(false)} /></View></Row>}><DateField label={t('filter.from')} value={f.from} onChange={(from) => setF({ ...f, from })} /><DateField label={t('filter.to')} value={f.to} onChange={(to) => setF({ ...f, to })} /><Select label={t('col.payment')} value={f.pay} onChange={(pay) => setF({ ...f, pay })} options={[{ key: '', label: t('all') }, ...(['unpaid', 'pending', 'paid', 'refunded'] as PayStatus[]).map((k) => ({ key: k, label: t(`paystatus.${k}`) }))]} /><Select label={t('col.service')} value={f.service} onChange={(service) => setF({ ...f, service })} options={[{ key: '', label: t('all') }, ...db.services.filter((s) => s.shopId === shop.id).map((s) => ({ key: s.id, label: loc(s.name) }))]} /><Select label={t('col.employee')} value={f.employee} onChange={(employee) => setF({ ...f, employee })} options={[{ key: '', label: t('all') }, ...staff.map((e) => ({ key: e.id, label: e.name }))]} /></Sheet>
  </Col>;
}
export default function Orders() { const { t } = useI18n(); return <Manage perm={['orders.view']} title={t('m.orders')} sub={t('mo.sub')}>{(s) => <Body shop={s} />}</Manage>; }
