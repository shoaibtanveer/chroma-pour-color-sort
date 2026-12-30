import { Icon as Ionicons } from '../components/Icon';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AdBanner } from '../components/AdBanner';
import { getSpecialKind } from '../engine/levelGenerator';
import type { GameTheme, PersistedState } from '../engine/types';

interface LevelsScreenProps {
  theme: GameTheme;
  state: PersistedState;
  onSelectLevel: (level: number) => void;
  onBack: () => void;
  onOpenShop: () => void;
}

export function LevelsScreen({
  theme,
  state,
  onSelectLevel,
  onBack,
  onOpenShop,
}: LevelsScreenProps) {
  const maxShown = Math.max(40, state.highestUnlocked + 16);
  const levels = Array.from({ length: maxShown }, (_, i) => i + 1);
  const totalStars = Object.values(state.levelStars).reduce((sum, s) => sum + s, 0);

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

        <ScrollView
          contentContainerStyle={styles.grid}
          showsVerticalScrollIndicator={false}
        >
          {levels.map((lvl) => {
            const unlocked = lvl <= state.highestUnlocked;
            const stars = state.levelStars[lvl] ?? 0;
            const isCurrent = lvl === state.currentLevel;

            return (
              <Pressable
                key={lvl}
                disabled={!unlocked}
                onPress={() => onSelectLevel(lvl)}
                style={({ pressed }) => [
                  styles.cell,
                  {
                    backgroundColor: isCurrent
                      ? theme.accent
                      : unlocked
                      ? theme.surfaceElevated
                      : theme.surface,
                    borderColor: isCurrent
                      ? theme.tubeBorderSelected
                      : theme.surfaceBorder,
                    opacity: !unlocked ? 0.42 : pressed ? 0.85 : 1,
                  },
                ]}
              >
                {unlocked ? (
                  <>
                    <Text
                      style={[
                        styles.cellNum,
                        { color: isCurrent ? theme.accentText : theme.textPrimary },
                      ]}
                    >
                      {lvl}
                    </Text>
                    {getSpecialKind(lvl) === 'hidden' && (
                      <Text style={[styles.specialTag, { color: isCurrent ? theme.accentText : '#9B6BFF' }]}>
                        ? HIDDEN
                      </Text>
                    )}
                    {getSpecialKind(lvl) === 'vine' && (
                      <Text style={[styles.specialTag, { color: isCurrent ? theme.accentText : '#2FA85C' }]}>
                        VINE
                      </Text>
                    )}
                    <View style={styles.miniStars}>
                      {[1, 2, 3].map((s) => (
                        <Ionicons
                          key={s}
                          name={s <= stars ? 'star' : 'star-outline'}
                          size={11}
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
                  <Ionicons name="lock-closed" size={18} color={theme.textMuted} />
                )}
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <AdBanner
        theme={theme}
        adsRemoved={state.adsRemoved}
        onRemoveAdsPress={onOpenShop}
      />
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
    marginBottom: 18,
  },
  roundBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 22,
    fontWeight: '900',
  },
  starPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 99,
    borderWidth: 1,
  },
  starPillText: {
    fontSize: 14,
    fontWeight: '800',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    paddingBottom: 24,
    justifyContent: 'center',
  },
  cell: {
    width: '22%',
    minWidth: 68,
    aspectRatio: 1,
    borderRadius: 18,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  cellNum: {
    fontSize: 19,
    fontWeight: '900',
  },
  specialTag: {
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  miniStars: {
    flexDirection: 'row',
    gap: 1,
  },
});
