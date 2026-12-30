import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LIQUID_COLORS } from '../constants/colors';
import { hiddenVisibleIndices } from '../engine/hiddenVisibility';
import { isTubeComplete, TUBE_CAPACITY } from '../engine/puzzleEngine';
import type { GameTheme, Tube, VesselShape } from '../engine/types';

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
  /** Hidden-colours special level: top run plus one or two seeded random
   *  peek layers show; the rest below the top run show as "?". */
  hiddenMode?: boolean;
  /** Deterministic seed (level+mode+bottle) for the peek layers. */
  hiddenPeekSeed?: string;
  /** Render layers as glossy balls instead of liquid (Balls mode). */
  renderStyle?: 'liquid' | 'balls';
  /** Vessel shape skin. */
  vessel?: VesselShape;
  /** This is the vine bottle on a vine level. */
  vine?: boolean;
  /** Vine bottle still locked (leaves shown, cannot be used). */
  vineLocked?: boolean;
  /** Hide the vessel (pour overlay clone is showing it instead). */
  ghost?: boolean;
  /** Pour-overlay clone: no selection lift/tilt/shadow of its own. */
  staticPose?: boolean;
  /** Selected-style border/glow without the selection animation. */
  highlight?: boolean;
  /** Pour-clone tilt (0..1) + direction: liquid counter-rotates inside the
   *  bottle clip so its surface stays roughly horizontal and pools
   *  toward the mouth instead of rotating like solid blocks. */
  liquidTilt?: { progress: Animated.Value; dir: number };
  /** Gradually drain the top `count` layers as progress goes 0 -> 1. */
  drain?: { count: number; progress: Animated.Value };
  /** Gradually fill `count` layers of `color` as progress goes 0 -> 1. */
  incoming?: { color: import('../engine/types').ColorId; count: number; progress: Animated.Value };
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
  hiddenMode = false,
  hiddenPeekSeed = 'hidden:0:classic:0',
  renderStyle = 'liquid',
  vessel = 'classic',
  vine = false,
  vineLocked = false,
  ghost = false,
  staticPose = false,
  highlight = false,
  liquidTilt,
  drain,
  incoming,
  disabled = false,
  onPress,
}: GlassTubeProps) {
  const liftAnim = useRef(new Animated.Value(0)).current;
  const shakeAnim = useRef(new Animated.Value(0)).current;
  const popAnim = useRef(new Animated.Value(1)).current;
  const hintPulse = useRef(new Animated.Value(0)).current;
  const tiltAnim = useRef(new Animated.Value(0)).current;
  const settleAnim = useRef(new Animated.Value(1)).current;
  const sparkleAnim = useRef(new Animated.Value(0)).current;
  const vineAnim = useRef(new Animated.Value(vineLocked ? 1 : 0)).current;
  useEffect(() => {
    Animated.timing(vineAnim, {
      toValue: vineLocked ? 1 : 0,
      duration: 650,
      useNativeDriver: true,
    }).start();
  }, [vineLocked, vineAnim]);
  const complete = isTubeComplete(tube);
  const prevComplete = useRef(complete);
  const prevLength = useRef(tube.length);

  useEffect(() => {
    if (staticPose) return;
    const anim = Animated.parallel([
      Animated.timing(liftAnim, {
        toValue: isSelected ? -14 : 0,
        duration: isSelected ? 190 : 170,
        easing: isSelected ? Easing.out(Easing.cubic) : Easing.inOut(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(tiltAnim, {
        toValue: isSelected ? 1 : 0,
        duration: 190,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]);
    anim.start();
    return () => anim.stop();
  }, [isSelected, staticPose, liftAnim, tiltAnim]);

  // Satisfying settle bounce when liquid lands in this tube (pour target),
  // and a gentle dip when liquid leaves it (pour source).
  useEffect(() => {
    if (tube.length > prevLength.current && !staticPose) {
      settleAnim.setValue(0.985);
      Animated.spring(settleAnim, {
        toValue: 1,
        friction: 7,
        tension: 160,
        useNativeDriver: true,
      }).start();
    }
    prevLength.current = tube.length;
  }, [tube.length, settleAnim]);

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
        Animated.spring(popAnim, { toValue: 1.08, friction: 5, tension: 170, useNativeDriver: true }),
        Animated.spring(popAnim, { toValue: 1, friction: 4.5, tension: 150, useNativeDriver: true }),
      ]).start();
      sparkleAnim.setValue(0);
      Animated.timing(sparkleAnim, {
        toValue: 1,
        duration: 750,
        useNativeDriver: true,
      }).start();
    }
    prevComplete.current = complete;
  }, [complete, popAnim, sparkleAnim]);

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
  // Vessel shape geometry (original skins): neck width/height, shoulder and
  // base rounding differ per shape; goblet adds a stem under the bowl.
  const geo =
    vessel === 'soda'
      ? { neckW: width * 0.44, neckH: 20, topR: width * 0.3, bottomR: width * 0.42, stemH: 0 }
      : vessel === 'jar'
        ? { neckW: width * 0.94, neckH: 10, topR: width * 0.16, bottomR: width * 0.28, stemH: 0 }
        : vessel === 'goblet'
          ? { neckW: width * 0.8, neckH: 8, topR: width * 0.12, bottomR: width * 0.5, stemH: 16 }
          : { neckW: width * 0.58, neckH: 13, topR: width * 0.36, bottomR: width * 0.5, stemH: 0 };
  const bodyHeight = height - geo.stemH;
  const liquidAreaHeight = bodyHeight - 16;
  const segmentHeight = liquidAreaHeight / TUBE_CAPACITY;
  const bottomRadius = Math.round(geo.bottomR);

  const borderColor = complete
    ? theme.success
    : isSelected || highlight
    ? theme.tubeBorderSelected
    : isHintSource
    ? '#FFD166'
    : isHintTarget
    ? '#24D18F'
    : theme.tubeBorder;

  const topColorSpec = tube.length > 0 ? LIQUID_COLORS[tube[tube.length - 1]] : null;
  // Hidden Colours: top run is visible, plus one or two seeded random
  // peek layers below it; everything else below the top run is "?".
  // Derived purely from board + seed, so undo/restart restore it exactly.
  const hiddenVisible = hiddenMode
    ? hiddenVisibleIndices(tube, hiddenPeekSeed)
    : null;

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
              { scale: Animated.multiply(popAnim, settleAnim) },
              {
                scale: tiltAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [1, 1.025],
                }),
              },
            ],
          },
        ]}
      >
        {/* Hint badge above tube */}
        {!ghost && (isHintSource || isHintTarget) && (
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
        {!ghost && complete && topColorSpec && (
          <View style={[styles.completeCap, { backgroundColor: theme.success }]}>
            <Text style={styles.completeCapText}>✓</Text>
          </View>
        )}

        {/* Sparkle burst when the tube completes */}
        {!ghost && complete &&
          SPARKLES.map((sp, i) => (
            <Animated.View
              key={i}
              pointerEvents="none"
              style={[
                styles.sparkle,
                {
                  backgroundColor: sp.color,
                  opacity: sparkleAnim.interpolate({
                    inputRange: [0, 0.15, 0.7, 1],
                    outputRange: [0, 1, 0.9, 0],
                  }),
                  transform: [
                    {
                      translateX: sparkleAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0, sp.dx],
                      }),
                    },
                    {
                      translateY: sparkleAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [-6, sp.dy],
                      }),
                    },
                    {
                      scale: sparkleAnim.interpolate({
                        inputRange: [0, 0.4, 1],
                        outputRange: [0.4, 1.15, 0.5],
                      }),
                    },
                  ],
                },
              ]}
            />
          ))}

        {/* Ghost placeholder: while the pour clone shows this bottle, the
            original is NOT rendered at all (display:none) — only a faint
            dashed outline marks its home slot, so no duplicate bottle. */}
        {ghost && (
          <View
            pointerEvents="none"
            style={{
              width,
              height: height + geo.neckH + 4,
              borderWidth: 1.5,
              borderStyle: 'dashed',
              borderColor: theme.tubeBorder,
              borderTopLeftRadius: geo.topR,
              borderTopRightRadius: geo.topR,
              borderBottomLeftRadius: bottomRadius,
              borderBottomRightRadius: bottomRadius,
              opacity: 0.3,
            }}
          />
        )}
        <View
          style={{
            alignItems: 'center',
            display: ghost ? 'none' : 'flex',
          }}
        >
        {/* Bottle neck + rim */}
        <View
          style={[
            styles.tubeLip,
            {
              width: geo.neckW + (vessel === 'jar' ? 8 : 5),
              height: vessel === 'jar' ? 11 : 8,
              borderColor,
              backgroundColor: theme.tubeGlass,
            },
          ]}
        />
        <View
          style={{
            width: geo.neckW,
            height: geo.neckH,
            borderLeftWidth: 1.75,
            borderRightWidth: 1.75,
            borderColor,
            backgroundColor: theme.tubeGlass,
            marginBottom: -2,
            zIndex: 1,
          }}
        />

        <View
          style={[
            styles.tubeBody,
            {
              width,
              height: bodyHeight,
              borderColor,
              backgroundColor: theme.tubeGlass,
              borderTopLeftRadius: geo.topR,
              borderTopRightRadius: geo.topR,
              borderBottomLeftRadius: bottomRadius,
              borderBottomRightRadius: bottomRadius,
              borderWidth: isSelected || highlight || complete || isHintSource || isHintTarget ? 2.5 : 1.75,
              shadowColor: complete
                ? theme.success
                : (isSelected || highlight) && topColorSpec
                ? topColorSpec.main
                : '#000',
              shadowOpacity: isSelected || highlight || complete ? 0.5 : 0.25,
              shadowRadius: isSelected || highlight || complete ? 12 : 6,
            },
          ]}
        >
          {/* Liquid stack (bottom to top). While the pour clone tilts, the
              stack counter-rotates (scaled up to stay clipped full) so the
              liquid surface reads as level and shifts toward the mouth. */}
          <Animated.View
            style={[
              styles.liquidContainer,
              {
                paddingHorizontal: innerPadding - 2,
                paddingBottom: 2,
                transform:
                  liquidTilt && renderStyle === 'liquid'
                    ? [
                        {
                          rotate: liquidTilt.progress.interpolate({
                            inputRange: [0, 1],
                            outputRange: ['0deg', `${-liquidTilt.dir * 52}deg`],
                          }),
                        },
                        {
                          scale: liquidTilt.progress.interpolate({
                            inputRange: [0, 1],
                            outputRange: [1, 1.55],
                          }),
                        },
                        {
                          translateX: liquidTilt.progress.interpolate({
                            inputRange: [0, 1],
                            outputRange: [0, liquidTilt.dir * width * 0.22],
                          }),
                        },
                        {
                          translateY: liquidTilt.progress.interpolate({
                            inputRange: [0, 1],
                            outputRange: [0, -height * 0.1],
                          }),
                        },
                      ]
                    : undefined,
              },
            ]}
          >
            {tube.map((colorId, idx) => {
              const spec = LIQUID_COLORS[colorId];
              const isBottom = idx === 0;
              const isTop = idx === tube.length - 1;
              const sameAbove = !isTop && tube[idx + 1] === colorId;
              const sameBelow = !isBottom && tube[idx - 1] === colorId;
              const isHidden = hiddenMode && !hiddenVisible!.has(idx);
              // Gradual drain of the pouring run (top `drain.count` layers).
              const drainStart = drain ? tube.length - drain.count : tube.length;
              const isDraining = !!drain && idx >= drainStart;
              const segH = segmentHeight + (sameBelow ? 1 : 0);
              const drainHeight =
                isDraining && renderStyle === 'liquid'
                  ? drain!.progress.interpolate({
                      inputRange: [0, 1],
                      outputRange: [segH, 0],
                    })
                  : segH;
              // Balls leave top-first: each ball shrinks as its turn comes.
              const ballScale = (() => {
                if (!isDraining || renderStyle !== 'balls' || !drain) return 1;
                const j = idx - drainStart; // 0 = bottom of pouring run
                const n = drain.count;
                const start = (n - j - 1) / n;
                const end = (n - j) / n;
                return drain.progress.interpolate({
                  inputRange: [0, start, end, 1].filter(
                    (v, i, a) => i === 0 || v > a[i - 1]
                  ),
                  outputRange: [1, 1, 0.15, 0.15].slice(
                    0,
                    [0, start, end, 1].filter((v, i, a) => i === 0 || v > a[i - 1]).length
                  ),
                });
              })();

              return (
                <Animated.View
                  key={`${idx}-${colorId}`}
                  style={{
                    width: '100%',
                    height: drainHeight,
                    marginTop: sameAbove ? -1 : 0,
                    overflow: 'hidden',
                    borderBottomLeftRadius: isBottom ? bottomRadius - 4 : 0,
                    borderBottomRightRadius: isBottom ? bottomRadius - 4 : 0,
                    borderTopLeftRadius: isTop ? 5 : 0,
                    borderTopRightRadius: isTop ? 5 : 0,
                  }}
                >
                <LinearGradient
                  colors={
                    renderStyle === 'balls'
                      ? ['transparent', 'transparent', 'transparent']
                      : isHidden
                        ? ['#4A5068', '#343A50', '#232840']
                        : [spec.top, spec.main, spec.bottom]
                  }
                  start={{ x: 0.2, y: 0 }}
                  end={{ x: 0.85, y: 1 }}
                  style={[
                    styles.liquidSegment,
                    {
                      flex: 1,
                      width: '100%',
                      borderBottomLeftRadius: isBottom ? bottomRadius - 4 : 0,
                      borderBottomRightRadius: isBottom ? bottomRadius - 4 : 0,
                      borderTopLeftRadius: isTop ? 5 : 0,
                      borderTopRightRadius: isTop ? 5 : 0,
                    },
                  ]}
                >
                  {/* Tiny bubbles in the liquid */}
                  {renderStyle === 'liquid' && !isHidden &&
                    BUBBLES.map((b, bi) => (
                      <View
                        key={bi}
                        pointerEvents="none"
                        style={{
                          position: 'absolute',
                          left: `${b.x + ((idx * 13 + bi * 7) % 9)}%` as never,
                          top: `${b.y}%` as never,
                          width: b.s,
                          height: b.s,
                          borderRadius: b.s / 2,
                          backgroundColor: 'rgba(255,255,255,0.35)',
                        }}
                      />
                    ))}
                  {/* Surface meniscus highlight on top exposed layer */}
                  {isTop && renderStyle === 'liquid' && (
                    <View
                      style={[
                        styles.meniscus,
                        { backgroundColor: 'rgba(255,255,255,0.42)' },
                      ]}
                    />
                  )}
                  {renderStyle === 'balls' && (
                    <Animated.View style={{ transform: [{ scale: ballScale }] }}>
                    <LinearGradient
                      colors={
                        isHidden
                          ? ['#5A6178', '#3A4058', '#262C42']
                          : [spec.top, spec.main, spec.bottom]
                      }
                      start={{ x: 0.2, y: 0 }}
                      end={{ x: 0.85, y: 1 }}
                      style={{
                        width: Math.min(width - 13, segmentHeight - 3),
                        height: Math.min(width - 13, segmentHeight - 3),
                        borderRadius: 99,
                        alignItems: 'center',
                        justifyContent: 'center',
                        shadowColor: spec.main,
                        shadowOffset: { width: 0, height: 2 },
                        shadowOpacity: 0.45,
                        shadowRadius: 4,
                        elevation: 3,
                      }}
                    >
                      <View
                        pointerEvents="none"
                        style={{
                          position: 'absolute',
                          left: '18%',
                          top: '12%',
                          width: '26%',
                          height: '18%',
                          borderRadius: 99,
                          backgroundColor: 'rgba(255,255,255,0.65)',
                          transform: [{ rotate: '-24deg' }],
                        }}
                      />
                      {(isHidden || colorblindMode) && (
                        <Text
                          style={{
                            color: isHidden ? 'rgba(255,255,255,0.8)' : spec.symbolColor,
                            fontWeight: '800',
                            fontSize: Math.max(11, Math.round(width * 0.26)),
                          }}
                        >
                          {isHidden ? '?' : spec.symbol}
                        </Text>
                      )}
                    </LinearGradient>
                    </Animated.View>
                  )}
                  {renderStyle === 'liquid' && isHidden ? (
                    <Text
                      style={[
                        styles.symbolText,
                        {
                          color: 'rgba(255,255,255,0.75)',
                          fontSize: Math.max(12, Math.round(width * 0.3)),
                        },
                      ]}
                    >
                      ?
                    </Text>
                  ) : renderStyle === 'liquid' && colorblindMode && (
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
                </Animated.View>
              );
            })}
            {/* Gradual incoming fill while a pour lands in this tube */}
            {incoming && renderStyle === 'liquid' && (
              <Animated.View
                style={{
                  width: '100%',
                  overflow: 'hidden',
                  borderTopLeftRadius: 5,
                  borderTopRightRadius: 5,
                  height: incoming.progress.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, incoming.count * segmentHeight],
                  }),
                }}
              >
                <LinearGradient
                  colors={[
                    LIQUID_COLORS[incoming.color].top,
                    LIQUID_COLORS[incoming.color].main,
                    LIQUID_COLORS[incoming.color].bottom,
                  ]}
                  start={{ x: 0.2, y: 0 }}
                  end={{ x: 0.85, y: 1 }}
                  style={{ flex: 1, width: '100%' }}
                >
                  <View
                    style={[
                      styles.meniscus,
                      { backgroundColor: 'rgba(255,255,255,0.42)' },
                    ]}
                  />
                </LinearGradient>
              </Animated.View>
            )}
            {incoming &&
              renderStyle === 'balls' &&
              Array.from({ length: incoming.count }, (_, i) => {
                const n = incoming.count;
                const spec = LIQUID_COLORS[incoming.color];
                const size = Math.min(width - 13, segmentHeight - 3);
                return (
                  <View
                    key={`in-${i}`}
                    style={{
                      height: segmentHeight,
                      width: '100%',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Animated.View
                      style={{
                        opacity: incoming.progress.interpolate({
                          inputRange: [i / n, Math.min(1, (i + 0.55) / n)],
                          outputRange: [0, 1],
                          extrapolate: 'clamp',
                        }),
                        transform: [
                          {
                            translateY: incoming.progress.interpolate({
                              inputRange: [i / n, Math.min(1, (i + 0.55) / n)],
                              outputRange: [-segmentHeight * 0.9, 0],
                              extrapolate: 'clamp',
                            }),
                          },
                        ],
                      }}
                    >
                      <LinearGradient
                        colors={[spec.top, spec.main, spec.bottom]}
                        start={{ x: 0.2, y: 0 }}
                        end={{ x: 0.85, y: 1 }}
                        style={{
                          width: size,
                          height: size,
                          borderRadius: 99,
                        }}
                      />
                    </Animated.View>
                  </View>
                );
              })}
          </Animated.View>

          {/* Glass specular vertical highlight */}
          <View
            pointerEvents="none"
            style={[
              styles.glassHighlight,
              {
                backgroundColor: theme.tubeHighlight,
                height: bodyHeight - 24,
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
                height: bodyHeight - 34,
              },
            ]}
          />
        </View>

        {/* Goblet stem + base */}
        {geo.stemH > 0 && (
          <View style={{ alignItems: 'center', marginTop: -2 }}>
            <View
              style={{
                width: 7,
                height: geo.stemH - 5,
                backgroundColor: theme.tubeGlass,
                borderLeftWidth: 1.5,
                borderRightWidth: 1.5,
                borderColor,
              }}
            />
            <View
              style={{
                width: width * 0.72,
                height: 6,
                borderRadius: 3,
                backgroundColor: theme.tubeGlass,
                borderWidth: 1.5,
                borderColor,
              }}
            />
          </View>
        )}

        {/* Vine leaves overlay (fades away when unlocked) */}
        {vine && (
          <Animated.View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: 18,
              width: width + 14,
              height: bodyHeight + geo.neckH,
              opacity: vineAnim,
              transform: [
                {
                  scale: vineAnim.interpolate({ inputRange: [0, 1], outputRange: [1.25, 1] }),
                },
              ],
              zIndex: 8,
            }}
          >
            {LEAVES.map((leaf, i) => (
              <View
                key={i}
                style={{
                  position: 'absolute',
                  left: `${leaf.x}%` as never,
                  top: `${leaf.y}%` as never,
                  width: leaf.w,
                  height: leaf.w * 0.58,
                  borderTopLeftRadius: leaf.w,
                  borderBottomRightRadius: leaf.w,
                  backgroundColor: leaf.c,
                  borderWidth: 1,
                  borderColor: 'rgba(10,60,30,0.35)',
                  transform: [{ rotate: `${leaf.r}deg` }],
                }}
              />
            ))}
            <View
              style={{
                position: 'absolute',
                top: -8,
                alignSelf: 'center',
                backgroundColor: '#1E7A46',
                paddingHorizontal: 7,
                paddingVertical: 2,
                borderRadius: 99,
                borderWidth: 1.5,
                borderColor: '#B9F0CD',
              }}
            >
              <Text style={{ color: '#FFFFFF', fontSize: 8.5, fontWeight: '900', letterSpacing: 0.6 }}>
                VINE
              </Text>
            </View>
          </Animated.View>
        )}

        </View>

        {/* Ground shadow */}
        <View
          style={[
            styles.floorShadow,
            {
              width: width * 0.72,
              backgroundColor: theme.isDark ? 'rgba(0,0,0,0.4)' : 'rgba(40,30,70,0.14)',
              opacity: staticPose ? 0 : ghost ? 0.3 : isSelected ? 0.25 : 0.7,
            },
          ]}
        />
      </Animated.View>
    </Pressable>
  );
}


/** Exact rendered height of a GlassTube wrapper for a given vessel skin.
 *  paddingTop 22 + lip + neck + body + stem + shadow (7 + 6). */
export function vesselWrapperHeight(height: number, vessel: VesselShape = 'classic'): number {
  const neckH = vessel === 'soda' ? 20 : vessel === 'jar' ? 10 : vessel === 'goblet' ? 8 : 13;
  const lipH = (vessel === 'jar' ? 11 : 8) - 2;
  const stemH = vessel === 'goblet' ? 16 : 0;
  return 22 + lipH + (neckH - 2) + (height - stemH) + (stemH > 0 ? stemH - 1 : 0) + 13;
}

/** Mouth (lip centre) offset from the wrapper's top-left corner. */
export const MOUTH_OFFSET_Y = 26;

const BUBBLES = [
  { x: 18, y: 58, s: 4 },
  { x: 62, y: 34, s: 3 },
  { x: 40, y: 76, s: 2.5 },
];

const LEAVES = [
  { x: 2, y: 4, w: 26, r: -32, c: '#2FA85C' },
  { x: 52, y: 0, w: 28, r: 24, c: '#238A4B' },
  { x: 24, y: 16, w: 30, r: -12, c: '#35BC68' },
  { x: 58, y: 26, w: 26, r: 40, c: '#2FA85C' },
  { x: 0, y: 34, w: 28, r: -44, c: '#1E7A46' },
  { x: 34, y: 42, w: 30, r: 14, c: '#35BC68' },
  { x: 60, y: 54, w: 26, r: -26, c: '#238A4B' },
  { x: 6, y: 62, w: 28, r: 30, c: '#2FA85C' },
  { x: 38, y: 72, w: 28, r: -18, c: '#1E7A46' },
  { x: 62, y: 84, w: 24, r: 36, c: '#35BC68' },
  { x: 10, y: 88, w: 24, r: -30, c: '#238A4B' },
];

const SPARKLES = [
  { dx: -34, dy: -42, color: '#FFD166' },
  { dx: 34, dy: -46, color: '#24D18F' },
  { dx: -42, dy: -8, color: '#3BA3FF' },
  { dx: 42, dy: -4, color: '#FF63B8' },
  { dx: -18, dy: -58, color: '#9B6BFF' },
  { dx: 18, dy: -62, color: '#FFB627' },
  { dx: 0, dy: -70, color: '#21D4E5' },
];

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingTop: 22,
  },
  animatedWrap: {
    alignItems: 'center',
  },
  sparkle: {
    position: 'absolute',
    top: 6,
    width: 7,
    height: 7,
    borderRadius: 4,
    zIndex: 11,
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
