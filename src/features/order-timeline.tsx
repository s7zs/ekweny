import { isActive } from '@/domain/orders';
import type { Order } from '@/domain/types';
import { useI18n } from '@/i18n';
import { Timeline } from '@/ui';
import { statusText } from './shared';
export function OrderTimeline({ o, who }: { o: Order; who?: (id: string) => string }) {
  const i = useI18n(); const at = o.flow.indexOf(o.status); const last = (s: string) => [...o.history].reverse().find((h) => h.status === s);
  const line = (s: string) => { const h = last(s); return h ? [i.dateTime(h.at), who?.(h.by), h.note].filter(Boolean).join(' · ') : undefined; };
  if (!isActive(o.status) && o.status !== 'delivered') return <Timeline steps={[...o.history.map((h, k) => ({ key: `${h.status}${k}`, title: statusText(i, h.status, o.outbound), sub: [i.dateTime(h.at), who?.(h.by), h.note].filter(Boolean).join(' · '), state: k === o.history.length - 1 ? ('bad' as const) : ('done' as const) }))]} />;
  return <Timeline steps={o.flow.map((s, k) => ({ key: s, title: statusText(i, s, o.outbound), sub: k <= at ? line(s) : undefined, state: k < at || o.status === 'delivered' ? 'done' : k === at ? 'now' : 'next' }))} />;
}
