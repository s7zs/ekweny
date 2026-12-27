import { useState } from 'react';
import { auth } from '@/api';
import { useSignOut } from '@/features/account';
import { Menu } from '@/features/menu';
import { useDb, useUser } from '@/features/shared';
import { useI18n } from '@/i18n';
import { go, goTop, reset } from '@/lib/nav';
import { Avatar, Button, Card, Grow, Notice, Page, Password, Row, Sheet, T, useRun } from '@/ui';
export default function Profile() {
  const i = useI18n(); const { t } = i; const me = useUser(); const db = useDb(); const out = useSignOut(); const run = useRun(); const [del, setDel] = useState(false); const [pw, setPw] = useState('');
  const quotes = db.quotes.filter((q) => q.customerId === me.id && q.status === 'priced').length;
  return <Page title={t('nav.profile')} max={720}><Card><Row gap={14}><Avatar name={me.name} uri={me.avatar} size={62} /><Grow><T v="h3">{me.name}</T><T v="s" numberOfLines={1}>{me.email}</T><T v="c">{i.phone(me.phone)}</T></Grow><Button small kind="secondary" icon="pencil" title={t('edit')} onPress={() => go('/edit-profile')} /></Row></Card>
    <Menu title="menu.account" items={[{ icon: 'user', label: 'profile.edit', onPress: () => go('/edit-profile') }, { icon: 'map-pin', label: 'addr.title', onPress: () => go('/addresses') }, { icon: 'credit-card', label: 'card.title', onPress: () => go('/payments') }]} />
    <Menu title="menu.activity" items={[{ icon: 'receipt', label: 'orders.title', onPress: () => goTop('/orders') }, { icon: 'message-circle', label: 'quote.title', hint: quotes ? i.num(quotes) : undefined, onPress: () => go('/quotes') }, { icon: 'heart', label: 'fav.title', onPress: () => goTop('/favorites') }, { icon: 'star', label: 'review.mine', onPress: () => go('/reviews') }]} />
    <Menu title="menu.preferences" items={[{ icon: 'bell', label: 'notif.title', onPress: () => go('/notifications') }, { icon: 'settings', label: 'settings.title', hint: i.lang === 'ar' ? 'العربية' : 'English', onPress: () => go('/settings') }]} />
    <Menu title="menu.support" items={[{ icon: 'circle-help', label: 'help.title', onPress: () => go('/help') }, { icon: 'flag', label: 'support.title', onPress: () => go('/support') }]} />
    <Menu title="menu.legal" items={[{ icon: 'file-text', label: 'legal.terms', onPress: () => go('/legal/terms') }, { icon: 'shield-check', label: 'legal.privacy', onPress: () => go('/legal/privacy') }]} />
    <Menu title="menu.session" items={[{ icon: 'log-out', label: 'logout.ok', danger: true, onPress: out }, { icon: 'trash-2', label: 'delete.title', danger: true, onPress: () => { setPw(''); setDel(true); } }]} />
    <Sheet open={del} onClose={() => setDel(false)} title={t('delete.title')} footer={<Button full kind="danger" title={t('delete.ok')} disabled={!pw} onPress={async () => { const r = await run(() => auth.deleteAccount(pw), { ok: 'delete.done' }); if (r.ok) { setDel(false); reset('/welcome'); } }} />}><Notice tone="bad" icon="triangle-alert" text={t('delete.body')} /><Password label={t('auth.password')} value={pw} onChange={setPw} /></Sheet></Page>;
}
