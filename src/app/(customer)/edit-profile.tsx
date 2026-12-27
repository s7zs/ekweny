import { PasswordForm, ProfileForm } from '@/features/account';
import { useI18n } from '@/i18n';
import { Page } from '@/ui';
export default function EditProfile() { const { t } = useI18n(); return <Page title={t('profile.edit')} backTo="/profile" max={640}><ProfileForm /><PasswordForm /></Page>; }
