import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ADS_CONFIG, ECONOMY } from '../constants/ads';
import type { GameTheme } from '../engine/types';

interface AdBannerProps {
  theme: GameTheme;
  adsRemoved: boolean;
  onRemoveAdsPress?: () => void;
}

/**
 * Anchored Adaptive Banner Ad slot.
 *
 * In Expo Go / web preview (`USE_REAL_ADMOB_SDK === false`), renders a clean
 * realistic placeholder showing exactly where your Google AdMob banner sits.
 * When enabled in an EAS dev/production build, replace the return inside the
 * `USE_REAL_ADMOB_SDK` branch with `<BannerAd />` from `react-native-google-mobile-ads`.
 */
export function AdBanner({ theme, adsRemoved, onRemoveAdsPress }: AdBannerProps) {
  if (adsRemoved) {
    return null;
  }

  if (ADS_CONFIG.USE_REAL_ADMOB_SDK) {
    /*
    const { BannerAd, BannerAdSize } = require('react-native-google-mobile-ads');
    const { getActiveBannerUnitId } = require('../services/ads');
    return (
      <View style={styles.liveBannerWrap}>
        <BannerAd
          unitId={getActiveBannerUnitId()}
          size={BannerAdSize.LARGE_ANCHORED_ADAPTIVE_BANNER}
        />
      </View>
    );
    */
  }

  return (
    <View
      style={[
        styles.bannerContainer,
        {
          backgroundColor: theme.isDark ? 'rgba(12, 16, 34, 0.92)' : 'rgba(255, 255, 255, 0.94)',
          borderTopColor: theme.surfaceBorder,
        },
      ]}
    >
      <View style={styles.bannerInner}>
        <View style={[styles.adBadge, { backgroundColor: theme.warning }]}>
          <Text style={styles.adBadgeText}>AD</Text>
        </View>
        <View style={styles.copyCol}>
          <Text style={[styles.bannerTitle, { color: theme.textPrimary }]} numberOfLines={1}>
            AdMob Test Banner Slot
          </Text>
          <Text style={[styles.bannerSubtitle, { color: theme.textMuted }]} numberOfLines={1}>
            Live ads appear here after EAS + AdMob setup
          </Text>
        </View>
        {onRemoveAdsPress ? (
          <Pressable
            onPress={onRemoveAdsPress}
            style={[styles.removeBtn, { backgroundColor: theme.surfaceElevated, borderColor: theme.surfaceBorder }]}
          >
            <Ionicons name="close-circle-outline" size={13} color={theme.textSecondary} />
            <Text style={[styles.removeBtnText, { color: theme.textSecondary }]}>
              {ECONOMY.REMOVE_ADS_PRICE_LABEL}
            </Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  liveBannerWrap: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerContainer: {
    width: '100%',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  bannerInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 42,
    gap: 10,
    maxWidth: 520,
    width: '100%',
    alignSelf: 'center',
  },
  adBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  adBadgeText: {
    color: '#171308',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  copyCol: {
    flex: 1,
  },
  bannerTitle: {
    fontSize: 12,
    fontWeight: '700',
  },
  bannerSubtitle: {
    fontSize: 10,
    marginTop: 1,
  },
  removeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 99,
    borderWidth: 1,
  },
  removeBtnText: {
    fontSize: 10,
    fontWeight: '700',
  },
});
