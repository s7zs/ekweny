import { useLocalSearchParams } from 'expo-router';
import { Manage } from '@/features/manage';
import { ReceiptCard, receiptHtml } from '@/features/receipt';
import { useDb } from '@/features/shared';
import { useI18n } from '@/i18n';
import { printHtml, savePdf } from '@/lib/doc';
import { go } from '@/lib/nav';
import { Button, Col, Empty, Row } from '@/ui';
export default function Invoice() {
  const { id } = useLocalSearchParams<{ id: string }>(); const i = useI18n(); const { t } = i; const db = useDb(); const o = db.orders.find((x) => x.id === id);
  return <Manage perm={['payments', 'orders.view']} title={t('receipt.title')} backTo="/manage/invoices">{(s) => o && o.shopId === s.id ? <Col gap={16}><Row style={{ justifyContent: 'center' }} wrap><Button small icon="printer" title={t('receipt.print')} onPress={() => printHtml(receiptHtml(i, o, s))} /><Button small kind="secondary" icon="download" title={t('receipt.pdf')} onPress={() => savePdf(receiptHtml(i, o, s))} /></Row><ReceiptCard o={o} shop={s} /></Col> : <Empty title={t('order.not_found')} action={t('m.invoices')} onAction={() => go('/manage/invoices')} />}</Manage>;
}
