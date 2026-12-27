import { Platform, useWindowDimensions } from 'react-native';
export const C = {
  primary: '#2196D2', from: '#48B8E8', to: '#1769AA', text: '#173B57', sub: '#718096', bg: '#F5F9FC', card: '#FFFFFF', border: '#E5EDF3',
  soft: '#E8F5FC', softer: '#F1F8FD', mid: '#9AD4F0', faint: '#A9B8C6', ok: '#23875A', okSoft: '#E6F5EE', bad: '#CC3D3D', badSoft: '#FCECEC', overlay: 'rgba(15,42,64,0.45)', white: '#FFFFFF',
} as const;
export const GRAD = [C.from, C.to] as const;
export const R = { card: 16, btn: 14, input: 12, pill: 999 } as const;
export const shadow = Platform.select({
  web: { boxShadow: '0 1px 2px rgba(23,59,87,0.04), 0 6px 18px rgba(23,59,87,0.05)' } as object,
  default: { shadowColor: '#173B57', shadowOpacity: 0.07, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
})!;
export const lift = Platform.select({
  web: { boxShadow: '0 12px 40px rgba(23,59,87,0.18)' } as object,
  default: { shadowColor: '#173B57', shadowOpacity: 0.2, shadowRadius: 24, shadowOffset: { width: 0, height: 10 }, elevation: 12 },
})!;
export function useBp() {
  const { width, height } = useWindowDimensions();
  return { width, height, mobile: width < 768, tablet: width >= 768 && width < 1100, desktop: width >= 1100 };
}
