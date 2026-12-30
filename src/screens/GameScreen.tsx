import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useMemo, useRef } from 'react';
import {
  Animated,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { AdBanner } from '../components/AdBanner';
import { ConfettiBurst } from '../components/ConfettiBurst';
import { GlassTube } from '../components/GlassTube';
import { ECONOMY } from '../constants/ads';
import type { HintMove } from '../engine/hintSolver';
import { countCompletedTubes, hasAnyValidMove } from '../engine/puzzleEngine';
import type { GameTheme, LevelConfig, Tube } from '../engine/types';

export interface WinSummary {
  stars: number;
  baseCoins: number;
  starBonus: number;
  streakBonus: number;
  newStreak: number;
}

interface GameScreenProps {
  theme: GameTheme;
  levelConfig: LevelConfig;
  tubes: Tube[];
  selectedTube: number | null;
  moves: number;
  freeUndosLeft: number;
  freeHintsLeft: number;
  extraTubesAdded: number;
  canUndo: boolean;
  hint: HintMove | null;
  shakeMap: Record<number, number>;
  coins: number;
  adsRemoved: boolean;
  colorblindMode: boolean;
  winSummary: WinSummary | null;
  statusBanner: string | null;
  onTubePress: (index: number) => void;
  onUndo: () => void;
  onHint: () => void;
  onAddExtraTube: () => void;
  onRestart: () => void;
  onBack: () => void;
  onOpenShop: () => void;
  onNextLevel: () => void;
  onDoubleRewardAd: () => void;
}

function AnimatedStar({
  filled,
  index,
  active,
  mutedColor,
}: {
  filled: boolean;
  index: number;
  active: boolean;
  mutedColor: string;
}) {
  const scale = useRef(new Animated.Value(0)).current;
  const rotate = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!active) {
      scale.setValue(0);
      rotate.setValue(0);
      return;
    }
    const anim = Animated.parallel([
      Animated.spring(scale, {
        toValue: 1,
        friction: 4,
        tension: 160,
        delay: 180 + index * 220,
        useNativeDriver: true,
      }),
      Animated.timing(rotate, {
        toValue: 1,
        duration: 520,
        delay: 180 + index * 220,
        useNativeDriver: true,
      }),
    ]);
    anim.start();
    return () => anim.stop();
  }, [active, index, scale, rotate]);

  return (
    <Animated.View
      style={{
        transform: [
          { scale },
          {
            rotate: rotate.interpolate({
              inputRange: [0, 1],
              outputRange: ['-40deg', '0deg'],
            }),
          },
        ],
      }}
    >
      <Ionicons
        name={filled ? 'star' : 'star-outline'}
        size={index === 1 ? 52 : 42}
        color={filled ? '#FFD166' : mutedColor}
      />
    </Animated.View>
  );
}

export function GameScreen({
  theme,
  levelConfig,
  tubes,
  selectedTube,
  moves,
  freeUndosLeft,
  freeHintsLeft,
  extraTubesAdded,
  canUndo,
  hint,
  shakeMap,
  coins,
  adsRemoved,
  colorblindMode,
  winSummary,
  statusBanner,
  onTubePress,
  onUndo,
  onHint,
  onAddExtraTube,
  onRestart,
  onBack,
  onOpenShop,
  onNextLevel,
  onDoubleRewardAd,
}: GameScreenProps) {
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const boardMaxWidth = Math.min(windowWidth - 28, 480);

  const isDeadlocked = useMemo(
    () => !winSummary && !hasAnyValidMove(tubes),
    [tubes, winSummary]
  );
  const completedCount = useMemo(() => countCompletedTubes(tubes), [tubes]);

  // Split tubes cleanly into 1 or 2 balanced rows
  const { rows, tubeWidth, tubeHeight, gap } = useMemo(() => {
    const count = tubes.length;
    let rowList: number[][] = [];
    if (count <= 5) {
      rowList = [Array.from({ length: count }, (_, i) => i)];
    } else {
      const topRowCount = Math.ceil(count / 2);
      rowList = [
        Array.from({ length: topRowCount }, (_, i) => i),
        Array.from({ length: count - topRowCount }, (_, i) => topRowCount + i),
      ];
    }
    const maxPerRow = Math.max(...rowList.map((r) => r.length));
    const computedGap = maxPerRow >= 6 ? 10 : maxPerRow === 5 ? 14 : 18;
    const rawWidth = Math.floor(
      (boardMaxWidth - computedGap * (maxPerRow - 1) - 16) / maxPerRow
    );
    const clampedW = Math.max(40, Math.min(58, rawWidth));
    const maxHeightForRows =
      rowList.length === 1
        ? Math.min(200, Math.floor(windowHeight * 0.34))
        : Math.min(156, Math.floor(windowHeight * 0.21));
    const clampedH = Math.max(114, Math.min(maxHeightForRows, Math.round(clampedW * 2.85)));
    return {
      rows: rowList,
      tubeWidth: clampedW,
      tubeHeight: clampedH,
      gap: computedGap,
    };
  }, [tubes.length, boardMaxWidth, windowHeight]);

  const diffColor =
    levelConfig.difficulty === 'easy'
      ? theme.success
      : levelConfig.difficulty === 'medium'
      ? theme.warning
      : theme.danger;

  const winCardScale = useRef(new Animated.Value(0.85)).current;
  const winCardOpacity = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!winSummary) return;
    winCardScale.setValue(0.85);
    winCardOpacity.setValue(0);
    Animated.parallel([
      Animated.spring(winCardScale, {
        toValue: 1,
        friction: 6,
        tension: 140,
        useNativeDriver: true,
      }),
      Animated.timing(winCardOpacity, {
        toValue: 1,
        duration: 220,
        useNativeDriver: true,
      }),
    ]).start();
  }, [winSummary, winCardScale, winCardOpacity]);

  const extraTubeAvailable = extraTubesAdded < ECONOMY.MAX_EXTRA_TUBES;
  const totalWonCoins = winSummary
    ? winSummary.baseCoins + winSummary.starBonus + winSummary.streakBonus
    : 0;

  return (
    <View style={styles.root}>
      <ConfettiBurst active={!!winSummary} />

      <View style={styles.container}>
        {/* Header */}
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

          <View style={styles.headerCenter}>
            <View style={styles.levelTitleRow}>
              <Text style={[styles.levelTitle, { color: theme.textPrimary }]}>
                {levelConfig.isDaily ? 'Daily Challenge' : `Level ${levelConfig.level}`}
              </Text>
              <View style={[styles.diffDot, { backgroundColor: diffColor }]}>
                <Text style={styles.diffText}>{levelConfig.difficulty.toUpperCase()}</Text>
              </View>
              {levelConfig.special === 'hidden' && (
                <View style={[styles.diffDot, { backgroundColor: '#9B6BFF' }]}>
                  <Text style={[styles.diffText, { color: '#FFFFFF' }]}>? HIDDEN</Text>
                </View>
              )}
              {levelConfig.isDaily && (
                <View style={[styles.diffDot, { backgroundColor: theme.warning }]}>
                  <Text style={styles.diffText}>+100 COINS</Text>
                </View>
              )}
            </View>
            <Text style={[styles.progressMeta, { color: theme.textMuted }]}>
              Moves {moves} · Par {levelConfig.parMoves} · {completedCount}/{levelConfig.colorCount} sorted
            </Text>
          </View>

          <Pressable
            onPress={onOpenShop}
            style={[
              styles.coinBadge,
              { backgroundColor: theme.surface, borderColor: theme.surfaceBorder },
            ]}
          >
            <Ionicons name="ellipse" size={10} color="#FFD166" />
            <Text style={[styles.coinText, { color: theme.textPrimary }]}>{coins}</Text>
          </Pressable>
        </View>

        {/* Status / Deadlock toast */}
        <View style={styles.statusArea}>
          {isDeadlocked ? (
            <View
              style={[
                styles.toast,
                {
                  backgroundColor: 'rgba(255, 93, 108, 0.18)',
                  borderColor: theme.danger,
                },
              ]}
            >
              <Ionicons name="alert-circle" size={16} color={theme.danger} />
              <Text style={[styles.toastText, { color: theme.textPrimary }]}>
                No moves left — tap Undo, Restart, or +1 Tube
              </Text>
            </View>
          ) : statusBanner ? (
            <View
              style={[
                styles.toast,
                {
                  backgroundColor: theme.surfaceElevated,
                  borderColor: theme.surfaceBorder,
                },
              ]}
            >
              <Text style={[styles.toastText, { color: theme.textSecondary }]}>
                {statusBanner}
              </Text>
            </View>
          ) : (
            <Text style={[styles.tipText, { color: theme.textMuted }]}>
              {selectedTube !== null
                ? 'Tap a matching color or empty tube to pour'
                : 'Tap a tube to pick it up'}
            </Text>
          )}
        </View>

        {/* Play Board */}
        <View style={styles.boardArea}>
          {rows.map((rowIndices, rowIdx) => (
            <View
              key={rowIdx}
              style={[
                styles.tubeRow,
                { gap, marginTop: rowIdx === 0 ? 0 : 12 },
              ]}
            >
              {rowIndices.map((idx) => (
                <GlassTube
                  key={idx}
                  tube={tubes[idx]}
                  width={tubeWidth}
                  height={tubeHeight}
                  theme={theme}
                  isSelected={selectedTube === idx}
                  isHintSource={hint?.from === idx}
                  isHintTarget={hint?.to === idx}
                  shakeTrigger={shakeMap[idx] ?? 0}
                  colorblindMode={colorblindMode}
                  hiddenMode={levelConfig.special === 'hidden'}
                  disabled={!!winSummary}
                  onPress={() => onTubePress(idx)}
                />
              ))}
            </View>
          ))}
        </View>

        {/* Action Toolbar */}
        <View style={styles.toolbar}>
          {/* Undo */}
          <Pressable
            onPress={onUndo}
            disabled={!canUndo || !!winSummary}
            style={({ pressed }) => [
              styles.toolBtn,
              {
                backgroundColor: theme.surfaceElevated,
                borderColor: theme.surfaceBorder,
                opacity: !canUndo ? 0.42 : pressed ? 0.85 : 1,
              },
            ]}
          >
            <View
              style={[
                styles.toolBadge,
                { backgroundColor: freeUndosLeft > 0 ? theme.accent : theme.warning },
              ]}
            >
              <Text style={styles.toolBadgeText}>
                {freeUndosLeft > 0 ? freeUndosLeft : 'AD'}
              </Text>
            </View>
            <Ionicons name="arrow-undo" size={21} color={theme.textPrimary} />
            <Text style={[styles.toolLabel, { color: theme.textSecondary }]}>Undo</Text>
          </Pressable>

          {/* Hint */}
          <Pressable
            onPress={onHint}
            disabled={!!winSummary}
            style={({ pressed }) => [
              styles.toolBtn,
              {
                backgroundColor: theme.surfaceElevated,
                borderColor: theme.surfaceBorder,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <View
              style={[
                styles.toolBadge,
                { backgroundColor: freeHintsLeft > 0 ? theme.success : theme.warning },
              ]}
            >
              <Text style={styles.toolBadgeText}>
                {freeHintsLeft > 0 ? freeHintsLeft : 'AD'}
              </Text>
            </View>
            <Ionicons name="bulb" size={21} color="#FFD166" />
            <Text style={[styles.toolLabel, { color: theme.textSecondary }]}>Hint</Text>
          </Pressable>

          {/* Extra Tube */}
          <Pressable
            onPress={onAddExtraTube}
            disabled={!extraTubeAvailable || !!winSummary}
            style={({ pressed }) => [
              styles.toolBtn,
              {
                backgroundColor: theme.surfaceElevated,
                borderColor: theme.surfaceBorder,
                opacity: !extraTubeAvailable ? 0.42 : pressed ? 0.85 : 1,
              },
            ]}
          >
            <View
              style={[
                styles.toolBadge,
                { backgroundColor: extraTubeAvailable ? theme.warning : theme.textMuted },
              ]}
            >
              <Text style={styles.toolBadgeText}>
                {extraTubeAvailable ? 'AD' : 'MAX'}
              </Text>
            </View>
            <Ionicons name="add-circle" size={22} color={theme.success} />
            <Text style={[styles.toolLabel, { color: theme.textSecondary }]}>+Tube</Text>
          </Pressable>

          {/* Restart */}
          <Pressable
            onPress={onRestart}
            disabled={!!winSummary}
            style={({ pressed }) => [
              styles.toolBtn,
              {
                backgroundColor: theme.surfaceElevated,
                borderColor: theme.surfaceBorder,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <Ionicons name="refresh" size={21} color={theme.textPrimary} />
            <Text style={[styles.toolLabel, { color: theme.textSecondary }]}>Reset</Text>
          </Pressable>
        </View>
      </View>

      {/* Bottom Ad Banner */}
      <AdBanner
        theme={theme}
        adsRemoved={adsRemoved}
        onRemoveAdsPress={onOpenShop}
      />

      {/* Level Complete Modal */}
      <Modal visible={!!winSummary} transparent animationType="fade">
        <View style={styles.winBackdrop}>
          <Animated.View
            style={[
              styles.winCard,
              {
                backgroundColor: theme.isDark ? '#161C38' : '#FFFFFF',
                borderColor: theme.surfaceBorder,
                opacity: winCardOpacity,
                transform: [{ scale: winCardScale }],
              },
            ]}
          >
            <Text style={[styles.winEyebrow, { color: theme.success }]}>
              {levelConfig.isDaily
                ? 'DAILY CHALLENGE COMPLETE'
                : `LEVEL ${levelConfig.level} CLEARED`}
            </Text>
            <Text style={[styles.winTitle, { color: theme.textPrimary }]}>
              {winSummary?.stars === 3
                ? 'Flawless!'
                : winSummary?.stars === 2
                ? 'Well Done!'
                : 'Sorted!'}
            </Text>

            <View style={styles.starsRow}>
              {[1, 2, 3].map((s) => (
                <AnimatedStar
                  key={s}
                  index={s - 1}
                  filled={s <= (winSummary?.stars ?? 0)}
                  active={!!winSummary}
                  mutedColor={theme.textMuted}
                />
              ))}
            </View>

            <View
              style={[
                styles.rewardBox,
                { backgroundColor: theme.surface, borderColor: theme.surfaceBorder },
              ]}
            >
              <View style={styles.rewardLine}>
                <Text style={[styles.rewardLineLabel, { color: theme.textSecondary }]}>
                  Moves
                </Text>
                <Text style={[styles.rewardLineVal, { color: theme.textPrimary }]}>
                  {moves} (Par {levelConfig.parMoves})
                </Text>
              </View>
              <View style={styles.rewardLine}>
                <Text style={[styles.rewardLineLabel, { color: theme.textSecondary }]}>
                  Coins Earned
                </Text>
                <Text style={[styles.rewardLineVal, { color: '#FFD166' }]}>
                  +{totalWonCoins}
                </Text>
              </View>
              {winSummary && winSummary.streakBonus > 0 && (
                <View style={styles.rewardLine}>
                  <Text style={[styles.rewardLineLabel, { color: '#FF9E57' }]}>
                    🔥 Day {winSummary.newStreak} Streak Bonus
                  </Text>
                  <Text style={[styles.rewardLineVal, { color: '#FF9E57' }]}>
                    +{winSummary.streakBonus}
                  </Text>
                </View>
              )}
            </View>

            <Pressable onPress={onNextLevel} style={styles.winPrimaryWrap}>
              <LinearGradient
                colors={['#24D18F', '#14B37B']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.winPrimaryBtn}
              >
                <Text style={styles.winPrimaryText}>
                  {levelConfig.isDaily
                    ? 'Back to Home'
                    : `Next Level (${levelConfig.level + 1})`}
                </Text>
                <Ionicons name="arrow-forward" size={20} color="#052116" />
              </LinearGradient>
            </Pressable>

            <Pressable
              onPress={onDoubleRewardAd}
              style={[
                styles.winSecondaryBtn,
                { backgroundColor: theme.surfaceElevated, borderColor: theme.surfaceBorder },
              ]}
            >
              <Ionicons name="play-circle" size={18} color={theme.warning} />
              <Text style={[styles.winSecondaryText, { color: theme.textPrimary }]}>
                Watch Ad for +{ECONOMY.REWARDED_AD_COINS} Bonus Coins
              </Text>
            </Pressable>

            <Pressable onPress={onRestart} hitSlop={8}>
              <Text style={[styles.replayLink, { color: theme.textMuted }]}>
                Replay Level
              </Text>
            </Pressable>
          </Animated.View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  container: {
    flex: 1,
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 14,
    maxWidth: 520,
    width: '100%',
    alignSelf: 'center',
    justifyContent: 'space-between',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  roundBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  levelTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  levelTitle: {
    fontSize: 20,
    fontWeight: '900',
  },
  diffDot: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 99,
  },
  diffText: {
    color: '#0D1321',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  progressMeta: {
    fontSize: 12,
    fontWeight: '600',
  },
  coinBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 99,
    borderWidth: 1,
  },
  coinText: {
    fontSize: 14,
    fontWeight: '800',
  },
  statusArea: {
    minHeight: 38,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  tipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 99,
    borderWidth: 1,
  },
  toastText: {
    fontSize: 12,
    fontWeight: '700',
  },
  boardArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
  },
  tubeRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  toolbar: {
    flexDirection: 'row',
    gap: 10,
    paddingTop: 6,
  },
  toolBtn: {
    flex: 1,
    height: 64,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  toolBadge: {
    position: 'absolute',
    top: -6,
    right: -4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 99,
    minWidth: 22,
    alignItems: 'center',
  },
  toolBadgeText: {
    color: '#12141E',
    fontSize: 9,
    fontWeight: '900',
  },
  toolLabel: {
    fontSize: 11,
    fontWeight: '700',
  },
  winBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(5, 8, 22, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  winCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 28,
    padding: 24,
    borderWidth: 1,
    alignItems: 'center',
    gap: 14,
  },
  winEyebrow: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.4,
  },
  winTitle: {
    fontSize: 32,
    fontWeight: '900',
  },
  starsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginVertical: 4,
  },
  rewardBox: {
    width: '100%',
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    gap: 8,
  },
  rewardLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  rewardLineLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  rewardLineVal: {
    fontSize: 14,
    fontWeight: '800',
  },
  winPrimaryWrap: {
    width: '100%',
  },
  winPrimaryBtn: {
    height: 54,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  winPrimaryText: {
    color: '#052116',
    fontSize: 17,
    fontWeight: '900',
  },
  winSecondaryBtn: {
    width: '100%',
    height: 46,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  winSecondaryText: {
    fontSize: 13,
    fontWeight: '700',
  },
  replayLink: {
    fontSize: 13,
    fontWeight: '700',
    marginTop: 2,
  },
});
