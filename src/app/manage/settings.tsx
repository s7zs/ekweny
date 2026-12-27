import { useState } from 'react';
import { View } from 'react-native';
import { shopApi } from '@/api';
import { ALL_STAGES, OPTIONAL_STAGES } from '@/domain/orders';
import { ALL_PERMISSIONS, JOB_ROLES, ROLE_PRESETS } from '@/domain/authz';
import type { NotifCategory, Shop } from '@/domain/types';
import { DemoTools, LanguageCard, NotifPrefs, PasswordForm, ProfileForm, SessionsCard, useSignOut } from '@/features/account';
import { Manage, useCan } from '@/features/manage';
import { useI18n } from '@/i18n';
import { go } from '@/lib/nav';
import { num } from '@/lib/validate';
import { Button, C, Card, Col, Icon, Notice, NumberInput, Row, Switch, T, Tabs, useForm, useRun } from '@/ui';
const CATS: NotifCategory[] = ['orders', 'payments', 'customers', 'inventory', 'reviews', 'staff'];
function WorkflowForm({ shop }: { shop: Shop }) {
  const { t } = useI18n(); const run = useRun(); const f = useForm(shop.workflow); const flip = <T_,>(a: T_[], x: T_) => (a.includes(x) ? a.filter((y) => y !== x) : [...a, x]);
  return <Col gap={16}><Card><Col gap={4}><T w={600}>{t('wf.stages')}</T><T v="c">{t('wf.stages_sub')}</T>{ALL_STAGES.map((s) => { const opt = OPTIONAL_STAGES.includes(s); return <Switch key={s} label={t(`status.${s}`)} hint={opt ? undefined : t('wf.required')} disabled={!opt} value={!opt || f.v.stages.includes(s)} onChange={() => f.set('stages', flip(f.v.stages, s))} />; })}</Col></Card><Card><Switch label={t('wf.skip')} hint={t('wf.skip_sub')} value={f.v.allowSkip} onChange={(x) => f.set('allowSkip', x)} /></Card><Card><Col gap={4}><T w={600}>{t('wf.notify')}</T><T v="c">{t('wf.notify_sub')}</T>{ALL_STAGES.filter((s) => s !== 'pending').map((s) => <Switch key={s} label={t(`status.${s}`)} value={f.v.notify.includes(s)} onChange={() => f.set('notify', flip(f.v.notify, s))} />)}</Col></Card><Notice text={t('wf.new_only')} /><Button title={t('save_changes')} disabled={!f.dirty} onPress={() => f.submit(async (v) => { const r = await run(() => shopApi.updateShop(shop.id, { workflow: v }), { ok: 'saved' }); if (r.ok) f.commit(); })} /></Col>;
}
function Business({ shop }: { shop: Shop }) {
  const { t } = useI18n(); const run = useRun(); const f = useForm({ hours: String(shop.processingHours), min: String(shop.minOrder) }, (v) => ({ hours: num(v.hours) > 0 ? undefined : 'v.positive', min: num(v.min || '0') >= 0 ? undefined : 'v.amount' }));
  const flag = (k: 'autoAccept' | 'inventoryEnabled' | 'paused' | 'closed') => run(() => shopApi.updateShop(shop.id, { [k]: !shop[k] }), { ok: 'saved' });
  return <Col gap={16}><Card><Col gap={4}><Switch label={t('set.auto')} hint={t('set.auto_sub')} value={shop.autoAccept} onChange={() => flag('autoAccept')} /><Switch label={t('set.inventory')} hint={t('set.inventory_sub')} value={shop.inventoryEnabled} onChange={() => flag('inventoryEnabled')} /><Switch label={t('sp.paused')} hint={t('sp.paused_sub')} value={shop.paused} onChange={() => flag('paused')} /><Switch label={t('sp.closed')} hint={t('sp.closed_sub')} value={shop.closed} onChange={() => flag('closed')} /></Col></Card><Card><Col gap={14}><Row wrap gap={12} center={false}><View style={{ flex: 1, minWidth: 180 }}><NumberInput label={t('sp.processing')} hint={t('sp.processing_sub')} {...f.bind('hours')} /></View><View style={{ flex: 1, minWidth: 180 }}><NumberInput label={t('fee.minOrder')} suffix={t('egp')} {...f.bind('min')} /></View></Row><Button title={t('save_changes')} disabled={!f.dirty} onPress={() => f.submit(async (v) => { const r = await run(() => shopApi.updateShop(shop.id, { processingHours: num(v.hours), minOrder: num(v.min || '0') }), { ok: 'saved' }); if (r.ok) f.commit(); })} /></Col></Card><Card><T w={600} style={{ marginBottom: 8 }}>{t('set.more')}</T><Row wrap><Button small kind="secondary" title={t('set.profile_link')} onPress={() => go('/manage/shop-profile')} /><Button small kind="secondary" title={t('pr.tab.fees')} onPress={() => go('/manage/pricing')} /></Row></Card></Col>;
}
function Roles() {
  const { t } = useI18n(); const allow = useCan();
  return <Col gap={14}><Notice text={t('set.roles_sub')} /><Row wrap gap={14} center={false}>{JOB_ROLES.map((r) => <Card key={r} style={{ flexGrow: 1, flexShrink: 1, flexBasis: 260 }}><T w={600} style={{ marginBottom: 6 }}>{t(`job.${r}`)}</T>{ALL_PERMISSIONS.map((p) => { const on = ROLE_PRESETS[r].includes(p); return <Row key={p} style={{ paddingVertical: 3 }}><Icon name={on ? 'check' : 'x'} size={15} color={on ? C.to : C.faint} /><T v="s" color={on ? C.text : C.sub}>{t(`perm.${p}`)}</T></Row>; })}</Card>)}</Row>{allow('employees') && <Button kind="secondary" title={t('m.employees')} onPress={() => go('/manage/employees')} />}</Col>;
}
function Body({ shop }: { shop: Shop }) {
  const { t } = useI18n(); const allow = useCan(); const out = useSignOut(); const run = useRun(); const admin = allow('settings'); const keys = admin ? (['account', 'business', 'workflow', 'notifications', 'permissions', 'security'] as const) : (['account', 'notifications', 'security'] as const); const [tab, setTab] = useState<string>('account');
  return <Col gap={16} style={{ maxWidth: 860 }}><Tabs value={tab} onChange={setTab} tabs={keys.map((k) => ({ key: k as string, label: t(`set.tab.${k}`) }))} />
    {tab === 'account' && <><LanguageCard /><ProfileForm /><DemoTools /><Button kind="secondary" icon="log-out" title={t('logout.ok')} onPress={out} /></>}{tab === 'business' && <Business shop={shop} />}{tab === 'workflow' && <WorkflowForm shop={shop} />}{tab === 'permissions' && <Roles />}{tab === 'security' && <><PasswordForm /><SessionsCard /></>}
    {tab === 'notifications' && <>{admin && <Card><Col gap={4}><T w={600}>{t('set.shop_notifs')}</T><T v="c">{t('set.shop_notifs_sub')}</T>{CATS.map((c) => <Switch key={c} label={t(`ncat.${c}`)} value={!shop.notifOff.includes(c)} onChange={() => run(() => shopApi.toggleShopNotif(shop.id, c), { ok: 'saved' })} />)}</Col></Card>}<NotifPrefs cats={CATS} /></>}</Col>;
}
export default function Settings() { const { t } = useI18n(); return <Manage perm={[]} title={t('m.settings')}>{(s) => <Body shop={s} />}</Manage>; }
