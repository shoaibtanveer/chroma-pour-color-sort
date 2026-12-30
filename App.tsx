import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Animated, Platform, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { RewardedAdModal } from './src/components/RewardedAdModal';
import { Scenery } from './src/components/Scenery';
import { VESSELS } from './src/constants/vessels';
import { ECONOMY } from './src/constants/ads';
import { THEMES } from './src/constants/themes';
import { getBestHintMove, type HintMove } from './src/engine/hintSolver';
import { generateDailyLevel, generateLevel } from './src/engine/levelGenerator';
import { findNewAchievements } from './src/constants/achievements';
import {
  applyPour,
  calculateStars,
  cloneTubes,
  countCompletedTubes,
  isSolved,
  undoMove,
} from './src/engine/puzzleEngine';
import type {
  GameMode,
  LevelConfig,
  PersistedState,
  PourMove,
  ScreenName,
  ThemeId,
  Tube,
  VesselShape,
} from './src/engine/types';
import { GameScreen, pourDurationMs, type PourAnimation, type WinSummary } from './src/screens/GameScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { LevelsScreen } from './src/screens/LevelsScreen';
import { SettingsModal } from './src/screens/SettingsModal';
import { ShopScreen } from './src/screens/ShopScreen';
import { initializeMobileAds } from './src/services/ads';
import {
  triggerCompleteTubeHaptic,
  triggerErrorHaptic,
  triggerPourHaptic,
  triggerSelectHaptic,
  triggerWinHaptic,
} from './src/services/haptics';
import {
  playCoinSound,
  playErrorSound,
  playPourSound,
  playSelectSound,
  playTubeCompleteSound,
  playWinSound,
} from './src/services/sounds';
import {
  clearPersistedState,
  computeUpdatedStreak,
  getTodayKey,
  DEFAULT_PERSISTED_STATE,
  loadPersistedState,
  savePersistedState,
} from './src/services/storage';

interface PendingReward {
  label: string;
  onClaim: () => void;
}

function ScreenTransition({ children }: { children: React.ReactNode }) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(16)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 240,
        useNativeDriver: true,
      }),
      Animated.spring(translateY, {
        toValue: 0,
        friction: 8,
        tension: 120,
        useNativeDriver: true,
      }),
    ]).start();
  }, [opacity, translateY]);
  return (
    <Animated.View style={{ flex: 1, opacity, transform: [{ translateY }] }}>
      {children}
    </Animated.View>
  );
}

export default function App() {
  const [hydrated, setHydrated] = useState(false);
  const [state, setState] = useState<PersistedState>(DEFAULT_PERSISTED_STATE);
  const [screen, setScreen] = useState<ScreenName>('home');
  const [gameMode, setGameMode] = useState<GameMode>('classic');
  const [returnScreen, setReturnScreen] = useState<ScreenName>('home');
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Active level state
  const [levelConfig, setLevelConfig] = useState<LevelConfig>(() => generateLevel(1));
  const [tubes, setTubes] = useState<Tube[]>(() => cloneTubes(generateLevel(1).tubes));
  const [history, setHistory] = useState<PourMove[]>([]);
  const [selectedTube, setSelectedTube] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);
  const [freeUndosLeft, setFreeUndosLeft] = useState(ECONOMY.FREE_UNDOS_PER_LEVEL);
  const [freeHintsLeft, setFreeHintsLeft] = useState(ECONOMY.FREE_HINTS_PER_LEVEL);
  const [extraTubesAdded, setExtraTubesAdded] = useState(0);
  const [hint, setHint] = useState<HintMove | null>(null);
  const [shakeMap, setShakeMap] = useState<Record<number, number>>({});
  const [winSummary, setWinSummary] = useState<WinSummary | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [achievementToast, setAchievementToast] = useState<string | null>(null);
  const [pouring, setPouring] = useState<PourAnimation | null>(null);
  const [vineUnlocked, setVineUnlocked] = useState(false);
  const pourTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pourIdRef = useRef(0);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Rewarded ad preview modal
  const [pendingReward, setPendingReward] = useState<PendingReward | null>(null);
  const bannerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const theme = THEMES[state.selectedTheme] ?? THEMES.midnight;

  const flashBanner = useCallback((msg: string) => {
    setStatusBanner(msg);
    if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
    bannerTimerRef.current = setTimeout(() => setStatusBanner(null), 2600);
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      await initializeMobileAds();
      const loaded = await loadPersistedState();
      if (!mounted) return;
      setState(loaded);
      setGameMode(loaded.selectedMode);
      const initialCfg = generateLevel(loaded.currentLevel, loaded.selectedMode);
      setLevelConfig(initialCfg);
      setTubes(cloneTubes(initialCfg.tubes));
      setHydrated(true);
    })();
    return () => {
      mounted = false;
      if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
    };
  }, []);

  const persistUpdate = useCallback((updater: (prev: PersistedState) => PersistedState) => {
    setState((prev) => {
      const next = updater(prev);
      void savePersistedState(next);
      return next;
    });
  }, []);

  const loadBoard = useCallback((cfg: LevelConfig) => {
      if (pourTimerRef.current) clearTimeout(pourTimerRef.current);
      setPouring(null);
      setVineUnlocked(false);
      setLevelConfig(cfg);
      setTubes(cloneTubes(cfg.tubes));
      setHistory([]);
      setSelectedTube(null);
      setMoves(0);
      setFreeUndosLeft(ECONOMY.FREE_UNDOS_PER_LEVEL);
      setFreeHintsLeft(ECONOMY.FREE_HINTS_PER_LEVEL);
      setExtraTubesAdded(0);
      setHint(null);
      setShakeMap({});
      setWinSummary(null);
      setStatusBanner(null);
      setScreen('game');
  }, []);

  const startLevel = useCallback(
    (levelNum: number) => {
      const cfg = generateLevel(levelNum, gameMode);
      persistUpdate((prev) => ({
        ...prev,
        currentLevel: levelNum,
      }));
      loadBoard(cfg);
    },
    [persistUpdate, gameMode, loadBoard]
  );

  const startDaily = useCallback(() => {
    loadBoard(generateDailyLevel(getTodayKey()));
  }, [loadBoard]);

  const triggerShake = useCallback((index: number) => {
    setShakeMap((prev) => ({
      ...prev,
      [index]: (prev[index] ?? 0) + 1,
    }));
  }, []);

  const handleWin = useCallback(
    (finalMoves: number) => {
      const stars = calculateStars(finalMoves, levelConfig.parMoves);
      const isDaily = !!levelConfig.isDaily;
      const today = getTodayKey();
      const dailyFirstCompletion =
        isDaily && !state.dailyCompletedDates.includes(today);
      const baseCoins = isDaily
        ? dailyFirstCompletion
          ? ECONOMY.DAILY_CHALLENGE_COINS
          : 0
        : ECONOMY.LEVEL_WIN_BASE_COINS;
      const starBonus = !isDaily && stars === 3 ? ECONOMY.THREE_STAR_BONUS : 0;
      const streakUpdate = computeUpdatedStreak(state.streak, state.lastCompletedDate);
      const streakBonus = streakUpdate.isFirstWinToday ? ECONOMY.DAILY_STREAK_BONUS : 0;

      playWinSound(state.soundEnabled);
      void triggerWinHaptic(state.hapticsEnabled);

      setWinSummary({
        stars,
        baseCoins,
        starBonus,
        streakBonus,
        newStreak: streakUpdate.streak,
      });

      persistUpdate((prev) => {
        const prevBest = prev.levelStars[levelConfig.level] ?? 0;
        const nextLevel = levelConfig.level + 1;
        const next: PersistedState = {
          ...prev,
          coins: prev.coins + baseCoins + starBonus + streakBonus,
          streak: streakUpdate.streak,
          lastCompletedDate: streakUpdate.today,
          totalLevelsWon: prev.totalLevelsWon + (isDaily ? 0 : 1),
          challengeWins:
            prev.challengeWins + (!isDaily && gameMode === 'challenge' ? 1 : 0),
          dailyCompletedDates:
            isDaily && !prev.dailyCompletedDates.includes(today)
              ? [...prev.dailyCompletedDates, today]
              : prev.dailyCompletedDates,
          highestUnlocked: isDaily
            ? prev.highestUnlocked
            : Math.max(prev.highestUnlocked, nextLevel),
          levelStars: isDaily
            ? prev.levelStars
            : {
                ...prev.levelStars,
                [levelConfig.level]: Math.max(prevBest, stars),
              },
        };
        const newly = findNewAchievements(next);
        if (newly.length > 0) {
          next.achievementsUnlocked = [
            ...next.achievementsUnlocked,
            ...newly.map((a) => a.id),
          ];
          // Toast after the win modal has had a moment on screen.
          if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
          toastTimerRef.current = setTimeout(() => {
            setAchievementToast(
              newly.map((a) => `Achievement unlocked: ${a.title}`).join(' · ')
            );
            playCoinSound(state.soundEnabled);
            setTimeout(() => setAchievementToast(null), 4200);
          }, 1400);
        }
        return next;
      });
    },
    [
      gameMode,
      levelConfig.isDaily,
      levelConfig.level,
      levelConfig.parMoves,
      persistUpdate,
      state.dailyCompletedDates,
      state.hapticsEnabled,
      state.lastCompletedDate,
      state.soundEnabled,
      state.streak,
    ]
  );

  const vineLockedIndex =
    levelConfig.special === 'vine' &&
    levelConfig.vineTubeIndex !== undefined &&
    !vineUnlocked
      ? levelConfig.vineTubeIndex
      : -1;

  const handleTubePress = useCallback(
    (index: number) => {
      if (winSummary || pouring) return;

      // Vine bottle is locked until any tube is completed.
      if (index === vineLockedIndex) {
        triggerShake(index);
        playErrorSound(state.soundEnabled);
        void triggerErrorHaptic(state.hapticsEnabled);
        flashBanner('Vine bottle locked — complete a tube to free it!');
        return;
      }

      // Nothing selected yet
      if (selectedTube === null) {
        if (tubes[index].length === 0) {
          triggerShake(index);
          return;
        }
        setSelectedTube(index);
        playSelectSound(state.soundEnabled);
        void triggerSelectHaptic(state.hapticsEnabled);
        return;
      }

      // Deselect when tapping same tube
      if (selectedTube === index) {
        setSelectedTube(null);
        playSelectSound(state.soundEnabled);
        void triggerSelectHaptic(state.hapticsEnabled);
        return;
      }

      // Attempt pour
      const result = applyPour(tubes, selectedTube, index);
      if (!result) {
        // Invalid pour — shake target; if target has liquid, switch selection smoothly for nice UX
        triggerShake(index);
        playErrorSound(state.soundEnabled);
        void triggerErrorHaptic(state.hapticsEnabled);
        if (tubes[index].length > 0) {
          setSelectedTube(index);
        } else {
          setSelectedTube(null);
        }
        return;
      }

      const nextMoves = moves + 1;
      const fromIndex = selectedTube;
      setSelectedTube(null);
      setHint(null);
      // Animate the bottle over the target with a liquid stream, then
      // commit the pour as the stream lands. Input locks meanwhile.
      pourIdRef.current += 1;
      setPouring({
        id: pourIdRef.current,
        from: fromIndex,
        to: index,
        color: result.move.color,
        count: result.move.count,
        sourceTube: [...tubes[fromIndex]],
      });
      playPourSound(state.soundEnabled, result.move.count);
      void triggerPourHaptic(state.hapticsEnabled);
      if (pourTimerRef.current) clearTimeout(pourTimerRef.current);
      pourTimerRef.current = setTimeout(() => {
        setTubes(result.nextTubes);
        setHistory((prev) => [...prev, result.move]);
        setMoves(nextMoves);
        if (result.completedTarget) {
          playTubeCompleteSound(state.soundEnabled);
          void triggerCompleteTubeHaptic(state.hapticsEnabled);
        }
        if (
          levelConfig.special === 'vine' &&
          !vineUnlocked &&
          countCompletedTubes(result.nextTubes) >= 1
        ) {
          setVineUnlocked(true);
          flashBanner('Vine bottle freed!');
          playCoinSound(state.soundEnabled);
        }
        if (isSolved(result.nextTubes)) {
          handleWin(nextMoves);
        }
        setPouring(null);
      }, pourDurationMs(result.move.count));
    },
    [
      flashBanner,
      handleWin,
      levelConfig.special,
      moves,
      pouring,
      selectedTube,
      state.hapticsEnabled,
      state.soundEnabled,
      triggerShake,
      tubes,
      vineLockedIndex,
      vineUnlocked,
      winSummary,
    ]
  );

  const executeUndo = useCallback(() => {
    setHistory((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      setTubes((currentTubes) => undoMove(currentTubes, last));
      setSelectedTube(null);
      setHint(null);
      setMoves((m) => Math.max(0, m - 1));
      playSelectSound(state.soundEnabled);
      void triggerSelectHaptic(state.hapticsEnabled);
      return prev.slice(0, -1);
    });
  }, [state.hapticsEnabled, state.soundEnabled]);

  const handleUndo = useCallback(() => {
    if (history.length === 0 || winSummary || pouring) return;
    if (freeUndosLeft > 0) {
      setFreeUndosLeft((n) => n - 1);
      executeUndo();
      return;
    }
    setPendingReward({
      label: '+3 Undos',
      onClaim: () => {
        setFreeUndosLeft(2);
        executeUndo();
        flashBanner('Unlocked +3 Undos!');
      },
    });
  }, [executeUndo, flashBanner, freeUndosLeft, history.length, pouring, winSummary]);

  const revealHint = useCallback(() => {
    const move = getBestHintMove(tubes, vineLockedIndex);
    if (!move) {
      flashBanner('Try Undo or add an Extra Tube!');
      return;
    }
    setHint(move);
    setSelectedTube(move.from);
    playSelectSound(state.soundEnabled);
    flashBanner('Pour from highlighted tube to target');
  }, [flashBanner, state.soundEnabled, tubes, vineLockedIndex]);

  const handleHint = useCallback(() => {
    if (winSummary || pouring) return;
    if (freeHintsLeft > 0) {
      setFreeHintsLeft((n) => n - 1);
      revealHint();
      return;
    }
    setPendingReward({
      label: '+1 Smart Hint',
      onClaim: () => {
        revealHint();
      },
    });
  }, [freeHintsLeft, pouring, revealHint, winSummary]);

  const handleAddExtraTube = useCallback(() => {
    if (extraTubesAdded >= ECONOMY.MAX_EXTRA_TUBES || winSummary || pouring) return;
    setPendingReward({
      label: '+1 Extra Empty Tube',
      onClaim: () => {
        setTubes((prev) => [...prev, []]);
        setExtraTubesAdded((n) => n + 1);
        setHint(null);
        playCoinSound(state.soundEnabled);
        flashBanner('Extra empty tube added!');
      },
    });
  }, [extraTubesAdded, flashBanner, pouring, state.soundEnabled, winSummary]);

  const handleOpenShop = useCallback(() => {
    setReturnScreen(screen);
    setScreen('shop');
  }, [screen]);

  const handleWatchCoinsAd = useCallback(() => {
    setPendingReward({
      label: `+${ECONOMY.REWARDED_AD_COINS} Coins`,
      onClaim: () => {
        persistUpdate((prev) => ({
          ...prev,
          coins: prev.coins + ECONOMY.REWARDED_AD_COINS,
        }));
        playCoinSound(state.soundEnabled);
        flashBanner(`+${ECONOMY.REWARDED_AD_COINS} bonus coins added!`);
      },
    });
  }, [flashBanner, persistUpdate, state.soundEnabled]);

  const handleToggleRemoveAds = useCallback(() => {
    persistUpdate((prev) => ({
      ...prev,
      adsRemoved: !prev.adsRemoved,
    }));
    playCoinSound(state.soundEnabled);
  }, [persistUpdate, state.soundEnabled]);

  const handleSelectOrUnlockTheme = useCallback(
    (themeId: ThemeId) => {
      if (state.unlockedThemes.includes(themeId)) {
        persistUpdate((prev) => ({ ...prev, selectedTheme: themeId }));
        playSelectSound(state.soundEnabled);
        return;
      }
      const target = THEMES[themeId];
      if (state.coins < target.cost) {
        const msg = `You need ${target.cost - state.coins} more coins to unlock ${target.name}. Watch a rewarded ad for +${ECONOMY.REWARDED_AD_COINS} coins!`;
        if (Platform.OS === 'web') {
          window.alert(msg);
        } else {
          Alert.alert('Not enough coins', msg);
        }
        return;
      }
      persistUpdate((prev) => ({
        ...prev,
        coins: prev.coins - target.cost,
        unlockedThemes: [...prev.unlockedThemes, themeId],
        selectedTheme: themeId,
      }));
      playCoinSound(state.soundEnabled);
    },
    [persistUpdate, state.coins, state.soundEnabled, state.unlockedThemes]
  );

  const handleSelectOrUnlockVessel = useCallback(
    (vesselId: VesselShape) => {
      if (state.unlockedVessels.includes(vesselId)) {
        persistUpdate((prev) => ({ ...prev, selectedVessel: vesselId }));
        playSelectSound(state.soundEnabled);
        return;
      }
      const target = VESSELS.find((v) => v.id === vesselId);
      if (!target) return;
      if (state.coins < target.cost) {
        const msg = `You need ${target.cost - state.coins} more coins to unlock ${target.name}.`;
        if (Platform.OS === 'web') window.alert(msg);
        else Alert.alert('Not enough coins', msg);
        return;
      }
      persistUpdate((prev) => ({
        ...prev,
        coins: prev.coins - target.cost,
        unlockedVessels: [...prev.unlockedVessels, vesselId],
        selectedVessel: vesselId,
      }));
      playCoinSound(state.soundEnabled);
    },
    [persistUpdate, state.coins, state.soundEnabled, state.unlockedVessels]
  );

  const handleResetProgress = useCallback(() => {
    const runReset = async () => {
      await clearPersistedState();
      setState(DEFAULT_PERSISTED_STATE);
      setSettingsOpen(false);
      startLevel(1);
      setScreen('home');
    };

    if (Platform.OS === 'web') {
      if (window.confirm('Reset all levels, stars, streak, and coins?')) {
        void runReset();
      }
    } else {
      Alert.alert(
        'Reset Progress',
        'Reset all levels, stars, streak, and coins?',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Reset', style: 'destructive', onPress: () => void runReset() },
        ]
      );
    }
  }, [startLevel]);

  if (!hydrated) {
    return (
      <View style={[styles.loading, { backgroundColor: '#0C1022' }]}>
        <ActivityIndicator size="large" color="#6C7BFF" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <LinearGradient colors={theme.bgGradient} style={styles.root}>
        <Scenery theme={theme} />
        <StatusBar style={theme.isDark ? 'light' : 'dark'} />
        <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
          {screen === 'home' && (
            <ScreenTransition key="home">
            <HomeScreen
              theme={theme}
              state={state}
              gameMode={gameMode}
              onSelectMode={(mode) => {
                playSelectSound(state.soundEnabled);
                void triggerSelectHaptic(state.hapticsEnabled);
                setGameMode(mode);
                persistUpdate((prev) => ({ ...prev, selectedMode: mode }));
              }}
              onPlay={() => {
                playSelectSound(state.soundEnabled);
                void triggerSelectHaptic(state.hapticsEnabled);
                startLevel(state.currentLevel);
              }}
              onPlayDaily={() => {
                playSelectSound(state.soundEnabled);
                void triggerSelectHaptic(state.hapticsEnabled);
                startDaily();
              }}
              dailyCompleted={state.dailyCompletedDates.includes(getTodayKey())}
              onOpenLevels={() => setScreen('levels')}
              onOpenShop={handleOpenShop}
              onOpenSettings={() => setSettingsOpen(true)}
            />
            </ScreenTransition>
          )}

          {screen === 'game' && (
            <ScreenTransition key="game">
            <GameScreen
              theme={theme}
              levelConfig={levelConfig}
              tubes={tubes}
              selectedTube={selectedTube}
              moves={moves}
              freeUndosLeft={freeUndosLeft}
              freeHintsLeft={freeHintsLeft}
              extraTubesAdded={extraTubesAdded}
              canUndo={history.length > 0}
              hint={hint}
              shakeMap={shakeMap}
              coins={state.coins}
              adsRemoved={state.adsRemoved}
              colorblindMode={state.colorblindMode}
              winSummary={winSummary}
              statusBanner={statusBanner}
              pouring={pouring}
              vineLockedIndex={vineLockedIndex}
              renderStyle={gameMode === 'balls' ? 'balls' : 'liquid'}
              vessel={state.selectedVessel}
              onTubePress={handleTubePress}
              onUndo={handleUndo}
              onHint={handleHint}
              onAddExtraTube={handleAddExtraTube}
              onRestart={() => (levelConfig.isDaily ? startDaily() : startLevel(levelConfig.level))}
              onBack={() => setScreen('home')}
              onOpenShop={handleOpenShop}
              onNextLevel={() => (levelConfig.isDaily ? setScreen('home') : startLevel(levelConfig.level + 1))}
              onDoubleRewardAd={handleWatchCoinsAd}
            />
            </ScreenTransition>
          )}

          {screen === 'levels' && (
            <ScreenTransition key="levels">
            <LevelsScreen
              theme={theme}
              state={state}
              onSelectLevel={(lvl) => startLevel(lvl)}
              onBack={() => setScreen('home')}
              onOpenShop={handleOpenShop}
            />
            </ScreenTransition>
          )}

          {screen === 'shop' && (
            <ScreenTransition key="shop">
            <ShopScreen
              theme={theme}
              state={state}
              onBack={() => setScreen(returnScreen)}
              onWatchCoinsAd={handleWatchCoinsAd}
              onToggleRemoveAds={handleToggleRemoveAds}
              onSelectOrUnlockTheme={handleSelectOrUnlockTheme}
              onSelectOrUnlockVessel={handleSelectOrUnlockVessel}
            />
            </ScreenTransition>
          )}

          {achievementToast && (
            <View style={[styles.toastWrap, { backgroundColor: theme.surfaceElevated, borderColor: theme.warning }]}>
              <Text style={[styles.toastText, { color: theme.textPrimary }]}>
                🏆 {achievementToast}
              </Text>
            </View>
          )}

          <SettingsModal
            visible={settingsOpen}
            theme={theme}
            state={state}
            onClose={() => setSettingsOpen(false)}
            onToggleSound={() =>
              persistUpdate((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))
            }
            onToggleHaptics={() =>
              persistUpdate((prev) => ({ ...prev, hapticsEnabled: !prev.hapticsEnabled }))
            }
            onToggleColorblind={() =>
              persistUpdate((prev) => ({ ...prev, colorblindMode: !prev.colorblindMode }))
            }
            onResetProgress={handleResetProgress}
          />

          <RewardedAdModal
            visible={!!pendingReward}
            rewardLabel={pendingReward?.label ?? ''}
            theme={theme}
            onCancel={() => setPendingReward(null)}
            onComplete={() => {
              const claim = pendingReward?.onClaim;
              setPendingReward(null);
              claim?.();
            }}
          />
        </SafeAreaView>
      </LinearGradient>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  safe: {
    flex: 1,
  },
  toastWrap: {
    position: 'absolute',
    top: 54,
    alignSelf: 'center',
    maxWidth: '92%',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 99,
    borderWidth: 1.5,
    zIndex: 50,
    elevation: 12,
  },
  toastText: {
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'center',
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
