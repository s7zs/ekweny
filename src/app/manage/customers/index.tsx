import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { customerStats, type CustomerStat } from '@/domain/analytics';
import type { Shop } from '@/domain/types';
import { Manage } from '@/features/manage';
import { useDb } from '@/features/shared';
import { useI18n } from '@/i18n';
import { go } from '@/lib/nav';
import { Avatar, Badge, Chip, Col, DataTable, Empty, Grow, Row, Search, Stat, T } from '@/ui';
function Body({ shop }: { shop: Shop }) {
  const p = useLocalSearchParams<{ status?: string }>(); const i = useI18n(); const { t } = i; const db = useDb(); const [q, setQ] = useState(''); const [st, setSt] = useState(p.status ?? '');
  const all = useMemo(() => customerStats(db, shop.id), [db, shop.id]); const w = q.trim().toLowerCase(); const list = all.filter((c) => (!st || c.status === st) && (!w || `${c.name} ${c.phone} ${c.email}`.toLowerCase().includes(w)));
  return <Col gap={14}><Row wrap gap={12} center={false}><Stat icon="users" label={t('mcu.total')} value={i.num(all.length)} /><Stat icon="rotate-ccw" label={t('cstat.repeat')} value={i.num(all.filter((c) => c.status === 'repeat').length)} /><Stat icon="wallet" label={t('mcu.avg_spent')} value={i.money(all.length ? all.reduce((s, c) => s + c.spent, 0) / all.length : 0)} /></Row><View style={{ maxWidth: 520 }}><Search value={q} onChange={setQ} placeholder={t('mcu.search')} /></View><Row wrap>{(['', 'new', 'active', 'repeat', 'dormant'] as const).map((k) => <Chip key={k} on={st === k} text={t(k ? `cstat.${k}` : 'all')} onPress={() => setSt(k)} />)}</Row>
    <DataTable<CustomerStat> rows={list} onPress={(c) => go(`/manage/customers/${c.id}`)} initialSort={{ key: 'last', desc: true }} empty={all.length ? <Empty compact title={t('no_results')} action={t('filters_clear')} onAction={() => { setQ(''); setSt(''); }} /> : <Empty title={t('mcu.none')} body={t('mcu.none_sub')} />} columns={[{ key: 'name', title: t('col.customer'), main: true, flex: 1.8, sort: (c) => c.name, render: (c) => <Row gap={10}><Avatar name={c.name} uri={c.avatar} size={36} /><Grow><T v="s" w={600}>{c.name}</T><T v="c">{i.phone(c.phone)}</T></Grow></Row> }, { key: 'orders', title: t('m.orders'), render: (c) => i.num(c.orders), sort: (c) => c.orders }, { key: 'spent', title: t('mcu.spent'), render: (c) => i.money(c.spent), sort: (c) => c.spent }, { key: 'aov', title: t('dash.aov'), render: (c) => i.money(c.aov), sort: (c) => c.aov, hideMobile: true }, { key: 'last', title: t('mcu.last'), render: (c) => i.date(c.last), sort: (c) => c.last }, { key: 'st', title: t('col.status'), render: (c) => <Badge tone={c.status === 'dormant' ? 'gray' : 'blue'} text={t(`cstat.${c.status}`)} /> }]} /></Col>;
}
export default function Customers() { const { t } = useI18n(); return <Manage perm={['customers']} title={t('m.customers')} sub={t('mcu.sub')}>{(s) => <Body shop={s} />}</Manage>; }
