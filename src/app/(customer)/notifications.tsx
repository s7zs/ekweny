import { NotificationList } from '@/features/notifications';
import { useI18n } from '@/i18n';
import { go } from '@/lib/nav';
import { IconButton, Page } from '@/ui';
export default function Notifications() { const { t } = useI18n(); return <Page load title={t('notif.title')} backTo="/home" max={760} actions={<IconButton icon="settings" label={t('settings.notifications')} onPress={() => go('/settings')} />}><NotificationList /></Page>; }
