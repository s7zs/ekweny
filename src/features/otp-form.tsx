import { useEffect, useState } from 'react';
import { useStore } from 'zustand';
import { auth } from '@/api';
import { store, type OtpPurpose } from '@/data/store';
import { useI18n } from '@/i18n';
import { Button, C, Col, LinkText, Otp, Phone, Row, Sheet, T, useRun } from '@/ui';
import { OtpDemo } from './auth-shell';

export function OtpForm({ onDone }: { onDone: (p: OtpPurpose) => void }) {
  const { t, phone } = useI18n(); const run = useRun(); const otp = useStore(store, (s) => s.otp);
  const [code, setCode] = useState(''); const [err, setErr] = useState<string>(); const [left, setLeft] = useState(30); const [edit, setEdit] = useState(false); const [num, setNum] = useState('');
  useEffect(() => { if (left <= 0) return; const id = setTimeout(() => setLeft(left - 1), 1000); return () => clearTimeout(id); }, [left]);
  const verify = async (c: string) => { if (c.length < 6) return setErr(t('v.otp')); const r = await run(() => auth.verifyOtp(c), { onError: (k) => { if (k === 'otp_invalid' || k === 'otp_expired') { setErr(t(`err.${k}`)); return true; } } }); if (r.ok) onDone(r.value); };
  const resend = async () => { const r = await run(() => auth.resendOtp(), { ok: 'auth.code_sent' }); if (r.ok) { setLeft(30); setCode(''); setErr(undefined); } };
  return (
    <Col gap={18}>
      <T color={C.sub}>{t('otp.sent_to', { to: otp ? (otp.target.startsWith('+') ? phone(otp.target) : `\u2066${otp.target}\u2069`) : '' })}</T>
      <OtpDemo />
      <Otp value={code} error={err} onChange={(x) => { setErr(undefined); setCode(x); if (x.length === 6 && code.length < 6) void verify(x); }} />
      <Button full title={t('otp.verify')} onPress={() => verify(code)} />
      <Row between wrap>{left > 0 ? <T v="s" color={C.sub}>{t('otp.resend_in', { n: left })}</T> : <LinkText text={t('otp.resend')} onPress={resend} />}{otp?.purpose === 'signup' && <LinkText text={t('otp.change')} onPress={() => { setNum(''); setEdit(true); }} />}</Row>
      <Sheet open={edit} onClose={() => setEdit(false)} title={t('otp.change')} footer={<Button full title={t('auth.send_code')} onPress={async () => { const r = await run(() => auth.changeOtpTarget(num), { ok: 'auth.code_sent' }); if (r.ok) { setEdit(false); setLeft(30); setCode(''); } }} />}><Phone label={t('auth.phone')} value={num} onChange={setNum} /></Sheet>
    </Col>
  );
}
