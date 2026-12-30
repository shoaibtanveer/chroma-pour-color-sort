import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import type { GameTheme } from '../engine/types';

/**
 * "Pip" — Chroma Pour's original droplet mascot, drawn entirely with Views:
 * a glossy teardrop body, big eyes, smile and rosy cheeks. Gently bobs;
 * bounces happily on win.
 */
export function Mascot({
  theme,
  size = 72,
  happy = false,
}: {
  theme: GameTheme;
  size?: number;
  happy?: boolean;
}) {
  const bob = useRef(new Animated.Value(0)).current;
  const bounce = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(bob, { toValue: 1, duration: 1500, useNativeDriver: true }),
        Animated.timing(bob, { toValue: 0, duration: 1500, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [bob]);

  useEffect(() => {
    if (!happy) return;
    bounce.setValue(0);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.spring(bounce, { toValue: 1, friction: 3, tension: 260, useNativeDriver: true }),
        Animated.spring(bounce, { toValue: 0, friction: 4, tension: 200, useNativeDriver: true }),
      ]),
      { iterations: 4 }
    );
    loop.start();
    return () => loop.stop();
  }, [happy, bounce]);

  const w = size;
  const h = size * 1.12;
  const eye = Math.max(7, size * 0.17);

  return (
    <Animated.View
      pointerEvents="none"
      style={{
        width: w,
        height: h + 10,
        alignItems: 'center',
        justifyContent: 'flex-end',
        transform: [
          {
            translateY: Animated.add(
              bob.interpolate({ inputRange: [0, 1], outputRange: [0, -5] }),
              bounce.interpolate({ inputRange: [0, 1], outputRange: [0, -13] })
            ),
          },
          {
            scale: bounce.interpolate({ inputRange: [0, 1], outputRange: [1, 1.07] }),
          },
        ],
      }}
      accessibilityLabel="Pip the droplet mascot"
    >
      {/* Droplet tip */}
      <View
        style={{
          position: 'absolute',
          top: 0,
          width: w * 0.34,
          height: w * 0.34,
          borderTopLeftRadius: w * 0.2,
          borderTopRightRadius: w * 0.2,
          borderBottomRightRadius: w * 0.2,
          backgroundColor: theme.accent,
          transform: [{ rotate: '45deg' }],
          zIndex: 1,
        }}
      />
      <LinearGradient
        colors={[theme.accent, theme.success]}
        start={{ x: 0.15, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={{
          width: w,
          height: h * 0.86,
          borderRadius: w / 2,
          borderTopLeftRadius: w * 0.42,
          borderTopRightRadius: w * 0.42,
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 2,
          shadowColor: theme.accentGlow,
          shadowOffset: { width: 0, height: 6 },
          shadowOpacity: 0.55,
          shadowRadius: 10,
          elevation: 6,
        }}
      >
        {/* Gloss */}
        <View
          style={{
            position: 'absolute',
            left: w * 0.14,
            top: h * 0.1,
            width: w * 0.13,
            height: h * 0.3,
            borderRadius: w * 0.07,
            backgroundColor: 'rgba(255,255,255,0.5)',
            transform: [{ rotate: '14deg' }],
          }}
        />
        {/* Eyes */}
        <View style={styles.eyesRow}>
          {[0, 1].map((i) => (
            <View
              key={i}
              style={{
                width: eye,
                height: eye * 1.25,
                borderRadius: eye / 2,
                backgroundColor: '#FFFFFF',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <View
                style={{
                  width: eye * 0.52,
                  height: eye * 0.62,
                  borderRadius: eye * 0.3,
                  backgroundColor: '#1B2038',
                }}
              >
                <View
                  style={{
                    position: 'absolute',
                    top: 1,
                    left: 1,
                    width: eye * 0.18,
                    height: eye * 0.18,
                    borderRadius: eye * 0.09,
                    backgroundColor: '#FFFFFF',
                  }}
                />
              </View>
            </View>
          ))}
        </View>
        {/* Smile */}
        <View
          style={{
            width: w * 0.3,
            height: w * 0.16,
            borderBottomLeftRadius: w * 0.16,
            borderBottomRightRadius: w * 0.16,
            borderBottomWidth: Math.max(2.5, size * 0.045),
            borderLeftWidth: Math.max(2, size * 0.035),
            borderRightWidth: Math.max(2, size * 0.035),
            borderColor: '#1B2038',
            marginTop: size * 0.03,
          }}
        />
        {/* Cheeks */}
        <View style={[styles.cheek, { left: w * 0.1, width: w * 0.17, height: w * 0.1 }]} />
        <View style={[styles.cheek, { right: w * 0.1, width: w * 0.17, height: w * 0.1 }]} />
      </LinearGradient>
      {/* Ground shadow */}
      <View
        style={{
          width: w * 0.62,
          height: 6,
          borderRadius: 3,
          marginTop: 4,
          backgroundColor: theme.isDark ? 'rgba(0,0,0,0.4)' : 'rgba(40,30,70,0.16)',
        }}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  eyesRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
  },
  cheek: {
    position: 'absolute',
    bottom: '30%',
    borderRadius: 99,
    backgroundColor: 'rgba(255,120,150,0.55)',
  },
});
