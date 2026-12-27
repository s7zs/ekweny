import { useLocalSearchParams } from 'expo-router';
import { useMe } from '@/features/shared';
import { homeFor } from '@/features/session';
import { useI18n, type Key } from '@/i18n';
import { C, Col, Notice, Page, T } from '@/ui';
export default function Legal() {
  const { doc } = useLocalSearchParams<{ doc: string }>(); const { t } = useI18n(); const me = useMe(); const k = doc === 'privacy' ? 'privacy' : 'terms';
  return <Page title={t(`legal.${k}`)} backTo={me ? homeFor(me) : '/sign-up'} max={760}><Notice text={t('legal.draft')} />{[1, 2, 3, 4, 5].map((n) => <Col key={n} gap={4}><T v="h3">{t(`legal.${k}.h${n}` as Key)}</T><T color={C.sub}>{t(`legal.${k}.p${n}` as Key)}</T></Col>)}</Page>;
}
