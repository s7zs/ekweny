import { useState } from 'react';
import { View } from 'react-native';
import { ContactButtons } from '@/features/shared';
import { useI18n, type Key } from '@/i18n';
import { go } from '@/lib/nav';
import { Button, C, Card, Col, Icon, Page, Row, Search, Section, T, Tap } from '@/ui';
const FAQ = [1, 2, 3, 4, 5, 6, 7] as const;
export default function Help() {
  const { t } = useI18n(); const [q, setQ] = useState(''); const [open, setOpen] = useState(0); const list = FAQ.filter((n) => `${t(`faq.q${n}` as Key)} ${t(`faq.a${n}` as Key)}`.toLowerCase().includes(q.trim().toLowerCase()));
  return <Page title={t('help.title')} backTo="/profile" max={760}><Search value={q} onChange={setQ} placeholder={t('help.search')} /><Section title={t('help.faq')}><Card pad={4}>{list.map((n, k) => <View key={n} style={{ borderTopWidth: k ? 1 : 0, borderColor: C.border }}><Tap label={t(`faq.q${n}` as Key)} selected={open === n} onPress={() => setOpen(open === n ? 0 : n)} style={{ padding: 14 }}><Row between><T v="s" w={600} style={{ flex: 1 }}>{t(`faq.q${n}` as Key)}</T><Icon name={open === n ? 'chevron-up' : 'chevron-down'} size={18} color={C.sub} /></Row></Tap>{open === n && <T v="s" color={C.sub} style={{ paddingHorizontal: 14, paddingBottom: 14 }}>{t(`faq.a${n}` as Key)}</T>}</View>)}{!list.length && <T v="s" center style={{ padding: 20 }}>{t('no_results')}</T>}</Card></Section>
    <Section title={t('help.contact')}><Card><Col gap={12}><T v="s" color={C.sub}>{t('help.contact_sub')}</T><ContactButtons email="support@example.com" /><Button icon="flag" title={t('support.report')} onPress={() => go('/support')} /></Col></Card></Section></Page>;
}
