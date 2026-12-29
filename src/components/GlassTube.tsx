import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LIQUID_COLORS } from '../constants/colors';
import { isTubeComplete, TUBE_CAPACITY } from '../engine/puzzleEngine';
import type { GameTheme, Tube } from '../engine/types';

interface GlassTubeProps {
  tube: Tube;
  width: number;
  height: number;
  theme: GameTheme;
  isSelected: boolean;
  isHintSource?: boolean;
  isHintTarget?: boolean;
  shakeTrigger?: number;
  colorblindMode?: boolean;
  disabled?: boolean;
  onPress: () => void;
}

export function GlassTube({
  tube,
  width,
  height,
  theme,
  isSelected,
  isHintSource = false,
  isHintTarget = false,
  shakeTrigger = 0,
  colorblindMode = false,
  disabled = false,
  onPress,
}: GlassTubeProps) {
  const liftAnim = useRef(new Animated.Value(0)).current;
  const shakeAnim = useRef(new Animated.Value(0)).current;
  const popAnim = useRef(new Animated.Value(1)).current;
  const hintPulse = useRef(new Animated.Value(0)).current;
  const complete = isTubeComplete(tube);
  const prevComplete = useRef(complete);

  useEffect(() => {
    Animated.spring(liftAnim, {
      toValue: isSelected ? -18 : 0,
      friction: 6,
      tension: 120,
      useNativeDriver: true,
    }).start();
  }, [isSelected, liftAnim]);

  useEffect(() => {
    if (shakeTrigger === 0) return;
    shakeAnim.setValue(0);
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: -7, duration: 45, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 7, duration: 55, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -5, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 4, duration: 45, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 40, useNativeDriver: true }),
    ]).start();
  }, [shakeTrigger, shakeAnim]);

  useEffect(() => {
    if (complete && !prevComplete.current) {
      Animated.sequence([
        Animated.spring(popAnim, { toValue: 1.09, friction: 4, tension: 180, useNativeDriver: true }),
        Animated.spring(popAnim, { toValue: 1, friction: 5, tension: 140, useNativeDriver: true }),
      ]).start();
    }
    prevComplete.current = complete;
  }, [complete, popAnim]);

  useEffect(() => {
    if (!isHintSource && !isHintTarget) {
      hintPulse.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(hintPulse, { toValue: 1, duration: 550, useNativeDriver: true }),
        Animated.timing(hintPulse, { toValue: 0, duration: 550, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [isHintSource, isHintTarget, hintPulse]);

  const innerPadding = 4;
  const liquidAreaHeight = height - 20;
  const segmentHeight = liquidAreaHeight / TUBE_CAPACITY;
  const bottomRadius = Math.round(width / 2);

  const borderColor = complete
    ? theme.success
    : isSelected
    ? theme.tubeBorderSelected
    : isHintSource
    ? '#FFD166'
    : isHintTarget
    ? '#24D18F'
    : theme.tubeBorder;

  const topColorSpec = tube.length > 0 ? LIQUID_COLORS[tube[tube.length - 1]] : null;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={6}
      style={({ pressed }) => [
        styles.wrapper,
        { opacity: pressed && !disabled ? 0.92 : 1 },
      ]}
      accessibilityRole="button"
      accessibilityLabel={
        tube.length === 0
          ? 'Empty glass tube'
          : `Glass tube with ${tube.length} ${tube.length === 1 ? 'layer' : 'layers'}, top color ${LIQUID_COLORS[tube[tube.length - 1]].label}`
      }
    >
      <Animated.View
        style={[
          styles.animatedWrap,
          {
            transform: [
              { translateY: liftAnim },
              { translateX: shakeAnim },
              { scale: popAnim },
            ],
          },
        ]}
      >
        {/* Hint badge above tube */}
        {(isHintSource || isHintTarget) && (
          <Animated.View
            style={[
              styles.hintPill,
              {
                backgroundColor: isHintSource ? '#FFD166' : '#24D18F',
                opacity: hintPulse.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }),
                transform: [
                  {
                    translateY: hintPulse.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, -5],
                    }),
                  },
                ],
              },
            ]}
          >
            <Text style={styles.hintPillText}>{isHintSource ? 'FROM' : 'HERE'}</Text>
          </Animated.View>
        )}

        {/* Completion star cap */}
        {complete && topColorSpec && (
          <View style={[styles.completeCap, { backgroundColor: theme.success }]}>
            <Text style={styles.completeCapText}>✓</Text>
          </View>
        )}

        {/* Outer glow for selected or complete */}
        <View
          style={[
            styles.tubeLip,
            {
              width: width + 8,
              borderColor,
              backgroundColor: theme.tubeGlass,
            },
          ]}
        />

        <View
          style={[
            styles.tubeBody,
            {
              width,
              height,
              borderColor,
              backgroundColor: theme.tubeGlass,
              borderBottomLeftRadius: bottomRadius,
              borderBottomRightRadius: bottomRadius,
              borderWidth: isSelected || complete || isHintSource || isHintTarget ? 2.5 : 1.75,
              shadowColor: complete
                ? theme.success
                : isSelected && topColorSpec
                ? topColorSpec.main
                : '#000',
              shadowOpacity: isSelected || complete ? 0.5 : 0.25,
              shadowRadius: isSelected || complete ? 12 : 6,
            },
          ]}
        >
          {/* Liquid stack (bottom to top) */}
          <View
            style={[
              styles.liquidContainer,
              {
                paddingHorizontal: innerPadding - 2,
                paddingBottom: 2,
              },
            ]}
          >
            {tube.map((colorId, idx) => {
              const spec = LIQUID_COLORS[colorId];
              const isBottom = idx === 0;
              const isTop = idx === tube.length - 1;
              const sameAbove = !isTop && tube[idx + 1] === colorId;
              const sameBelow = !isBottom && tube[idx - 1] === colorId;

              return (
                <LinearGradient
                  key={`${idx}-${colorId}`}
                  colors={[spec.top, spec.main, spec.bottom]}
                  start={{ x: 0.2, y: 0 }}
                  end={{ x: 0.85, y: 1 }}
                  style={[
                    styles.liquidSegment,
                    {
                      height: segmentHeight + (sameBelow ? 1 : 0),
                      marginTop: sameAbove ? -1 : 0,
                      borderBottomLeftRadius: isBottom ? bottomRadius - 4 : 0,
                      borderBottomRightRadius: isBottom ? bottomRadius - 4 : 0,
                      borderTopLeftRadius: isTop ? 5 : 0,
                      borderTopRightRadius: isTop ? 5 : 0,
                    },
                  ]}
                >
                  {/* Surface meniscus highlight on top exposed layer */}
                  {isTop && (
                    <View
                      style={[
                        styles.meniscus,
                        { backgroundColor: 'rgba(255,255,255,0.42)' },
                      ]}
                    />
                  )}
                  {colorblindMode && (
                    <Text
                      style={[
                        styles.symbolText,
                        {
                          color: spec.symbolColor,
                          fontSize: Math.max(11, Math.round(width * 0.28)),
                        },
                      ]}
                    >
                      {spec.symbol}
                    </Text>
                  )}
                </LinearGradient>
              );
            })}
          </View>

          {/* Glass specular vertical highlight */}
          <View
            pointerEvents="none"
            style={[
              styles.glassHighlight,
              {
                backgroundColor: theme.tubeHighlight,
                height: height - 28,
                borderBottomLeftRadius: bottomRadius,
              },
            ]}
          />
          <View
            pointerEvents="none"
            style={[
              styles.glassHighlightThin,
              {
                backgroundColor: theme.tubeHighlight,
                height: height - 38,
              },
            ]}
          />
        </View>

        {/* Ground shadow */}
        <View
          style={[
            styles.floorShadow,
            {
              width: width * 0.72,
              backgroundColor: theme.isDark ? 'rgba(0,0,0,0.4)' : 'rgba(40,30,70,0.14)',
              opacity: isSelected ? 0.25 : 0.7,
            },
          ]}
        />
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingTop: 22,
  },
  animatedWrap: {
    alignItems: 'center',
  },
  hintPill: {
    position: 'absolute',
    top: -22,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 99,
    zIndex: 10,
  },
  hintPillText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.6,
    color: '#11162B',
  },
  completeCap: {
    position: 'absolute',
    top: -12,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  completeCapText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '900',
    lineHeight: 14,
  },
  tubeLip: {
    height: 9,
    borderRadius: 6,
    borderWidth: 1.75,
    marginBottom: -2,
    zIndex: 2,
  },
  tubeBody: {
    overflow: 'hidden',
    borderTopWidth: 0,
    justifyContent: 'flex-end',
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  liquidContainer: {
    flex: 1,
    justifyContent: 'flex-start',
    flexDirection: 'column-reverse',
  },
  liquidSegment: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  meniscus: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 4,
    borderRadius: 4,
  },
  symbolText: {
    fontWeight: '800',
    textShadowColor: 'rgba(0,0,0,0.22)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  glassHighlight: {
    position: 'absolute',
    left: 6,
    top: 8,
    width: 5,
    borderRadius: 4,
    opacity: 0.55,
  },
  glassHighlightThin: {
    position: 'absolute',
    right: 7,
    top: 14,
    width: 2,
    borderRadius: 2,
    opacity: 0.35,
  },
  floorShadow: {
    height: 6,
    borderRadius: 99,
    marginTop: 7,
  },
});
