import { useStore } from 'zustand';
import { auth } from '@/api';
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from '@/data/seed';
import { getState, store } from '@/data/store';
import { AuthShell } from '@/features/auth-shell';
import { homeFor } from '@/features/session';
import { useI18n } from '@/i18n';
import { isEmail, normalizePhone } from '@/lib/validate';
import { go, reset } from '@/lib/nav';
import { Button, C, Card, Check, Chip, Col, Input, LinkText, Notice, Password, Row, T, useForm, useRun } from '@/ui';

export default function SignIn() {
  const { t } = useI18n(); const run = useRun(); const expired = useStore(store, (s) => s.sessionExpired);
  const f = useForm({ id: '', password: '', remember: true, bad: false }, (v) => ({ id: !v.id.trim() ? 'v.required' : !isEmail(v.id) && !normalizePhone(v.id) ? 'v.email_or_phone' : undefined, password: !v.password ? 'v.required' : undefined }), false);
  const enter = async (id: string, password: string, remember: boolean) => {
    const r = await run(() => auth.signIn(id, password, remember), { onError: (c) => { if (c === 'bad_credentials') { f.set('bad', true); return true; } } });
    if (!r.ok) return;
    if (r.value.needsVerification) return go('/otp');
    const s = getState(); reset(homeFor(s.db.users.find((u) => u.id === s.session?.userId)));
  };
  return (
    <AuthShell title={t('auth.welcome_back')} sub={t('auth.sign_in_sub')} backTo="/welcome">
      {expired && <Notice icon="clock" text={t('auth.expired')} />}
      {f.v.bad && <Notice tone="bad" icon="circle-alert" text={t('err.bad_credentials')} />}
      <Input required label={t('auth.email_or_phone')} icon="user" ltr autoComplete="username" placeholder="name@example.com" {...f.bind('id')} />
      <Password required label={t('auth.password')} autoComplete="current-password" {...f.bind('password')} onSubmit={() => f.submit((v) => enter(v.id, v.password, v.remember))} />
      <Row between wrap><Check label={t('auth.remember')} value={f.v.remember} onChange={(x) => f.set('remember', x)} /><LinkText text={t('auth.forgot')} onPress={() => go('/forgot')} /></Row>
      <Button full title={t('auth.sign_in')} onPress={() => { f.set('bad', false); return f.submit((v) => enter(v.id, v.password, v.remember)); }} />
      <Row gap={6} style={{ justifyContent: 'center' }}><T v="s" color={C.sub}>{t('auth.no_account')}</T><LinkText text={t('auth.sign_up')} onPress={() => go('/sign-up')} /></Row>
      <Card style={{ backgroundColor: C.bg }}><Col gap={10}><T v="s" w={600}>{t('demo.accounts')}</T><T v="c">{t('demo.accounts_sub', { p: DEMO_PASSWORD })}</T><Row wrap gap={8}>{DEMO_ACCOUNTS.map((a) => <Chip key={a.key} text={t(`demo.acc.${a.key}`)} onPress={() => enter(a.email, DEMO_PASSWORD, true)} />)}</Row></Col></Card>
    </AuthShell>
  );
}
