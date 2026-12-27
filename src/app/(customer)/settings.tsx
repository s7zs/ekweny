import { DemoTools, LanguageCard, NotifPrefs, SessionsCard } from '@/features/account';
import { useI18n } from '@/i18n';
import { Page } from '@/ui';
export default function Settings() { const { t } = useI18n(); return <Page title={t('settings.title')} backTo="/profile" max={680}><LanguageCard /><NotifPrefs cats={['orders', 'payments', 'promos', 'reviews']} /><SessionsCard /><DemoTools /></Page>; }
