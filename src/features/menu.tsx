import { useI18n, type Key } from '@/i18n';
import { Card, C, Dir, Icon, Row, Section, T, Tap, type IconName } from '@/ui';
export interface MenuItem { icon: IconName; label: Key; onPress: () => unknown; hint?: string; danger?: boolean }
export function Menu({ title, items }: { title?: Key; items: MenuItem[] }) {
  const { t } = useI18n();
  return <Section title={title && t(title)} gap={8}><Card pad={4}>{items.map((x, k) => <Tap key={x.label} label={t(x.label)} onPress={x.onPress} style={(s) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, minHeight: 52, borderRadius: 12, backgroundColor: s.hovered ? C.softer : 'transparent', borderTopWidth: k ? 1 : 0, borderColor: C.border })}><Icon name={x.icon} size={19} color={x.danger ? C.bad : C.to} /><T v="s" w={500} color={x.danger ? C.bad : C.text} style={{ flex: 1 }}>{t(x.label)}</T><Row gap={6}>{!!x.hint && <T v="c">{x.hint}</T>}{!x.danger && <Dir to="forward" size={17} color={C.sub} />}</Row></Tap>)}</Card></Section>;
}
