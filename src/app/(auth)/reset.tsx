import { useState } from 'react';
import { auth } from '@/api';
import { AuthShell } from '@/features/auth-shell';
import { useI18n } from '@/i18n';
import { reset } from '@/lib/nav';
import { strongPassword } from '@/lib/validate';
import { Button, Empty, Password, useForm, useRun } from '@/ui';
import { PasswordRules } from './sign-up';
export default function Reset() {
  const { t } = useI18n(); const run = useRun(); const [done, setDone] = useState(false);
  const f = useForm({ a: '', b: '' }, (v) => ({ a: !strongPassword(v.a) ? 'v.password' : undefined, b: !v.b || v.a !== v.b ? 'v.confirm' : undefined }), false);
  if (done) return <AuthShell><Empty art="shirt" title={t('reset.done')} body={t('reset.done_sub')} action={t('auth.sign_in')} onAction={() => reset('/sign-in')} /></AuthShell>;
  return <AuthShell title={t('reset.title')} sub={t('reset.sub')} backTo="/sign-in"><Password required label={t('reset.new')} {...f.bind('a')} /><PasswordRules p={f.v.a} /><Password required label={t('auth.confirm_password')} {...f.bind('b')} /><Button full title={t('reset.save')} onPress={() => f.submit(async (v) => { const r = await run(() => auth.resetPassword(v.a)); if (r.ok) setDone(true); })} /></AuthShell>;
}
