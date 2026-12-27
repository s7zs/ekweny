import { customer } from '@/api';
import { addressLabel, addressLines, useDb, useUser } from '@/features/shared';
import { useI18n } from '@/i18n';
import { go } from '@/lib/nav';
import { Badge, Button, C, Card, Col, confirm, Empty, Grow, Icon, IconButton, Page, Row, T, useRun } from '@/ui';
export default function Addresses() {
  const i = useI18n(); const { t } = i; const db = useDb(); const me = useUser(); const run = useRun(); const list = db.addresses.filter((a) => a.userId === me.id);
  return <Page load title={t('addr.title')} backTo="/profile" max={720} footer={list.length ? <Button full icon="plus" title={t('addr.add')} onPress={() => go('/address')} /> : undefined}>{list.length ? list.map((a) => <Card key={a.id}><Row gap={12} center={false}><Icon name={a.type === 'home' ? 'house' : a.type === 'work' ? 'briefcase' : 'map-pin'} color={C.to} /><Grow><Row><T w={600}>{addressLabel(i, a)}</T>{a.isDefault && <Badge text={t('default')} />}</Row>{addressLines(i, a).map((l) => <T key={l} v="s" color={C.sub}>{l}</T>)}{!!a.instructions && <T v="c">{a.instructions}</T>}</Grow><Col gap={0}><IconButton icon="pencil" size={38} color={C.sub} label={t('edit')} onPress={() => go(`/address?id=${a.id}`)} /><IconButton icon="trash-2" size={38} color={C.sub} label={t('delete')} onPress={async () => { if (await confirm({ title: t('addr.delete_q'), body: addressLines(i, a)[0], ok: t('delete'), danger: true })) await run(() => customer.deleteAddress(a.id), { ok: 'deleted' }); }} /></Col></Row>{!a.isDefault && <Button small kind="ghost" title={t('make_default')} onPress={() => run(() => customer.setDefaultAddress(a.id), { ok: 'saved' })} />}</Card>) : <Empty title={t('addr.none')} body={t('addr.none_sub')} action={t('addr.add')} onAction={() => go('/address')} />}</Page>;
}
