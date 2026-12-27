import { Image, View } from 'react-native';
import { shopApi } from '@/api';
import type { Shop } from '@/domain/types';
import { Manage } from '@/features/manage';
import { useDb } from '@/features/shared';
import { useI18n } from '@/i18n';
import { go } from '@/lib/nav';
import { Button, C, Card, Col, confirm, Empty, Grow, Icon, IconButton, Row, svcIcon, Switch, T, useRun } from '@/ui';
function Body({ shop }: { shop: Shop }) {
  const i = useI18n(); const { t, loc } = i; const db = useDb(); const run = useRun(); const list = db.services.filter((s) => s.shopId === shop.id);
  return list.length ? <Row wrap gap={14} center={false}>{list.map((s) => <Card key={s.id} style={{ flexGrow: 1, flexShrink: 1, flexBasis: 290, maxWidth: 480 }}><Col gap={10}><Row gap={12} center={false}><View style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>{s.image ? <Image source={{ uri: s.image }} style={{ width: 48, height: 48 }} /> : <Icon name={svcIcon(s.icon)} color={C.to} />}</View><Grow><T w={600}>{loc(s.name)}</T><T v="c">{loc(s.description)}</T><T v="c" style={{ marginTop: 4 }}>{`${i.count(db.prices.filter((r) => r.serviceId === s.id && r.enabled && db.products.some((p) => p.id === r.productId && !p.archived)).length, 'product')} · ${i.duration(s.hours)}`}</T></Grow></Row><Row between><Switch value={s.active} onChange={(v) => run(() => shopApi.setServiceActive(s.id, v), { ok: 'saved' })} /><Row gap={0}><IconButton icon="pencil" size={38} color={C.sub} label={t('edit')} onPress={() => go(`/manage/services/${s.id}`)} /><IconButton icon="trash-2" size={38} color={C.sub} label={t('delete')} onPress={async () => { if (await confirm({ title: t('ms.delete_q', { s: loc(s.name) }), ok: t('delete'), danger: true })) await run(() => shopApi.deleteService(s.id), { ok: 'deleted' }); }} /></Row></Row></Col></Card>)}</Row> : <Empty title={t('ms.none')} body={t('ms.none_sub')} action={t('ms.add')} onAction={() => go('/manage/services/new')} />;
}
export default function Services() { const { t } = useI18n(); return <Manage perm={['catalog']} title={t('m.services')} sub={t('ms.sub')} actions={<Button small icon="plus" title={t('ms.add')} onPress={() => go('/manage/services/new')} />}>{(s) => <Body shop={s} />}</Manage>; }
