import { useMemo, useState, type ReactNode } from 'react';
import { Platform, View, type GestureResponderEvent } from 'react-native';
import Svg, { Circle, Defs, G, Line, LinearGradient, Path, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { useI18n } from '@/i18n';
import { Card, Col, Grow, IconButton, Row, T, Tap, useFont } from './core';
import { Dir, Icon, type IconName } from './icon';
import { Select } from './form';
import { C, GRAD, useBp } from './theme';
import { LinearGradient as Grad } from 'expo-linear-gradient';

// --- table ----------------------------------------------------------------
export interface Column<R> { key: string; title: string; render: (r: R) => ReactNode; sort?: (r: R) => string | number; flex?: number; w?: number; /** Leading cell of the mobile card. */ main?: boolean; /** Bottom row of the mobile card. */ actions?: boolean; hideMobile?: boolean }
export function DataTable<Row_ extends { id: string }>({ rows, columns, onPress, pageSize = 10, empty, initialSort }: { rows: Row_[]; columns: Column<Row_>[]; onPress?: (r: Row_) => void; pageSize?: number; empty: ReactNode; initialSort?: { key: string; desc: boolean } }) {
  const { t } = useI18n(); const { mobile, width } = useBp();
  const [sort, setSort] = useState(initialSort); const [page, setPage] = useState(0);
  const sorted = useMemo(() => { const c = columns.find((x) => x.key === sort?.key); if (!c?.sort) return rows; const f = c.sort; return [...rows].sort((a, b) => { const x = f(a), y = f(b); return (x < y ? -1 : x > y ? 1 : 0) * (sort!.desc ? -1 : 1); }); }, [rows, sort, columns]);
  const pages = Math.max(1, Math.ceil(sorted.length / pageSize)); const p = Math.min(page, pages - 1); const view = sorted.slice(p * pageSize, p * pageSize + pageSize);
  if (!rows.length) return <>{empty}</>;
  const text = (x: ReactNode) => (typeof x === 'string' || typeof x === 'number' ? <T v="s" numberOfLines={2}>{x}</T> : x);
  const cards = mobile || width < 1100;
  const sortable = columns.filter((c) => c.sort);
  return (
    <Col gap={12}>
      {cards ? <>
        {sortable.length > 0 && rows.length > 1 && <Row gap={8}><View style={{ flex: 1, maxWidth: 260 }}><Select compact label={t('sort_by')} value={sort?.key ?? ''} options={sortable.map((c) => ({ key: c.key, label: c.title }))} onChange={(k) => { setSort({ key: k, desc: sort?.desc ?? true }); setPage(0); }} /></View>{sort && <IconButton icon={sort.desc ? 'arrow-down' : 'arrow-up'} label={t(sort.desc ? 'a11y.sorted_desc' : 'a11y.sorted_asc')} bg={C.soft} color={C.to} onPress={() => setSort({ ...sort, desc: !sort.desc })} />}</Row>}
        <Row wrap gap={12} center={false}>{view.map((r) => { const main = columns.filter((c) => c.main); const act = columns.filter((c) => c.actions); return (
          <Card key={r.id} pad={14} style={{ flexGrow: 1, flexShrink: 1, flexBasis: 300 }}>
            <Tap disabled={!onPress} onPress={() => onPress?.(r)} style={{ gap: 6, opacity: 1 }}>
              {main.map((c) => <View key={c.key}>{text(c.render(r))}</View>)}
              {columns.filter((c) => !c.main && !c.actions && !c.hideMobile).map((c) => <Row key={c.key} between gap={12}><T v="c">{c.title}</T><View style={{ flexShrink: 1 }}>{text(c.render(r))}</View></Row>)}
            </Tap>
            {act.map((c) => <View key={c.key} style={{ borderTopWidth: 1, borderColor: C.border, marginTop: 10, paddingTop: 8 }}>{c.render(r)}</View>)}
          </Card>); })}</Row>
      </> : (
        <Card pad={0} style={{ overflow: 'hidden' }}>
          <Row gap={12} style={{ backgroundColor: C.bg, paddingHorizontal: 16, minHeight: 44, borderBottomWidth: 1, borderColor: C.border }}>
            {columns.map((c) => { const on = sort?.key === c.key; return <View key={c.key} style={c.w ? { width: c.w } : { flex: c.flex ?? 1, minWidth: 0 }}>{c.sort ? <Tap label={c.title} onPress={() => { setSort({ key: c.key, desc: on ? !sort!.desc : true }); setPage(0); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 10 }}><T v="c" w={600} color={on ? C.to : C.sub} numberOfLines={1}>{c.title}</T>{on && <Icon name={sort!.desc ? 'arrow-down' : 'arrow-up'} size={12} color={C.to} />}</Tap> : <T v="c" w={600} numberOfLines={1}>{c.title}</T>}</View>; })}
          </Row>
          {view.map((r, k) => { const cells = <>{columns.map((c) => <View key={c.key} style={c.w ? { width: c.w } : { flex: c.flex ?? 1, minWidth: 0 }}>{text(c.render(r))}</View>)}</>; const st = { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 12, paddingHorizontal: 16, paddingVertical: 11, minHeight: 56, borderTopWidth: k ? 1 : 0, borderColor: C.border };
            // The row opens details; the first cell carries the accessible link so nested buttons stay valid.
            return onPress ? <View key={r.id} {...(Platform.OS === 'web' ? ({ onClick: () => onPress(r) } as object) : { onStartShouldSetResponder: () => true, onResponderRelease: () => onPress(r) })} style={[st, Platform.OS === 'web' && ({ cursor: 'pointer' } as object)]}>{cells}</View> : <View key={r.id} style={st}>{cells}</View>; })}
        </Card>)}
      <Pager page={p} pages={pages} total={sorted.length} size={pageSize} onChange={setPage} />
    </Col>
  );
}
export function Pager({ page, pages, total, size, onChange }: { page: number; pages: number; total: number; size: number; onChange: (n: number) => void }) {
  const { t, num } = useI18n();
  if (pages < 2) return null;
  return <Row between wrap><T v="c">{t('showing', { from: page * size + 1, to: Math.min(total, (page + 1) * size), total })}</T><Row gap={6}><IconButton size={36} bg={C.card} label={t('a11y.prev_page')} disabled={page === 0} onPress={() => onChange(page - 1)}><Dir to="back" size={18} /></IconButton><T v="s" w={600}>{`${num(page + 1)} / ${num(pages)}`}</T><IconButton size={36} bg={C.card} label={t('a11y.next_page')} disabled={page >= pages - 1} onPress={() => onChange(page + 1)}><Dir to="forward" size={18} /></IconButton></Row></Row>;
}

// --- figures --------------------------------------------------------------
export function Stat({ label, value, icon, delta, hint, onPress, hero, badWhenUp }: { label: string; value: string; icon: IconName; delta?: number | null; hint?: string; onPress?: () => unknown; hero?: boolean; badWhenUp?: boolean }) {
  const { percent, t } = useI18n(); const fg = hero ? C.white : C.text; const good = delta != null && (delta >= 0) !== !!badWhenUp;
  const body = <Col gap={6}><Row between><T v="s" w={500} color={hero ? 'rgba(255,255,255,0.92)' : C.sub} style={{ flex: 1, fontSize: 13 }} numberOfLines={1}>{label}</T><Icon name={icon} size={18} color={hero ? C.white : C.primary} /></Row><T v="h2" w={700} color={fg} numberOfLines={1} adjustsFontSizeToFit>{value}</T>{delta != null ? <Row gap={4}><Icon name={!delta ? 'minus' : delta > 0 ? 'trending-up' : 'trending-down'} size={13} color={hero ? C.white : !delta ? C.sub : good ? C.ok : C.bad} /><T v="c" color={hero ? C.white : C.sub}>{t('vs_prev', { p: percent(Math.abs(delta)) })}</T></Row> : hint ? <T v="c" color={hero ? 'rgba(255,255,255,0.92)' : undefined}>{hint}</T> : null}</Col>;
  const outer = { flexGrow: 1, flexShrink: 1, flexBasis: 150 } as const;
  return hero ? <Tap label={`${label}: ${value}`} onPress={onPress} disabled={!onPress} style={[outer, { borderRadius: 16, overflow: 'hidden', opacity: 1 }]}><Grad colors={GRAD} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ padding: 16, flex: 1 }}>{body}</Grad></Tap> : <Card label={`${label}: ${value}`} onPress={onPress} style={outer}>{body}</Card>;
}

// --- charts: one measure, one hue, one axis -------------------------------
const niceMax = (m: number) => { if (m <= 0) return 4; const p = 10 ** Math.floor(Math.log10(m)); const n = m / p; const k = n <= 1 ? 1 : n <= 2 ? 2 : n <= 4 ? 4 : n <= 6 ? 6 : n <= 8 ? 8 : p === 1 || p === 10 ? 12 : 10; return Math.max(4, k * p); };
export interface SeriesProps { values: number[]; labels: string[]; fmt: (n: number) => string; name: string; h?: number; onPick?: (i: number) => void }
function usePlot({ values, labels, h = 220 }: SeriesProps) {
  const { rtl, num } = useI18n(); const [w, setW] = useState(0); const [hit, setHit] = useState<number | null>(null);
  const axis = 46, pt = 12, pb = 26, iw = Math.max(1, w - axis - 8), ih = h - pt - pb, n = values.length;
  // Refunds can push a day below zero, so the axis extends downwards in the same steps.
  const hi = Math.max(0, ...values), lo = Math.min(0, ...values), tick = niceMax(Math.max(hi, -lo)) / 4, top = Math.max(lo < 0 ? 1 : 4, Math.ceil(hi / tick)), bottom = Math.floor(lo / tick);
  const lines = Array.from({ length: top - bottom + 1 }, (_, i) => (bottom + i) * tick); const span = (top - bottom) * tick; const font = useFont(400).fontFamily;
  // Time runs in reading direction: right to left in Arabic.
  const fx = (x: number) => (rtl ? w - axis - x : axis + x);
  const y = (v: number) => pt + ih - ((v - bottom * tick) / span) * ih;
  const step = Math.max(1, Math.ceil(n / Math.max(2, Math.floor(iw / 64))));
  const at = (px: number, band: boolean) => { const x = rtl ? w - axis - px : px - axis; const k = band ? Math.floor((x / iw) * n) : Math.round((x / iw) * Math.max(1, n - 1)); return Math.max(0, Math.min(n - 1, k)); };
  const handlers = (band: boolean) => {
    const move = (e: GestureResponderEvent) => setHit(at(e.nativeEvent.locationX, band));
    return Platform.OS === 'web'
      ? ({ onPointerMove: (e: { nativeEvent: PointerEvent; currentTarget: HTMLElement }) => setHit(at(e.nativeEvent.clientX - e.currentTarget.getBoundingClientRect().left, band)), onPointerLeave: () => setHit(null) } as object)
      : { onStartShouldSetResponder: () => true, onMoveShouldSetResponder: () => true, onResponderGrant: move, onResponderMove: move, onResponderRelease: () => setTimeout(() => setHit(null), 1500) };
  };
  const compact = (v: number) => (Math.abs(v) >= 1000 ? `${num(v / 1000, 1)}${rtl ? ' ألف' : 'k'}` : num(v));
  const grid = <G>{lines.map((v) => <G key={v}><Line x1={fx(0)} x2={fx(iw)} y1={y(v)} y2={y(v)} stroke={v === 0 && bottom < 0 ? C.mid : C.border} strokeWidth={1} /><SvgText x={fx(-6)} y={y(v) + 4} fontFamily={font} fontSize={11} fill={C.sub} textAnchor={rtl ? 'start' : 'end'}>{compact(v)}</SvgText></G>)}</G>;
  const ticks = (x: (i: number) => number) => labels.map((l, i) => (i % step === 0 ? <SvgText key={i} x={x(i)} y={h - 7} fontFamily={font} fontSize={11} fill={C.sub} textAnchor="middle">{l}</SvgText> : null));
  return { w, setW, hit, h, iw, ih, pt, n, fx, y, handlers, grid, ticks };
}
function Tip({ x, w, title, value, name }: { x: number; w: number; title: string; value: string; name: string }) {
  return <View style={{ position: 'absolute', top: 0, left: Math.max(0, Math.min(w - 150, x - 75)), width: 150, backgroundColor: C.text, borderRadius: 10, padding: 8, pointerEvents: 'none' }}><T v="c" color="#C9DDEB" center>{title}</T><T v="s" w={700} color={C.white} center>{value}</T><T v="c" color="#C9DDEB" center style={{ fontSize: 11 }}>{name}</T></View>;
}
const summary = (p: SeriesProps) => `${p.name}: ${p.labels.map((l, i) => `${l} ${p.fmt(p.values[i])}`).slice(0, 24).join(', ')}`;
export function LineChart(p: SeriesProps) {
  const c = usePlot(p); const x = (i: number) => c.fx(c.n > 1 ? (i / (c.n - 1)) * c.iw : c.iw / 2);
  const d = p.values.map((v, i) => `${i ? 'L' : 'M'}${x(i)} ${c.y(v)}`).join('');
  return (
    <View accessibilityRole="image" accessibilityLabel={summary(p)} onLayout={(e) => c.setW(e.nativeEvent.layout.width)} {...c.handlers(false)} style={{ height: c.h }}>
      {c.w > 0 && <Svg width={c.w} height={c.h} style={{ pointerEvents: 'none', direction: 'ltr' }}><Defs><LinearGradient id="area" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={C.from} stopOpacity={0.28} /><Stop offset="1" stopColor={C.from} stopOpacity={0.02} /></LinearGradient></Defs>{c.grid}{c.ticks(x)}{c.n > 1 && <Path d={`${d}L${x(c.n - 1)} ${c.y(0)}L${x(0)} ${c.y(0)}Z`} fill="url(#area)" />}<Path d={d} stroke={C.primary} strokeWidth={2} fill="none" strokeLinejoin="round" strokeLinecap="round" />
        {c.n === 1 && <Circle cx={x(0)} cy={c.y(p.values[0])} r={5} fill={C.primary} />}{c.hit !== null && <><Line x1={x(c.hit)} x2={x(c.hit)} y1={c.pt} y2={c.y(0)} stroke={C.mid} strokeWidth={1} /><Circle cx={x(c.hit)} cy={c.y(p.values[c.hit])} r={5} fill={C.primary} stroke={C.white} strokeWidth={2} /></>}</Svg>}
      {c.hit !== null && <Tip x={x(c.hit)} w={c.w} title={p.labels[c.hit]} value={p.fmt(p.values[c.hit])} name={p.name} />}
    </View>
  );
}
export function ColumnChart(p: SeriesProps) {
  const c = usePlot(p); const band = c.iw / Math.max(1, c.n); const bw = Math.min(28, Math.max(2, band - 3)); const x = (i: number) => c.fx(band * i + band / 2);
  return (
    <View accessibilityRole="image" accessibilityLabel={summary(p)} onLayout={(e) => c.setW(e.nativeEvent.layout.width)} {...c.handlers(true)} style={{ height: c.h }}>
      {c.w > 0 && <Svg width={c.w} height={c.h} style={{ pointerEvents: 'none', direction: 'ltr' }}>{c.grid}{c.ticks(x)}{p.values.map((v, i) => { const y0 = c.y(0), y1 = c.y(v), r = Math.min(4, bw / 2, y0 - y1); return v > 0 ? <Path key={i} d={`M${x(i) - bw / 2} ${y0}V${y1 + r}q0 ${-r} ${r} ${-r}h${bw - 2 * r}q${r} 0 ${r} ${r}V${y0}Z`} fill={c.hit === i ? C.to : C.primary} /> : <Rect key={i} x={x(i) - bw / 2} y={v < 0 ? y0 : y0 - 1} width={bw} height={v < 0 ? y1 - y0 : 1} fill={v < 0 ? C.primary : C.mid} />; })}</Svg>}
      {c.hit !== null && <Tip x={x(c.hit)} w={c.w} title={p.labels[c.hit]} value={p.fmt(p.values[c.hit])} name={p.name} />}
    </View>
  );
}
/** Ranked bars with the value printed on every row, so no legend or tooltip is needed. */
export function RankBars({ rows, fmt, onPress, max = 6 }: { rows: { id: string; label: string; value: number; sub?: string; tone?: 'bad' }[]; fmt: (n: number) => string; onPress?: (id: string) => void; max?: number }) {
  const { t } = useI18n(); const top = rows.slice(0, max); const m = Math.max(1, ...top.map((r) => r.value));
  if (!top.length || top.every((r) => !r.value)) return <T v="s" color={C.sub} center style={{ paddingVertical: 28 }}>{t('chart.empty')}</T>;
  return <Col gap={4}>{top.map((r) => <Tap key={r.id} label={`${r.label}: ${fmt(r.value)}`} disabled={!onPress} onPress={() => onPress?.(r.id)} style={(s) => ({ padding: 7, borderRadius: 10, opacity: 1, backgroundColor: s.hovered && onPress ? C.softer : 'transparent' })}><Row between gap={12}><T v="s" w={500} numberOfLines={1} style={{ flex: 1 }}>{r.label}</T><T v="s" w={600}>{fmt(r.value)}</T></Row><View style={{ height: 8, marginTop: 5, borderRadius: 4, backgroundColor: C.bg }}><View style={{ height: 8, borderRadius: 4, width: `${(r.value / m) * 100}%`, minWidth: r.value ? 4 : 0, backgroundColor: r.tone === 'bad' ? C.bad : C.primary }} /></View>{r.sub && <T v="c" style={{ marginTop: 3 }}>{r.sub}</T>}</Tap>)}</Col>;
}
/** Every time chart can be switched to the table behind it. */
export function ChartCard({ title, action, series, kind = 'line', style }: { title: string; action?: ReactNode; series: SeriesProps; kind?: 'line' | 'column'; style?: object }) {
  const [table, setTable] = useState(false); const { t } = useI18n(); const has = series.values.some((v) => v > 0);
  return (
    <Card style={style}>
      <Row between style={{ marginBottom: 10 }}><T w={600} style={{ flex: 1 }}>{title}</T>{action}{has && <IconButton size={34} icon={table ? 'chart-column' : 'list'} color={C.sub} label={t(table ? 'chart.show_chart' : 'chart.show_table')} onPress={() => setTable(!table)} />}</Row>
      {!has ? <T v="s" color={C.sub} center style={{ paddingVertical: 60 }}>{t('chart.empty')}</T> : table ? <Col gap={0}>{series.labels.map((l, i) => <Row key={i} between style={{ paddingVertical: 6, borderBottomWidth: 1, borderColor: C.border }}><T v="s" color={C.sub}>{l}</T><T v="s" w={600}>{series.fmt(series.values[i])}</T></Row>)}</Col> : kind === 'line' ? <LineChart {...series} /> : <ColumnChart {...series} />}
    </Card>
  );
}
export function Timeline({ steps }: { steps: { key: string; title: string; sub?: string; state: 'done' | 'now' | 'next' | 'bad' }[] }) {
  return <View>{steps.map((s, i) => { const on = s.state === 'done' || s.state === 'now'; const last = i === steps.length - 1; return (
    <Row key={s.key + i} gap={14} center={false} style={{ alignItems: 'stretch' }}>
      <View style={{ alignItems: 'center', width: 26 }}><View style={{ width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: s.state === 'bad' ? C.bad : s.state === 'done' ? C.primary : s.state === 'now' ? C.soft : C.card, borderWidth: s.state === 'now' ? 2 : s.state === 'next' ? 1.5 : 0, borderColor: s.state === 'now' ? C.primary : '#CBD8E2' }}>{s.state === 'done' ? <Icon name="check" size={14} color={C.white} stroke={3} /> : s.state === 'bad' ? <Icon name="x" size={14} color={C.white} stroke={3} /> : s.state === 'now' ? <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: C.primary }} /> : null}</View>{!last && <View style={{ width: 2, flex: 1, minHeight: 16, backgroundColor: s.state === 'done' ? C.primary : C.border }} />}</View>
      <Grow style={{ paddingBottom: last ? 0 : 16, paddingTop: 2 }}><T v="s" w={s.state === 'now' || s.state === 'bad' ? 700 : 500} color={on ? C.text : s.state === 'bad' ? C.bad : C.sub}>{s.title}</T>{!!s.sub && <T v="c">{s.sub}</T>}</Grow>
    </Row>); })}</View>;
}
