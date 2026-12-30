import { Icon as Ionicons } from '../components/Icon';
import React from 'react';
import { Modal, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import type { GameTheme, PersistedState } from '../engine/types';

interface SettingsModalProps {
  visible: boolean;
  theme: GameTheme;
  state: PersistedState;
  onClose: () => void;
  onToggleSound: () => void;
  onToggleHaptics: () => void;
  onToggleColorblind: () => void;
  onResetProgress: () => void;
}

export function SettingsModal({
  visible,
  theme,
  state,
  onClose,
  onToggleSound,
  onToggleHaptics,
  onToggleColorblind,
  onResetProgress,
}: SettingsModalProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View
          style={[
            styles.card,
            {
              backgroundColor: theme.isDark ? '#151B36' : '#FFFFFF',
              borderColor: theme.surfaceBorder,
            },
          ]}
        >
          <View style={styles.header}>
            <Text style={[styles.title, { color: theme.textPrimary }]}>Settings</Text>
            <Pressable onPress={onClose} hitSlop={10}>
              <Ionicons name="close" size={24} color={theme.textMuted} />
            </Pressable>
          </View>

          <View style={styles.row}>
            <View style={styles.labelGroup}>
              <Ionicons name="volume-high" size={20} color={theme.accent} />
              <Text style={[styles.label, { color: theme.textPrimary }]}>Sound Effects</Text>
            </View>
            <Switch
              value={state.soundEnabled}
              onValueChange={onToggleSound}
              trackColor={{ false: theme.surfaceElevated, true: theme.accent }}
            />
          </View>

          <View style={styles.row}>
            <View style={styles.labelGroup}>
              <Ionicons name="phone-portrait" size={20} color={theme.accent} />
              <Text style={[styles.label, { color: theme.textPrimary }]}>Haptic Feedback</Text>
            </View>
            <Switch
              value={state.hapticsEnabled}
              onValueChange={onToggleHaptics}
              trackColor={{ false: theme.surfaceElevated, true: theme.accent }}
            />
          </View>

          <View style={styles.row}>
            <View style={styles.labelGroup}>
              <Ionicons name="eye" size={20} color={theme.accent} />
              <View>
                <Text style={[styles.label, { color: theme.textPrimary }]}>
                  Colorblind Symbols
                </Text>
                <Text style={[styles.hint, { color: theme.textMuted }]}>
                  Shows unique icons inside liquids
                </Text>
              </View>
            </View>
            <Switch
              value={state.colorblindMode}
              onValueChange={onToggleColorblind}
              trackColor={{ false: theme.surfaceElevated, true: theme.accent }}
            />
          </View>

          <View style={[styles.divider, { backgroundColor: theme.surfaceBorder }]} />

          <Pressable
            onPress={onResetProgress}
            style={[
              styles.resetBtn,
              {
                backgroundColor: 'rgba(255, 93, 108, 0.14)',
                borderColor: 'rgba(255, 93, 108, 0.4)',
              },
            ]}
          >
            <Ionicons name="trash-outline" size={18} color={theme.danger} />
            <Text style={[styles.resetText, { color: theme.danger }]}>Reset All Progress</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(5, 8, 20, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 24,
    padding: 22,
    borderWidth: 1,
    gap: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 21,
    fontWeight: '900',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  labelGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    paddingRight: 10,
  },
  label: {
    fontSize: 15,
    fontWeight: '700',
  },
  hint: {
    fontSize: 11,
    marginTop: 1,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
  resetBtn: {
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  resetText: {
    fontSize: 14,
    fontWeight: '700',
  },
});
