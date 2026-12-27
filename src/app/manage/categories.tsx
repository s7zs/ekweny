import { useState } from 'react';
import { shopApi } from '@/api';
import type { Category, Shop } from '@/domain/types';
import { Manage, useShop } from '@/features/manage';
import { useDb } from '@/features/shared';
import { useI18n } from '@/i18n';
import { uid } from '@/lib/ids';
import { go } from '@/lib/nav';
import { ART_KEYS, Badge, BiInput, Button, C, Card, Col, confirm, Empty, Garment, Grow, IconButton, ImageField, ItemArt, Row, Sheet, Switch, T, Tap, useForm, useRun } from '@/ui';
function Edit({ c, onClose }: { c: Category; onClose: () => void }) {
  const { t } = useI18n(); const run = useRun(); const f = useForm(c, (v) => ({ name: !v.name.en.trim() || !v.name.ar.trim() ? 'v.both_langs' : undefined }), false);
  return <Sheet open wide onClose={onClose} title={t(c.name.en ? 'mc.edit' : 'mc.add')} footer={<Button full title={t('save')} onPress={() => f.submit(async (v) => { const r = await run(() => shopApi.saveCategory(v), { ok: 'saved' }); if (r.ok) onClose(); })} />}><BiInput required label={t('col.name')} {...f.bind('name')} /><BiInput multiline label={t('shop.description')} {...f.bind('description')} /><ImageField label={t('mp.photo')} value={f.v.image} onChange={(x) => f.set('image', x)} /><Row wrap>{ART_KEYS.map((k) => <Tap key={k} role="radio" selected={f.v.art === k} label={k} onPress={() => f.set('art', k)} style={{ width: 48, height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: f.v.art === k ? 2 : 1, borderColor: f.v.art === k ? C.primary : C.border }}><Garment art={k} size={34} /></Tap>)}</Row><Switch label={t('mc.active')} value={f.v.active} onChange={(x) => f.set('active', x)} /></Sheet>;
}
function Body({ shop, edit, setEdit }: { shop: Shop; edit: Category | null; setEdit: (c: Category | null) => void }) {
  const i = useI18n(); const { t, loc } = i; const db = useDb(); const run = useRun(); const list = db.categories.filter((c) => c.shopId === shop.id).sort((a, b) => a.order - b.order); const n = (id: string) => db.products.filter((p) => p.categoryId === id && !p.archived).length;
  return <Col gap={10}>{list.length ? list.map((c, k) => <Card key={c.id} pad={12}><Row gap={12} wrap><Row gap={12} style={{ flex: 1, minWidth: 200 }}><ItemArt art={c.art} image={c.image} size={50} /><Grow><T w={600}>{loc(c.name)}</T><T v="c" numberOfLines={1}>{loc(c.description)}</T><Row><Tap role="link" label={i.count(n(c.id), 'product')} onPress={() => go('/manage/products')}><T v="c" w={600} color={C.to}>{i.count(n(c.id), 'product')}</T></Tap>{!c.active && <Badge tone="gray" text={t('inactive')} />}</Row></Grow></Row><Row gap={0}><IconButton size={38} icon="arrow-up" color={C.sub} label={t('a11y.move_up')} disabled={k === 0} onPress={() => run(() => shopApi.moveCategory(c.id, -1))} /><IconButton size={38} icon="arrow-down" color={C.sub} label={t('a11y.move_down')} disabled={k === list.length - 1} onPress={() => run(() => shopApi.moveCategory(c.id, 1))} /><IconButton size={38} icon="pencil" color={C.sub} label={t('edit')} onPress={() => setEdit(c)} /><IconButton size={38} icon="trash-2" color={C.sub} label={t('delete')} onPress={async () => { if (await confirm({ title: t('mc.delete_q', { c: loc(c.name) }), ok: t('delete'), danger: true })) await run(() => shopApi.deleteCategory(c.id), { ok: 'deleted' }); }} /></Row></Row></Card>) : <Empty title={t('mc.none')} body={t('mc.none_sub')} action={t('mc.add')} onAction={() => setEdit(blank(shop.id, 0))} />}{edit && <Edit key={edit.id} c={edit} onClose={() => setEdit(null)} />}</Col>;
}
const blank = (shopId: string, order: number): Category => ({ id: uid('c'), shopId, name: { en: '', ar: '' }, description: { en: '', ar: '' }, art: 'tshirt', order, active: true });
export default function Categories() {
  const { t } = useI18n(); const shop = useShop(); const db = useDb(); const [edit, setEdit] = useState<Category | null>(null);
  return <Manage perm={['catalog']} title={t('m.categories')} sub={t('mc.sub')} actions={<Button small icon="plus" title={t('mc.add')} onPress={() => shop && setEdit(blank(shop.id, db.categories.filter((c) => c.shopId === shop.id).length))} />}>{(s) => <Body shop={s} edit={edit} setEdit={setEdit} />}</Manage>;
}
