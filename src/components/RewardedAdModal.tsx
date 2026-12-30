import { Icon as Ionicons } from './Icon';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import type { GameTheme } from '../engine/types';

interface RewardedAdModalProps {
  visible: boolean;
  rewardLabel: string;
  theme: GameTheme;
  onComplete: () => void;
  onCancel: () => void;
}

const AD_DURATION_SEC = 3;

export function RewardedAdModal({
  visible,
  rewardLabel,
  theme,
  onComplete,
  onCancel,
}: RewardedAdModalProps) {
  const [secondsLeft, setSecondsLeft] = useState(AD_DURATION_SEC);

  useEffect(() => {
    if (!visible) {
      setSecondsLeft(AD_DURATION_SEC);
      return;
    }
    setSecondsLeft(AD_DURATION_SEC);
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [visible]);

  const progress = (AD_DURATION_SEC - secondsLeft) / AD_DURATION_SEC;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        <View
          style={[
            styles.card,
            {
              backgroundColor: theme.isDark ? '#141932' : '#FFFFFF',
              borderColor: theme.surfaceBorder,
            },
          ]}
        >
          <View style={styles.topRow}>
            <View style={[styles.tag, { backgroundColor: theme.warning }]}>
              <Text style={styles.tagText}>TEST REWARDED AD</Text>
            </View>
            <Pressable onPress={onCancel} hitSlop={10}>
              <Ionicons name="close" size={22} color={theme.textMuted} />
            </Pressable>
          </View>

          <LinearGradient
            colors={['#5E6CFF', '#9B6BFF', '#FF63B8']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.videoBox}
          >
            <Ionicons name="play-circle" size={58} color="rgba(255,255,255,0.92)" />
            <Text style={styles.videoTitle}>Sponsor Video Preview</Text>
            <Text style={styles.videoSub}>
              Simulated AdMob rewarded video (no live charges)
            </Text>
          </LinearGradient>

          <View style={[styles.progressTrack, { backgroundColor: theme.surfaceElevated }]}>
            <View
              style={[
                styles.progressFill,
                { width: `${Math.round(progress * 100)}%`, backgroundColor: theme.success },
              ]}
            />
          </View>

          <Text style={[styles.rewardLine, { color: theme.textSecondary }]}>
            Reward: <Text style={{ color: theme.textPrimary, fontWeight: '800' }}>{rewardLabel}</Text>
          </Text>

          <Text style={[styles.rewardLine, { color: theme.textMuted, fontSize: 12 }]}>
            Watch the full ad to claim — closing early gives no reward.
          </Text>

          {secondsLeft > 0 ? (
            <View style={[styles.waitBtn, { backgroundColor: theme.surfaceElevated }]}>
              <Text style={[styles.waitText, { color: theme.textMuted }]}>
                Claim in {secondsLeft}s…
              </Text>
            </View>
          ) : (
            <Pressable
              onPress={onComplete}
              style={[styles.claimBtn, { backgroundColor: theme.success }]}
            >
              <Ionicons name="gift" size={18} color="#062116" />
              <Text style={styles.claimText}>Claim Reward</Text>
            </Pressable>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(5, 8, 20, 0.78)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    gap: 14,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  tagText: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.8,
    color: '#1A1405',
  },
  videoBox: {
    height: 170,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    gap: 6,
  },
  videoTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
    marginTop: 4,
  },
  videoSub: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 12,
    textAlign: 'center',
  },
  progressTrack: {
    height: 6,
    borderRadius: 99,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 99,
  },
  rewardLine: {
    fontSize: 14,
    textAlign: 'center',
  },
  waitBtn: {
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  waitText: {
    fontSize: 15,
    fontWeight: '700',
  },
  claimBtn: {
    height: 48,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  claimText: {
    color: '#062116',
    fontSize: 15,
    fontWeight: '800',
  },
});
