import { shopApi } from '@/api';
import { nextStatuses } from '@/domain/orders';
import type { Order, OrderStatus, Shop } from '@/domain/types';
import { useI18n } from '@/i18n';
import { go } from '@/lib/nav';
import { ask, useRun } from '@/ui';
import { useCan } from './manage';
import { statusText } from './shared';
const LAUNDRY: OrderStatus[] = ['received', 'processing', 'washing', 'dry_cleaning', 'ironing', 'quality_check', 'ready'];
export function useOrderActions(shop: Shop) {
  const i = useI18n(); const { t } = i; const run = useRun(); const allow = useCan();
  return {
    next: (o: Order) => (allow('orders.manage') ? nextStatuses(o, shop.workflow) : allow('orders.process') ? nextStatuses(o, shop.workflow).filter((s) => LAUNDRY.includes(s)) : []),
    label: (o: Order, s: OrderStatus) => (s === 'confirmed' ? t('oact.accept') : t('oact.move', { s: statusText(i, s, o.outbound) })),
    move: async (o: Order, to: OrderStatus) => { const r = await run(() => shopApi.setOrderStatus(o.id, to), { ok: 'oact.moved', params: { s: statusText(i, to, o.outbound) } }); if (!r.ok && r.code === 'confirm_measure_first') await go(`/manage/orders/${o.id}`); },
    reject: async (o: Order) => { const a = await ask({ title: t('oact.reject_q', { n: o.number }), body: t('oact.reject_sub'), ok: t('oact.reject'), danger: true, prompt: t('order.reason'), required: true }); if (a.ok) await run(() => shopApi.rejectOrder(o.id, a.text), { ok: 'oact.rejected' }); },
    cancel: async (o: Order) => { const a = await ask({ title: t('oact.cancel_q', { n: o.number }), body: t(o.payStatus === 'paid' ? 'cancel.body_paid' : 'oact.reject_sub'), ok: t('cancel.ok'), danger: true, prompt: t('order.reason'), required: true }); if (a.ok) await run(() => shopApi.cancelOrder(o.id, a.text), { ok: 'cancel.done' }); },
  };
}
