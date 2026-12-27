import { useShops, useUser } from '@/features/shared';
import { ShopGrid } from '@/features/shop-card';
import { useI18n } from '@/i18n';
import { goTop } from '@/lib/nav';
import { Empty, Page } from '@/ui';
export default function Favorites() { const { t } = useI18n(); const me = useUser(); const list = useShops().filter((s) => me.favorites.includes(s.shop.id)); return <Page load title={t('fav.title')}>{list.length ? <ShopGrid list={list} /> : <Empty title={t('fav.none')} body={t('fav.none_sub')} action={t('shops.browse')} onAction={() => goTop('/shops')} />}</Page>; }
