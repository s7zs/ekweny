import type { Key } from '@/i18n';
import type { IconName } from '@/ui';
export const TABS: { path: string; name: string; icon: IconName; label: Key }[] = [
  { path: '/home', name: 'home', icon: 'house', label: 'nav.home' }, { path: '/shops', name: 'shops', icon: 'store', label: 'nav.shops' }, { path: '/orders', name: 'orders', icon: 'receipt', label: 'nav.orders' },
  { path: '/favorites', name: 'favorites', icon: 'heart', label: 'nav.favorites' }, { path: '/profile', name: 'profile', icon: 'user', label: 'nav.profile' },
];
