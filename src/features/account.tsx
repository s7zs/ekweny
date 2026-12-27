import { useState } from 'react';
import { useStore } from 'zustand';
import { auth } from '@/api';
import { wipe } from '@/data/persist';
import { seed } from '@/data/seed';
import { mutate, patch, store } from '@/data/store';
import type { NotifCategory } from '@/domain/types';
import { useI18n } from '@/i18n';
import { reset } from '@/lib/nav';
import { strongPassword , isEmail, normalizePhone } from '@/lib/validate';
import { Badge, Button, C, Card, Col, confirm, ImageField, Input, LinkText, Notice, Password, Phone, Row, Section, Sheet, Switch, T, toast, useForm, useRun, Grow, Icon } from '@/ui';
import { PasswordRules } from '@/app/(auth)/sign-up';
import { OtpForm } from './otp-form';
import { LangSwitch, useDb, useUser } from './shared';

export function useSignOut() { const { t } = useI18n(); return async () => { if (await confirm({ title: t('logout.title'), body: t('logout.body'), ok: t('logout.ok'), icon: 'log-out' })) { auth.signOut(); reset('/sign-in'); } }; }
export function LanguageCard() { const { t } = useI18n(); return <Card><Row between wrap><Grow><T w={600}>{t('settings.language')}</T><T v="c">{t('settings.language_sub')}</T></Grow><LangSwitch /></Row></Card>; }
export function NotifPrefs({ cats }: { cats: NotifCategory[] }) {
  const { t } = useI18n(); const me = useUser(); const run = useRun();
  return <Card><Col gap={6}><T w={600}>{t('settings.notifications')}</T>{cats.map((c) => <Switch key={c} label={t(`ncat.${c}`)} hint={t(`ncat.${c}_sub`)} value={!me.notifOff.includes(c)} onChange={() => run(() => auth.toggleNotifCategory(c), { ok: 'saved' })} />)}<Notice text={`${t('demo.tag')}: ${t('demo.push')}`} /></Col></Card>;
}
export function ProfileForm() {
  const { t, phone } = useI18n(); const me = useUser(); const run = useRun(); const [otp, setOtp] = useState(false);
  const f = useForm({ name: me.name, avatar: me.avatar, email: me.email, phone: me.phone }, (v) => ({ name: v.name.trim().length < 3 ? 'v.name' : undefined, email: !isEmail(v.email) ? 'v.email' : undefined, phone: !normalizePhone(v.phone) ? 'v.phone' : undefined }));
  const save = () => f.submit(async (v) => { const a = await run(() => auth.updateProfile({ name: v.name, avatar: v.avatar })); if (!a.ok) return; const b = await run(() => auth.changeContact({ email: v.email, phone: v.phone })); if (!b.ok) return; if (b.value) setOtp(true); else toast(t('saved')); f.commit(); });
  return <Card><Col gap={14}><T w={600}>{t('profile.info')}</T><ImageField round label={t('profile.photo')} value={f.v.avatar} onChange={(x) => f.set('avatar', x)} /><Input required label={t('auth.full_name')} {...f.bind('name')} /><Input required ltr icon="mail" label={t('auth.email')} {...f.bind('email')} /><Phone required label={t('auth.phone')} {...f.bind('phone')} hint={phone(me.phone)} /><T v="c">{t('profile.verify_note')}</T><Button title={t('save_changes')} disabled={!f.dirty} onPress={save} />
    <Sheet open={otp} onClose={() => { setOtp(false); patch({ otp: null }); f.commit({ ...f.v, email: me.email, phone: me.phone }); }} title={t('otp.title')}><OtpForm onDone={() => { setOtp(false); toast(t('saved')); }} /></Sheet></Col></Card>;
}
export function PasswordForm() {
  const { t } = useI18n(); const run = useRun(); const f = useForm({ cur: '', a: '', b: '' }, (v) => ({ cur: v.cur ? undefined : 'v.required', a: !strongPassword(v.a) ? 'v.password' : undefined, b: !v.b || v.a !== v.b ? 'v.confirm' : undefined }));
  return <Card><Col gap={14}><T w={600}>{t('security.password')}</T><Password label={t('security.current')} {...f.bind('cur')} /><Password label={t('reset.new')} {...f.bind('a')} /><PasswordRules p={f.v.a} /><Password label={t('auth.confirm_password')} {...f.bind('b')} /><Button title={t('reset.save')} onPress={() => f.submit(async (v) => { const r = await run(() => auth.changePassword(v.cur, v.a), { ok: 'security.changed' }); if (r.ok) f.commit({ cur: '', a: '', b: '' }); })} /></Col></Card>;
}
export function SessionsCard() {
  const i = useI18n(); const { t } = i; const db = useDb(); const me = useUser(); const run = useRun(); const cur = useStore(store, (s) => s.session?.id);
  return <Card><Col gap={12}><T w={600}>{t('security.sessions')}</T>{db.sessions.filter((s) => s.userId === me.id).map((s) => <Row key={s.id} gap={12}><Icon name="smartphone" color={C.to} /><Grow><T v="s" w={600}>{s.device}</T><T v="c">{i.dateTime(s.at)}</T></Grow>{s.id === cur ? <Badge tone="ok" text={t('security.this_device')} /> : <LinkText text={t('security.end')} onPress={() => run(() => auth.endSession(s.id), { ok: 'security.ended' })} />}</Row>)}<Notice icon="shield-check" text={`${t('needs_integration')}: ${t('security.twofa')}`} /></Col></Card>;
}
/** Lets every failure state be reached on purpose while there is no server. */
export function DemoTools() {
  const { t } = useI18n(); const sim = useStore(store, (s) => s.sim); const sid = useStore(store, (s) => s.session?.id);
  return <Section title={t('demo.tools')} gap={8}><Card><Col gap={8}><T v="s" color={C.sub}>{t('demo.tools_sub')}</T><Switch label={t('demo.offline')} hint={t('demo.offline_sub')} value={sim.offline} onChange={(offline) => patch({ sim: { ...sim, offline } })} /><Switch label={t('demo.maintenance')} hint={t('demo.maintenance_sub')} value={sim.maintenance} onChange={(maintenance) => patch({ sim: { ...sim, maintenance } })} /><Row wrap style={{ marginTop: 6 }}><Button small kind="secondary" icon="clock" title={t('demo.expire')} onPress={() => mutate((db) => { db.sessions = db.sessions.filter((s) => s.id !== sid); })} /><Button small kind="secondary" icon="refresh-cw" title={t('demo.reset')} onPress={async () => { if (await confirm({ title: t('demo.reset_q'), body: t('demo.reset_sub'), ok: t('demo.reset'), danger: true })) { await wipe(); patch({ db: seed(), session: null, otp: null, shopId: null }); reset('/welcome'); } }} /></Row></Col></Card></Section>;
}
