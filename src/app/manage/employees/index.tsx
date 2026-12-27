import { shopApi } from '@/api';
import { isActive, taskOpen } from '@/domain/orders';
import type { Shop } from '@/domain/types';
import { Manage } from '@/features/manage';
import { useDb } from '@/features/shared';
import { useI18n } from '@/i18n';
import { go } from '@/lib/nav';
import { Avatar, Badge, Button, confirm, DataTable, Empty, Grow, Row, T, useRun } from '@/ui';
function Body({ shop }: { shop: Shop }) {
  const i = useI18n(); const { t } = i; const db = useDb(); const run = useRun(); const list = db.employees.filter((e) => e.shopId === shop.id);
  const work = (id: string) => db.orders.filter((o) => isActive(o.status) && o.assignees.includes(id)).length + db.tasks.filter((x) => x.employeeId === id && taskOpen(x)).length;
  return <DataTable rows={list} onPress={(e) => go(`/manage/employees/${e.id}`)} empty={<Empty title={t('emp.none')} body={t('emp.none_sub')} action={t('emp.add')} onAction={() => go('/manage/employees/new')} />} columns={[{ key: 'n', title: t('col.name'), main: true, flex: 1.8, sort: (e) => e.name, render: (e) => <Row gap={10}><Avatar name={e.name} size={36} /><Grow><T v="s" w={600}>{e.name}</T><T v="c">{e.email}</T></Grow></Row> }, { key: 'r', title: t('emp.role'), render: (e) => t(`job.${e.role}`), sort: (e) => e.role }, { key: 'w', title: t('emp.tasks'), render: (e) => i.num(work(e.id)), sort: (e) => work(e.id) }, { key: 'l', title: t('emp.last'), render: (e) => (e.lastActive ? i.ago(e.lastActive) : t('emp.never')), sort: (e) => e.lastActive ?? 0 }, { key: 's', title: t('col.status'), render: (e) => <Badge tone={e.status === 'active' ? 'ok' : 'gray'} text={t(`empst.${e.status}`)} /> }, { key: 'a', title: '', actions: true, w: 130, render: (e) => <Button small kind="ghost" title={t(e.status === 'inactive' ? 'emp.activate' : 'emp.deactivate')} onPress={async () => { if (e.status === 'inactive' || (await confirm({ title: t('emp.deactivate_q', { n: e.name }), body: t('emp.deactivate_sub'), ok: t('emp.deactivate'), danger: true }))) await run(() => shopApi.setEmployeeStatus(e.id, e.status === 'inactive' ? 'active' : 'inactive'), { ok: 'saved' }); }} /> }]} />;
}
export default function Employees() { const { t } = useI18n(); return <Manage perm={['employees']} title={t('m.employees')} sub={t('emp.sub')} actions={<Button small icon="plus" title={t('emp.add')} onPress={() => go('/manage/employees/new')} />}>{(s) => <Body shop={s} />}</Manage>; }
