import { View } from 'react-native';
import { BROWSE } from '@/data/templates';
import { startingPrice } from '@/domain/pricing';
import { useDb, useShops } from '@/features/shared';
import { useI18n } from '@/i18n';
import { go } from '@/lib/nav';
import { C, Card, Icon, Page, Row, svcIcon, T } from '@/ui';
export const matchKind = (key: string, kind: string) => (key === 'other' ? !BROWSE.some((b) => b.key === kind) : key === 'mats' ? false : kind === key);
export default function Categories() {
  const i = useI18n(); const { t, loc, money } = i; const db = useDb(); const shops = useShops();
  return <Page load title={t('home.services')} backTo="/home"><Row wrap gap={14} center={false}>{BROWSE.map((b) => {
    const at = shops.filter((s) => (b.key === 'other' ? s.kinds.some((k) => k !== 'mats' && matchKind('other', k)) : s.kinds.includes(b.key))); const ids = new Set(at.map((s) => s.shop.id));
    const from = startingPrice(db.prices.filter((r) => ids.has(r.shopId) && db.services.some((s) => s.id === r.serviceId && s.active && (b.key === 'mats' ? db.products.some((p) => p.id === r.productId && p.art === 'mat') : matchKind(b.key, s.kind)))));
    return <Card key={b.key} label={loc(b.name)} onPress={() => go(`/category/${b.key}`)} style={{ flexGrow: 1, flexShrink: 1, flexBasis: 240, maxWidth: 400 }}><Row gap={14} center={false}><View style={{ width: 52, height: 52, borderRadius: 16, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center' }}><Icon name={svcIcon(b.icon)} size={25} color={C.to} /></View><View style={{ flex: 1, gap: 2 }}><T w={600}>{loc(b.name)}</T><T v="c">{loc(b.description)}</T><Row between style={{ marginTop: 6 }}><T v="c">{at.length ? i.count(at.length, 'shop') : t('cat.no_shops')}</T>{from && <T v="c" w={600} color={C.to}>{t('from_price', { p: money(from.price!) })}</T>}</Row></View></Row></Card>;
  })}</Row></Page>;
}
