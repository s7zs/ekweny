import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { AREAS } from '@/data/areas';
import { BROWSE, SERVICES } from '@/data/templates';
import { useShops } from '@/features/shared';
import { ShopGrid } from '@/features/shop-card';
import { useI18n } from '@/i18n';
import { num } from '@/lib/validate';
import { Button, C, Chip, Col, Empty, Loaded, MultiSelect, NumberInput, Page, Row, Search, Section, Select, Sheet, Switch, T } from '@/ui';
import { useParam } from '@/lib/params';

const NONE = { kinds: [] as string[], area: '', min: '', max: '', rating: 0, km: 0, open: false, pickup: false, delivery: false };
type SortKey = 'near' | 'rated' | 'price';
export default function Shops() {
  const i = useI18n(); const { t, loc } = i; const p = useLocalSearchParams<{ q?: string; kind?: string }>(); const all = useShops();
  const [q, setQ] = useState(p.q ?? ''); const [f, setF] = useState(p.kind ? { ...NONE, kinds: [p.kind] } : NONE); const [d, setD] = useState(NONE); const [sort, setSort] = useState<SortKey>('near'); const [open, setOpen] = useState(false);
  useParam(p.q, setQ);
  useParam(p.kind, (k) => setF((x) => ({ ...x, kinds: [k] })));
  const list = useMemo(() => {
    const words = q.toLowerCase().trim().split(/\s+/).filter(Boolean); const lo = num(f.min), hi = num(f.max);
    return all.filter((v) => words.every((w) => v.search.includes(w)) && f.kinds.every((k) => v.kinds.includes(k)) && (!f.area || v.shop.areas.includes(f.area) || v.shop.area === f.area) && (isNaN(hi) || (!!v.from && v.from.price! <= hi)) && (isNaN(lo) || v.maxPrice >= lo) && (!f.rating || v.avg >= f.rating) && (!f.km || (v.km !== null && v.km <= f.km)) && (!f.open || v.state === 'open') && (!f.pickup || v.shop.pickup) && (!f.delivery || v.shop.delivery))
      .sort((a, b) => (sort === 'near' ? (a.km ?? 999) - (b.km ?? 999) : sort === 'rated' ? b.avg - a.avg || b.count - a.count : (a.from?.price ?? 1e9) - (b.from?.price ?? 1e9)));
  }, [all, q, f, sort]);
  const active = f.kinds.length + [f.area, f.min, f.max, f.rating, f.km, f.open, f.pickup, f.delivery].filter(Boolean).length;
  return (
    <Page title={t('shops.title')}>
      <Row gap={8}><View style={{ flex: 1 }}><Search value={q} onChange={setQ} placeholder={t('shops.search')} /></View><Button kind={active ? 'soft' : 'secondary'} icon="sliders-horizontal" title={active ? t('filters_n', { n: active }) : t('filters')} onPress={() => { setD(f); setOpen(true); }} /></Row>
      <Row gap={8} wrap>{(['near', 'rated', 'price'] as const).map((s) => <Chip key={s} on={sort === s} text={t(`sort.${s}`)} onPress={() => setSort(s)} />)}<Chip icon="clock" on={f.open} text={t('open_now')} onPress={() => setF({ ...f, open: !f.open })} /></Row>
      <Loaded>{list.length ? <Col gap={12}><T v="c">{i.count(list.length, 'shop')}</T><ShopGrid list={list} /></Col> : <Empty title={t(q ? 'shops.no_results' : 'shops.none')} body={t('shops.none_sub')} action={t('filters_clear')} onAction={() => { setQ(''); setF(NONE); }} />}</Loaded>
      <Sheet open={open} onClose={() => setOpen(false)} title={t('filters')} footer={<Row gap={10}><Button kind="secondary" title={t('clear')} onPress={() => setD(NONE)} /><View style={{ flex: 1 }}><Button full title={t('filters_apply')} onPress={() => { setF(d); setOpen(false); }} /></View></Row>}>
        <MultiSelect label={t('filter.services')} value={d.kinds} onChange={(kinds) => setD({ ...d, kinds })} options={[...SERVICES.map((s) => ({ key: s.kind, label: loc(s.name) })), { key: 'mats', label: loc(BROWSE.find((b) => b.key === 'mats')!.name) }]} />
        <Select label={t('filter.area')} value={d.area} onChange={(area) => setD({ ...d, area })} options={[{ key: '', label: t('all_areas') }, ...AREAS.map((a) => ({ key: a.key, label: loc(a.name) }))]} />
        <Row gap={12} center={false}><View style={{ flex: 1 }}><NumberInput label={t('filter.min')} suffix={t('egp')} value={d.min} onChange={(min) => setD({ ...d, min })} /></View><View style={{ flex: 1 }}><NumberInput label={t('filter.max')} suffix={t('egp')} value={d.max} onChange={(max) => setD({ ...d, max })} /></View></Row>
        <Section title={t('filter.rating')} gap={8}><Row wrap>{[0, 3, 4, 4.5].map((r) => <Chip key={r} on={d.rating === r} text={r ? t('filter.stars_up', { n: r }) : t('any')} onPress={() => setD({ ...d, rating: r })} />)}</Row></Section>
        <Section title={t('filter.distance')} gap={8}><Row wrap>{[0, 5, 10, 20].map((r) => <Chip key={r} on={d.km === r} text={r ? t('filter.within', { n: r }) : t('any')} onPress={() => setD({ ...d, km: r })} />)}</Row></Section>
        <View style={{ borderTopWidth: 1, borderColor: C.border, paddingTop: 8 }}><Switch label={t('open_now')} value={d.open} onChange={(x) => setD({ ...d, open: x })} /><Switch label={t('ful.pickup_avail')} value={d.pickup} onChange={(x) => setD({ ...d, pickup: x })} /><Switch label={t('ful.delivery_avail')} value={d.delivery} onChange={(x) => setD({ ...d, delivery: x })} /></View>
      </Sheet>
    </Page>
  );
}
