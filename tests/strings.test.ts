import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { STRINGS } from '../src/i18n/strings';
const files = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(d, e.name)) : /\.tsx?$/.test(e.name) && !d.includes('strings') && e.name !== 'strings.ts' ? [join(d, e.name)] : []));
const src = files('src').map((f) => readFileSync(f, 'utf8'));
const vars = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join();
describe('translations', () => {
  it('has both languages with the same placeholders', () => {
    for (const [k, [en, ar]] of Object.entries(STRINGS)) { expect(en.length * ar.length, k).toBeGreaterThan(0); expect(vars(ar), k).toBe(vars(en)); }
  });
  it('covers every error code the API can return', () => {
    const codes = new Set(src.flatMap((s) => [...s.matchAll(/(?:\bfail\(|\bneed\([^;]*?, ?)'([a-z_]+)'/g)].map((m) => m[1])));
    expect([...codes].filter((c) => !(`err.${c}` in STRINGS))).toEqual([]);
  });
  it('has every dynamic family member', () => {
    const fam: Record<string, string[]> = { 'unit.': ['piece', 'kg', 'sqm', 'pair', 'set', 'panel', 'fixed', 'quote'], 'open.': ['open', 'closed', 'paused', 'break'], 'range.': ['today', '7d', '30d', '90d', 'month', 'year', 'all', 'custom'] };
    for (const [p, ks] of Object.entries(fam)) for (const k of ks) expect(p + k in STRINGS, p + k).toBe(true);
  });
});
