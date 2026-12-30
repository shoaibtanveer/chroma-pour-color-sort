import { Icon as Ionicons } from '../components/Icon';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AdBanner } from '../components/AdBanner';
import { GlassTube } from '../components/GlassTube';
import { LivesHearts } from '../components/LivesHearts';
import { Mascot } from '../components/Mascot';
import { getDifficultyTier, TIER_LABEL } from '../engine/levelGenerator';
import { TIER_COLORS } from './LevelsScreen';
import { getModeProgress } from '../services/progress';
import type { GameMode, GameTheme, PersistedState, Tube } from '../engine/types';

interface HomeScreenProps {
  theme: GameTheme;
  state: PersistedState;
  onPlay: () => void;
  onOpenLevels: () => void;
  onOpenShop: () => void;
  onOpenSettings: () => void;
  gameMode: GameMode;
  onSelectMode: (mode: GameMode) => void;
  onPlayDaily: () => void;
  dailyCompleted: boolean;
  livesMsUntilNext: number;
  onLivesPress: () => void;
}

const MODES: Array<{ id: GameMode; label: string; blurb: string; icon: string }> = [
  { id: 'classic', label: 'Classic', blurb: 'The normal game', icon: 'flask' },
  { id: 'challenge', label: 'Challenge', blurb: 'More colours, 1 spare tube', icon: 'flame' },
  { id: 'relax', label: 'Relax', blurb: 'Calm, 2 spare tubes', icon: 'leaf' },
  { id: 'balls', label: 'Balls', blurb: 'Glossy balls instead of liquid', icon: 'color-fill' },
];

const HERO_TUBES: Tube[] = [
  ['coral', 'coral', 'amber', 'amber'],
  ['sky', 'sky', 'sky', 'sky'],
  ['violet', 'emerald', 'emerald', 'violet'],
  ['amber', 'coral', 'violet', 'emerald'],
];

export function HomeScreen({
  theme,
  state,
  onPlay,
  onOpenLevels,
  onOpenShop,
  onOpenSettings,
  gameMode,
  onSelectMode,
  onPlayDaily,
  dailyCompleted,
  livesMsUntilNext,
  onLivesPress,
}: HomeScreenProps) {
  const progress = getModeProgress(state, gameMode);
  const nextTier = getDifficultyTier(progress.currentLevel);
  const totalStars = Object.values(progress.levelStars).reduce((sum, s) => sum + s, 0);
  const clearedInMode = Object.keys(progress.levelStars).length;

  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Top bar */}
        <View style={styles.topBar}>
          <View
            style={[
              styles.pill,
              { backgroundColor: theme.surface, borderColor: theme.surfaceBorder },
            ]}
          >
            <Ionicons name="ellipse" size={11} color="#FFD166" />
            <Text style={[styles.pillText, { color: theme.textPrimary }]}>{state.coins}</Text>
          </View>

          <Pressable
            onPress={onLivesPress}
            style={[
              styles.pill,
              { backgroundColor: theme.surface, borderColor: theme.surfaceBorder },
            ]}
            accessibilityLabel="View lives"
          >
            <LivesHearts theme={theme} lives={state.lives} msUntilNext={livesMsUntilNext} size={14} />
          </Pressable>

          <View style={styles.topRight}>
            <Pressable
              onPress={onOpenShop}
              style={[
                styles.iconPill,
                { backgroundColor: theme.surface, borderColor: theme.surfaceBorder },
              ]}
              accessibilityLabel="Open shop and themes"
            >
              <Ionicons name="color-palette" size={18} color={theme.textPrimary} />
            </Pressable>
            <Pressable
              onPress={onOpenSettings}
              style={[
                styles.iconPill,
                { backgroundColor: theme.surface, borderColor: theme.surfaceBorder },
              ]}
              accessibilityLabel="Open settings"
            >
              <Ionicons name="settings-sharp" size={18} color={theme.textPrimary} />
            </Pressable>
          </View>
        </View>

        {/* Brand */}
        <View style={styles.heroHeader}>
          <View style={[styles.taglineBadge, { backgroundColor: theme.badgeBg }]}>
            <Text style={[styles.taglineText, { color: theme.accent }]}>
              COLOR SORT PUZZLE
            </Text>
          </View>
          <Mascot theme={theme} size={62} />
          <Text style={[styles.title, { color: theme.textPrimary }]}>Chroma Pour</Text>
          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
            Sort every vial to match. Calm, tactile, and endlessly solvable.
          </Text>
        </View>

        {/* Showcase tubes */}
        <View
          style={[
            styles.showcaseCard,
            {
              backgroundColor: theme.surface,
              borderColor: theme.surfaceBorder,
            },
          ]}
        >
          <View style={styles.showcaseRow}>
            {HERO_TUBES.map((tube, idx) => (
              <GlassTube
                key={idx}
                tube={tube}
                width={48}
                height={128}
                theme={theme}
                isSelected={idx === 2}
                colorblindMode={state.colorblindMode}
                renderStyle={gameMode === 'balls' ? 'balls' : 'liquid'}
                vessel={state.selectedVessel}
                onPress={() => {}}
              />
            ))}
          </View>
        </View>

        {/* Stats row */}
        <View style={styles.statsRow}>
          <View
            style={[
              styles.statCard,
              { backgroundColor: theme.surface, borderColor: theme.surfaceBorder },
            ]}
          >
            <Ionicons name="flame" size={20} color="#FF8438" />
            <Text style={[styles.statValue, { color: theme.textPrimary }]}>
              {state.streak}
            </Text>
            <Text style={[styles.statLabel, { color: theme.textMuted }]}>Day Streak</Text>
          </View>

          <View
            style={[
              styles.statCard,
              { backgroundColor: theme.surface, borderColor: theme.surfaceBorder },
            ]}
          >
            <Ionicons name="star" size={20} color="#FFD166" />
            <Text style={[styles.statValue, { color: theme.textPrimary }]}>
              {totalStars}
            </Text>
            <Text style={[styles.statLabel, { color: theme.textMuted }]}>Stars</Text>
          </View>

          <View
            style={[
              styles.statCard,
              { backgroundColor: theme.surface, borderColor: theme.surfaceBorder },
            ]}
          >
            <Ionicons name="trophy" size={20} color={theme.success} />
            <Text style={[styles.statValue, { color: theme.textPrimary }]}>
              {clearedInMode}
            </Text>
            <Text style={[styles.statLabel, { color: theme.textMuted }]}>Cleared</Text>
          </View>
        </View>

        {/* Game mode selector */}
        <View style={styles.modeRow}>
          {MODES.map((mode) => {
            const selected = gameMode === mode.id;
            return (
              <Pressable
                key={mode.id}
                onPress={() => onSelectMode(mode.id)}
                style={[
                  styles.modeCard,
                  {
                    backgroundColor: selected ? theme.accent : theme.surface,
                    borderColor: selected ? theme.accent : theme.surfaceBorder,
                  },
                ]}
                accessibilityLabel={`Select ${mode.label} mode`}
              >
                <Ionicons
                  name={mode.icon as never}
                  size={20}
                  color={selected ? '#FFFFFF' : theme.textPrimary}
                />
                <Text
                  style={[
                    styles.modeLabel,
                    { color: selected ? '#FFFFFF' : theme.textPrimary },
                  ]}
                >
                  {mode.label}
                </Text>
                <Text
                  style={[
                    styles.modeBlurb,
                    { color: selected ? '#EDEBFF' : theme.textMuted },
                  ]}
                >
                  {mode.blurb}
                </Text>
                <Text
                  style={[
                    styles.modeLevel,
                    { color: selected ? '#FFFFFF' : theme.accent },
                  ]}
                >
                  Level {getModeProgress(state, mode.id).currentLevel}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Primary Play CTA */}
        <Pressable
          onPress={onPlay}
          style={({ pressed }) => [
            styles.playPressable,
            { transform: [{ scale: pressed ? 0.97 : 1 }] },
          ]}
        >
          <LinearGradient
            colors={
              theme.isDark
                ? ['#6C7BFF', '#9B6BFF']
                : ['#FF6B57', '#FF9357']
            }
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.playButton, { shadowColor: theme.accentGlow }]}
          >
            <Ionicons name="play" size={22} color="#FFFFFF" />
            <Text style={styles.playText}>Play Level {progress.currentLevel}</Text>
            <View style={[styles.tierChip, { backgroundColor: TIER_COLORS[nextTier] }]}>
              <Text style={styles.tierChipText}>{TIER_LABEL[nextTier]}</Text>
            </View>
          </LinearGradient>
        </Pressable>

        {/* Secondary actions */}
        <View style={styles.secondaryRow}>
          <Pressable
            onPress={onOpenLevels}
            style={({ pressed }) => [
              styles.secondaryBtn,
              {
                backgroundColor: theme.surfaceElevated,
                borderColor: theme.surfaceBorder,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <Ionicons name="grid" size={18} color={theme.textPrimary} />
            <Text style={[styles.secondaryBtnText, { color: theme.textPrimary }]}>
              Levels
            </Text>
          </Pressable>

          <Pressable
            onPress={onOpenShop}
            style={({ pressed }) => [
              styles.secondaryBtn,
              {
                backgroundColor: theme.surfaceElevated,
                borderColor: theme.surfaceBorder,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <Ionicons name="sparkles" size={18} color={theme.warning} />
            <Text style={[styles.secondaryBtnText, { color: theme.textPrimary }]}>
              {state.adsRemoved ? 'Themes' : 'Shop & Ads'}
            </Text>
          </Pressable>
        </View>

        {/* Daily Challenge */}
        <Pressable
          onPress={onPlayDaily}
          style={({ pressed }) => [
            styles.dailyCard,
            {
              backgroundColor: theme.surfaceElevated,
              borderColor: dailyCompleted ? theme.success : theme.warning,
              opacity: pressed ? 0.88 : 1,
            },
          ]}
          accessibilityLabel="Play today's Daily Challenge"
        >
          <View
            style={[
              styles.dailyIcon,
              { backgroundColor: dailyCompleted ? theme.success : theme.warning },
            ]}
          >
            <Ionicons
              name={dailyCompleted ? 'checkmark' : 'sunny'}
              size={20}
              color="#171204"
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.dailyTitle, { color: theme.textPrimary }]}>
              Daily Challenge
            </Text>
            <Text style={[styles.dailySub, { color: theme.textMuted }]}>
              {dailyCompleted
                ? 'Completed today — play again for practice'
                : 'One board for everyone today · +100 coins'}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={theme.textMuted} />
        </Pressable>

        {/* How to play */}
        <View
          style={[
            styles.howCard,
            { backgroundColor: theme.surface, borderColor: theme.surfaceBorder },
          ]}
        >
          <Text style={[styles.howTitle, { color: theme.textPrimary }]}>
            How to play
          </Text>
          <Text style={[styles.howText, { color: theme.textSecondary }]}>
            Tap a tube, then tap another tube to pour. You can only pour onto
            the same colour or into an empty tube. Sort every tube into a
            single colour to win. Every 5th level from level 10 is a Hidden
            Colours level — most layers below the top show as ?, with one
            or two random layers peeked as clues.
            Every 7th level from level 14 has a Vine bottle, locked until
            you complete any one tube. Levels repeat Normal, Normal, Hard,
            Super Hard — Hard pays +50% coins, Super Hard double. You have
            5 lives: restarting a level after making moves uses one, and a
            life refills every 30 minutes.
          </Text>
        </View>
      </ScrollView>

      <AdBanner
        theme={theme}
        adsRemoved={state.adsRemoved}
        onRemoveAdsPress={onOpenShop}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  tierChip: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 99 },
  tierChipText: { color: '#FFFFFF', fontSize: 10, fontWeight: '900', letterSpacing: 0.5 },
  root: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 24,
    maxWidth: 480,
    width: '100%',
    alignSelf: 'center',
    justifyContent: 'space-between',
    gap: 18,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 99,
    borderWidth: 1,
  },
  pillText: {
    fontSize: 15,
    fontWeight: '800',
  },
  iconPill: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  heroHeader: {
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  taglineBadge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 99,
  },
  taglineText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.4,
  },
  title: {
    fontSize: 40,
    fontWeight: '900',
    letterSpacing: -0.8,
  },
  subtitle: {
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 21,
    maxWidth: 300,
  },
  showcaseCard: {
    borderRadius: 28,
    borderWidth: 1,
    paddingVertical: 18,
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  showcaseRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 18,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  statCard: {
    flex: 1,
    borderRadius: 18,
    borderWidth: 1,
    paddingVertical: 14,
    alignItems: 'center',
    gap: 4,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '900',
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  modeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  modeCard: {
    flexBasis: '47%',
    flexGrow: 1,
    borderRadius: 18,
    borderWidth: 1,
    paddingVertical: 14,
    paddingHorizontal: 8,
    alignItems: 'center',
    gap: 4,
  },
  modeLabel: {
    fontSize: 15,
    fontWeight: '800',
  },
  modeLevel: { fontSize: 11, fontWeight: '900', marginTop: 2 },
  modeBlurb: {
    fontSize: 11,
    textAlign: 'center',
    lineHeight: 14,
  },
  dailyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 18,
    borderWidth: 1.5,
    padding: 14,
  },
  dailyIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dailyTitle: {
    fontSize: 16,
    fontWeight: '900',
  },
  dailySub: {
    fontSize: 12,
    marginTop: 1,
  },
  howCard: {
    borderRadius: 18,
    borderWidth: 1,
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 6,
  },
  howTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  howText: {
    fontSize: 13,
    lineHeight: 19,
  },
  playPressable: {
    width: '100%',
  },
  playButton: {
    height: 60,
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
  playText: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: 0.3,
  },
  secondaryRow: {
    flexDirection: 'row',
    gap: 12,
  },
  secondaryBtn: {
    flex: 1,
    height: 50,
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  secondaryBtnText: {
    fontSize: 15,
    fontWeight: '700',
  },
});
