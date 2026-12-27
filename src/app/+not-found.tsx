import { homeFor } from '@/features/session';
import { useMe } from '@/features/shared';
import { useI18n } from '@/i18n';
import { reset } from '@/lib/nav';
import { Empty, Page } from '@/ui';
export default function NotFound() { const { t } = useI18n(); const me = useMe(); return <Page><Empty title={t('nf.title')} body={t('nf.body')} action={t('back_home')} onAction={() => reset(homeFor(me))} /></Page>; }
