import { useState } from 'react';
import { inRange } from '@/domain/analytics';
import type { Shop } from '@/domain/types';
import { Manage, RangePicker, useRange } from '@/features/manage';
import { PayBadge, useDb } from '@/features/shared';
import { useI18n } from '@/i18n';
import { go } from '@/lib/nav';
import { Col, DataTable, Empty, Search, T, C } from '@/ui';
function Body({ shop }: { shop: Shop }) {
  const i = useI18n(); const { t } = i; const db = useDb(); const r = useRange(); const [q, setQ] = useState(''); const rows = db.orders.filter((o) => o.shopId === shop.id && o.status !== 'rejected' && inRange(o.createdAt, r) && `${o.number} ${o.customerName}`.toLowerCase().includes(q.trim().toLowerCase()));
  return <Col gap={14}><Search value={q} onChange={setQ} placeholder={t('mo.search')} /><DataTable rows={rows} pageSize={12} initialSort={{ key: 'd', desc: true }} onPress={(o) => go(`/manage/invoices/${o.id}`)} empty={<Empty compact title={t('inv2.none')} body={t('mt.none_sub')} />} columns={[{ key: 'n', title: t('inv2.no'), main: true, render: (o) => <T v="s" w={700} color={C.to}>{o.number}</T> }, { key: 'c', title: t('col.customer'), flex: 1.4, render: (o) => o.customerName, sort: (o) => o.customerName }, { key: 'd', title: t('col.date'), render: (o) => i.date(o.createdAt), sort: (o) => o.createdAt }, { key: 't', title: t('sum.total'), render: (o) => i.money(o.totals.total), sort: (o) => o.totals.total }, { key: 'p', title: t('col.payment'), render: (o) => <PayBadge s={o.payStatus} /> }]} /></Col>;
}
export default function Invoices() { const { t } = useI18n(); return <Manage perm={['payments']} title={t('m.invoices')} sub={t('inv2.sub')} actions={<RangePicker />}>{(s) => <Body shop={s} />}</Manage>; }
