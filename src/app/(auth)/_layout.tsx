import { Redirect, Stack, usePathname, type Href } from 'expo-router';
import { useStore } from 'zustand';
import { store } from '@/data/store';
import { homeFor } from '@/features/session';
import { useMe } from '@/features/shared';
export default function AuthLayout() {
  const me = useMe(); const session = useStore(store, (s) => s.session); const path = usePathname();
  // Verifying the code creates the session, then moves on to the success screen itself.
  if (session && me && path !== '/verified' && path !== '/otp') return <Redirect href={homeFor(me) as Href} />;
  return <Stack screenOptions={{ headerShown: false }} />;
}
