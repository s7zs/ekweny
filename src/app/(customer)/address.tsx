import * as Location from 'expo-location';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { customer } from '@/api';
import { AREAS, CITIES } from '@/data/areas';
import { distanceKm } from '@/domain/orders';
import type { Address } from '@/domain/types';
import { useDb, useUser } from '@/features/shared';
import { useI18n } from '@/i18n';
import { uid } from '@/lib/ids';
import { back } from '@/lib/nav';
import { Button, Chip, Input, Notice, Page, Row, Select, Switch, toast, useForm, useRun } from '@/ui';
export default function AddressForm() {
  const { id } = useLocalSearchParams<{ id?: string }>(); const i = useI18n(); const { t, loc } = i; const db = useDb(); const me = useUser(); const run = useRun(); const [denied, setDenied] = useState(false); const old = db.addresses.find((a) => a.id === id && a.userId === me.id);
  const f = useForm<Omit<Address, 'userId'>>(old ?? { id: uid('a'), type: 'home', label: '', city: 'cairo', area: '', street: '', building: '', floor: '', apartment: '', landmark: '', instructions: '', isDefault: false }, (v) => ({ area: v.area ? undefined : 'v.required', street: v.street.trim() ? undefined : 'v.required', building: v.building.trim() ? undefined : 'v.required' }));
  const locate = async () => {
    try {
      const p = await Location.requestForegroundPermissionsAsync(); if (!p.granted) return setDenied(true); setDenied(false);
      const { coords: c } = await Location.getCurrentPositionAsync({}); const here = { lat: c.latitude, lng: c.longitude };
      const near = AREAS.map((a) => ({ a, km: distanceKm(here, a)! })).sort((x, y) => x.km - y.km)[0];
      if (near.km > 40) return toast(t('addr.outside'), 'info');
      f.setV((v) => ({ ...v, ...here, city: near.a.city, area: near.a.key })); toast(t('addr.located', { a: near.a.name }));
    } catch { setDenied(true); }
  };
  const save = () => f.submit(async (v) => { const a = AREAS.find((x) => x.key === v.area); const r = await run(() => customer.saveAddress({ ...v, lat: v.lat ?? a?.lat, lng: v.lng ?? a?.lng }), { ok: 'saved' }); if (r.ok) { f.commit(); await back('/addresses'); } });
  const cell = { flex: 1, minWidth: 130 } as const;
  return <Page title={t(old ? 'addr.edit' : 'addr.add')} backTo="/addresses" max={680} footer={<Button full title={t('save')} onPress={save} />}>
    <Button kind="soft" icon="navigation" title={t('addr.locate')} onPress={locate} />{denied && <Notice tone="bad" icon="map-pin" text={t('addr.denied')} />}
    <Row>{(['home', 'work', 'other'] as const).map((k) => <Chip key={k} on={f.v.type === k} icon={k === 'home' ? 'house' : k === 'work' ? 'briefcase' : 'map-pin'} text={t(`addr.${k}`)} onPress={() => f.set('type', k)} />)}</Row>
    <Input label={t('addr.label')} placeholder={t('addr.label_ph')} {...f.bind('label')} />
    <Row gap={12} wrap center={false}><View style={cell}><Select label={t('addr.city')} value={f.v.city} options={CITIES.map((c) => ({ key: c.key, label: loc(c.name) }))} onChange={(city) => f.setV((v) => ({ ...v, city, area: '', lat: undefined, lng: undefined }))} /></View><View style={cell}><Select required label={t('addr.area')} value={f.v.area} error={f.err('area')} options={AREAS.filter((a) => a.city === f.v.city).map((a) => ({ key: a.key, label: loc(a.name) }))} onChange={(area) => f.setV((v) => ({ ...v, area, lat: undefined, lng: undefined }))} /></View></Row>
    <Input required label={t('addr.street')} {...f.bind('street')} />
    <Row gap={12} wrap center={false}><View style={cell}><Input required label={t('addr.building')} {...f.bind('building')} /></View><View style={cell}><Input label={t('addr.floor')} {...f.bind('floor')} /></View><View style={cell}><Input label={t('addr.apartment')} {...f.bind('apartment')} /></View></Row>
    <Input label={t('addr.landmark')} {...f.bind('landmark')} /><Input multiline label={t('addr.instructions')} {...f.bind('instructions')} />
    <Switch label={t('addr.default')} value={f.v.isDefault} onChange={(x) => f.set('isDefault', x)} /></Page>;
}
