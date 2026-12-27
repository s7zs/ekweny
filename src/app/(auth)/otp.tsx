import { useStore } from 'zustand';
import { store } from '@/data/store';
import { AuthShell } from '@/features/auth-shell';
import { OtpForm } from '@/features/otp-form';
import { useI18n } from '@/i18n';
import { go } from '@/lib/nav';
import { Empty } from '@/ui';
export default function OtpScreen() {
  const { t } = useI18n(); const otp = useStore(store, (s) => s.otp);
  return <AuthShell title={t('otp.title')} backTo="/sign-in">{otp ? <OtpForm onDone={(p) => go(p === 'reset' ? '/reset' : '/verified', { replace: true })} /> : <Empty compact title={t('err.otp_missing')} action={t('auth.back_sign_in')} onAction={() => go('/sign-in', { replace: true })} />}</AuthShell>;
}
