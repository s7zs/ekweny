import { useState } from 'react';
import { View } from 'react-native';
import { auth } from '@/api';
import type { NotifCategory, Notification, OrderStatus } from '@/domain/types';
import { useI18n, type I18n, type Key } from '@/i18n';
import { go } from '@/lib/nav';
import { Button, C, Card, Chip, Col, Empty, Grow, Icon, Row, T, Tap, useRun, type IconName } from '@/ui';
import { statusText, useDb, useUser } from './shared';

const ICON: Record<NotifCategory, IconName> = { orders: 'package', payments: 'credit-card', promos: 'megaphone', customers: 'users', inventory: 'boxes', reviews: 'star', staff: 'briefcase' };
/** Notifications store a key and parameters, so old ones follow a language change. */
export function notifText(i: I18n, n: Notification): { title: string; body: string } {
  const p = Object.fromEntries(Object.entries(n.params).map(([k, v]) => [k, typeof v === 'number' && (k === 'price' || k === 'amount') ? i.money(v) : k === 'date' ? i.date(v as number) : k === 'slot' ? i.slot(String(v)) : v]));
  if (n.key.startsWith('status.')) { const s = n.key.slice(7) as OrderStatus; return { title: statusText(i, s), body: i.t(`notif.status.${s}` as Key, p) }; }
  return { title: i.t(`notif.${n.key}.t` as Key, p), body: i.t(`notif.${n.key}.b` as Key, p) };
}
export function NotificationList({ shopId }: { shopId?: string }) {
  const i = useI18n(); const { t } = i; const db = useDb(); const me = useUser(); const run = useRun(); const [cat, setCat] = useState<NotifCategory | ''>(''); const [max, setMax] = useState(20);
  const all = db.notifications.filter((n) => n.userId === me.id && (!shopId || !n.shopId || n.shopId === shopId)).sort((a, b) => b.at - a.at); const list = all.filter((n) => !cat || n.category === cat); const cats = [...new Set(all.map((n) => n.category))];
  if (!all.length) return <Empty title={t('notif.none')} body={t('notif.none_sub')} />;
  return <Col gap={14}><Row between wrap><Row wrap><Chip on={!cat} text={t('all')} onPress={() => setCat('')} />{cats.map((c) => <Chip key={c} on={cat === c} text={t(`ncat.${c}`)} onPress={() => setCat(c)} />)}</Row>{all.some((n) => !n.read) && <Button small kind="ghost" icon="check" title={t('notif.read_all')} onPress={() => run(() => auth.markAllRead())} />}</Row>
    <Card pad={4}>{list.slice(0, max).map((n, k) => { const x = notifText(i, n); return <Tap key={n.id} label={`${x.title}. ${x.body}`} onPress={async () => { if (!n.read) void run(() => auth.markRead(n.id)); if (n.link) await go(n.link); }} style={(s) => ({ flexDirection: 'row', gap: 12, padding: 12, borderRadius: 12, borderTopWidth: k ? 1 : 0, borderColor: C.border, backgroundColor: s.hovered ? C.softer : 'transparent' })}><View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: n.read ? C.bg : C.soft, alignItems: 'center', justifyContent: 'center' }}><Icon name={ICON[n.category]} size={18} color={n.read ? C.sub : C.to} /></View><Grow><T v="s" w={n.read ? 500 : 700}>{x.title}</T><T v="s" color={C.sub} style={{ fontSize: 13 }}>{x.body}</T><T v="c">{i.ago(n.at)}</T></Grow>{!n.read && <View accessibilityLabel={t('notif.unread')} style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: C.primary, marginTop: 6 }} />}</Tap>; })}</Card>{list.length > max && <Button small kind="secondary" title={t('show_more')} onPress={() => setMax(max + 20)} />}</Col>;
}
