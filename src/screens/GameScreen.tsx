import { Icon as Ionicons } from '../components/Icon';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useMemo, useRef } from 'react';
import {
  Animated,
  Easing,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { AdBanner } from '../components/AdBanner';
import { ConfettiBurst } from '../components/ConfettiBurst';
import { GlassTube, MOUTH_OFFSET_Y, vesselWrapperHeight } from '../components/GlassTube';
import { LivesHearts } from '../components/LivesHearts';
import { Mascot } from '../components/Mascot';
import { hiddenPeekSeed } from '../engine/hiddenVisibility';
import { TIER_LABEL } from '../engine/levelGenerator';
import { TIER_COLORS } from './LevelsScreen';
import { LIQUID_COLORS } from '../constants/colors';
import { ECONOMY } from '../constants/ads';
import type { HintMove } from '../engine/hintSolver';
import { countCompletedTubes, hasAnyValidMove } from '../engine/puzzleEngine';
import type { ColorId, GameMode, GameTheme, LevelConfig, Tube, VesselShape } from '../engine/types';

export interface PourAnimation {
  id: number;
  from: number;
  to: number;
  color: ColorId;
  count: number;
  sourceTube: Tube;
}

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
  lives: number;
  livesMsUntilNext: number;
  adsRemoved: boolean;
  colorblindMode: boolean;
  winSummary: WinSummary | null;
  statusBanner: string | null;
  /** Active pour animation (input locked while set). */
  pouring: PourAnimation | null;
  /** Index of the still-locked vine bottle, or -1. */
  vineLockedIndex: number;
  /** Solver-proven dead end (no useful moves / unsolvable). */
  isStuck?: boolean;
  renderStyle: 'liquid' | 'balls';
  gameMode: GameMode;
  vessel: VesselShape;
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
  lives,
  livesMsUntilNext,
  adsRemoved,
  colorblindMode,
  winSummary,
  statusBanner,
  pouring,
  vineLockedIndex,
  isStuck = false,
  renderStyle,
  gameMode,
  vessel,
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
    () =>
      !winSummary &&
      !pouring &&
      (isStuck || !hasAnyValidMove(tubes, vineLockedIndex)),
    [tubes, winSummary, pouring, vineLockedIndex, isStuck]
  );
  const completedCount = useMemo(() => countCompletedTubes(tubes), [tubes]);

  // Split tubes cleanly into 1 or 2 balanced rows
  const { rows, tubeWidth, tubeHeight, gap } = useMemo(() => {
    const count = tubes.length;
    // 1 row up to 5 tubes, 2 rows up to 10, then 3 neat rows for the
    // big endgame boards (up to 14 tubes).
    const rowCount = count <= 5 ? 1 : count <= 10 ? 2 : 3;
    const perRow = Math.ceil(count / rowCount);
    const rowList: number[][] = [];
    for (let r = 0; r < rowCount; r++) {
      const start = r * perRow;
      if (start >= count) break;
      rowList.push(
        Array.from({ length: Math.min(perRow, count - start) }, (_, i) => start + i)
      );
    }
    const maxPerRow = Math.max(...rowList.map((r) => r.length));
    const computedGap = maxPerRow >= 6 ? 9 : maxPerRow === 5 ? 13 : 18;
    const rawWidth = Math.floor(
      (boardMaxWidth - computedGap * (maxPerRow - 1) - 10) / maxPerRow
    );
    const clampedW = Math.max(33, Math.min(58, rawWidth));
    const maxHeightForRows =
      rowList.length === 1
        ? Math.min(200, Math.floor(windowHeight * 0.34))
        : rowList.length === 2
          ? Math.min(156, Math.floor(windowHeight * 0.21))
          : Math.min(122, Math.floor(windowHeight * 0.145));
    const clampedH = Math.max(92, Math.min(maxHeightForRows, Math.round(clampedW * 2.85)));
    return {
      rows: rowList,
      tubeWidth: clampedW,
      tubeHeight: clampedH,
      gap: computedGap,
    };
  }, [tubes.length, boardMaxWidth, windowHeight]);

  // Board geometry for the pour overlay (deterministic, no measuring).
  const tubeTotalH = vesselWrapperHeight(tubeHeight, vessel);
  const boardW = Math.max(...rows.map((r) => r.length)) * (tubeWidth + gap) - gap;
  const boardH = rows.length * tubeTotalH + (rows.length - 1) * 12;
  const tubePos = (idx: number) => {
    for (let r = 0; r < rows.length; r++) {
      const c = rows[r].indexOf(idx);
      if (c >= 0) {
        const rowW = rows[r].length * (tubeWidth + gap) - gap;
        return {
          x: (boardW - rowW) / 2 + c * (tubeWidth + gap),
          y: r * (tubeTotalH + 12),
        };
      }
    }
    return { x: 0, y: 0 };
  };

  // Shared stream progress: overlay drives it, target tube fills from it.
  const streamProgress = useRef(new Animated.Value(0)).current;

  const diffColor = TIER_COLORS[levelConfig.tier];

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
              {!levelConfig.isDaily && (
                <View style={[styles.diffDot, { backgroundColor: diffColor }]}>
                  <Text style={[styles.diffText, { color: '#FFFFFF' }]}>
                    {TIER_LABEL[levelConfig.tier]}
                  </Text>
                </View>
              )}
              {levelConfig.special === 'hidden' && (
                <View style={[styles.diffDot, { backgroundColor: '#9B6BFF' }]}>
                  <Text style={[styles.diffText, { color: '#FFFFFF' }]}>? HIDDEN</Text>
                </View>
              )}
              {levelConfig.special === 'vine' && (
                <View style={[styles.diffDot, { backgroundColor: '#2FA85C' }]}>
                  <Text style={[styles.diffText, { color: '#FFFFFF' }]}>VINE</Text>
                </View>
              )}
              {renderStyle === 'balls' && (
                <View style={[styles.diffDot, { backgroundColor: theme.accent }]}>
                  <Text style={[styles.diffText, { color: '#FFFFFF' }]}>BALLS</Text>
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

        <View style={styles.livesRow}>
          <LivesHearts theme={theme} lives={lives} msUntilNext={livesMsUntilNext} size={15} />
        </View>

        {/* Star progress vs par */}
        <StarProgressBar
          theme={theme}
          moves={moves}
          par={levelConfig.parMoves}
          sorted={completedCount}
          total={levelConfig.colorCount}
        />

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
                No useful moves left — Undo, watch ad for +1 Tube, or Restart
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
            <HintText
              key={selectedTube !== null ? 'pour' : 'pick'}
              text={
                selectedTube !== null
                  ? 'Tap a matching color or empty tube to pour'
                  : 'Tap a tube to pick it up'
              }
              color={theme.textMuted}
            />
          )}
        </View>

        {/* Play Board */}
        <View style={styles.boardArea}>
         <View style={{ width: boardW, height: boardH }}>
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
                  hiddenPeekSeed={hiddenPeekSeed(levelConfig.level, gameMode, idx)}
                  renderStyle={renderStyle}
                  vessel={vessel}
                  vine={levelConfig.special === 'vine' && levelConfig.vineTubeIndex === idx}
                  vineLocked={vineLockedIndex === idx}
                  ghost={pouring?.from === idx}
                  incoming={
                    pouring?.to === idx
                      ? { color: pouring.color, count: pouring.count, progress: streamProgress }
                      : undefined
                  }
                  disabled={!!winSummary || !!pouring}
                  onPress={() => onTubePress(idx)}
                />
              ))}
            </View>
          ))}
          {pouring && (
            <PourOverlay
              key={pouring.id}
              pouring={pouring}
              streamProgress={streamProgress}
              fromPos={tubePos(pouring.from)}
              toPos={tubePos(pouring.to)}
              targetTube={tubes[pouring.to]}
              boardW={boardW}
              tubeWidth={tubeWidth}
              tubeHeight={tubeHeight}
              theme={theme}
              colorblindMode={colorblindMode}
              hiddenMode={levelConfig.special === 'hidden'}
              hiddenPeekSeed={hiddenPeekSeed(levelConfig.level, gameMode, pouring.from)}
              renderStyle={renderStyle}
              vessel={vessel}
            />
          )}
         </View>
        </View>

        {/* Action Toolbar */}
        <View style={styles.toolbar}>
          {/* Undo */}
          <Pressable
            onPress={onUndo}
            disabled={!canUndo || !!winSummary || !!pouring}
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
            disabled={!!winSummary || !!pouring}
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
            disabled={!extraTubeAvailable || !!winSummary || !!pouring}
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
            <Text style={[styles.toolLabel, { color: theme.textSecondary }]}>+Tube · Ad</Text>
          </Pressable>

          {/* Restart */}
          <Pressable
            onPress={onRestart}
            disabled={!!winSummary || !!pouring}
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
            <Mascot theme={theme} size={64} happy={!!winSummary} />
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
                  {levelConfig.isDaily ? 'Back to Home' : 'Continue to Map'}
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

            <View style={styles.winLinksRow}>
              <Pressable onPress={onRestart} hitSlop={8}>
                <Text style={[styles.replayLink, { color: theme.textMuted }]}>
                  Replay Level
                </Text>
              </Pressable>
              {!levelConfig.isDaily && (
                <Pressable onPress={onBack} hitSlop={8}>
                  <Text style={[styles.replayLink, { color: theme.textMuted }]}>Home</Text>
                </Pressable>
              )}
            </View>
          </Animated.View>
        </View>
      </Modal>
    </View>
  );
}

/** Single hint line; keyed by state so the old text unmounts before the
 *  new one fades in — the two hints can never overlap. */
function HintText({ text, color }: { text: string; color: string }) {
  const opacity = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(opacity, {
      toValue: 1,
      duration: 180,
      useNativeDriver: true,
    }).start();
  }, [opacity]);
  return (
    <Animated.Text
      numberOfLines={1}
      adjustsFontSizeToFit
      style={[styles.tipText, { color, opacity }]}
    >
      {text}
    </Animated.Text>
  );
}

function StarProgressBar({
  theme,
  moves,
  par,
  sorted,
  total,
}: {
  theme: GameTheme;
  moves: number;
  par: number;
  sorted: number;
  total: number;
}) {
  // Fill blends sorted progress with staying near par; stars light up at
  // the 1/2/3-star thresholds from calculateStars.
  const sortedFrac = total > 0 ? sorted / total : 0;
  const parFrac = Math.max(0, 1 - Math.max(0, moves - par) / Math.max(1, par));
  const fill = Math.min(1, sortedFrac * 0.75 + parFrac * 0.25 * (sortedFrac > 0 ? 1 : 0.4));
  const twoStarLimit = Math.ceil(par * 1.45) + 2;
  const starsLit = moves <= par ? 3 : moves <= twoStarLimit ? 2 : 1;
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(anim, { toValue: fill, duration: 380, useNativeDriver: false }).start();
  }, [fill, anim]);
  return (
    <View style={styles.starBarWrap}>
      <View
        style={[
          styles.starBarTrack,
          { backgroundColor: theme.surface, borderColor: theme.surfaceBorder },
        ]}
      >
        <Animated.View
          style={{
            height: '100%',
            borderRadius: 99,
            backgroundColor: '#FFC94D',
            width: anim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }),
          }}
        />
      </View>
      <View style={styles.starBarStars}>
        {[1, 2, 3].map((s) => (
          <Ionicons
            key={s}
            name={s <= starsLit ? 'star' : 'star-outline'}
            size={17}
            color={s <= starsLit ? '#FFD166' : theme.textMuted}
          />
        ))}
      </View>
    </View>
  );
}

/** Phased pour timeline (ms). Phases overlap slightly so motion never
 *  stops dead between lift/travel/tilt/stream/return. */
export function pourTimeline(count: number) {
  const streamDur = Math.min(540, 320 + 70 * Math.max(0, count - 1));
  const lift = { delay: 0, dur: 140 };
  const travel = { delay: 70, dur: 240 };
  const tilt = { delay: 280, dur: 220 };
  const stream = { delay: 480, dur: streamDur };
  const untilt = { delay: stream.delay + stream.dur - 30, dur: 200 };
  const ret = { delay: untilt.delay + 110, dur: 230 };
  const settle = { delay: ret.delay + 200, dur: 110 };
  return { lift, travel, tilt, stream, untilt, ret, settle, total: settle.delay + settle.dur };
}

export function pourDurationMs(count: number): number {
  return pourTimeline(count).total;
}

function PourOverlay({
  pouring,
  streamProgress,
  fromPos,
  toPos,
  targetTube,
  boardW,
  tubeWidth,
  tubeHeight,
  theme,
  colorblindMode,
  hiddenMode,
  hiddenPeekSeed,
  renderStyle,
  vessel,
}: {
  pouring: PourAnimation;
  streamProgress: Animated.Value;
  fromPos: { x: number; y: number };
  toPos: { x: number; y: number };
  targetTube: Tube;
  boardW: number;
  tubeWidth: number;
  tubeHeight: number;
  theme: GameTheme;
  colorblindMode: boolean;
  hiddenMode: boolean;
  hiddenPeekSeed: string;
  renderStyle: 'liquid' | 'balls';
  vessel: VesselShape;
}) {
  const liftP = useRef(new Animated.Value(0)).current;
  const travelP = useRef(new Animated.Value(0)).current;
  const tiltP = useRef(new Animated.Value(0)).current;
  const returnP = useRef(new Animated.Value(0)).current;
  const settleP = useRef(new Animated.Value(0)).current;

  const tl = pourTimeline(pouring.count);

  useEffect(() => {
    [liftP, travelP, tiltP, returnP, settleP].forEach((v) => v.setValue(0));
    streamProgress.setValue(0);
    const track = (
      value: Animated.Value,
      delay: number,
      dur: number,
      toValue: number,
      easing: (t: number) => number
    ) =>
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(value, { toValue, duration: dur, easing, useNativeDriver: true }),
      ]);
    const anim = Animated.parallel([
      track(liftP, tl.lift.delay, tl.lift.dur, 1, Easing.out(Easing.cubic)),
      track(travelP, tl.travel.delay, tl.travel.dur, 1, Easing.inOut(Easing.cubic)),
      // Tilt up, hold through the stream, then untilt on the same value.
      Animated.sequence([
        Animated.delay(tl.tilt.delay),
        Animated.timing(tiltP, {
          toValue: 1,
          duration: tl.tilt.dur,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.delay(Math.max(0, tl.untilt.delay - (tl.tilt.delay + tl.tilt.dur))),
        Animated.timing(tiltP, {
          toValue: 0,
          duration: tl.untilt.dur,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
      // Stream progress drives drain + fill heights, so it cannot use
      // the native driver.
      Animated.sequence([
        Animated.delay(tl.stream.delay),
        Animated.timing(streamProgress, {
          toValue: 1,
          duration: tl.stream.dur,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: false,
        }),
      ]),
      track(returnP, tl.ret.delay, tl.ret.dur, 1, Easing.inOut(Easing.cubic)),
      track(settleP, tl.settle.delay, tl.settle.dur, 1, Easing.out(Easing.quad)),
    ]);
    anim.start();
    return () => anim.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pouring.id]);

  // ---- Mouth-pivot geometry -------------------------------------------------
  // The clone wrapper is W x H; its mouth (lip centre) sits at local
  // (W/2, MOUTH_OFFSET_Y), i.e. d px above the wrapper centre. RN rotates
  // about the centre, so while tilting by theta we translate by
  // (-dir*d*sin(theta), d*(cos(theta)-1)) — exactly cancelling the mouth's
  // arc around the centre. The mouth therefore stays pinned at point P
  // for the whole tilt, directly above the target mouth.
  const W = tubeWidth;
  const H = vesselWrapperHeight(tubeHeight, vessel);
  const d = H / 2 - MOUTH_OFFSET_Y;
  const fromCx = fromPos.x + W / 2;
  const toCx = toPos.x + W / 2;
  const dx = toCx - fromCx;
  const dir = dx > 4 ? 1 : dx < -4 ? -1 : toCx < boardW / 2 ? 1 : -1;
  const TILT_DEG = 102;
  const tiltRad = (TILT_DEG * Math.PI) / 180;

  const targetMouth = { x: toCx, y: toPos.y + MOUTH_OFFSET_Y };
  // Keep the tilted bottle's base on screen. Near a board edge the clone
  // scales down a little during travel and the mouth point shifts toward
  // the pour direction (stream is drawn mouth->target, so it still lands
  // dead centre); the stream gap grows with the shift so the stream
  // never slants steeply.
  const baseLen = tubeHeight + 17;
  const extent = Math.sin(tiltRad) * baseLen;
  const room =
    dir > 0 ? targetMouth.x + 16 + 2 : boardW + 2 - (targetMouth.x - 16);
  const pourScale = Math.max(0.78, Math.min(1, room / extent));
  const baseX = targetMouth.x - dir * extent * pourScale;
  let shift = 0;
  if (baseX < -2) shift = Math.min(28, -2 - baseX);
  if (baseX > boardW + 2) shift = -Math.min(28, baseX - (boardW + 2));
  const P = {
    x: targetMouth.x + shift,
    y: targetMouth.y - (44 + Math.abs(shift) * 0.8),
  };
  const dEff = d * pourScale;

  // Clone start pose exactly matches the selected bottle (lifted 14px).
  const start = { x: fromPos.x, y: fromPos.y - 14 };
  const liftDelta = { x: 0, y: -22 };
  // Upright hover: mouth exactly at P (clone scaled about its centre,
  // so centre sits dEff below P).
  const hover = { x: P.x - W / 2, y: P.y + dEff - H / 2 };
  const travelDelta = {
    x: hover.x - (start.x + liftDelta.x),
    y: hover.y - (start.y + liftDelta.y),
  };
  const home = { x: fromPos.x, y: fromPos.y };
  const returnDelta = { x: home.x - hover.x, y: home.y - hover.y };
  const travelDist = Math.hypot(travelDelta.x, travelDelta.y);
  const bulge = Math.max(14, Math.min(40, travelDist * 0.14));
  const returnBulge = Math.max(10, Math.min(30, Math.hypot(returnDelta.x, returnDelta.y) * 0.12));

  const arcY = (p: Animated.Value, deltaY: number, arc: number) =>
    p.interpolate({
      inputRange: [0, 0.25, 0.5, 0.75, 1],
      outputRange: [0, 1, 2, 3, 4].map((i) => {
        const t = i / 4;
        return deltaY * t - arc * 4 * t * (1 - t);
      }),
    });

  // Tilt compensation sampled along the arc (mouth pinned at P).
  const tiltSteps = Array.from({ length: 9 }, (_, i) => i / 8);
  const tiltCompX = tiltP.interpolate({
    inputRange: tiltSteps,
    outputRange: tiltSteps.map((t) => -dir * dEff * Math.sin(tiltRad * t)),
  });
  const tiltCompY = tiltP.interpolate({
    inputRange: tiltSteps,
    outputRange: tiltSteps.map((t) => dEff * (Math.cos(tiltRad * t) - 1)),
  });

  const translateX = Animated.add(
    start.x,
    Animated.add(
      travelP.interpolate({ inputRange: [0, 1], outputRange: [0, travelDelta.x] }),
      Animated.add(
        tiltCompX,
        returnP.interpolate({ inputRange: [0, 1], outputRange: [0, returnDelta.x] })
      )
    )
  );
  const translateY = Animated.add(
    start.y,
    Animated.add(
      liftP.interpolate({ inputRange: [0, 1], outputRange: [0, liftDelta.y] }),
      Animated.add(
        arcY(travelP, travelDelta.y, bulge),
        Animated.add(tiltCompY, arcY(returnP, returnDelta.y, returnBulge))
      )
    )
  );
  const settleY = settleP.interpolate({
    inputRange: [0, 0.45, 1],
    outputRange: [0, 3, 0],
  });
  const rotate = tiltP.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', `${dir * TILT_DEG}deg`],
  });
  const scale = Animated.multiply(
    Animated.multiply(
      liftP.interpolate({ inputRange: [0, 1], outputRange: [1.025, 1] }),
      Animated.multiply(
        travelP.interpolate({ inputRange: [0, 1], outputRange: [1, pourScale] }),
        returnP.interpolate({
          inputRange: [0, 1],
          outputRange: [1, 1 / pourScale],
        })
      )
    ),
    settleP.interpolate({ inputRange: [0, 0.45, 1], outputRange: [1, 0.985, 1] })
  );

  // ---- Stream geometry: mouth lip -> INSIDE target bottle ----
  // Endpoint extends below the rim/neck down to the liquid surface inside
  // the target bottle (mid-pour level), so the stream visibly pours INTO
  // the bottle instead of landing on the cap. Splash sits at that surface.
  const spec = LIQUID_COLORS[pouring.color];
  const segmentH = (tubeHeight - 16) / 4;
  const surfaceLayers = Math.min(4, targetTube.length + pouring.count / 2);
  const bottleBottomY = toPos.y + H - 15; // wrapper minus ground shadow
  const streamEnd = {
    x: targetMouth.x,
    y: Math.max(targetMouth.y + 30, bottleBottomY - surfaceLayers * segmentH),
  };
  const sdx = streamEnd.x - P.x;
  const sdy = streamEnd.y - P.y;
  const streamLen = Math.hypot(sdx, sdy);
  const streamAngle = (Math.atan2(sdy, sdx) * 180) / Math.PI;
  const streamMid = { x: (P.x + streamEnd.x) / 2, y: (P.y + streamEnd.y) / 2 };
  const streamOpacity = streamProgress.interpolate({
    inputRange: [0, 0.07, 0.86, 1],
    outputRange: [0, 1, 1, 0],
  });
  const streamThick = streamProgress.interpolate({
    inputRange: [0, 0.1, 0.78, 1],
    outputRange: [0.25, 1, 1, 0.3],
  });
  const streamWobble = streamProgress.interpolate({
    inputRange: [0, 0.2, 0.4, 0.6, 0.8, 1],
    outputRange: [0, 1.2, -1.2, 1, -0.6, 0],
  });
  const splashScale = streamProgress.interpolate({
    inputRange: [0, 0.12, 0.5, 0.9, 1],
    outputRange: [0.4, 1.15, 0.95, 1.1, 0.5],
  });

  const ballSize = Math.min(20, W * 0.36);

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { zIndex: 30 }]}>
      {/* Liquid stream from tilted mouth lip into target mouth */}
      {renderStyle === 'liquid' && (
        <>
          <Animated.View
            style={{
              position: 'absolute',
              left: streamMid.x - streamLen / 2,
              top: streamMid.y - 5.5,
              width: streamLen,
              height: 11,
              borderRadius: 6,
              opacity: streamOpacity,
              transform: [
                { translateY: streamWobble },
                { rotate: `${streamAngle}deg` },
                { scaleY: streamThick },
              ],
              shadowColor: spec.main,
              shadowOffset: { width: 0, height: 0 },
              shadowOpacity: 0.65,
              shadowRadius: 5,
            }}
          >
            <LinearGradient
              colors={[spec.top, spec.main, spec.bottom]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={{ flex: 1, borderRadius: 6 }}
            />
          </Animated.View>
          {/* Bright core of the stream */}
          <Animated.View
            style={{
              position: 'absolute',
              left: streamMid.x - streamLen / 2,
              top: streamMid.y - 2,
              width: streamLen,
              height: 4,
              borderRadius: 2,
              backgroundColor: 'rgba(255,255,255,0.55)',
              opacity: streamOpacity,
              transform: [
                { translateY: streamWobble },
                { rotate: `${streamAngle}deg` },
                { scaleY: streamThick },
              ],
            }}
          />
          {/* Splash where the stream lands */}
          <Animated.View
            style={{
              position: 'absolute',
              left: streamEnd.x - 17,
              top: streamEnd.y - 5,
              width: 34,
              height: 11,
              borderRadius: 99,
              backgroundColor: spec.main,
              opacity: streamOpacity,
              transform: [{ scaleX: splashScale }],
            }}
          />
          {/* Splash droplets bouncing at the landing point */}
          {[-14, -6, 5, 13].map((dx, i) => (
            <Animated.View
              key={`drop-${i}`}
              style={{
                position: 'absolute',
                left: streamEnd.x + dx - 2.5,
                top: streamEnd.y - 6,
                width: 5,
                height: 5,
                borderRadius: 3,
                backgroundColor: spec.top,
                opacity: streamOpacity,
                transform: [
                  {
                    translateY: streamProgress.interpolate({
                      inputRange: [0, 0.3, 0.55, 0.8, 1],
                      outputRange: [0, -9 - (i % 2) * 5, -2, -8, 0],
                    }),
                  },
                  { scale: splashScale },
                ],
              }}
            />
          ))}
        </>
      )}

      {/* Falling balls along the same mouth -> target path */}
      {renderStyle === 'balls' &&
        Array.from({ length: pouring.count }, (_, i) => {
          const n = pouring.count;
          const s = (i / n) * 0.72;
          const e = s + 0.28;
          const mid = (s + e) / 2;
          return (
            <Animated.View
              key={i}
              style={{
                position: 'absolute',
                left: -ballSize / 2,
                top: -ballSize / 2,
                width: ballSize,
                height: ballSize,
                borderRadius: 99,
                opacity: streamProgress.interpolate({
                  inputRange: [0, s, s + 0.03, e - 0.03, e, 1].filter(
                    (v, j, a) => j === 0 || v > a[j - 1]
                  ),
                  outputRange: [0, 0, 1, 1, 0, 0].slice(
                    0,
                    [0, s, s + 0.03, e - 0.03, e, 1].filter(
                      (v, j, a) => j === 0 || v > a[j - 1]
                    ).length
                  ),
                  extrapolate: 'clamp',
                }),
                transform: [
                  {
                    translateX: streamProgress.interpolate({
                      inputRange: [s, e],
                      outputRange: [P.x, targetMouth.x],
                      extrapolate: 'clamp',
                    }),
                  },
                  {
                    translateY: streamProgress.interpolate({
                      inputRange: [s, mid, e],
                      outputRange: [P.y, P.y + sdy * 0.32, targetMouth.y],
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
                style={{ flex: 1, borderRadius: 99 }}
              />
            </Animated.View>
          );
        })}

      {/* The pouring bottle clone */}
      <Animated.View
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          zIndex: 20,
          transform: [
            { translateX },
            { translateY: Animated.add(translateY, settleY) },
            { rotate },
            { scale },
          ],
        }}
      >
        <GlassTube
          tube={pouring.sourceTube}
          width={tubeWidth}
          height={tubeHeight}
          theme={theme}
          isSelected={false}
          highlight
          staticPose
          liquidTilt={{ progress: tiltP, dir }}
          drain={{ count: pouring.count, progress: streamProgress }}
          colorblindMode={colorblindMode}
          hiddenMode={hiddenMode}
          hiddenPeekSeed={hiddenPeekSeed}
          renderStyle={renderStyle}
          vessel={vessel}
          disabled
          onPress={() => {}}
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  livesRow: { alignItems: 'center', marginBottom: 2 },
  root: {
    flex: 1,
  },
  container: {
    zIndex: 2,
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
  starBarWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 8,
    paddingHorizontal: 4,
  },
  starBarTrack: {
    flex: 1,
    height: 10,
    borderRadius: 99,
    borderWidth: 1,
    overflow: 'hidden',
  },
  starBarStars: {
    flexDirection: 'row',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 99,
    backgroundColor: 'rgba(10,14,32,0.45)',
  },
  statusArea: {
    height: 38,
    overflow: 'hidden',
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
    // Extra top room: hint FROM/HERE pills sit above the first row and
    // must never overlap the status/hint text above the board.
    paddingTop: 34,
    paddingBottom: 10,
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
  winLinksRow: { flexDirection: 'row', gap: 28, justifyContent: 'center' },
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
