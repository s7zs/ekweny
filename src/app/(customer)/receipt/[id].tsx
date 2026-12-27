import { MyOrder } from '@/features/my-order';
import { ReceiptCard, receiptHtml } from '@/features/receipt';
import { useI18n } from '@/i18n';
import { printHtml, savePdf } from '@/lib/doc';
import { Button, Page, Row } from '@/ui';
export default function Receipt() { const i = useI18n(); const { t } = i; return <MyOrder>{(o, shop) => <Page load title={t('receipt.title')} sub={o.number} backTo={`/order/${o.id}`}><ReceiptCard o={o} shop={shop} /><Row style={{ justifyContent: 'center' }} wrap><Button kind="secondary" icon="printer" title={t('print')} onPress={() => printHtml(receiptHtml(i, o, shop))} /><Button icon="download" title={t('save_pdf')} onPress={() => savePdf(receiptHtml(i, o, shop))} /></Row></Page>}</MyOrder>; }
