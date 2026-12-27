import { customer } from '@/api';
import { useI18n } from '@/i18n';
import type { Order } from '@/domain/types';
import { ask, useRun } from '@/ui';
export function useCancel() {
  const { t } = useI18n(); const run = useRun();
  return async (o: Order) => { const r = await ask({ title: t('cancel.title'), body: t(o.payStatus === 'paid' ? 'cancel.body_paid' : 'cancel.body'), ok: t('cancel.ok'), danger: true, prompt: t('cancel.reason') }); if (r.ok) await run(() => customer.cancelMyOrder(o.id, r.text), { ok: 'cancel.done' }); };
}
