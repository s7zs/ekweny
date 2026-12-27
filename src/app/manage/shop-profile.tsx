import { useState } from 'react';
import { shopApi } from '@/api';
import type { Shop } from '@/domain/types';
import { Manage } from '@/features/manage';
import { Boxed, checkSection, fromDraft, SECTION_VIEW, useShopForm, type SectionKey } from '@/features/shop-form';
import { useI18n } from '@/i18n';
import { go } from '@/lib/nav';
import { Button, Col, Notice, Row, Tabs, useRun } from '@/ui';
const KEYS = Object.keys(SECTION_VIEW) as SectionKey[];
function Body({ shop }: { shop: Shop }) {
  const { t } = useI18n(); const run = useRun(); const [tab, setTab] = useState<SectionKey>('general'); const f = useShopForm(shop, KEYS); const View_ = SECTION_VIEW[tab];
  const save = async () => { const bad = KEYS.find((k) => Object.values(checkSection[k](f.v)).some(Boolean)); if (bad && !Object.values(checkSection[tab](f.v)).some(Boolean)) setTab(bad); await f.submit(async (v) => { const r = await run(() => shopApi.updateShop(shop.id, fromDraft(v)), { ok: 'saved' }); if (r.ok) f.commit(); }); };
  return <Col gap={16}><Tabs value={tab} onChange={setTab} tabs={KEYS.map((k) => ({ key: k, label: t(`sp.tab.${k}`) }))} /><Boxed><View_ f={f} /></Boxed>{f.dirty && <Notice text={t('sp.unsaved')} />}<Row wrap><Button title={t('save_changes')} disabled={!f.dirty} onPress={save} /><Button kind="secondary" icon="eye" title={t('sp.preview')} onPress={() => go('/manage/preview')} /></Row></Col>;
}
export default function ShopProfile() { const { t } = useI18n(); return <Manage perm={['settings']} title={t('m.shop_profile')} sub={t('sp.sub')}>{(s) => <Body shop={s} />}</Manage>; }
