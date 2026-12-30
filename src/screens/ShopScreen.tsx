import { Icon as Ionicons } from '../components/Icon';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ACHIEVEMENTS } from '../constants/achievements';
import { ECONOMY } from '../constants/ads';
import { THEME_LIST } from '../constants/themes';
import { VESSELS } from '../constants/vessels';
import { GlassTube } from '../components/GlassTube';
import type { GameTheme, PersistedState, ThemeId, VesselShape } from '../engine/types';

interface ShopScreenProps {
  theme: GameTheme;
  state: PersistedState;
  onBack: () => void;
  onWatchCoinsAd: () => void;
  onToggleRemoveAds: () => void;
  onSelectOrUnlockTheme: (themeId: ThemeId) => void;
  onSelectOrUnlockVessel: (vesselId: VesselShape) => void;
}

export function ShopScreen({
  theme,
  state,
  onBack,
  onWatchCoinsAd,
  onToggleRemoveAds,
  onSelectOrUnlockTheme,
  onSelectOrUnlockVessel,
}: ShopScreenProps) {
  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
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

          <Text style={[styles.title, { color: theme.textPrimary }]}>Shop & Themes</Text>

          <View
            style={[
              styles.coinPill,
              { backgroundColor: theme.surface, borderColor: theme.surfaceBorder },
            ]}
          >
            <Ionicons name="ellipse" size={10} color="#FFD166" />
            <Text style={[styles.coinPillText, { color: theme.textPrimary }]}>
              {state.coins}
            </Text>
          </View>
        </View>

        {/* Remove Ads Monetization Card */}
        <LinearGradient
          colors={
            state.adsRemoved
              ? ['#147A59', '#1DB981']
              : ['#5E6CFF', '#9B6BFF']
          }
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.removeAdsCard}
        >
          <View style={styles.removeAdsTop}>
            <View style={styles.iconCircle}>
              <Ionicons
                name={state.adsRemoved ? 'shield-checkmark' : 'ban'}
                size={24}
                color="#FFFFFF"
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.removeAdsTitle}>
                {state.adsRemoved ? 'Ads Removed!' : 'Remove Banner Ads'}
              </Text>
              <Text style={styles.removeAdsSub}>
                {state.adsRemoved
                  ? 'Enjoy a clean ad-free board. Tap below to restore preview ads.'
                  : 'One-time upgrade placeholder — wire to RevenueCat when publishing.'}
              </Text>
            </View>
          </View>

          <Pressable
            onPress={onToggleRemoveAds}
            style={styles.removeAdsBtn}
          >
            <Text style={styles.removeAdsBtnText}>
              {state.adsRemoved
                ? 'Active (Tap to preview ads again)'
                : `Unlock for ${ECONOMY.REMOVE_ADS_PRICE_LABEL} (Demo)`}
            </Text>
          </Pressable>
        </LinearGradient>

        {/* Free Coins via Rewarded Ad */}
        <Pressable
          onPress={onWatchCoinsAd}
          style={({ pressed }) => [
            styles.freeCoinsCard,
            {
              backgroundColor: theme.surfaceElevated,
              borderColor: theme.surfaceBorder,
              opacity: pressed ? 0.88 : 1,
            },
          ]}
        >
          <View style={[styles.adIconWrap, { backgroundColor: theme.warning }]}>
            <Ionicons name="play" size={20} color="#171204" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardTitle, { color: theme.textPrimary }]}>
              Free +{ECONOMY.REWARDED_AD_COINS} Coins
            </Text>
            <Text style={[styles.cardSub, { color: theme.textMuted }]}>
              Watch a short rewarded video ad (test preview)
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={theme.textMuted} />
        </Pressable>

        {/* How coins work */}
        <View
          style={[
            styles.infoCard,
            { backgroundColor: theme.surface, borderColor: theme.surfaceBorder },
          ]}
        >
          <Text style={[styles.cardTitle, { color: theme.textPrimary }]}>
            Earning coins
          </Text>
          <Text style={[styles.cardSub, { color: theme.textMuted }]}>
            Win a level +{ECONOMY.LEVEL_WIN_BASE_COINS} · 3 stars +
            {ECONOMY.THREE_STAR_BONUS} · first win each day +
            {ECONOMY.DAILY_STREAK_BONUS} · Daily Challenge +
            {ECONOMY.DAILY_CHALLENGE_COINS} · rewarded ad +
            {ECONOMY.REWARDED_AD_COINS}. Spend coins on themes below.
          </Text>
        </View>

        {/* Themes */}
        <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
          Visual Themes
        </Text>

        <View style={styles.themeList}>
          {THEME_LIST.map((t) => {
            const unlocked = state.unlockedThemes.includes(t.id);
            const active = state.selectedTheme === t.id;
            const canAfford = state.coins >= t.cost;

            return (
              <Pressable
                key={t.id}
                onPress={() => onSelectOrUnlockTheme(t.id)}
                style={[
                  styles.themeCard,
                  {
                    backgroundColor: theme.surfaceElevated,
                    borderColor: active ? theme.accent : theme.surfaceBorder,
                    borderWidth: active ? 2 : 1,
                  },
                ]}
              >
                <LinearGradient
                  colors={t.bgGradient}
                  style={[styles.swatch, { borderColor: t.tubeBorder }]}
                >
                  <View style={[styles.swatchDot, { backgroundColor: t.accent }]} />
                  <View style={[styles.swatchDot, { backgroundColor: t.success }]} />
                  <View style={[styles.swatchDot, { backgroundColor: t.warning }]} />
                </LinearGradient>

                <View style={{ flex: 1 }}>
                  <Text style={[styles.cardTitle, { color: theme.textPrimary }]}>
                    {t.name}
                  </Text>
                  <Text style={[styles.cardSub, { color: theme.textMuted }]}>
                    {t.description}
                  </Text>
                </View>

                {active ? (
                  <View style={[styles.statusChip, { backgroundColor: theme.success }]}>
                    <Text style={styles.statusChipText}>ON</Text>
                  </View>
                ) : unlocked ? (
                  <View
                    style={[
                      styles.statusChip,
                      { backgroundColor: theme.surface, borderColor: theme.surfaceBorder, borderWidth: 1 },
                    ]}
                  >
                    <Text style={[styles.statusChipText, { color: theme.textPrimary }]}>USE</Text>
                  </View>
                ) : (
                  <View
                    style={[
                      styles.statusChip,
                      {
                        backgroundColor: canAfford ? '#FFD166' : theme.surfaceElevated,
                        borderColor: canAfford ? '#FFD166' : theme.surfaceBorder,
                        borderWidth: canAfford ? 0 : 1,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusChipText,
                        { color: canAfford ? '#191303' : theme.textSecondary },
                      ]}
                    >
                      {t.cost}
                    </Text>
                  </View>
                )}
              </Pressable>
            );
          })}
        </View>
        {/* Vessel shape skins */}
        <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
          Bottle Shapes
        </Text>
        <View style={styles.themeList}>
          {VESSELS.map((v) => {
            const unlocked = state.unlockedVessels.includes(v.id);
            const active = state.selectedVessel === v.id;
            const canAfford = state.coins >= v.cost;
            return (
              <Pressable
                key={v.id}
                onPress={() => onSelectOrUnlockVessel(v.id)}
                style={[
                  styles.themeCard,
                  {
                    backgroundColor: theme.surfaceElevated,
                    borderColor: active ? theme.accent : theme.surfaceBorder,
                    borderWidth: active ? 2 : 1,
                  },
                ]}
              >
                <View style={styles.vesselPreview}>
                  <GlassTube
                    tube={['coral', 'amber', 'sky', 'violet']}
                    width={34}
                    height={72}
                    theme={theme}
                    isSelected={false}
                    vessel={v.id}
                    onPress={() => onSelectOrUnlockVessel(v.id)}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.cardTitle, { color: theme.textPrimary }]}>{v.name}</Text>
                  <Text style={[styles.cardSub, { color: theme.textMuted }]}>{v.description}</Text>
                </View>
                {active ? (
                  <View style={[styles.statusChip, { backgroundColor: theme.success }]}>
                    <Text style={styles.statusChipText}>ON</Text>
                  </View>
                ) : unlocked ? (
                  <View
                    style={[
                      styles.statusChip,
                      { backgroundColor: theme.surface, borderColor: theme.surfaceBorder, borderWidth: 1 },
                    ]}
                  >
                    <Text style={[styles.statusChipText, { color: theme.textPrimary }]}>USE</Text>
                  </View>
                ) : (
                  <View
                    style={[
                      styles.statusChip,
                      {
                        backgroundColor: canAfford ? '#FFD166' : theme.surfaceElevated,
                        borderColor: canAfford ? '#FFD166' : theme.surfaceBorder,
                        borderWidth: canAfford ? 0 : 1,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusChipText,
                        { color: canAfford ? '#191303' : theme.textSecondary },
                      ]}
                    >
                      {v.cost}
                    </Text>
                  </View>
                )}
              </Pressable>
            );
          })}
        </View>

        {/* Achievements */}
        <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
          Achievements ({state.achievementsUnlocked.length}/{ACHIEVEMENTS.length})
        </Text>
        <View style={styles.themeList}>
          {ACHIEVEMENTS.map((a) => {
            const unlocked = state.achievementsUnlocked.includes(a.id);
            const progress = Math.min(a.progress(state), a.target);
            return (
              <View
                key={a.id}
                style={[
                  styles.themeCard,
                  {
                    backgroundColor: theme.surfaceElevated,
                    borderColor: unlocked ? theme.warning : theme.surfaceBorder,
                    borderWidth: unlocked ? 1.5 : 1,
                    opacity: unlocked ? 1 : 0.75,
                  },
                ]}
              >
                <View
                  style={[
                    styles.achIcon,
                    {
                      backgroundColor: unlocked ? theme.warning : theme.surface,
                    },
                  ]}
                >
                  <Ionicons
                    name={(unlocked ? a.icon : 'lock-closed') as never}
                    size={20}
                    color={unlocked ? '#171204' : theme.textMuted}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.cardTitle, { color: theme.textPrimary }]}>
                    {a.title}
                  </Text>
                  <Text style={[styles.cardSub, { color: theme.textMuted }]}>
                    {a.description}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.achProgress,
                    { color: unlocked ? theme.warning : theme.textMuted },
                  ]}
                >
                  {unlocked ? 'DONE' : `${progress}/${a.target}`}
                </Text>
              </View>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  container: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 32,
    maxWidth: 480,
    width: '100%',
    alignSelf: 'center',
    gap: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
  coinPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 99,
    borderWidth: 1,
  },
  coinPillText: {
    fontSize: 14,
    fontWeight: '800',
  },
  removeAdsCard: {
    borderRadius: 22,
    padding: 18,
    gap: 14,
  },
  removeAdsTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeAdsTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '900',
  },
  removeAdsSub: {
    color: 'rgba(255,255,255,0.88)',
    fontSize: 12,
    marginTop: 2,
    lineHeight: 16,
  },
  removeAdsBtn: {
    backgroundColor: '#FFFFFF',
    height: 44,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeAdsBtnText: {
    color: '#191D38',
    fontSize: 14,
    fontWeight: '800',
  },
  freeCoinsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
  },
  adIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    marginTop: 4,
  },
  themeList: {
    gap: 10,
  },
  themeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 18,
    padding: 12,
  },
  swatch: {
    width: 58,
    height: 46,
    borderRadius: 12,
    borderWidth: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  swatchDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  cardSub: {
    fontSize: 12,
    marginTop: 1,
  },
  infoCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    gap: 4,
  },
  vesselPreview: {
    width: 58,
    alignItems: 'center',
    justifyContent: 'center',
  },
  achIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  achProgress: {
    fontSize: 12,
    fontWeight: '900',
  },
  statusChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 99,
    minWidth: 52,
    alignItems: 'center',
  },
  statusChipText: {
    color: '#062116',
    fontSize: 12,
    fontWeight: '900',
  },
});
