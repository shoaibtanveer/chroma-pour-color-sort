import { Icon as Ionicons } from '../components/Icon';
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { AdBanner } from '../components/AdBanner';
import { LivesHearts } from '../components/LivesHearts';
import { Mascot } from '../components/Mascot';
import {
  getDifficultyTier,
  getSpecialKind,
  TIER_LABEL,
} from '../engine/levelGenerator';
import type { DifficultyTier, GameMode, GameTheme, PersistedState } from '../engine/types';
import { getModeProgress } from '../services/progress';
import { LinearGradient } from 'expo-linear-gradient';

export interface MapArrival {
  mode: GameMode;
  fromLevel: number;
  toLevel: number;
  celebrate: boolean;
  nonce: number;
}

const MODE_TABS: Array<{ id: GameMode; label: string }> = [
  { id: 'classic', label: 'Classic' },
  { id: 'challenge', label: 'Challenge' },
  { id: 'relax', label: 'Relax' },
  { id: 'balls', label: 'Balls' },
];

interface LevelsScreenProps {
  theme: GameTheme;
  state: PersistedState;
  gameMode: GameMode;
  onSelectMode: (mode: GameMode) => void;
  arrival: MapArrival | null;
  livesMsUntilNext: number;
  onPlayCurrent: () => void;
  onSelectLevel: (level: number) => void;
  onBack: () => void;
  onOpenShop: () => void;
}

export const TIER_COLORS: Record<DifficultyTier, string> = {
  normal: '#2FA85C',
  hard: '#FF8A3D',
  'super-hard': '#FF5D6C',
};

const NODE = 64;
const STEP_Y = 96;

/**
 * Snake level map: level nodes wind up the screen in an S-curve
 * (level 1 at the bottom, higher levels above), joined by a dotted path.
 * Nodes are ringed by difficulty tier (green Normal, orange Hard,
 * red Super Hard); Pip stands at the current level.
 */
export function LevelsScreen({
  theme,
  state,
  gameMode,
  onSelectMode,
  arrival,
  livesMsUntilNext,
  onPlayCurrent,
  onSelectLevel,
  onBack,
  onOpenShop,
}: LevelsScreenProps) {
  const { width: windowWidth } = useWindowDimensions();
  const mapWidth = Math.min(windowWidth - 36, 480);
  const progress = getModeProgress(state, gameMode);
  const maxShown = Math.max(40, progress.highestUnlocked + 16);
  const totalStars = Object.values(progress.levelStars).reduce((sum, s) => sum + s, 0);
  const activeArrival = arrival && arrival.mode === gameMode ? arrival : null;
  const scrollRef = useRef<any>(null);
  const [viewportH, setViewportH] = useState(0);

  // Node centre for a level: x snakes left/right, y climbs upward.
  const nodePos = (lvl: number) => {
    const i = lvl - 1;
    const x = mapWidth / 2 + Math.sin(i * 0.85) * (mapWidth * 0.31);
    const y = (maxShown - lvl) * STEP_Y + STEP_Y / 2;
    return { x, y };
  };
  const contentH = maxShown * STEP_Y + 40;

  // Centre the current level when the map opens.
  useEffect(() => {
    if (!viewportH) return;
    const { y } = nodePos(progress.currentLevel);
    const t = setTimeout(() => {
      scrollRef.current?.scrollTo({
        y: Math.max(0, y - viewportH / 2),
        animated: !!activeArrival?.celebrate,
      });
    }, 60);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewportH, gameMode, progress.currentLevel, activeArrival?.nonce]);

  const levels = Array.from({ length: maxShown }, (_, i) => i + 1);

  // Progress line: segments from level 1 up to the highest unlocked level
  // are drawn as a bright golden line so the player can see at a glance
  // how far they have come; the path beyond stays dim and dotted.
  const progressTo = Math.max(1, progress.highestUnlocked);
  const segments: Array<{
    key: string;
    cx: number;
    cy: number;
    length: number;
    angle: number;
    done: boolean;
    order: number;
  }> = [];
  for (let lvl = 1; lvl < maxShown; lvl++) {
    const a = nodePos(lvl);
    const b = nodePos(lvl + 1);
    segments.push({
      key: `seg-${lvl}`,
      cx: (a.x + b.x) / 2,
      cy: (a.y + b.y) / 2,
      length: Math.hypot(b.x - a.x, b.y - a.y),
      angle: Math.atan2(b.y - a.y, b.x - a.x),
      done: lvl < progressTo,
      order: lvl,
    });
  }
  const doneCount = Math.max(0, progressTo - 1);

  // Draw-in animation for the progress line + pulsing ring at current level.
  const drawAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    drawAnim.setValue(0);
    Animated.timing(drawAnim, {
      toValue: 1,
      duration: Math.min(1400, 350 + doneCount * 45),
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 900,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
      ]),
    );
    pulse.start();
    return () => pulse.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progressTo, gameMode, activeArrival?.nonce]);

  // Dotted path between consecutive nodes (only beyond progress).
  const dots: Array<{ x: number; y: number; key: string }> = [];
  for (let lvl = Math.max(1, progressTo); lvl < maxShown; lvl++) {
    const a = nodePos(lvl);
    const b = nodePos(lvl + 1);
    for (let d = 1; d <= 5; d++) {
      const t = d / 6;
      dots.push({
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t,
        key: `${lvl}-${d}`,
      });
    }
  }

  return (
    <View style={styles.root}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Pressable
            onPress={onBack}
            style={[
              styles.roundBtn,
              { backgroundColor: theme.surface, borderColor: theme.surfaceBorder },
            ]}
            accessibilityLabel="Back to home"
          >
            <Ionicons name="chevron-back" size={22} color={theme.textPrimary} />
          </Pressable>

          <Text style={[styles.title, { color: theme.textPrimary }]}>
            {MODE_TABS.find((m) => m.id === gameMode)?.label} Levels
          </Text>

          <View
            style={[
              styles.starPill,
              { backgroundColor: theme.surface, borderColor: theme.surfaceBorder },
            ]}
          >
            <Ionicons name="star" size={14} color="#FFD166" />
            <Text style={[styles.starPillText, { color: theme.textPrimary }]}>{totalStars}</Text>
          </View>
        </View>

        <View style={styles.subHeader}>
          <LivesHearts theme={theme} lives={state.lives} msUntilNext={livesMsUntilNext} />
          <View style={styles.legend}>
            <View style={styles.legendItem}>
              <View style={styles.legendLine} />
              <Text style={[styles.legendText, { color: theme.textMuted }]}>
                LEVEL {progressTo} REACHED
              </Text>
            </View>
            {(Object.keys(TIER_COLORS) as DifficultyTier[]).map((tier) => (
              <View key={tier} style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: TIER_COLORS[tier] }]} />
                <Text style={[styles.legendText, { color: theme.textMuted }]}>
                  {TIER_LABEL[tier]}
                </Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.modeTabs}>
          {MODE_TABS.map((mode) => {
            const selected = mode.id === gameMode;
            const modeLevel = getModeProgress(state, mode.id).currentLevel;
            return (
              <Pressable
                key={mode.id}
                onPress={() => onSelectMode(mode.id)}
                accessibilityLabel={`Show ${mode.label} levels, currently level ${modeLevel}`}
                style={[
                  styles.modeTab,
                  {
                    backgroundColor: selected ? theme.accent : theme.surface,
                    borderColor: selected ? theme.accent : theme.surfaceBorder,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.modeTabText,
                    { color: selected ? '#FFFFFF' : theme.textPrimary },
                  ]}
                >
                  {mode.label}
                </Text>
                <Text
                  style={[
                    styles.modeTabLevel,
                    { color: selected ? '#EDEBFF' : theme.textMuted },
                  ]}
                >
                  Lv {modeLevel}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <ScrollView
          ref={scrollRef}
          showsVerticalScrollIndicator={false}
          onLayout={(e) => setViewportH(e.nativeEvent.layout.height)}
          contentContainerStyle={{ height: contentH, width: mapWidth, alignSelf: 'center' }}
        >
          {dots.map((d) => (
            <View
              key={d.key}
              pointerEvents="none"
              style={[
                styles.pathDot,
                {
                  left: d.x - 3.5,
                  top: d.y - 3.5,
                  backgroundColor: theme.surfaceBorder,
                  opacity: 0.65,
                },
              ]}
            />
          ))}

          {/* Bright progress line through completed levels */}
          {segments
            .filter((s) => s.done)
            .map((s) => {
              // After a win, old segments are already there and only the
              // newly unlocked segment draws in; otherwise draw whole line.
              const isNewSegment =
                !!activeArrival?.celebrate && s.order === activeArrival.fromLevel;
              const alreadyThere = !!activeArrival?.celebrate && !isNewSegment;
              const start = alreadyThere
                ? 0
                : isNewSegment
                  ? 0.15
                  : doneCount > 0
                    ? (s.order - 1) / doneCount
                    : 0;
              const end = alreadyThere ? 0.01 : isNewSegment ? 0.95 : doneCount > 0 ? s.order / doneCount : 1;
              const opacity = drawAnim.interpolate({
                inputRange: [start, Math.min(1, start + 0.08)],
                outputRange: [0, 1],
                extrapolate: 'clamp',
              });
              const scaleX = drawAnim.interpolate({
                inputRange: [start, end],
                outputRange: [0.15, 1],
                extrapolate: 'clamp',
              });
              return (
                <React.Fragment key={s.key}>
                  <Animated.View
                    pointerEvents="none"
                    style={[
                      styles.progressGlow,
                      {
                        left: s.cx - s.length / 2,
                        top: s.cy - 8,
                        width: s.length,
                        opacity: Animated.multiply(opacity, 0.35),
                        transform: [{ rotate: `${s.angle}rad` }, { scaleX }],
                      },
                    ]}
                  />
                  <Animated.View
                    pointerEvents="none"
                    style={[
                      styles.progressLine,
                      {
                        left: s.cx - s.length / 2,
                        top: s.cy - 4,
                        width: s.length,
                        opacity,
                        transform: [{ rotate: `${s.angle}rad` }, { scaleX }],
                      },
                    ]}
                  />
                </React.Fragment>
              );
            })}

          {levels.map((lvl) => {
            const unlocked = lvl <= progress.highestUnlocked;
            const stars = progress.levelStars[lvl] ?? 0;
            const isCurrent = lvl === progress.currentLevel;
            const tier = getDifficultyTier(lvl);
            const special = getSpecialKind(lvl);
            const { x, y } = nodePos(lvl);
            const size = isCurrent ? NODE + 10 : NODE;
            return (
              <View
                key={lvl}
                style={{
                  position: 'absolute',
                  left: x - size / 2,
                  top: y - size / 2,
                  width: size,
                  alignItems: 'center',
                }}
              >
                {isCurrent && (
                  <>
                    <Animated.View
                      pointerEvents="none"
                      style={[
                        styles.pulseRing,
                        {
                          width: size + 18,
                          height: size + 18,
                          borderRadius: (size + 18) / 2,
                          left: -9,
                          top: -9,
                          borderColor: '#FFD166',
                          opacity: pulseAnim.interpolate({
                            inputRange: [0, 1],
                            outputRange: [0.85, 0],
                          }),
                          transform: [
                            {
                              scale: pulseAnim.interpolate({
                                inputRange: [0, 1],
                                outputRange: [1, 1.45],
                              }),
                            },
                          ],
                        },
                      ]}
                    />
                    <View style={styles.flagWrap} pointerEvents="none">
                      <View style={styles.flag}>
                        <Text style={styles.flagText}>YOU ARE HERE · LEVEL {lvl}</Text>
                      </View>
                      <View style={styles.flagStem} />
                    </View>
                    <View style={styles.mascotWrap} pointerEvents="none">
                      <Mascot theme={theme} size={40} happy={!!activeArrival?.celebrate} />
                    </View>
                    {!!activeArrival?.celebrate && (
                      <>
                        {[
                          { left: -34, top: -18 },
                          { left: size + 8, top: -24 },
                          { left: -28, top: size - 6 },
                          { left: size + 12, top: size - 14 },
                          { left: size / 2 - 8, top: -44 },
                        ].map((pos, i) => (
                          <Animated.View
                            key={i}
                            pointerEvents="none"
                            style={[
                              styles.celebrationSparkle,
                              pos,
                              {
                                opacity: pulseAnim.interpolate({
                                  inputRange: [0, 0.5, 1],
                                  outputRange: [0.25, 1, 0.25],
                                }),
                                transform: [
                                  {
                                    scale: pulseAnim.interpolate({
                                      inputRange: [0, 0.5, 1],
                                      outputRange: [0.7, 1.25, 0.7],
                                    }),
                                  },
                                ],
                              },
                            ]}
                          >
                            <Ionicons name="sparkles" size={18} color="#FFD166" />
                          </Animated.View>
                        ))}
                      </>
                    )}
                  </>
                )}
                <Pressable
                  disabled={!unlocked}
                  onPress={() => onSelectLevel(lvl)}
                  accessibilityLabel={
                    unlocked
                      ? `Play level ${lvl}, ${TIER_LABEL[tier]}${special ? `, ${special}` : ''}`
                      : `Level ${lvl} locked`
                  }
                  style={({ pressed }) => [
                    styles.node,
                    {
                      width: size,
                      height: size,
                      borderRadius: size / 2,
                      backgroundColor: isCurrent
                        ? theme.accent
                        : unlocked
                          ? theme.surfaceElevated
                          : theme.surface,
                      borderColor: TIER_COLORS[tier],
                      borderWidth: tier === 'normal' ? 3 : 4,
                      opacity: !unlocked ? 0.45 : pressed ? 0.85 : 1,
                      shadowColor: isCurrent ? theme.accentGlow : 'transparent',
                      shadowOpacity: isCurrent ? 0.8 : 0,
                      shadowRadius: isCurrent ? 14 : 0,
                      elevation: isCurrent ? 8 : 0,
                    },
                  ]}
                >
                  {unlocked ? (
                    <>
                      <Text
                        style={[
                          styles.nodeNum,
                          { color: isCurrent ? theme.accentText : theme.textPrimary },
                        ]}
                      >
                        {lvl}
                      </Text>
                      <View style={styles.miniStars}>
                        {[1, 2, 3].map((s) => (
                          <Ionicons
                            key={s}
                            name={s <= stars ? 'star' : 'star-outline'}
                            size={10}
                            color={
                              s <= stars
                                ? '#FFD166'
                                : isCurrent
                                  ? 'rgba(255,255,255,0.5)'
                                  : theme.textMuted
                            }
                          />
                        ))}
                      </View>
                    </>
                  ) : (
                    <Ionicons name="lock-closed" size={20} color={theme.textMuted} />
                  )}
                </Pressable>
                {(tier !== 'normal' || special) && (
                  <View
                    style={[
                      styles.tag,
                      {
                        backgroundColor:
                          tier !== 'normal'
                            ? TIER_COLORS[tier]
                            : special === 'hidden'
                              ? '#9B6BFF'
                              : '#2FA85C',
                      },
                    ]}
                  >
                    <Text style={styles.tagText}>
                      {tier === 'super-hard'
                        ? 'SUPER HARD'
                        : tier === 'hard'
                          ? 'HARD'
                          : special === 'hidden'
                            ? '? HIDDEN'
                            : 'VINE'}
                    </Text>
                  </View>
                )}
                {tier !== 'normal' && special && (
                  <Text
                    style={[
                      styles.specialMini,
                      { color: special === 'hidden' ? '#9B6BFF' : '#2FA85C' },
                    ]}
                  >
                    {special === 'hidden' ? '? HIDDEN' : 'VINE'}
                  </Text>
                )}
              </View>
            );
          })}
        </ScrollView>
      </View>

      <View style={styles.playBar}>
        <Pressable
          onPress={onPlayCurrent}
          accessibilityLabel={`Play level ${progress.currentLevel}`}
          style={({ pressed }) => [
            styles.playPressable,
            { transform: [{ scale: pressed ? 0.97 : 1 }] },
          ]}
        >
          <LinearGradient
            colors={theme.isDark ? ['#6C7BFF', '#9B6BFF'] : ['#FF6B57', '#FF9357']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.playButton, { shadowColor: theme.accentGlow }]}
          >
            <Ionicons name="play" size={22} color="#FFFFFF" />
            <Text style={styles.playText}>Play Level {progress.currentLevel}</Text>
            <View
              style={[
                styles.tierChip,
                { backgroundColor: TIER_COLORS[getDifficultyTier(progress.currentLevel)] },
              ]}
            >
              <Text style={styles.tierChipText}>
                {TIER_LABEL[getDifficultyTier(progress.currentLevel)]}
              </Text>
            </View>
          </LinearGradient>
        </Pressable>
      </View>

      <AdBanner theme={theme} adsRemoved={state.adsRemoved} onRemoveAdsPress={onOpenShop} />
    </View>
  );
}

const styles = StyleSheet.create({
  modeTabs: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  modeTab: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 8,
    alignItems: 'center',
  },
  modeTabText: { fontSize: 12.5, fontWeight: '900' },
  modeTabLevel: { fontSize: 10.5, fontWeight: '800', marginTop: 1 },
  celebrationSparkle: { position: 'absolute', zIndex: 5 },
  playBar: {
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 10,
    maxWidth: 480,
    width: '100%',
    alignSelf: 'center',
  },
  playPressable: { width: '100%' },
  playButton: {
    height: 58,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.45,
    shadowRadius: 16,
    elevation: 8,
  },
  playText: { color: '#FFFFFF', fontSize: 20, fontWeight: '900' },
  tierChip: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 99 },
  tierChipText: { color: '#FFFFFF', fontSize: 10, fontWeight: '900', letterSpacing: 0.5 },
  root: { flex: 1 },
  container: {
    flex: 1,
    paddingHorizontal: 18,
    paddingTop: 12,
    maxWidth: 480,
    width: '100%',
    alignSelf: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  subHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
    flexWrap: 'wrap',
    gap: 6,
  },
  legend: { flexDirection: 'row', gap: 10 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  legendDot: { width: 9, height: 9, borderRadius: 5 },
  legendLine: { width: 18, height: 6, borderRadius: 3, backgroundColor: '#FFC93D' },
  legendText: { fontSize: 9, fontWeight: '900', letterSpacing: 0.4 },
  roundBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 22, fontWeight: '900' },
  starPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 99,
    borderWidth: 1,
  },
  starPillText: { fontSize: 14, fontWeight: '800' },
  pathDot: { position: 'absolute', width: 7, height: 7, borderRadius: 4 },
  progressGlow: {
    position: 'absolute',
    height: 16,
    borderRadius: 8,
    backgroundColor: '#FFD166',
  },
  progressLine: {
    position: 'absolute',
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FFC93D',
    borderWidth: 1,
    borderColor: '#FFE29A',
  },
  pulseRing: {
    position: 'absolute',
    borderWidth: 3,
    zIndex: 1,
  },
  flagWrap: {
    position: 'absolute',
    top: -98,
    width: 176,
    left: -51,
    alignItems: 'center',
    zIndex: 4,
  },
  flag: {
    backgroundColor: '#FFC93D',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 99,
    borderWidth: 1.5,
    borderColor: '#FFE29A',
  },
  flagText: { fontSize: 10, fontWeight: '900', color: '#5B3B00', letterSpacing: 0.5 },
  flagStem: { width: 3, height: 10, backgroundColor: '#FFC93D' },
  mascotWrap: { position: 'absolute', top: -52, zIndex: 3 },
  node: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 1,
  },
  nodeNum: { fontSize: 19, fontWeight: '900' },
  miniStars: { flexDirection: 'row', gap: 1 },
  tag: {
    marginTop: -9,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 99,
    zIndex: 2,
  },
  tagText: { fontSize: 8.5, fontWeight: '900', color: '#FFFFFF', letterSpacing: 0.4 },
  specialMini: { fontSize: 8.5, fontWeight: '900', marginTop: 2, letterSpacing: 0.4 },
});
