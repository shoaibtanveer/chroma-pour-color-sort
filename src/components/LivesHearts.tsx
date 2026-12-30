import { Icon as Ionicons } from './Icon';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { GameTheme } from '../engine/types';
import { formatCountdown, MAX_LIVES } from '../services/lives';

/** Row of 5 hearts + regen countdown (shown when not full). */
export function LivesHearts({
  theme,
  lives,
  msUntilNext,
  size = 16,
  showCountdown = true,
}: {
  theme: GameTheme;
  lives: number;
  msUntilNext: number;
  size?: number;
  showCountdown?: boolean;
}) {
  return (
    <View style={styles.row} accessibilityLabel={`${lives} of ${MAX_LIVES} lives`}>
      {Array.from({ length: MAX_LIVES }, (_, i) => (
        <Ionicons
          key={i}
          name={i < lives ? 'heart' : 'heart-outline'}
          size={size}
          color={i < lives ? '#FF5D6C' : theme.textMuted}
        />
      ))}
      {showCountdown && lives < MAX_LIVES && msUntilNext > 0 && (
        <Text style={[styles.countdown, { color: theme.textMuted }]}>
          +1 in {formatCountdown(msUntilNext)}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  countdown: { fontSize: 11, fontWeight: '700', marginLeft: 5 },
});
