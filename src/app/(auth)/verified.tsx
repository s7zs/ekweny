import { AuthShell } from '@/features/auth-shell';
import { homeFor } from '@/features/session';
import { useMe } from '@/features/shared';
import { useI18n } from '@/i18n';
import { reset } from '@/lib/nav';
import { Empty } from '@/ui';
export default function Verified() { const { t } = useI18n(); const me = useMe(); const owner = me?.role === 'owner'; return <AuthShell><Empty art={owner ? 'washer' : 'tshirt'} title={t('verified.title', { name: me?.name.split(' ')[0] })} body={t(owner ? 'verified.owner' : 'verified.customer')} action={t(owner ? 'verified.setup' : 'verified.browse')} onAction={() => reset(homeFor(me))} /></AuthShell>; }
