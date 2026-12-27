import { Image, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, Line, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { C } from './theme';

const L = '#D6EDF9', M = '#8CCBEB', P = '#2196D2', D = '#1769AA', W = '#FFFFFF';
const s = { strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
/** Garment illustrations drawn on a 64 grid in the brand blues. */
const ART: Record<string, () => React.ReactNode> = {
  tshirt: () => <><Path d="M22 12 9 20l5 11 6-3v25h24V28l6 3 5-11-13-8c-2 4-6 6-10 6s-8-2-10-6Z" fill={M} /><Path d="M22 12c2 4 6 6 10 6s8-2 10-6l-4-1c-1 2-3 3-6 3s-5-1-6-3l-4 1Z" fill={D} /><Path d="M20 45h24" stroke={W} strokeWidth={2} opacity={0.5} /></>,
  shirt: () => <><Path d="M22 11 9 19l3 28 7-1V28l1 27h24l1-27v18l7 1 3-28-13-8-10 5-10-5Z" fill={L} /><Path d="m22 11 10 8 10-8-3-2H25l-3 2Z" fill={P} /><Path d="M32 19v36" stroke={M} strokeWidth={2} /><Circle cx={32} cy={27} r={1.6} fill={D} /><Circle cx={32} cy={36} r={1.6} fill={D} /><Circle cx={32} cy={45} r={1.6} fill={D} /><Rect x={36} y={27} width={6} height={7} rx={1} fill={M} /></>,
  trousers: () => <><Path d="M20 9h24l4 46H36l-4-30-4 30H16l4-46Z" fill={M} /><Path d="M20 9h24l.6 6H19.4L20 9Z" fill={D} /><Path d="M25 20l-2 33M39 20l2 33" stroke={W} strokeWidth={1.5} opacity={0.6} /></>,
  jeans: () => <><Path d="M20 9h24l4 46H36l-4-29-4 29H16l4-46Z" fill={D} /><Path d="M20 9h24l.5 5h-25l.5-5Z" fill={P} /><Path d="M20 20c5 0 7-2 8-6M44 20c-5 0-7-2-8-6M32 14v10" stroke={M} strokeWidth={1.5} fill="none" /><Path d="M17 50h11M36 50h11" stroke={M} strokeWidth={1.5} strokeDasharray="2 2" /></>,
  jacket: () => <><Path d="M23 10 10 19l2 32h9V29l1 26h20l1-26v22h9l2-32-13-9H23Z" fill={P} /><Path d="M23 10h18l-3 6H26l-3-6Z" fill={D} /><Path d="M32 16v39" stroke={W} strokeWidth={2} strokeDasharray="1 2.4" /><Path d="M25 38h4M35 38h4" stroke={L} strokeWidth={2.4} {...s} /></>,
  suit: () => <><Path d="M22 10 10 18l2 34h9V30l1 25h20l1-25v22h9l2-34-12-8-10 3-10-3Z" fill={D} /><Path d="m24 10 8 22 8-22-8 3-8-3Z" fill={W} /><Path d="m30 15 2-2 2 2-1 3 2 9-3 4-3-4 2-9-1-3Z" fill={P} /><Path d="m24 10 8 22-8-8 2-3-4-2 2-9ZM40 10l-8 22 8-8-2-3 4-2-2-9Z" fill="#0F4F82" /><Circle cx={32} cy={41} r={1.6} fill={L} /></>,
  dress: () => <><Path d="M25 9c0 5 2 7 7 9 5-2 7-4 7-9l3 1-1 16 9 28c-12 4-24 4-36 0l9-28-1-16 3-1Z" fill={M} /><Path d="M23 26c6 2 12 2 18 0l1 4c-6 2-14 2-20 0l1-4Z" fill={D} /><Path d="M27 32l-5 22M32 33v23M37 32l5 22" stroke={W} strokeWidth={1.4} opacity={0.6} /></>,
  abaya: () => <><Path d="M26 8h12l10 12 4 22-6 2-3-9 3 20H18l3-20-3 9-6-2 4-22L26 8Z" fill={D} /><Path d="M26 8c1 5 3 7 6 7s5-2 6-7H26Z" fill={L} /><Path d="M32 15v40" stroke={M} strokeWidth={2} /><Path d="M19 51h26M13 40l5 2M51 40l-5 2" stroke={M} strokeWidth={2} {...s} /></>,
  coat: () => <><Path d="M23 9 11 18l1 31h8V29l-2 28h28l-2-28v20h8l1-31-12-9-9 5-9-5Z" fill={P} /><Path d="m23 9 9 16 9-16-9 5-9-5Z" fill={D} /><Path d="M19 38h26" stroke={D} strokeWidth={3} /><Circle cx={28} cy={31} r={1.5} fill={W} /><Circle cx={36} cy={31} r={1.5} fill={W} /><Circle cx={28} cy={45} r={1.5} fill={W} /><Circle cx={36} cy={45} r={1.5} fill={W} /></>,
  blanket: () => <><Rect x={9} y={38} width={46} height={12} rx={5} fill={D} /><Rect x={11} y={27} width={42} height={12} rx={5} fill={M} /><Rect x={13} y={16} width={38} height={12} rx={5} fill={P} /><Path d="M18 22h28M16 33h32M14 44h36" stroke={W} strokeWidth={1.6} strokeDasharray="4 3" opacity={0.7} /></>,
  duvet: () => <><Rect x={9} y={14} width={46} height={37} rx={8} fill={L} /><Path d="M9 27h46M9 39h46M24 14v37M40 14v37" stroke={M} strokeWidth={2} /><Path d="M9 22c0-5 3-8 8-8h30c5 0 8 3 8 8H9Z" fill={P} /></>,
  pillow: () => <><Path d="M10 19c14 4 30 4 44 0-3 9-3 18 0 27-14-4-30-4-44 0 3-9 3-18 0-27Z" fill={L} stroke={M} strokeWidth={2} /><Path d="M19 27c8 2 18 2 26 0" stroke={P} strokeWidth={2} fill="none" {...s} /></>,
  carpet: () => <><Path d="M20 14h34v36H20z" fill={M} /><Path d="M25 19h24v26H25z" fill="none" stroke={W} strokeWidth={2} /><Path d="m37 23 7 9-7 9-7-9 7-9Z" fill={D} /><Circle cx={16} cy={20} r={6} fill={P} /><Rect x={10} y={20} width={12} height={30} rx={6} fill={P} /><Circle cx={16} cy={20} r={2.5} fill={L} /><Path d="M54 16h3M54 22h3M54 28h3M54 34h3M54 40h3M54 46h3" stroke={D} strokeWidth={1.6} /></>,
  rug: () => <><Rect x={12} y={15} width={40} height={34} rx={2} fill={P} /><Path d="M12 22h40M12 42h40" stroke={L} strokeWidth={2} /><Path d="m18 32 5-6 5 6-5 6-5-6Zm18 0 5-6 5 6-5 6-5-6Z" fill={L} /><Path d="m27 32 5-6 5 6-5 6-5-6Z" fill={D} /><Path d="M15 15v-4M21 15v-4M27 15v-4M33 15v-4M39 15v-4M45 15v-4M49 15v-4M15 53v-4M21 53v-4M27 53v-4M33 53v-4M39 53v-4M45 53v-4M49 53v-4" stroke={D} strokeWidth={1.6} /></>,
  mat: () => <><Path d="M8 42c0-14 10-22 24-22s24 8 24 22c0 3-2 4-4 4H12c-2 0-4-1-4-4Z" fill={M} /><Path d="M15 40c0-9 7-14 17-14s17 5 17 14" stroke={W} strokeWidth={2.4} fill="none" /><Path d="M23 40c0-4 4-7 9-7s9 3 9 7" stroke={D} strokeWidth={2.4} fill="none" /></>,
  curtain: () => <><Rect x={7} y={10} width={50} height={4} rx={2} fill={D} /><Path d="M11 14h19c0 14-3 25-15 30v11h-4V14Z" fill={P} /><Path d="M53 14H34c0 14 3 25 15 30v11h4V14Z" fill={M} /><Path d="M17 14c0 12-1 20-4 26M24 14c0 10-2 18-7 25M47 14c0 12 1 20 4 26M40 14c0 10 2 18 7 25" stroke={W} strokeWidth={1.4} fill="none" opacity={0.6} /></>,
  shoes: () => <><Path d="M8 28c5 2 9 0 12-5l6 6c5 5 12 7 22 8 5 1 8 4 8 9H8V28Z" fill={M} /><Path d="M8 43h48v5c0 2-1 3-3 3H11c-2 0-3-1-3-3v-5Z" fill={D} /><Path d="m24 33 4-4M29 37l3-4M34 39l3-4" stroke={W} strokeWidth={2.2} {...s} /><Path d="M8 28c5 2 9 0 12-5l3 3c-3 6-8 9-15 8v-6Z" fill={P} /></>,
  bag: () => <><Path d="M22 26v-5a10 10 0 0 1 20 0v5" stroke={D} strokeWidth={3.4} fill="none" /><Path d="M13 25h38l4 28H9l4-28Z" fill={P} /><Path d="M13 25h38l1.4 10H11.6L13 25Z" fill={M} /><Rect x={28} y={31} width={8} height={7} rx={2} fill={W} /></>,
  basket: () => <><Path d="M16 27c1-9 8-13 14-9 4-6 16-4 18 9H16Z" fill={M} /><Path d="M24 27c2-7 9-8 13-1" stroke={W} strokeWidth={2} fill="none" /><Path d="M10 27h44l-5 27H15l-5-27Z" fill={L} /><Path d="M10 27h44l-1 6H11l-1-6Z" fill={P} /><Path d="M21 39v10M28 39v10M36 39v10M43 39v10" stroke={M} strokeWidth={2.6} {...s} /></>,
  washer: () => <><Rect x={11} y={7} width={42} height={50} rx={6} fill={L} /><Path d="M11 13a6 6 0 0 1 6-6h30a6 6 0 0 1 6 6v5H11v-5Z" fill={P} /><Circle cx={18} cy={12.5} r={1.8} fill={W} /><Circle cx={24} cy={12.5} r={1.8} fill={W} /><Rect x={38} y={11} width={10} height={3} rx={1.5} fill={W} /><Circle cx={32} cy={37} r={14} fill={W} /><Circle cx={32} cy={37} r={11} fill={M} /><Path d="M21 38c4-4 7 3 11 0s7-3 11 0a11 11 0 0 1-22 0Z" fill={D} /></>,
};
export const ART_KEYS = Object.keys(ART).filter((k) => k !== 'washer');
export const Garment = ({ art, size = 64 }: { art: string; size?: number }) => <Svg width={size} height={size} viewBox="0 0 64 64">{(ART[art] ?? ART.basket)()}</Svg>;
/** Uploaded photo when there is one, otherwise the illustration. */
export function ItemArt({ art, image, size = 64, r = 14 }: { art: string; image?: string; size?: number; r?: number }) {
  return <View style={{ width: size, height: size, borderRadius: r, backgroundColor: C.softer, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>{image ? <Image source={{ uri: image }} style={{ width: size, height: size }} /> : <Garment art={art} size={size * 0.74} />}</View>;
}
/** A clothes hanger whose bar becomes a wave of water. */
export function LogoMark({ size = 56, plain, color }: { size?: number; plain?: boolean; color?: string }) {
  const c = color ?? W;
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" accessibilityLabel="8aseel & Makwa">
      <Defs><LinearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor={C.from} /><Stop offset="1" stopColor={C.to} /></LinearGradient></Defs>
      {!plain && <Rect width={64} height={64} rx={18} fill="url(#lg)" />}
      <Path d="M27 17a5.2 5.2 0 1 1 7.6 4.6c-1.8 1-2.6 2-2.6 4.1" stroke={c} strokeWidth={3.6} fill="none" {...s} />
      <Path d="M32 26 12.6 38.4c-2.6 1.7-1.6 5.1 1.4 5.1 4.5 0 4.5 3.6 9 3.6s4.5-3.6 9-3.6 4.5 3.6 9 3.6 4.5-3.6 9-3.6c3 0 4-3.4 1.4-5.1L32 26Z" stroke={c} strokeWidth={3.6} fill="none" {...s} />
    </Svg>
  );
}
const COVER = [['washer', 'washer', 'basket', 'washer'], ['shirt', 'tshirt', 'jeans', 'shirt'], ['carpet', 'curtain', 'rug', 'pillow'], ['suit', 'dress', 'coat', 'abaya'], ['shirt', 'trousers', 'shirt', 'dress']];
/** Shop cover. Clothes hang from a rail, machines stand on the floor. */
export function Cover({ art, image, h = 150 }: { art: number; image?: string; h?: number }) {
  if (image) return <Image source={{ uri: image }} style={{ width: '100%', height: h }} resizeMode="cover" />;
  const set = COVER[art % COVER.length]; const hang = art % COVER.length !== 0 && art % COVER.length !== 2;
  return (
    <View style={{ height: h, backgroundColor: '#DDF0FA', overflow: 'hidden' }}>
      <Svg width="100%" height={h} viewBox="0 0 400 150" preserveAspectRatio="xMidYMid slice">
        <Rect width={400} height={150} fill="#DDF0FA" /><Circle cx={330} cy={20} r={90} fill="#CDE8F7" /><Circle cx={50} cy={150} r={80} fill="#CDE8F7" />
        {hang ? <Line x1={0} y1={24} x2={400} y2={24} stroke={D} strokeWidth={4} /> : <Rect y={128} width={400} height={22} fill="#BFE0F2" />}
        {set.map((a, i) => <G key={i} transform={`translate(${28 + i * 90} ${hang ? 30 : 34}) scale(1.5)`}>{hang && <Path d="M32 -4c0-3 4-3 4 0s-4 3-4 8l-10 6M32 4l10 6" stroke={D} strokeWidth={1.8} fill="none" />}{ART[a]()}</G>)}
      </Svg>
    </View>
  );
}
/** Welcome and empty-state scene. */
export function Scene({ size = 220, art = 'washer' }: { size?: number; art?: string }) {
  return (
    <Svg width={size} height={size * 0.8} viewBox="0 0 220 176">
      <Ellipse cx={110} cy={92} rx={98} ry={80} fill={C.soft} /><Ellipse cx={110} cy={158} rx={74} ry={9} fill="#CFE6F3" />
      <G transform="translate(58 42) scale(1.7)">{(ART[art] ?? ART.washer)()}</G>
      <Circle cx={40} cy={44} r={8} fill={W} stroke={M} strokeWidth={2} /><Circle cx={182} cy={36} r={11} fill={W} stroke={M} strokeWidth={2} /><Circle cx={194} cy={66} r={5} fill={W} stroke={M} strokeWidth={2} /><Circle cx={26} cy={74} r={4} fill={W} stroke={M} strokeWidth={2} />
    </Svg>
  );
}
