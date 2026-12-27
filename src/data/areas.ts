import type { L } from '@/domain/types';
/** Areas with an approximate centre, used for distance until a maps provider is connected. */
export const AREAS: { key: string; name: L; city: string; lat: number; lng: number }[] = [
  { key: 'new_cairo', name: { en: 'New Cairo', ar: 'القاهرة الجديدة' }, city: 'cairo', lat: 30.0300, lng: 31.4700 },
  { key: 'nasr_city', name: { en: 'Nasr City', ar: 'مدينة نصر' }, city: 'cairo', lat: 30.0561, lng: 31.3300 },
  { key: 'maadi', name: { en: 'Maadi', ar: 'المعادي' }, city: 'cairo', lat: 29.9602, lng: 31.2569 },
  { key: 'heliopolis', name: { en: 'Heliopolis', ar: 'مصر الجديدة' }, city: 'cairo', lat: 30.0910, lng: 31.3220 },
  { key: 'zamalek', name: { en: 'Zamalek', ar: 'الزمالك' }, city: 'cairo', lat: 30.0609, lng: 31.2197 },
  { key: 'downtown', name: { en: 'Downtown', ar: 'وسط البلد' }, city: 'cairo', lat: 30.0478, lng: 31.2400 },
  { key: 'mokattam', name: { en: 'Mokattam', ar: 'المقطم' }, city: 'cairo', lat: 30.0130, lng: 31.3000 },
  { key: 'dokki', name: { en: 'Dokki', ar: 'الدقي' }, city: 'giza', lat: 30.0384, lng: 31.2100 },
  { key: 'mohandessin', name: { en: 'Mohandessin', ar: 'المهندسين' }, city: 'giza', lat: 30.0560, lng: 31.2000 },
  { key: 'sheikh_zayed', name: { en: 'Sheikh Zayed', ar: 'الشيخ زايد' }, city: 'giza', lat: 30.0444, lng: 30.9800 },
  { key: 'october', name: { en: '6th of October', ar: '٦ أكتوبر' }, city: 'giza', lat: 29.9600, lng: 30.9200 },
];
export const CITIES: { key: string; name: L }[] = [
  { key: 'cairo', name: { en: 'Cairo', ar: 'القاهرة' } },
  { key: 'giza', name: { en: 'Giza', ar: 'الجيزة' } },
];
export const areaOf = (k: string) => AREAS.find((a) => a.key === k);
