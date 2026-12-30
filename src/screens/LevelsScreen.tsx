import { Icon as Ionicons } from '../components/Icon';
import React, { useEffect, useRef, useState } from 'react';
import {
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
import type { DifficultyTier, GameTheme, PersistedState } from '../engine/types';

interface LevelsScreenProps {
  theme: GameTheme;
  state: PersistedState;
  livesMsUntilNext: number;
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
  livesMsUntilNext,
  onSelectLevel,
  onBack,
  onOpenShop,
}: LevelsScreenProps) {
  const { width: windowWidth } = useWindowDimensions();
  const mapWidth = Math.min(windowWidth - 36, 480);
  const maxShown = Math.max(40, state.highestUnlocked + 16);
  const totalStars = Object.values(state.levelStars).reduce((sum, s) => sum + s, 0);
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
    const { y } = nodePos(state.currentLevel);
    const t = setTimeout(() => {
      scrollRef.current?.scrollTo({
        y: Math.max(0, y - viewportH / 2),
        animated: false,
      });
    }, 60);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewportH]);

  const levels = Array.from({ length: maxShown }, (_, i) => i + 1);

  // Dotted path between consecutive nodes.
  const dots: Array<{ x: number; y: number; key: string; done: boolean }> = [];
  for (let lvl = 1; lvl < maxShown; lvl++) {
    const a = nodePos(lvl);
    const b = nodePos(lvl + 1);
    for (let d = 1; d <= 5; d++) {
      const t = d / 6;
      dots.push({
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t,
        key: `${lvl}-${d}`,
        done: lvl < state.highestUnlocked,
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

          <Text style={[styles.title, { color: theme.textPrimary }]}>Levels</Text>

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
                  backgroundColor: d.done ? theme.accent : theme.surfaceBorder,
                  opacity: d.done ? 0.9 : 0.65,
                },
              ]}
            />
          ))}

          {levels.map((lvl) => {
            const unlocked = lvl <= state.highestUnlocked;
            const stars = state.levelStars[lvl] ?? 0;
            const isCurrent = lvl === state.currentLevel;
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
                  <View style={styles.mascotWrap} pointerEvents="none">
                    <Mascot theme={theme} size={40} />
                  </View>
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

      <AdBanner theme={theme} adsRemoved={state.adsRemoved} onRemoveAdsPress={onOpenShop} />
    </View>
  );
}

const styles = StyleSheet.create({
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
