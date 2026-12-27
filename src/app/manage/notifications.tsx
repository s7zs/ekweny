import { useShop } from '@/features/manage';
import { NotificationList } from '@/features/notifications';
import { useI18n } from '@/i18n';
import { Panel } from '@/ui';
export default function N() { const { t } = useI18n(); const shop = useShop(); return <Panel title={t('notif.title')}><NotificationList shopId={shop?.id} /></Panel>; }
