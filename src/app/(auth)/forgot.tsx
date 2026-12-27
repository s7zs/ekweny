import { auth } from '@/api';
import { AuthShell } from '@/features/auth-shell';
import { useI18n } from '@/i18n';
import { go } from '@/lib/nav';
import { isEmail, normalizePhone } from '@/lib/validate';
import { Button, Input, LinkText, useForm, useRun } from '@/ui';
export default function Forgot() {
  const { t } = useI18n(); const run = useRun();
  const f = useForm({ id: '' }, (v) => ({ id: !isEmail(v.id) && !normalizePhone(v.id) ? 'v.email_or_phone' : undefined }), false);
  const send = () => f.submit(async (v) => { const r = await run(() => auth.requestReset(v.id), { ok: 'auth.code_sent' }); if (r.ok) go('/otp'); });
  return <AuthShell title={t('auth.forgot_title')} sub={t('auth.forgot_sub')} backTo="/sign-in"><Input required label={t('auth.email_or_phone')} icon="user" ltr {...f.bind('id')} onSubmit={send} /><Button full title={t('auth.send_code')} onPress={send} /><LinkText text={t('auth.back_sign_in')} onPress={() => go('/sign-in')} /></AuthShell>;
}
