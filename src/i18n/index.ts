import { useMemo } from 'react';
import { useStore } from 'zustand';
import { store } from '@/data/store';
import type { L, Lang } from '@/domain/types';
import { STRINGS } from './strings';

/** Every UI string lives in ./strings as [English, Arabic]; a missing key is a type error. */
export type Key = keyof typeof STRINGS;
export type Params = Record<string, string | number | L | undefined>;

const AR = '٠١٢٣٤٥٦٧٨٩';
export const digits = (s: string | number, lang: Lang) => (lang === 'ar' ? String(s).replace(/\d/g, (d) => AR[+d]) : String(s));
export function fmtNum(v: number, lang: Lang, max = 2): string {
  const fixed = Math.abs(v).toFixed(max).replace(/\.?0+$/, max ? '' : '$&');
  const [i, f] = (max ? fixed : Math.abs(v).toFixed(0)).split('.');
  const g = i.replace(/\B(?=(\d{3})+(?!\d))/g, lang === 'ar' ? '٬' : ',');
  return (v < 0 ? '-' : '') + digits(g, lang) + (f ? (lang === 'ar' ? '٫' : '.') + digits(f, lang) : '');
}
const MON: Record<Lang, string[]> = {
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  ar: ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'],
};
const DAY: Record<Lang, string[]> = {
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  ar: ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'],
};
/** Arabic needs singular, dual, few (3-10) and many forms. */
const COUNT = {
  item: { en: ['item', 'items'], ar: ['قطعة واحدة', 'قطعتان', 'قطع', 'قطعة'] },
  order: { en: ['order', 'orders'], ar: ['طلب واحد', 'طلبان', 'طلبات', 'طلبًا'] },
  review: { en: ['review', 'reviews'], ar: ['تقييم واحد', 'تقييمان', 'تقييمات', 'تقييمًا'] },
  service: { en: ['service', 'services'], ar: ['خدمة واحدة', 'خدمتان', 'خدمات', 'خدمة'] },
  product: { en: ['product', 'products'], ar: ['منتج واحد', 'منتجان', 'منتجات', 'منتجًا'] },
  shop: { en: ['shop', 'shops'], ar: ['مغسلة واحدة', 'مغسلتان', 'مغاسل', 'مغسلة'] },
  hour: { en: ['hour', 'hours'], ar: ['ساعة واحدة', 'ساعتان', 'ساعات', 'ساعة'] },
  day: { en: ['day', 'days'], ar: ['يوم واحد', 'يومان', 'أيام', 'يومًا'] },
  use: { en: ['use', 'uses'], ar: ['استخدام واحد', 'استخدامان', 'استخدامات', 'استخدامًا'] },
  price: { en: ['price', 'prices'], ar: ['سعر واحد', 'سعران', 'أسعار', 'سعرًا'] },
  task: { en: ['task', 'tasks'], ar: ['مهمة واحدة', 'مهمتان', 'مهام', 'مهمة'] },
  customer: { en: ['customer', 'customers'], ar: ['عميل واحد', 'عميلان', 'عملاء', 'عميلًا'] },
} as const;
export type CountKey = keyof typeof COUNT;

export function makeI18n(lang: Lang) {
  const num = (v: number, max = 2) => fmtNum(v, lang, max);
  const loc = (l: L | undefined) => (l ? l[lang] || l[lang === 'en' ? 'ar' : 'en'] : '');
  const t = (key: Key, p?: Params) => {
    const s = ((STRINGS as Record<string, readonly [string, string]>)[key] ?? [key, key])[lang === 'en' ? 0 : 1];
    return p ? s.replace(/\{(\w+)\}/g, (_, k: string) => { const v = p[k]; return v === undefined ? '' : typeof v === 'number' ? num(v) : typeof v === 'object' ? loc(v) : /[A-Za-z]/.test(v) ? v : digits(v, lang); }) : s; // codes, order numbers and emails keep Latin digits
  };
  const money = (v: number) => (lang === 'ar' ? `${num(v)} جنيه` : `${num(v)} EGP`);
  const count = (v: number, k: CountKey) => {
    const f = COUNT[k];
    if (lang === 'en') return `${num(v)} ${v === 1 ? f.en[0] : f.en[1]}`;
    if (v === 1) return f.ar[0]; if (v === 2) return f.ar[1];
    const m = v % 100;
    return `${num(v)} ${m >= 3 && m <= 10 ? f.ar[2] : m >= 11 ? f.ar[3] : f.ar[3].replace(/ًا$/, '')}`;
  };
  const date = (ms: number | string | Date, style: 'short' | 'long' | 'month' = 'short') => {
    const d = typeof ms === 'string' ? new Date(`${ms}T00:00:00`) : new Date(ms);
    const m = MON[lang][d.getMonth()];
    if (style === 'month') return lang === 'en' ? `${m} ${d.getFullYear()}` : `${m} ${digits(d.getFullYear(), lang)}`;
    const base = `${digits(d.getDate(), lang)} ${m}`;
    const y = d.getFullYear() !== new Date().getFullYear() ? ` ${digits(d.getFullYear(), lang)}` : '';
    return style === 'long' ? `${DAY[lang][d.getDay()]}${lang === 'ar' ? '، ' : ', '}${base}${y}` : base + y;
  };
  /** "HH:mm" → 9:00 AM / ٩:٠٠ ص */
  const clock = (hhmm: string) => { const [h, m] = hhmm.split(':').map(Number); return `${digits(h % 12 || 12, lang)}:${digits(String(m).padStart(2, '0'), lang)} ${lang === 'ar' ? (h < 12 ? 'ص' : 'م') : h < 12 ? 'AM' : 'PM'}`; };
  const time = (ms: number) => { const d = new Date(ms); return clock(`${d.getHours()}:${d.getMinutes()}`); };
  const dateTime = (ms: number) => `${date(ms)}${lang === 'ar' ? '، ' : ', '}${time(ms)}`;
  const slot = (s: string) => { const [a, b] = s.split('-'); return b ? `${clock(a)} – ${clock(b)}` : s; };
  const ago = (ms: number) => {
    const m = Math.max(0, Math.round((Date.now() - ms) / 60000));
    if (m < 1) return t('time.now');
    if (m < 60) return t('time.min', { n: m });
    if (m < 1440) return t('time.hr', { n: Math.round(m / 60) });
    if (m < 10080) return t('time.day', { n: Math.round(m / 1440) });
    return date(ms);
  };
  /** Turnaround time in the friendliest unit. */
  const duration = (h: number) => (h < 24 || h % 24 ? (h < 48 ? count(h, 'hour') : count(Math.ceil(h / 24), 'day')) : count(h / 24, 'day'));
  /** Phone numbers keep left-to-right order inside Arabic text. */
  const phone = (p: string) => `\u2066${p.replace(/^(\+20)(1\d)(\d{4})(\d{4})$/, '$1 $2 $3 $4')}\u2069`;
  return { lang, rtl: lang === 'ar', t, loc, num, money, count, date, time, clock, dateTime, slot, ago, duration, phone, percent: (v: number) => `${num(Math.round(v * 1000) / 10, 1)}${lang === 'ar' ? '٪' : '%'}`, dayName: (d: number) => DAY[lang][d], monthName: (m: number) => MON[lang][m], list: (a: string[]) => a.join(lang === 'ar' ? '، ' : ', ') };
}
export type I18n = ReturnType<typeof makeI18n>;
export const useI18n = (): I18n => { const lang = useStore(store, (s) => s.lang); return useMemo(() => makeI18n(lang), [lang]); };
export const i18nNow = () => makeI18n(store.getState().lang);
