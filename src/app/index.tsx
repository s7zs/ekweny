import { LinearGradient } from 'expo-linear-gradient';
import { router, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { Animated, Easing, View } from 'react-native';
import { getState } from '@/data/store';
import { homeFor } from '@/features/session';
import { useMe } from '@/features/shared';
import { GRAD, LogoMark, native, T, C } from '@/ui';

/** Splash: bubbles rise past the mark, then the right home opens for the role. */
export default function Splash() {
  const me = useMe();
  const [a] = useState(() => new Animated.Value(0)); const [b] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.spring(a, { toValue: 1, useNativeDriver: native, friction: 7 }).start();
    const l = Animated.loop(Animated.timing(b, { toValue: 1, duration: 1700, easing: Easing.linear, useNativeDriver: native })); l.start();
    const id = setTimeout(() => router.replace(homeFor(me, getState().db) as Href), 1500);
    return () => { l.stop(); clearTimeout(id); };
    // Runs once; the destination is read when the timer fires.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <LinearGradient colors={GRAD} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      {[18, 34, 50, 66, 82].map((x, i) => <Animated.View key={x} style={{ position: 'absolute', bottom: 40, left: `${x}%`, width: 14 + (i % 3) * 10, height: 14 + (i % 3) * 10, borderRadius: 30, borderWidth: 2, borderColor: 'rgba(255,255,255,0.55)', opacity: b.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 0.8, 0] }), transform: [{ translateY: b.interpolate({ inputRange: [0, 1], outputRange: [0, -260 - i * 40] }) }] }} />)}
      <Animated.View style={{ alignItems: 'center', gap: 14, opacity: a, transform: [{ scale: a.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1] }) }] }}>
        <View style={{ backgroundColor: 'rgba(255,255,255,0.16)', borderRadius: 40, padding: 18 }}><LogoMark size={92} plain /></View>
        <T v="h1" color={C.white} center>8aseel &amp; Makwa</T><T v="h3" color={C.white} center style={{ fontFamily: 'Cairo_600SemiBold' }}>غسيل و مكوة</T>
      </Animated.View>
    </LinearGradient>
  );
}
