import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import type { GameTheme } from '../engine/types';

/**
 * Original layered backdrop: night-sky sparkles/stars, a soft moon/sun glow
 * and rolling hill silhouettes, tinted per theme. Pure Views, sits behind
 * every screen and never intercepts touches.
 */
const STARS = [
  { left: '6%', top: '7%', size: 3, o: 0.9 },
  { left: '16%', top: '15%', size: 2, o: 0.6 },
  { left: '28%', top: '5%', size: 2.5, o: 0.8 },
  { left: '42%', top: '11%', size: 2, o: 0.5 },
  { left: '58%', top: '6%', size: 3, o: 0.85 },
  { left: '71%', top: '14%', size: 2, o: 0.55 },
  { left: '84%', top: '8%', size: 2.5, o: 0.8 },
  { left: '93%', top: '18%', size: 2, o: 0.6 },
  { left: '10%', top: '27%', size: 2, o: 0.45 },
  { left: '89%', top: '31%', size: 2, o: 0.45 },
  { left: '35%', top: '20%', size: 1.8, o: 0.5 },
  { left: '66%', top: '24%', size: 1.8, o: 0.5 },
] as const;

const SPARKLES = [
  { left: '12%', top: '38%', size: 9 },
  { left: '86%', top: '44%', size: 11 },
  { left: '78%', top: '64%', size: 8 },
  { left: '7%', top: '66%', size: 8 },
] as const;

export function Scenery({ theme }: { theme: GameTheme }) {
  const twinkle = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(twinkle, { toValue: 1, duration: 2400, useNativeDriver: true }),
        Animated.timing(twinkle, { toValue: 0, duration: 2400, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [twinkle]);

  const starColor = theme.isDark ? '#FFFFFF' : theme.accent;
  const hillFar = theme.isDark ? 'rgba(255,255,255,0.045)' : 'rgba(60,40,110,0.06)';
  const hillNear = theme.isDark ? 'rgba(0,0,0,0.28)' : 'rgba(60,40,110,0.10)';

  return (
    <View pointerEvents="none" style={styles.root}>
      {/* Moon / sun glow */}
      <View
        style={[
          styles.orbGlow,
          { backgroundColor: theme.accentGlow, opacity: theme.isDark ? 0.32 : 0.22 },
        ]}
      />
      <View
        style={[
          styles.orb,
          {
            backgroundColor: theme.isDark ? '#F4EFE0' : '#FFD98A',
            opacity: theme.isDark ? 0.75 : 0.8,
          },
        ]}
      />
      {theme.isDark && <View style={[styles.orbShadow, { backgroundColor: theme.bgGradient[0] }]} />}

      {/* Stars */}
      {STARS.map((s, i) => (
        <Animated.View
          key={i}
          style={[
            styles.star,
            {
              left: s.left as never,
              top: s.top as never,
              width: s.size,
              height: s.size,
              borderRadius: s.size / 2,
              backgroundColor: starColor,
              opacity: twinkle.interpolate({
                inputRange: [0, 1],
                outputRange: [s.o * 0.45, s.o],
              }),
            },
          ]}
        />
      ))}

      {/* Plus-shaped sparkles */}
      {SPARKLES.map((s, i) => (
        <Animated.View
          key={`sp-${i}`}
          style={[
            styles.sparkleWrap,
            {
              left: s.left as never,
              top: s.top as never,
              width: s.size,
              height: s.size,
              opacity: twinkle.interpolate({
                inputRange: [0, 1],
                outputRange: [0.25, 0.75],
              }),
            },
          ]}
        >
          <View
            style={[
              styles.sparkleBarV,
              { backgroundColor: theme.warning, left: s.size / 2 - 1, height: s.size },
            ]}
          />
          <View
            style={[
              styles.sparkleBarH,
              { backgroundColor: theme.warning, top: s.size / 2 - 1, width: s.size },
            ]}
          />
        </Animated.View>
      ))}

      {/* Rolling hills silhouette */}
      <View style={[styles.hillFar, { backgroundColor: hillFar }]} />
      <View style={[styles.hillFarRight, { backgroundColor: hillFar }]} />
      <View style={[styles.hillNear, { backgroundColor: hillNear }]} />
      <View style={[styles.hillNearRight, { backgroundColor: hillNear }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    zIndex: 0,
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    overflow: 'hidden',
  },
  // Moon sits low on the left, well clear of the top HUD (coins/star bar).
  orbGlow: {
    position: 'absolute',
    top: 118,
    left: 2,
    width: 62,
    height: 62,
    borderRadius: 31,
  },
  orb: {
    position: 'absolute',
    top: 134,
    left: 18,
    width: 30,
    height: 30,
    borderRadius: 15,
  },
  orbShadow: {
    position: 'absolute',
    top: 130,
    left: 27,
    width: 27,
    height: 27,
    borderRadius: 14,
    opacity: 0.8,
  },
  star: { position: 'absolute' },
  sparkleWrap: { position: 'absolute' },
  sparkleBarV: { position: 'absolute', top: 0, width: 2, borderRadius: 1 },
  sparkleBarH: { position: 'absolute', left: 0, height: 2, borderRadius: 1 },
  hillFar: {
    position: 'absolute',
    bottom: -150,
    left: -110,
    width: 420,
    height: 260,
    borderRadius: 210,
  },
  hillFarRight: {
    position: 'absolute',
    bottom: -170,
    right: -130,
    width: 460,
    height: 280,
    borderRadius: 230,
  },
  hillNear: {
    position: 'absolute',
    bottom: -210,
    left: -70,
    width: 480,
    height: 300,
    borderRadius: 240,
  },
  hillNearRight: {
    position: 'absolute',
    bottom: -230,
    right: -90,
    width: 520,
    height: 320,
    borderRadius: 260,
  },
});
