import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { shopApi } from '@/api';
import { publishBlockers } from '@/api/shop';
import { patch } from '@/data/store';
import { SERVICES } from '@/data/templates';
import type { L, Shop } from '@/domain/types';
import { Guard } from '@/features/guard';
import { Boxed, Branding, Contact, FulfilmentForm, fromDraft, General, Hours, Location, Payments, useShopForm, type SectionKey } from '@/features/shop-form';
import { ShopView, type ShopTab } from '@/features/shop-view';
import { areaName, LangSwitch, shopAddress, useDb, useUser } from '@/features/shared';
import { useI18n, type Key } from '@/i18n';
import { go, reset } from '@/lib/nav';
import { Badge, Bar, BiInput, Button, C, Card, Chip, Col, confirm, Empty, Grow, Icon, IconButton, LinkText, Notice, Page, Radio, Row, Scene, Sheet, svcIcon, T, Tap, toast, useBp, useRun } from '@/ui';

const STEPS = ['business', 'contact', 'location', 'hours', 'services', 'fulfilment', 'payments', 'catalog', 'review'] as const;
const CHECKS: SectionKey[][] = [['general', 'branding'], ['contact'], ['location'], ['hours'], [], ['fulfilment'], ['payments'], [], []];
/** Which step fixes each thing that still blocks publishing. */
const FIX: Record<string, number> = { name: 0, phone: 1, location: 2, hours: 3, services: 4, fulfilment: 5, areas: 5, payments: 6, catalog: 7 };

function Wizard({ shop }: { shop: Shop }) {
  const i = useI18n(); const { t, loc } = i; const db = useDb(); const me = useUser(); const run = useRun(); const { desktop } = useBp();
  const [step, setStep] = useState(Math.min(shop.setupStep, 8)); const [done, setDone] = useState(false); const [preview, setPreview] = useState(false); const [tab, setTab] = useState<ShopTab>('overview');
  const mine = db.services.filter((x) => x.shopId === shop.id); const products = db.products.filter((p) => p.shopId === shop.id && !p.archived);
  const [kinds, setKinds] = useState(() => mine.filter((x) => x.active && !x.kind.startsWith('custom')).map((x) => x.kind)); const [custom, setCustom] = useState<L[]>([]); const [name, setName] = useState<L>({ en: '', ar: '' }); const [catalog, setCatalog] = useState<'manual' | 'sample' | 'later'>('sample');
  const f = useShopForm(shop, CHECKS[step], { phone: shop.phone || me.phone, email: shop.email || me.email }); const blockers = publishBlockers(shop, products, mine); const saved = mine.filter((x) => x.kind.startsWith('custom'));
  const nServices = kinds.length + custom.length + saved.length;
  const store = async (to: number) => { const r = await run(() => shopApi.updateShop(shop.id, { ...fromDraft(f.v), instapayAddress: f.v.instapayAddress, setupStep: Math.max(shop.setupStep, to) })); if (r.ok) f.commit(); return r.ok; };
  const saveServices = async () => { const r = await run(() => shopApi.setServices(shop.id, kinds, custom)); if (r.ok) setCustom([]); return r.ok; };
  const next = () => f.submit(async () => {
    if (step === 4) { if (!nServices) { toast(t('v.services'), 'bad'); return; } if (!(await saveServices())) return; }
    if (!(await store(step + 1))) return;
    if (step === 7 && !products.length) {
      if (catalog === 'manual') { patch({ shopId: shop.id }); await go('/manage/products/new'); return; }
      if (catalog === 'sample') { const r = await run(() => shopApi.loadSampleCatalog(shop.id), { ok: 'setup.sample_ok' }); if (!r.ok) return; }
    }
    setStep(step + 1);
  });
  const exit = async () => { if (step === 4 && !(await saveServices())) return; const r = await run(() => shopApi.updateShop(shop.id, { ...fromDraft(f.v), payments: f.v.payments.instapay && !f.v.instapayAddress.trim() ? { ...f.v.payments, instapay: false } : f.v.payments, setupStep: Math.max(shop.setupStep, step) }), { ok: 'setup.draft_saved' }); if (!r.ok) return; f.commit(); patch({ shopId: shop.id }); reset('/manage'); };
  const publish = async () => { const soft = blockers.length > 0; if (soft && !(await confirm({ title: t('setup.no_catalog_q'), body: t('setup.no_catalog_sub'), ok: t('setup.publish_anyway') }))) return; const r = await run(() => shopApi.publishShop(shop.id, soft)); if (r.ok) { patch({ shopId: shop.id }); setDone(true); } };
  if (done) return <Page max={620}><Col gap={14} style={{ alignItems: 'center', paddingVertical: 40 }}><Scene art="washer" size={230} /><T v="h1" center>{t('setup.done')}</T><T center color={C.sub}>{t('setup.done_sub', { s: loc(shop.name) })}</T><Button title={t('setup.open_dashboard')} onPress={() => reset('/manage')} />{products.length === 0 && <Button kind="secondary" title={t('mp.add')} onPress={() => { reset('/manage'); void go('/manage/products/new'); }} />}</Col></Page>;
  const hard = blockers.filter((x) => x !== 'catalog');
  const line = (k: Key, n: number, v: string) => <Row key={k} between gap={12} center={false} style={{ paddingVertical: 10, borderBottomWidth: 1, borderColor: C.border }}><Grow><T v="c">{t(k)}</T><T v="s" w={500}>{v || '—'}</T></Grow><LinkText text={t('edit')} onPress={() => setStep(n)} /></Row>;
  const side = <Card style={{ width: 260 }} pad={12}>{STEPS.map((k, n) => { const ok = n < shop.setupStep || n < step; const can = n <= Math.max(shop.setupStep, step); return <Tap key={k} disabled={!can} selected={n === step} label={t(`setup.s.${k}`)} onPress={() => setStep(n)} style={{ flexDirection: 'row', gap: 12, alignItems: 'center', padding: 9, borderRadius: 12, backgroundColor: n === step ? C.soft : 'transparent' }}><View style={{ width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: ok || n === step ? C.primary : '#E3ECF3' }}>{ok && n !== step ? <Icon name="check" size={14} color={C.white} stroke={3} /> : <T v="c" w={700} color={n === step ? C.white : C.sub}>{i.num(n + 1)}</T>}</View><T v="s" w={n === step ? 600 : 500}>{t(`setup.s.${k}`)}</T></Tap>; })}</Card>;
  return (
    <Page title={t('setup.title')} sub={t('setup.step', { n: step + 1, of: 9 })} max={1040} actions={<Row><LangSwitch /><Button small kind="ghost" title={t('setup.save_exit')} onPress={exit} /></Row>}
      footer={<Row between>{step > 0 ? <Button kind="secondary" title={t('back')} onPress={() => setStep(step - 1)} /> : <View />}{step < 8 ? <Button title={t('next')} onPress={next} /> : <Row><Button kind="secondary" title={t('setup.save_draft')} onPress={exit} /><Button disabled={hard.length > 0} title={t('setup.publish')} onPress={publish} /></Row>}</Row>}>
      <Row gap={22} center={false}>{desktop && side}<Col gap={16} style={{ flex: 1, minWidth: 0 }}>{!desktop && <Bar value={(step + 1) / 9} />}<View><T v="h2">{t(`setup.s.${STEPS[step]}`)}</T><T v="s" color={C.sub}>{t(`setup.d.${STEPS[step]}`)}</T></View>
        {step === 0 && <><Boxed><General f={f} /></Boxed><Boxed><Branding f={f} /></Boxed></>}{step === 1 && <Boxed><Contact f={f} /></Boxed>}{step === 2 && <Boxed><Location f={f} /></Boxed>}{step === 3 && <Boxed><Hours f={f} /></Boxed>}{step === 5 && <Boxed><FulfilmentForm f={f} /></Boxed>}{step === 6 && <Boxed><Payments f={f} /></Boxed>}
        {step === 4 && <><Row wrap gap={12} center={false}>{SERVICES.map((x) => { const on = kinds.includes(x.kind); return <Tap key={x.kind} role="checkbox" selected={on} label={loc(x.name)} onPress={() => setKinds(on ? kinds.filter((k) => k !== x.kind) : [...kinds, x.kind])} style={{ flexGrow: 1, flexShrink: 1, flexBasis: 230, flexDirection: 'row', gap: 12, padding: 14, borderRadius: 16, borderWidth: on ? 1.5 : 1, borderColor: on ? C.primary : C.border, backgroundColor: on ? C.softer : C.card }}><Icon name={svcIcon(x.icon)} color={C.to} /><Grow><T v="s" w={600}>{loc(x.name)}</T><T v="c">{loc(x.description)}</T></Grow>{on && <Icon name="circle-check" size={18} color={C.primary} />}</Tap>; })}</Row>
          <Boxed><Col gap={12}><T w={600}>{t('setup.custom')}</T><BiInput label={t('ms.name')} value={name} onChange={setName} /><Button small kind="soft" icon="plus" title={t('setup.add_custom')} disabled={!name.en.trim() || !name.ar.trim()} onPress={() => { setCustom([...custom, name]); setName({ en: '', ar: '' }); }} /><Row wrap>{custom.map((x, k) => <Chip key={k} on icon="x" text={loc(x)} onPress={() => setCustom(custom.filter((_, j) => j !== k))} />)}{saved.map((x) => <Row key={x.id} gap={2}><Badge text={loc(x.name)} /><IconButton size={30} icon="x" color={C.sub} label={t('remove')} onPress={() => run(() => shopApi.deleteService(x.id))} /></Row>)}</Row></Col></Boxed></>}
        {step === 7 && (products.length ? <Boxed><Col gap={12}><Row><Icon name="circle-check" color={C.ok} /><T w={600}>{t('setup.has_products', { n: i.count(products.length, 'product') })}</T></Row>{shop.sampleCatalog && <Notice text={t('mp.sample_note')} />}<Button small kind="secondary" title={t('setup.manage_products')} onPress={async () => { patch({ shopId: shop.id }); await go('/manage/products'); }} /></Col></Boxed> : <Col gap={10}>{(['manual', 'sample', 'later'] as const).map((k) => <Radio key={k} on={catalog === k} icon={k === 'manual' ? 'pencil' : k === 'sample' ? 'layers' : 'clock'} title={t(`setup.c.${k}`)} sub={t(`setup.c.${k}_sub`)} onPress={() => setCatalog(k)} />)}</Col>)}
        {step === 8 && <>{blockers.length > 0 ? <Notice tone={hard.length ? 'bad' : 'blue'} icon="triangle-alert" text={t(hard.length ? 'setup.blocked' : 'setup.soft_blocked')} /> : <Notice tone="ok" icon="circle-check" text={t('setup.ready')} />}{blockers.length > 0 && <Boxed><Col gap={2}>{blockers.map((b) => <Row key={b} between><T v="s">{t(`block.${b}` as Key)}</T><LinkText text={t('setup.fix')} onPress={() => setStep(FIX[b])} /></Row>)}</Col></Boxed>}
          <Boxed>{line('setup.s.business', 0, loc(shop.name))}{line('setup.s.contact', 1, [i.phone(shop.phone), shop.email].filter(Boolean).join(' · '))}{line('setup.s.location', 2, shopAddress(i, shop))}{line('setup.s.hours', 3, t('setup.open_days', { n: shop.hours.filter((h) => h.open).length }))}{line('setup.s.services', 4, i.list(mine.filter((x) => x.active).map((x) => loc(x.name))))}{line('setup.s.fulfilment', 5, i.list([...(shop.pickup ? [t('ful.pickup_avail')] : []), ...(shop.delivery ? [t('ful.delivery_avail')] : []), ...(shop.dropoff ? [t('ful.dropoff_avail')] : []), ...shop.areas.slice(0, 4).map((a) => areaName(i, a))]))}{line('setup.s.payments', 6, i.list((['cod', 'cash_shop', 'card', 'instapay'] as const).filter((m) => shop.payments[m]).map((m) => t(`pay.${m}`))))}{line('setup.s.catalog', 7, i.count(products.length, 'product'))}<View style={{ height: 12 }} /><Button small kind="secondary" icon="eye" title={t('sp.preview')} onPress={() => setPreview(true)} /></Boxed></>}
      </Col></Row>
      <Sheet wide open={preview} onClose={() => setPreview(false)} title={t('sp.preview')}><ShopView preview shop={shop} tab={tab} setTab={setTab} /></Sheet>
    </Page>
  );
}
function Setup() { const { shop: id } = useLocalSearchParams<{ shop?: string }>(); const { t } = useI18n(); const db = useDb(); const me = useUser(); const shop = db.shops.find((s) => s.id === id && s.ownerId === me.id) ?? db.shops.find((s) => s.ownerId === me.id && s.status === 'draft'); return shop ? <Wizard key={shop.id} shop={shop} /> : <Page><Empty title={t('noshop.title')} body={t('noshop.body')} action={t('back_home')} onAction={() => reset('/manage')} /></Page>; }
export default function SetupScreen() { return <Guard roles={['owner']}><Setup /></Guard>; }
