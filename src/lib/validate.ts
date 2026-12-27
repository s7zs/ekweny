export const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s.trim());
/** Western digits from Arabic-Indic or Persian input. */
export const toLatin = (s: string) => s.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).replace(/٫/g, '.');
/** Accepts 010…, 2010…, +2010… and returns +2010…, or null if it is not an Egyptian mobile. */
export function normalizePhone(s: string): string | null {
  const d = toLatin(s).replace(/[^\d]/g, '').replace(/^(?:00)?20/, '').replace(/^0/, '');
  return /^1[0125]\d{8}$/.test(d) ? `+20${d}` : null;
}
/** Shops may also use landlines. */
export function normalizeShopPhone(s: string): string | null {
  const m = normalizePhone(s); if (m) return m;
  const d = toLatin(s).replace(/[^\d]/g, '').replace(/^(?:00)?20/, '').replace(/^0/, '');
  return /^\d{8,9}$/.test(d) ? `+20${d}` : null;
}
export const passwordProblems = (p: string) => ({ length: p.length >= 8, letter: /[a-z]/i.test(p), digit: /\d/.test(p) });
export const strongPassword = (p: string) => Object.values(passwordProblems(p)).every(Boolean);
export const num = (s: string): number => { const t = toLatin(s).replace(/,/g, '').trim(); return t === '' ? NaN : Number(t); };
