import { blankShop } from '@/data/factory';
import { getState, mutate, patch, type OtpPurpose } from '@/data/store';
import type { NotifCategory, User } from '@/domain/types';
import { hashPassword, uid } from '@/lib/ids';
import { isEmail, normalizePhone, strongPassword } from '@/lib/validate';
import { call, fail, guest, need } from './core';

const findUser = (identifier: string) => {
  const phone = normalizePhone(identifier);
  const mail = identifier.trim().toLowerCase();
  return getState().db.users.find((u) => u.email.toLowerCase() === mail || (phone && u.phone === phone));
};
const OTP_TTL = 2 * 60000;
/** MOCK: no SMS/email is sent. The code is kept locally and shown on screen. */
function issueOtp(purpose: OtpPurpose, userId: string, target: string, change?: { email?: string; phone?: string }) {
  patch({ otp: { purpose, userId, target, change, code: String(100000 + Math.floor(Math.random() * 900000)), expiresAt: Date.now() + OTP_TTL } });
}
function startSession(userId: string, remember: boolean) {
  const id = uid('ses');
  mutate((db) => {
    db.sessions.push({ id, userId, device: typeof navigator !== 'undefined' && navigator.userAgent ? (/(Edg|Chrome|Firefox|Safari)/.exec(navigator.userAgent)?.[1] ?? 'App') : 'App', at: Date.now() });
    // An invited employee becomes active the first time they sign in.
    for (const e of db.employees) if (e.userId === userId) { if (e.status === 'invited') e.status = 'active'; e.lastActive = Date.now(); }
  });
  patch({ session: { userId, id, remember }, otp: null, shopId: null, sessionExpired: false });
}

export async function signIn(identifier: string, password: string, remember: boolean): Promise<{ needsVerification: boolean }> {
  await guest();
  const u = findUser(identifier);
  if (!u || u.passwordHash !== hashPassword(u.id, password)) return fail('bad_credentials');
  const jobs = getState().db.employees.filter((e) => e.userId === u.id);
  if (u.role === 'employee' && jobs.length > 0 && jobs.every((e) => e.status === 'inactive')) fail('account_inactive');
  if (!u.verified) { issueOtp('signup', u.id, u.phone); return { needsVerification: true }; }
  startSession(u.id, remember);
  return { needsVerification: false };
}

export async function signUp(d: { name: string; email: string; phone: string; password: string; role: 'customer' | 'owner'; shop?: Record<string, unknown> }) {
  await guest();
  need(d.name);
  if (!isEmail(d.email)) fail('bad_email');
  const phone = normalizePhone(d.phone) ?? fail('bad_phone');
  if (!strongPassword(d.password)) fail('weak_password');
  const { users } = getState().db;
  if (users.some((u) => u.email.toLowerCase() === d.email.trim().toLowerCase())) fail('email_taken');
  if (users.some((u) => u.phone === phone)) fail('phone_taken');
  const id = uid('u');
  mutate((db) => {
    db.users.push({ id, role: d.role, name: d.name.trim(), email: d.email.trim(), phone, passwordHash: hashPassword(id, d.password), createdAt: Date.now(), verified: false, favorites: [], notifOff: [] });
    if (d.role === 'owner') {
      const name = (d.shop?.name as { en: string; ar: string }) ?? { en: '', ar: '' };
      db.shops.push(blankShop(uid('sh'), id, { ...d.shop, prefix: ((name.en || 'SH').replace(/[^A-Za-z]/g, '').slice(0, 2) || 'SH').toUpperCase() }));
    }
  });
  issueOtp('signup', id, phone);
}
export async function requestReset(identifier: string) {
  await guest();
  const u = findUser(identifier) ?? fail('no_account');
  issueOtp('reset', u.id, identifier.trim());
}
export async function resendOtp() {
  await guest();
  const o = getState().otp ?? fail('otp_missing');
  issueOtp(o.purpose, o.userId, o.target, o.change);
}
/** Sign-up only: correct a mistyped phone number, then receive a new code. */
export async function changeOtpTarget(phoneRaw: string) {
  await guest();
  const o = getState().otp ?? fail('otp_missing');
  const phone = normalizePhone(phoneRaw) ?? fail('bad_phone');
  if (getState().db.users.some((u) => u.phone === phone && u.id !== o.userId)) fail('phone_taken');
  mutate((db) => { db.users.find((u) => u.id === o.userId)!.phone = phone; });
  issueOtp(o.purpose, o.userId, phone);
}
export async function verifyOtp(code: string): Promise<OtpPurpose> {
  await guest();
  const o = getState().otp ?? fail('otp_missing');
  if (Date.now() > o.expiresAt) fail('otp_expired');
  if (code !== o.code) fail('otp_invalid');
  if (o.purpose === 'signup') { mutate((db) => { db.users.find((u) => u.id === o.userId)!.verified = true; }); startSession(o.userId, true); }
  else if (o.purpose === 'reset') patch({ otp: { ...o, verified: true } });
  else { mutate((db) => { Object.assign(db.users.find((u) => u.id === o.userId)!, o.change); }); patch({ otp: null }); }
  return o.purpose;
}
export async function resetPassword(password: string) {
  await guest();
  const o = getState().otp;
  if (!o?.verified || o.purpose !== 'reset') return fail('otp_missing');
  if (!strongPassword(password)) fail('weak_password');
  mutate((db) => {
    db.users.find((u) => u.id === o.userId)!.passwordHash = hashPassword(o.userId, password);
    db.sessions = db.sessions.filter((s) => s.userId !== o.userId);
  });
  patch({ otp: null });
}
export function signOut() {
  const s = getState().session;
  if (s) mutate((db) => { db.sessions = db.sessions.filter((x) => x.id !== s.id); });
  patch({ session: null, shopId: null, otp: null });
}
export const updateProfile = (p: { name: string; avatar?: string }) => call(({ user }) => { need(p.name); user.name = p.name.trim(); user.avatar = p.avatar; });
/** Email and phone change only after the new contact is verified. */
export async function changeContact(p: { email: string; phone: string }): Promise<boolean> {
  const need2fa = await call(({ db, user }) => {
    if (!isEmail(p.email)) fail('bad_email');
    const phone = normalizePhone(p.phone) ?? fail('bad_phone');
    if (db.users.some((u) => u.id !== user.id && u.email.toLowerCase() === p.email.trim().toLowerCase())) fail('email_taken');
    if (db.users.some((u) => u.id !== user.id && u.phone === phone)) fail('phone_taken');
    const change = { ...(p.email.trim() !== user.email && { email: p.email.trim() }), ...(phone !== user.phone && { phone }) };
    return Object.keys(change).length ? { id: user.id, change } : null;
  });
  if (!need2fa) return false;
  issueOtp('contact', need2fa.id, need2fa.change.phone ?? need2fa.change.email!, need2fa.change);
  return true;
}
export const changePassword = (current: string, next: string) => call(({ db, user }) => {
  if (user.passwordHash !== hashPassword(user.id, current)) fail('wrong_password');
  if (!strongPassword(next)) fail('weak_password');
  user.passwordHash = hashPassword(user.id, next);
  const keep = getState().session!.id;
  db.sessions = db.sessions.filter((s) => s.userId !== user.id || s.id === keep);
});
export const endSession = (id: string) => call(({ db, user }) => { db.sessions = db.sessions.filter((s) => !(s.id === id && s.userId === user.id)); });
export const toggleNotifCategory = (c: NotifCategory) => call(({ user }) => { user.notifOff = user.notifOff.includes(c) ? user.notifOff.filter((x) => x !== c) : [...user.notifOff, c]; });
export const markRead = (id: string) => call(({ db, user }) => { const n = db.notifications.find((x) => x.id === id && x.userId === user.id); if (n) n.read = true; });
export const markAllRead = () => call(({ db, user }) => { for (const n of db.notifications) if (n.userId === user.id) n.read = true; });
/** Personal data is removed; past orders stay with the shops as their business records. */
export async function deleteAccount(password: string) {
  await call(({ db, user }) => {
    if (user.passwordHash !== hashPassword(user.id, password)) fail('wrong_password');
    if (db.orders.some((o) => o.customerId === user.id && !['delivered', 'cancelled', 'rejected'].includes(o.status))) fail('has_active_orders');
    const id = user.id;
    const gone: Partial<User> = { name: 'Deleted account', email: `deleted-${id}@invalid`, phone: '', avatar: undefined, passwordHash: '!', favorites: [] };
    Object.assign(user, gone);
    db.addresses = db.addresses.filter((a) => a.userId !== id);
    db.cards = db.cards.filter((a) => a.userId !== id);
    db.carts = db.carts.filter((a) => a.userId !== id);
    db.notifications = db.notifications.filter((a) => a.userId !== id);
    db.sessions = db.sessions.filter((a) => a.userId !== id);
  });
  patch({ session: null, shopId: null });
}
export const addTicket = (t: { category: string; orderId?: string; text: string; images: string[] }) => call(({ db, user, now }) => {
  need(t.text);
  if (t.orderId && !db.orders.some((o) => o.id === t.orderId && o.customerId === user.id)) fail('forbidden');
  const id = uid('tk');
  db.tickets.push({ id, userId: user.id, ...t, at: now, status: 'open' });
  return id;
});
