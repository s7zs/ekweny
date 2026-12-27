import { useState } from 'react';
import { Manage } from '@/features/manage';
import { ShopView, type ShopTab } from '@/features/shop-view';
import { useI18n } from '@/i18n';
import { Col, Notice } from '@/ui';
export default function Preview() { const { t } = useI18n(); const [tab, setTab] = useState<ShopTab>('overview'); return <Manage perm={['settings']} title={t('sp.preview')} backTo="/manage/shop-profile">{(s) => <Col gap={14}><Notice icon="eye" text={t('sp.preview_note')} /><ShopView preview shop={s} tab={tab} setTab={setTab} /></Col>}</Manage>; }
