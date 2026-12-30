import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Animated, Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { RewardedAdModal } from './src/components/RewardedAdModal';
import { Scenery } from './src/components/Scenery';
import { VESSELS } from './src/constants/vessels';
import { ECONOMY } from './src/constants/ads';
import { THEMES } from './src/constants/themes';
import { checkBoardStuck, getBestHintMove, type HintMove } from './src/engine/hintSolver';
import { generateDailyLevel, generateLevel, tierCoinMultiplier } from './src/engine/levelGenerator';
import {
  addLives,
  applyLivesRegen,
  formatCountdown,
  LIVES_REFILL_COIN_COST,
  MAX_LIVES,
  msUntilNextLife,
  spendLife,
} from './src/services/lives';
import { LivesHearts } from './src/components/LivesHearts';
import { findNewAchievements } from './src/constants/achievements';
import {
  applyPour,
  calculateStars,
  canonicalStateKey,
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
import { LevelsScreen, type MapArrival } from './src/screens/LevelsScreen';
import { applyLevelWin, getModeProgress, withModeProgress } from './src/services/progress';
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
  const [livesModalOpen, setLivesModalOpen] = useState(false);
  const [nowTick, setNowTick] = useState(() => Date.now());
  const [mapArrival, setMapArrival] = useState<MapArrival | null>(null);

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
  // Board states visited this attempt (stack, current last). Hints must
  // never send the player back to one of these — that was the pink loop.
  const visitedKeysRef = useRef<string[]>([]);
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
      const loadedRaw = await loadPersistedState();
      if (!mounted) return;
      const regen = applyLivesRegen(loadedRaw);
      const loaded = { ...loadedRaw, ...regen };
      if (regen.lives !== loadedRaw.lives || regen.livesUpdatedAt !== loadedRaw.livesUpdatedAt) {
        void savePersistedState(loaded);
      }
      setState(loaded);
      setGameMode(loaded.selectedMode);
      const initialCfg = generateLevel(
        getModeProgress(loaded, loaded.selectedMode).currentLevel,
        loaded.selectedMode
      );
      setLevelConfig(initialCfg);
      setTubes(cloneTubes(initialCfg.tubes));
      setHydrated(true);
    })();
    return () => {
      mounted = false;
      if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
    };
  }, []);

  const livesMsUntilNext = msUntilNextLife(state, nowTick);

  useEffect(() => {
    if (state.lives >= MAX_LIVES && !livesModalOpen) return;
    const id = setInterval(() => {
      setNowTick(Date.now());
      setState((prev) => {
        const regen = applyLivesRegen(prev);
        if (regen.lives === prev.lives && regen.livesUpdatedAt === prev.livesUpdatedAt) {
          return prev;
        }
        const next = { ...prev, ...regen };
        void savePersistedState(next);
        return next;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [state.lives, livesModalOpen]);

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
      visitedKeysRef.current = [canonicalStateKey(cfg.tubes)];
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
    (levelNum: number, opts?: { bypassLives?: boolean }) => {
      // 0 lives blocks starting a new (uncompleted) level. Replaying a
      // completed level is always free.
      const isReplay = (getModeProgress(state, gameMode).levelStars[levelNum] ?? 0) > 0;
      const regen = applyLivesRegen(state);
      if (!opts?.bypassLives && !isReplay && regen.lives <= 0) {
        setNowTick(Date.now());
        setLivesModalOpen(true);
        return;
      }
      const cfg = generateLevel(levelNum, gameMode);
      // Starting a level (incl. replaying an old one) never moves the
      // mode frontier; only winning the frontier level advances it.
      persistUpdate((prev) => ({
        ...prev,
        ...applyLivesRegen(prev),
        selectedMode: gameMode,
      }));
      loadBoard(cfg);
    },
    [persistUpdate, gameMode, loadBoard, state]
  );


  const startDaily = useCallback(() => {
    loadBoard(generateDailyLevel(getTodayKey()));
  }, [loadBoard]);

  /**
   * Restart handling with lives: restarting an uncompleted level after
   * making moves (including when stuck with no moves left) costs 1 life.
   * Restarting before any move, replaying a completed level, and the
   * Daily Challenge are free. Quitting to home mid-level is also free
   * (player-friendly) — the cost only applies on restart.
   */
  const handleRestart = useCallback(() => {
    if (levelConfig.isDaily) {
      startDaily();
      return;
    }
    const isReplay = (getModeProgress(state, gameMode).levelStars[levelConfig.level] ?? 0) > 0;
    if (moves === 0 || isReplay || winSummary) {
      startLevel(levelConfig.level, { bypassLives: true });
      return;
    }
    const regen = applyLivesRegen(state);
    if (regen.lives <= 0) {
      setNowTick(Date.now());
      setLivesModalOpen(true);
      return;
    }
    const spent = spendLife(regen);
    persistUpdate((prev) => ({ ...prev, ...spendLife(applyLivesRegen(prev)) }));
    flashBanner(
      spent.lives > 0
        ? `Restarted — 1 life used (${spent.lives} left)`
        : 'Restarted — that was your last life!'
    );
    startLevel(levelConfig.level, { bypassLives: true });
  }, [flashBanner, gameMode, levelConfig.isDaily, levelConfig.level, moves, persistUpdate, startDaily, startLevel, state, winSummary]);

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
        : Math.round(ECONOMY.LEVEL_WIN_BASE_COINS * tierCoinMultiplier(levelConfig.tier));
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

      if (!isDaily) {
        // Remember where the map line should animate to when the player
        // taps Continue on the win modal.
        const preview = applyLevelWin(
          getModeProgress(state, gameMode),
          levelConfig.level,
          stars
        );
        setMapArrival({
          mode: gameMode,
          fromLevel: levelConfig.level,
          toLevel: preview.frontierLevel,
          celebrate: preview.newlyUnlocked,
          nonce: Date.now(),
        });
      }
      persistUpdate((prev) => {
        const modeProgress = getModeProgress(prev, gameMode);
        const winResult = isDaily
          ? null
          : applyLevelWin(modeProgress, levelConfig.level, stars);
        let next: PersistedState = {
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
        };
        if (winResult) {
          next = withModeProgress(next, gameMode, winResult.progress);
        }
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
      levelConfig.tier,
      persistUpdate,
      state.dailyCompletedDates,
      state.hapticsEnabled,
      state.modeProgress,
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

  // Solver-proven dead end, checked after every move so the player is
  // warned immediately instead of wandering into a silent trap.
  const isStuck = React.useMemo(
    () =>
      !winSummary &&
      !pouring &&
      moves > 0 &&
      checkBoardStuck(tubes, vineLockedIndex) === 'stuck',
    [tubes, vineLockedIndex, winSummary, pouring, moves]
  );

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
        visitedKeysRef.current = [...visitedKeysRef.current, canonicalStateKey(result.nextTubes)];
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
      visitedKeysRef.current = visitedKeysRef.current.slice(0, -1);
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
  }, [executeUndo, flashBanner, freeUndosLeft, history.length, isStuck, pouring, winSummary]);

  const revealHint = useCallback((): boolean => {
    if (isStuck) {
      flashBanner('No useful moves left — Undo, watch ad for +1 Tube, or Restart');
      return false;
    }
    const avoid = visitedKeysRef.current.slice(0, -1);
    const move = getBestHintMove(tubes, vineLockedIndex, { avoidStateKeys: avoid });
    if (!move) {
      // Solvable only by going back, or not solvable within budget:
      // explain instead of suggesting a looping move.
      const anyMove = getBestHintMove(tubes, vineLockedIndex);
      flashBanner(
        anyMove
          ? 'Only way forward is back — try Undo, then a different move'
          : 'No useful moves left — Undo, watch ad for +1 Tube, or Restart'
      );
      return false;
    }
    if (hint && hint.from === move.from && hint.to === move.to) {
      return false; // same hint already shown; don't charge again
    }
    setHint(move);
    setSelectedTube(move.from);
    playSelectSound(state.soundEnabled);
    flashBanner('Pour from highlighted tube to target');
    return true;
  }, [flashBanner, hint, isStuck, state.soundEnabled, tubes, vineLockedIndex]);

  const handleHint = useCallback(() => {
    if (winSummary || pouring) return;
    if (freeHintsLeft > 0) {
      if (revealHint()) setFreeHintsLeft((n) => n - 1);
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
      label: '+1 Extra Empty Tube (watch ad to claim)',
      onClaim: () => {
        setTubes((prev) => {
          const next = [...prev, []];
          visitedKeysRef.current = [canonicalStateKey(next)];
          return next;
        });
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
      setGameMode('classic');
      setMapArrival(null);
      setWinSummary(null);
      setSettingsOpen(false);
      const cfg = generateLevel(1, 'classic');
      setLevelConfig(cfg);
      setTubes(cloneTubes(cfg.tubes));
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
  }, []);

  const handleSelectMode = useCallback(
    (mode: GameMode) => {
      playSelectSound(state.soundEnabled);
      void triggerSelectHaptic(state.hapticsEnabled);
      setGameMode(mode);
      setMapArrival((prev) => (prev && prev.mode === mode ? prev : null));
      persistUpdate((prev) => ({ ...prev, selectedMode: mode }));
    },
    [persistUpdate, state.hapticsEnabled, state.soundEnabled]
  );

  const playCurrentLevel = useCallback(() => {
    playSelectSound(state.soundEnabled);
    void triggerSelectHaptic(state.hapticsEnabled);
    startLevel(getModeProgress(state, gameMode).currentLevel);
  }, [gameMode, startLevel, state]);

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
              onSelectMode={handleSelectMode}
              onPlay={playCurrentLevel}
              onPlayDaily={() => {
                playSelectSound(state.soundEnabled);
                void triggerSelectHaptic(state.hapticsEnabled);
                startDaily();
              }}
              dailyCompleted={state.dailyCompletedDates.includes(getTodayKey())}
              livesMsUntilNext={livesMsUntilNext}
              onLivesPress={() => { setNowTick(Date.now()); setLivesModalOpen(true); }}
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
              isStuck={isStuck}
              shakeMap={shakeMap}
              coins={state.coins}
              lives={state.lives}
              livesMsUntilNext={livesMsUntilNext}
              adsRemoved={state.adsRemoved}
              colorblindMode={state.colorblindMode}
              winSummary={winSummary}
              statusBanner={statusBanner}
              pouring={pouring}
              vineLockedIndex={vineLockedIndex}
              renderStyle={gameMode === 'balls' ? 'balls' : 'liquid'}
              gameMode={gameMode}
              vessel={state.selectedVessel}
              onTubePress={handleTubePress}
              onUndo={handleUndo}
              onHint={handleHint}
              onAddExtraTube={handleAddExtraTube}
              onRestart={handleRestart}
              onBack={() => setScreen('home')}
              onOpenShop={handleOpenShop}
              onNextLevel={() => {
                if (levelConfig.isDaily) {
                  setWinSummary(null);
                  setScreen('home');
                } else {
                  // Show the snake map first: line advances to the new
                  // level, then the player taps Play there.
                  setWinSummary(null);
                  setScreen('levels');
                }
              }}
              onDoubleRewardAd={handleWatchCoinsAd}
            />
            </ScreenTransition>
          )}

          {screen === 'levels' && (
            <ScreenTransition key="levels">
            <LevelsScreen
              theme={theme}
              state={state}
              gameMode={gameMode}
              onSelectMode={handleSelectMode}
              arrival={mapArrival}
              livesMsUntilNext={livesMsUntilNext}
              onPlayCurrent={playCurrentLevel}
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

          <Modal
            visible={livesModalOpen}
            transparent
            animationType="fade"
            onRequestClose={() => setLivesModalOpen(false)}
          >
            <View style={styles.modalBackdrop}>
              <View
                style={[
                  styles.livesCard,
                  { backgroundColor: theme.surfaceElevated, borderColor: theme.surfaceBorder },
                ]}
              >
                <Text style={[styles.livesTitle, { color: theme.textPrimary }]}>
                  {state.lives <= 0 ? 'Out of lives!' : 'Your lives'}
                </Text>
                <LivesHearts
                  theme={theme}
                  lives={state.lives}
                  msUntilNext={livesMsUntilNext}
                  size={26}
                  showCountdown={false}
                />
                <Text style={[styles.livesText, { color: theme.textSecondary }]}>
                  {state.lives >= MAX_LIVES
                    ? 'Lives full — good luck!'
                    : `Next life in ${formatCountdown(livesMsUntilNext)} (1 every 30 min). Restarting a level after making moves uses 1 life.`}
                </Text>
                {state.lives < MAX_LIVES && (
                  <>
                    <Pressable
                      style={[styles.livesBtn, { backgroundColor: theme.accent }]}
                      onPress={() => {
                        setLivesModalOpen(false);
                        setPendingReward({
                          label: '+1 Life',
                          onClaim: () => {
                            persistUpdate((prev) => ({
                              ...prev,
                              ...addLives(applyLivesRegen(prev), 1),
                            }));
                            playCoinSound(state.soundEnabled);
                            flashBanner('+1 life added!');
                          },
                        });
                      }}
                    >
                      <Text style={styles.livesBtnText}>Watch ad for +1 life</Text>
                    </Pressable>
                    <Pressable
                      style={[
                        styles.livesBtn,
                        {
                          backgroundColor: theme.surface,
                          borderWidth: 1,
                          borderColor: theme.surfaceBorder,
                          opacity: state.coins >= LIVES_REFILL_COIN_COST ? 1 : 0.45,
                        },
                      ]}
                      disabled={state.coins < LIVES_REFILL_COIN_COST}
                      onPress={() => {
                        persistUpdate((prev) => ({
                          ...prev,
                          coins: prev.coins - LIVES_REFILL_COIN_COST,
                          ...addLives(applyLivesRegen(prev), MAX_LIVES),
                        }));
                        playCoinSound(state.soundEnabled);
                        flashBanner('Lives refilled!');
                        setLivesModalOpen(false);
                      }}
                    >
                      <Text style={[styles.livesBtnText, { color: theme.textPrimary }]}>
                        Refill all lives · {LIVES_REFILL_COIN_COST} coins
                        {state.coins < LIVES_REFILL_COIN_COST ? ` (you have ${state.coins})` : ''}
                      </Text>
                    </Pressable>
                  </>
                )}
                <Pressable style={styles.livesClose} onPress={() => setLivesModalOpen(false)}>
                  <Text style={{ color: theme.textMuted, fontWeight: '800' }}>Close</Text>
                </Pressable>
              </View>
            </View>
          </Modal>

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
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(5,8,20,0.62)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  livesCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 24,
    borderWidth: 1,
    padding: 22,
    alignItems: 'center',
    gap: 12,
  },
  livesTitle: { fontSize: 22, fontWeight: '900' },
  livesText: { fontSize: 13.5, lineHeight: 19, textAlign: 'center' },
  livesBtn: {
    width: '100%',
    paddingVertical: 13,
    borderRadius: 14,
    alignItems: 'center',
  },
  livesBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '900' },
  livesClose: { paddingVertical: 6, paddingHorizontal: 14 },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
