import { availableSlots } from '@/domain/orders';
import type { Shop } from '@/domain/types';
import { useI18n } from '@/i18n';
import { Chip, Col, DateField, Notice, Row, T } from '@/ui';
export function SlotPicker({ shop, date, slot, from, label, onChange, errors, exclude }: { shop: Pick<Shop, 'hours' | 'holidays' | 'slots'>; date: string; slot: string; from?: string; label: string; onChange: (d: string, s: string) => void; errors?: { date?: string; slot?: string }; exclude?: (d: string, s: string) => boolean }) {
  const { t, slot: fmt } = useI18n(); const free = (d: string) => availableSlots(shop, d).filter((s) => !exclude?.(d, s)); const list = date ? free(date) : [];
  return <Col gap={14}><DateField required label={label} value={date} from={from} enabled={(d) => free(d).length > 0} error={errors?.date} onChange={(d) => onChange(d, free(d).includes(slot) ? slot : '')} />{!!date && <Col gap={8}><T v="s" w={600}>{t('slot.choose')}</T>{list.length ? <Row wrap>{list.map((s) => <Chip key={s} icon="clock" on={slot === s} text={fmt(s)} onPress={() => onChange(date, s)} />)}</Row> : <Notice text={t('slot.none')} />}{errors?.slot && <T v="c" color="#CC3D3D">{errors.slot}</T>}</Col>}</Col>;
}
