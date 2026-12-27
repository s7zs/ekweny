import { useState } from 'react';
import { View } from 'react-native';
import { auth } from '@/api';
import { AREAS, CITIES } from '@/data/areas';
import { defaultHours } from '@/data/factory';
import { AuthShell } from '@/features/auth-shell';
import { ChoiceTile } from '@/features/shared';
import { useI18n } from '@/i18n';
import { isEmail, normalizePhone, normalizeShopPhone, passwordProblems, strongPassword } from '@/lib/validate';
import { go } from '@/lib/nav';
import { Bar, BiInput, Button, C, Check, Col, Icon, ImageField, Input, LinkText, Password, Phone, Row, Select, T, TimeField, useForm, useRun } from '@/ui';

export function PasswordRules({ p }: { p: string }) {
  const { t } = useI18n(); const r = passwordProblems(p);
  return <Row wrap gap={12}>{(['length', 'letter', 'digit'] as const).map((k) => <Row key={k} gap={5}><Icon name={r[k] ? 'circle-check' : 'info'} size={14} color={r[k] ? C.ok : C.sub} /><T v="c" color={r[k] ? C.ok : C.sub}>{t(`pw.${k}`)}</T></Row>)}</Row>;
}
export default function SignUp() {
  const i = useI18n(); const { t } = i; const run = useRun(); const [step, setStep] = useState<1 | 2>(1);
  const f = useForm({ role: 'customer' as 'customer' | 'owner', name: '', email: '', phone: '', password: '', confirm: '', terms: false }, (v) => ({
    name: v.name.trim().length < 3 ? 'v.name' : undefined, email: !isEmail(v.email) ? 'v.email' : undefined, phone: !normalizePhone(v.phone) ? 'v.phone' : undefined,
    password: !strongPassword(v.password) ? 'v.password' : undefined, confirm: v.confirm !== v.password || !v.confirm ? 'v.confirm' : undefined, terms: !v.terms ? 'v.terms' : undefined,
  }), false);
  const s = useForm({ name: { en: '', ar: '' }, description: { en: '', ar: '' }, city: 'cairo', area: '', street: '', building: '', phone: '', from: '09:00', to: '22:00', logo: undefined as string | undefined, cover: undefined as string | undefined }, (v) => ({ name: !v.name.en.trim() || !v.name.ar.trim() ? 'v.both_langs' : undefined, area: !v.area ? 'v.required' : undefined, street: !v.street.trim() ? 'v.required' : undefined, phone: !normalizeShopPhone(v.phone) ? 'v.shop_phone' : undefined }), false);
  const create = async (withShop: boolean) => {
    const { from, to, ...x } = s.v; const a = AREAS.find((z) => z.key === x.area);
    const shop = f.v.role === 'owner' && withShop ? { ...x, phone: normalizeShopPhone(x.phone), email: f.v.email, lat: a?.lat, lng: a?.lng, areas: [x.area], hours: defaultHours(from, to) } : undefined;
    const r = await run(() => auth.signUp({ ...f.v, shop }), { onError: (c) => { if (['email_taken', 'phone_taken'].includes(c)) setStep(1); } });
    if (r.ok) go('/otp');
  };
  if (step === 2) return (
    <AuthShell wide title={t('auth.shop_title')} sub={t('auth.shop_sub')}>
      <Col gap={6}><T v="c">{t('step_of', { n: 2, m: 2 })}</T><Bar value={1} h={6} /></Col>
      <BiInput required label={t('shop.name')} {...s.bind('name')} />
      <BiInput multiline label={t('shop.description')} {...s.bind('description')} />
      <Row gap={12} wrap center={false}><View style={{ flex: 1, minWidth: 180 }}><Select label={t('addr.city')} value={s.v.city} options={CITIES.map((c) => ({ key: c.key, label: i.loc(c.name) }))} onChange={(k) => s.setV((o) => ({ ...o, city: k, area: '' }))} /></View><View style={{ flex: 1, minWidth: 180 }}><Select required label={t('addr.area')} {...s.bind('area')} options={AREAS.filter((a) => a.city === s.v.city).map((a) => ({ key: a.key, label: i.loc(a.name) }))} /></View></Row>
      <Row gap={12} wrap center={false}><View style={{ flex: 2, minWidth: 200 }}><Input required label={t('addr.street')} {...s.bind('street')} /></View><View style={{ flex: 1, minWidth: 120 }}><Input label={t('addr.building')} {...s.bind('building')} /></View></Row>
      <Phone required label={t('shop.phone')} {...s.bind('phone')} />
      <Row gap={12} center={false}><View style={{ flex: 1 }}><TimeField label={t('hours.opens')} value={s.v.from} onChange={(x) => s.set('from', x)} /></View><View style={{ flex: 1 }}><TimeField label={t('hours.closes')} value={s.v.to} onChange={(x) => s.set('to', x)} /></View></Row>
      <Row gap={16} center={false}><ImageField label={t('shop.logo')} value={s.v.logo} onChange={(x) => s.set('logo', x)} /><View style={{ flex: 1 }}><ImageField wide label={t('shop.cover')} value={s.v.cover} onChange={(x) => s.set('cover', x)} /></View></Row>
      <Button full title={t('auth.create')} onPress={() => s.submit(() => create(true))} />
      <Row between><Button kind="ghost" title={t('back')} onPress={() => setStep(1)} /><Button kind="ghost" title={t('auth.shop_later')} onPress={() => create(false)} /></Row>
    </AuthShell>
  );
  const owner = f.v.role === 'owner';
  return (
    <AuthShell title={t('auth.create')} sub={t('auth.sign_up_sub')} backTo="/welcome">
      <Col gap={8}><T v="s" w={600}>{t('auth.i_am')}</T><Row gap={12} center={false} accessibilityRole="radiogroup"><ChoiceTile on={!owner} icon="user" title={t('role.customer')} body={t('role.customer_sub')} onPress={() => f.set('role', 'customer')} /><ChoiceTile on={owner} icon="store" title={t('role.owner')} body={t('role.owner_sub')} onPress={() => f.set('role', 'owner')} /></Row></Col>
      <Input required label={t('auth.full_name')} icon="user" autoComplete="name" {...f.bind('name')} />
      <Input required label={t('auth.email')} icon="mail" ltr keyboard="email-address" autoComplete="email" placeholder="name@example.com" {...f.bind('email')} />
      <Phone required label={t('auth.phone')} {...f.bind('phone')} />
      <Password required label={t('auth.password')} autoComplete="new-password" {...f.bind('password')} /><PasswordRules p={f.v.password} />
      <Password required label={t('auth.confirm_password')} autoComplete="new-password" {...f.bind('confirm')} />
      <Col gap={0}><Check value={f.v.terms} onChange={(x) => f.set('terms', x)} label={t('auth.accept')} /><Row gap={14} style={{ paddingStart: 32 }}><LinkText text={t('legal.terms')} onPress={() => go('/legal/terms')} /><LinkText text={t('legal.privacy')} onPress={() => go('/legal/privacy')} /></Row>{f.err('terms') && <T v="c" color={C.bad}>{f.err('terms')}</T>}</Col>
      <Button full title={t(owner ? 'next' : 'auth.create')} onPress={() => f.submit(() => (owner ? setStep(2) : create(false)))} />
      <Row gap={6} style={{ justifyContent: 'center' }}><T v="s" color={C.sub}>{t('auth.have_account')}</T><LinkText text={t('auth.sign_in')} onPress={() => go('/sign-in')} /></Row>
    </AuthShell>
  );
}
