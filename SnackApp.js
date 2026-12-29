import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Dimensions,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';

const TUBE_CAPACITY = 4;

const ECONOMY = {
  LEVEL_WIN_BASE_COINS: 25,
  THREE_STAR_BONUS: 15,
  DAILY_STREAK_BONUS: 30,
  REWARDED_AD_COINS: 60,
  FREE_UNDOS_PER_LEVEL: 3,
  FREE_HINTS_PER_LEVEL: 1,
  MAX_EXTRA_TUBES: 2,
  REMOVE_ADS_PRICE: '£2.99',
};

const COLORS = {
  coral: { label: 'Coral', main: '#FF5D6C', top: '#FF8A95', bottom: '#D63848', sym: '●', symCol: '#FFF' },
  sky: { label: 'Sky', main: '#3BA3FF', top: '#78C3FF', bottom: '#1A76D9', sym: '▲', symCol: '#FFF' },
  emerald: { label: 'Emerald', main: '#24D18F', top: '#66EAB7', bottom: '#129E69', sym: '■', symCol: '#FFF' },
  amber: { label: 'Amber', main: '#FFB627', top: '#FFD378', bottom: '#D98B0A', sym: '◆', symCol: '#3B2300' },
  violet: { label: 'Violet', main: '#9B6BFF', top: '#C2A1FF', bottom: '#703FDB', sym: '★', symCol: '#FFF' },
  rose: { label: 'Rose', main: '#FF63B8', top: '#FF9CD2', bottom: '#D1388C', sym: '♥', symCol: '#FFF' },
  cyan: { label: 'Cyan', main: '#21D4E5', top: '#72EAF6', bottom: '#0C9FB0', sym: '✚', symCol: '#002D37' },
  lime: { label: 'Lime', main: '#9DE031', top: '#C5F274', bottom: '#70AD12', sym: '✦', symCol: '#233700' },
  orange: { label: 'Orange', main: '#FF8438', top: '#FFB07A', bottom: '#D65B12', sym: '⬟', symCol: '#FFF' },
  indigo: { label: 'Indigo', main: '#5E6CFF', top: '#919CFF', bottom: '#3B47D6', sym: '◈', symCol: '#FFF' },
};

const COLOR_ORDER = Object.keys(COLORS);

const THEMES = {
  midnight: {
    id: 'midnight',
    name: 'Midnight Lab',
    desc: 'Deep velvet indigo with glowing glass vials',
    cost: 0,
    isDark: true,
    bg: '#0E1329',
    bgAlt: '#151B38',
    surface: 'rgba(255,255,255,0.06)',
    surfaceEl: 'rgba(255,255,255,0.11)',
    border: 'rgba(255,255,255,0.14)',
    text: '#F7F8FC',
    textSec: '#B9C2E2',
    muted: '#7F8AB5',
    accent: '#6C7BFF',
    accentText: '#FFFFFF',
    success: '#24D18F',
    warning: '#FFB627',
    danger: '#FF5D6C',
    tubeGlass: 'rgba(255,255,255,0.07)',
    tubeBorder: 'rgba(215,226,255,0.45)',
    tubeSel: '#FFD166',
    shine: 'rgba(255,255,255,0.28)',
    badgeBg: 'rgba(108,123,255,0.22)',
  },
  sunrise: {
    id: 'sunrise',
    name: 'Sunrise Glass',
    desc: 'Warm sunlit porcelain studio (light mode)',
    cost: 150,
    isDark: false,
    bg: '#FFF2E6',
    bgAlt: '#FDE4DC',
    surface: 'rgba(255,255,255,0.72)',
    surfaceEl: 'rgba(255,255,255,0.92)',
    border: 'rgba(40,35,70,0.12)',
    text: '#201D36',
    textSec: '#544F75',
    muted: '#827BA3',
    accent: '#FF6B57',
    accentText: '#FFFFFF',
    success: '#17A972',
    warning: '#E5970A',
    danger: '#E23D4E',
    tubeGlass: 'rgba(255,255,255,0.62)',
    tubeBorder: 'rgba(55,48,92,0.32)',
    tubeSel: '#FF6B57',
    shine: 'rgba(255,255,255,0.72)',
    badgeBg: 'rgba(255,107,87,0.14)',
  },
  ocean: {
    id: 'ocean',
    name: 'Ocean Calm',
    desc: 'Tranquil deep-sea teal & seafoam light',
    cost: 250,
    isDark: true,
    bg: '#071E28',
    bgAlt: '#0C2F3E',
    surface: 'rgba(255,255,255,0.06)',
    surfaceEl: 'rgba(130,232,230,0.12)',
    border: 'rgba(130,232,230,0.2)',
    text: '#EEFBFC',
    textSec: '#9FD2D9',
    muted: '#659BA3',
    accent: '#21D4E5',
    accentText: '#052229',
    success: '#24D18F',
    warning: '#FFC857',
    danger: '#FF6878',
    tubeGlass: 'rgba(130,232,230,0.07)',
    tubeBorder: 'rgba(165,240,245,0.45)',
    tubeSel: '#6CF2E8',
    shine: 'rgba(235,255,255,0.26)',
    badgeBg: 'rgba(33,212,229,0.2)',
  },
  candy: {
    id: 'candy',
    name: 'Arcade Plum',
    desc: 'Playful electric plum with bright neon glow',
    cost: 350,
    isDark: true,
    bg: '#1E0B2E',
    bgAlt: '#301148',
    surface: 'rgba(255,255,255,0.07)',
    surfaceEl: 'rgba(255,130,210,0.13)',
    border: 'rgba(255,150,220,0.22)',
    text: '#FFF5FC',
    textSec: '#DFB6EA',
    muted: '#A77EB8',
    accent: '#FF63B8',
    accentText: '#FFFFFF',
    success: '#32E0A1',
    warning: '#FFD24C',
    danger: '#FF5D73',
    tubeGlass: 'rgba(255,255,255,0.07)',
    tubeBorder: 'rgba(255,200,240,0.46)',
    tubeSel: '#FFE066',
    shine: 'rgba(255,255,255,0.28)',
    badgeBg: 'rgba(255,99,184,0.22)',
  },
};

const THEME_LIST = [THEMES.midnight, THEMES.sunrise, THEMES.ocean, THEMES.candy];

const HERO_TUBES = [
  ['coral', 'coral', 'amber', 'amber'],
  ['sky', 'sky', 'sky', 'sky'],
  ['violet', 'emerald', 'emerald', 'violet'],
  ['amber', 'coral', 'violet', 'emerald'],
];

// -------- Puzzle Engine --------
function cloneTubes(tubes) {
  return tubes.map((t) => [...t]);
}

function getTopColor(tube) {
  return tube.length ? tube[tube.length - 1] : null;
}

function getTopRunLength(tube) {
  if (!tube.length) return 0;
  const top = tube[tube.length - 1];
  let count = 0;
  for (let i = tube.length - 1; i >= 0; i--) {
    if (tube[i] === top) count++;
    else break;
  }
  return count;
}

function isTubeUniform(tube) {
  if (tube.length <= 1) return true;
  return tube.every((c) => c === tube[0]);
}

function isTubeComplete(tube) {
  return tube.length === TUBE_CAPACITY && isTubeUniform(tube);
}

function isSolved(tubes) {
  return tubes.every((t) => t.length === 0 || isTubeComplete(t));
}

function countCompleted(tubes) {
  return tubes.filter(isTubeComplete).length;
}

function canPour(tubes, from, to) {
  if (from === to || from < 0 || to < 0 || from >= tubes.length || to >= tubes.length) return false;
  const src = tubes[from];
  const dst = tubes[to];
  if (!src.length || dst.length >= TUBE_CAPACITY) return false;
  return dst.length === 0 || src[src.length - 1] === dst[dst.length - 1];
}

function isMeaningfulPour(tubes, from, to) {
  if (!canPour(tubes, from, to)) return false;
  if (tubes[to].length === 0 && isTubeUniform(tubes[from])) return false;
  return true;
}

function applyPour(tubes, from, to) {
  if (!canPour(tubes, from, to)) return null;
  const nextTubes = cloneTubes(tubes);
  const src = nextTubes[from];
  const dst = nextTubes[to];
  const color = src[src.length - 1];
  const count = Math.min(TUBE_CAPACITY - dst.length, getTopRunLength(src));
  for (let i = 0; i < count; i++) dst.push(src.pop());
  return { nextTubes, move: { from, to, color, count }, completedTarget: isTubeComplete(dst) };
}

function undoMove(tubes, move) {
  const next = cloneTubes(tubes);
  for (let i = 0; i < move.count; i++) {
    const val = next[move.to].pop();
    if (val !== undefined) next[move.from].push(val);
  }
  return next;
}

function hasAnyValidMove(tubes) {
  for (let i = 0; i < tubes.length; i++) {
    if (!tubes[i].length || isTubeComplete(tubes[i])) continue;
    for (let j = 0; j < tubes.length; j++) {
      if (isMeaningfulPour(tubes, i, j)) return true;
    }
  }
  return false;
}

function calculateStars(moves, par) {
  if (moves <= par) return 3;
  if (moves <= Math.ceil(par * 1.45) + 2) return 2;
  return 1;
}

function canonicalKey(tubes) {
  return tubes.map((t) => t.join(',')).sort().join('|');
}

// -------- Hint Solver --------
function scoreMove(tubes, from, to) {
  const src = tubes[from];
  const dst = tubes[to];
  const run = getTopRunLength(src);
  const poured = Math.min(run, TUBE_CAPACITY - dst.length);
  if (dst.length > 0 && isTubeUniform(dst) && dst.length + poured === TUBE_CAPACITY) return 100;
  if (run === src.length && poured === run && dst.length > 0) return 80;
  if (dst.length > 0 && isTubeUniform(dst)) return 65 + poured * 5;
  if (dst.length > 0 && getTopColor(dst) === getTopColor(src)) return 40 + poured * 4;
  if (dst.length === 0 && !isTubeUniform(src)) return 20 + poured * 2;
  return 1;
}

function findSolution(initialTubes, maxNodes = 22000) {
  if (isSolved(initialTubes)) return [];
  const visited = new Set([canonicalKey(initialTubes)]);
  const stack = [{ tubes: initialTubes, path: [] }];
  let nodes = 0;
  while (stack.length && nodes < maxNodes) {
    const cur = stack.pop();
    nodes++;
    if (cur.path.length > 60) continue;
    const moves = [];
    for (let from = 0; from < cur.tubes.length; from++) {
      if (!cur.tubes[from].length || isTubeComplete(cur.tubes[from])) continue;
      let usedEmpty = false;
      for (let to = 0; to < cur.tubes.length; to++) {
        if (!isMeaningfulPour(cur.tubes, from, to)) continue;
        if (cur.tubes[to].length === 0) {
          if (usedEmpty) continue;
          usedEmpty = true;
        }
        moves.push({ from, to, score: scoreMove(cur.tubes, from, to) });
      }
    }
    moves.sort((a, b) => b.score - a.score);
    for (let i = moves.length - 1; i >= 0; i--) {
      const m = moves[i];
      const res = applyPour(cur.tubes, m.from, m.to);
      if (!res) continue;
      if (isSolved(res.nextTubes)) return [...cur.path, { from: m.from, to: m.to }];
      const k = canonicalKey(res.nextTubes);
      if (!visited.has(k)) {
        visited.add(k);
        stack.push({ tubes: res.nextTubes, path: [...cur.path, { from: m.from, to: m.to }] });
      }
    }
  }
  return null;
}

function getHint(tubes) {
  const path = findSolution(tubes, 18000);
  if (path && path.length) return path[0];
  let best = null;
  for (let from = 0; from < tubes.length; from++) {
    if (!tubes[from].length || isTubeComplete(tubes[from])) continue;
    for (let to = 0; to < tubes.length; to++) {
      if (!isMeaningfulPour(tubes, from, to)) continue;
      const sc = scoreMove(tubes, from, to);
      if (!best || sc > best.score) best = { from, to, score: sc };
    }
  }
  return best ? { from: best.from, to: best.to } : null;
}

// -------- Guaranteed-Solvable Level Generator --------
function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s += 0x6d2b79f5;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(arr, rng) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function generateLevel(level) {
  const lvl = Math.max(1, Math.floor(level));
  if (lvl === 1) {
    return {
      level: 1,
      tubes: [
        ['coral', 'sky', 'coral', 'sky'],
        ['sky', 'coral', 'sky', 'coral'],
        [],
      ],
      colorCount: 2,
      parMoves: 4,
      difficulty: 'easy',
    };
  }
  if (lvl === 2) {
    return {
      level: 2,
      tubes: [
        ['emerald', 'amber', 'sky', 'emerald'],
        ['sky', 'emerald', 'amber', 'sky'],
        ['amber', 'sky', 'emerald', 'amber'],
        [],
        [],
      ],
      colorCount: 3,
      parMoves: 10,
      difficulty: 'easy',
    };
  }

  let colorCount = 4;
  let emptyTubes = 2;
  let steps = 22;
  let difficulty = 'easy';
  if (lvl <= 4) { colorCount = 3; steps = 14; }
  else if (lvl <= 7) { colorCount = 4; steps = 22; }
  else if (lvl <= 11) { colorCount = 5; steps = 30; difficulty = 'medium'; }
  else if (lvl <= 16) { colorCount = 6; steps = 38; difficulty = 'medium'; }
  else if (lvl <= 24) { colorCount = 7; steps = 46; difficulty = 'hard'; }
  else { colorCount = Math.min(10, 8 + Math.floor((lvl - 25) / 12)); steps = 54; difficulty = 'expert'; }

  let tubes = [];
  for (let attempt = 0; attempt < 6; attempt++) {
    const rng = makeRng(lvl * 7919 + attempt * 104729 + 1337);
    const chosen = shuffle(COLOR_ORDER, rng).slice(0, colorCount);
    tubes = chosen.map((c) => Array(TUBE_CAPACITY).fill(c));
    for (let i = 0; i < emptyTubes; i++) tubes.push([]);
    let lastFrom = -1;
    let lastTo = -1;

    for (let s = 0; s < steps * 2; s++) {
      const cands = [];
      for (let from = 0; from < tubes.length; from++) {
        const src = tubes[from];
        if (!src.length) continue;
        const top = getTopColor(src);
        const run = getTopRunLength(src);
        for (let to = 0; to < tubes.length; to++) {
          if (from === to || (from === lastTo && to === lastFrom)) continue;
          const dst = tubes[to];
          const space = TUBE_CAPACITY - dst.length;
          if (space <= 0 || getTopColor(dst) === top) continue;
          const maxK = Math.min(run, space);
          for (let k = 1; k <= maxK; k++) {
            if (k !== src.length && k >= run) continue;
            cands.push({ from, to, k, w: 1 + (dst.length > 0 ? 4 : 0) + (k <= 2 ? 2 : 0) + (isTubeComplete(src) ? 3 : 0) });
          }
        }
      }
      if (!cands.length) break;
      const total = cands.reduce((acc, c) => acc + c.w, 0);
      let r = rng() * total;
      let pick = cands[cands.length - 1];
      for (const c of cands) { r -= c.w; if (r <= 0) { pick = c; break; } }
      const col = tubes[pick.from][tubes[pick.from].length - 1];
      for (let i = 0; i < pick.k; i++) { tubes[pick.from].pop(); tubes[pick.to].push(col); }
      lastFrom = pick.from;
      lastTo = pick.to;
      if (s >= steps && !tubes.some(isTubeComplete)) break;
    }

    tubes = [...shuffle(tubes.filter((t) => t.length > 0), rng), ...tubes.filter((t) => t.length === 0)];
    if (!isSolved(tubes) && !tubes.some(isTubeComplete)) break;
  }

  let parMoves = Math.round(colorCount * 3.4);
  if (colorCount <= 6) {
    const sol = findSolution(tubes, 10000);
    if (sol && sol.length) parMoves = Math.max(sol.length, colorCount * 2);
  }
  return { level: lvl, tubes, colorCount, parMoves, difficulty };
}

// -------- Components --------
function GlassTube({
  tube,
  width,
  height,
  theme,
  isSelected,
  isHintSource,
  isHintTarget,
  shakeTrigger,
  colorblindMode,
  disabled,
  onPress,
}) {
  const liftAnim = useRef(new Animated.Value(0)).current;
  const shakeAnim = useRef(new Animated.Value(0)).current;
  const popAnim = useRef(new Animated.Value(1)).current;
  const complete = isTubeComplete(tube);
  const prevComplete = useRef(complete);

  useEffect(() => {
    Animated.spring(liftAnim, {
      toValue: isSelected ? -16 : 0,
      friction: 6,
      tension: 120,
      useNativeDriver: true,
    }).start();
  }, [isSelected, liftAnim]);

  useEffect(() => {
    if (!shakeTrigger) return;
    shakeAnim.setValue(0);
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: -7, duration: 45, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 7, duration: 55, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -4, duration: 45, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 40, useNativeDriver: true }),
    ]).start();
  }, [shakeTrigger, shakeAnim]);

  useEffect(() => {
    if (complete && !prevComplete.current) {
      Animated.sequence([
        Animated.spring(popAnim, { toValue: 1.09, friction: 4, tension: 180, useNativeDriver: true }),
        Animated.spring(popAnim, { toValue: 1, friction: 5, tension: 140, useNativeDriver: true }),
      ]).start();
    }
    prevComplete.current = complete;
  }, [complete, popAnim]);

  const bottomRadius = Math.round(width / 2);
  const segmentHeight = (height - 20) / TUBE_CAPACITY;
  const borderColor = complete
    ? theme.success
    : isSelected
    ? theme.tubeSel
    : isHintSource
    ? '#FFD166'
    : isHintTarget
    ? '#24D18F'
    : theme.tubeBorder;

  return (
    <Pressable onPress={onPress} disabled={disabled} hitSlop={6} style={styles.tubePress}>
      <Animated.View
        style={{
          alignItems: 'center',
          transform: [{ translateY: liftAnim }, { translateX: shakeAnim }, { scale: popAnim }],
        }}
      >
        {(isHintSource || isHintTarget) && (
          <View style={[styles.hintPill, { backgroundColor: isHintSource ? '#FFD166' : '#24D18F' }]}>
            <Text style={styles.hintPillText}>{isHintSource ? 'FROM' : 'HERE'}</Text>
          </View>
        )}
        {complete && (
          <View style={[styles.completeCap, { backgroundColor: theme.success }]}>
            <Text style={styles.completeCapText}>✓</Text>
          </View>
        )}
        <View style={[styles.tubeLip, { width: width + 8, borderColor, backgroundColor: theme.tubeGlass }]} />
        <View
          style={[
            styles.tubeBody,
            {
              width,
              height,
              borderColor,
              backgroundColor: theme.tubeGlass,
              borderBottomLeftRadius: bottomRadius,
              borderBottomRightRadius: bottomRadius,
              borderWidth: isSelected || complete || isHintSource || isHintTarget ? 2.5 : 1.75,
            },
          ]}
        >
          <View style={styles.liquidContainer}>
            {tube.map((colorId, idx) => {
              const spec = COLORS[colorId];
              const isBottom = idx === 0;
              const isTop = idx === tube.length - 1;
              const sameAbove = !isTop && tube[idx + 1] === colorId;
              const sameBelow = !isBottom && tube[idx - 1] === colorId;
              return (
                <View
                  key={`${idx}-${colorId}`}
                  style={{
                    width: '100%',
                    height: segmentHeight + (sameBelow ? 1 : 0),
                    marginTop: sameAbove ? -1 : 0,
                    backgroundColor: spec.main,
                    borderBottomLeftRadius: isBottom ? bottomRadius - 4 : 0,
                    borderBottomRightRadius: isBottom ? bottomRadius - 4 : 0,
                    borderTopLeftRadius: isTop ? 5 : 0,
                    borderTopRightRadius: isTop ? 5 : 0,
                    alignItems: 'center',
                    justifyContent: 'center',
                    overflow: 'hidden',
                  }}
                >
                  {/* Subtle top glow strip */}
                  <View
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      right: 0,
                      height: isTop ? 5 : 3,
                      backgroundColor: isTop ? 'rgba(255,255,255,0.42)' : spec.top,
                      opacity: isTop ? 1 : 0.35,
                    }}
                  />
                  {/* Subtle bottom depth */}
                  {!sameBelow && (
                    <View
                      style={{
                        position: 'absolute',
                        bottom: 0,
                        left: 0,
                        right: 0,
                        height: 6,
                        backgroundColor: spec.bottom,
                        opacity: 0.4,
                      }}
                    />
                  )}
                  {colorblindMode && (
                    <Text style={{ color: spec.symCol, fontWeight: '800', fontSize: Math.max(11, Math.round(width * 0.28)) }}>
                      {spec.sym}
                    </Text>
                  )}
                </View>
              );
            })}
          </View>
          <View pointerEvents="none" style={[styles.glassShine, { backgroundColor: theme.shine, height: height - 28 }]} />
        </View>
        <View
          style={[
            styles.floorShadow,
            {
              width: width * 0.72,
              backgroundColor: theme.isDark ? 'rgba(0,0,0,0.45)' : 'rgba(40,30,70,0.16)',
              opacity: isSelected ? 0.22 : 0.75,
            },
          ]}
        />
      </Animated.View>
    </Pressable>
  );
}

function AdBanner({ theme, adsRemoved, onRemovePress }) {
  if (adsRemoved) return null;
  return (
    <View
      style={[
        styles.banner,
        {
          backgroundColor: theme.isDark ? '#0B0F22' : '#FFFFFF',
          borderTopColor: theme.border,
        },
      ]}
    >
      <View style={styles.bannerInner}>
        <View style={[styles.adBadge, { backgroundColor: theme.warning }]}>
          <Text style={styles.adBadgeText}>AD</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: theme.text, fontSize: 12, fontWeight: '700' }} numberOfLines={1}>
            AdMob Test Banner Slot
          </Text>
          <Text style={{ color: theme.muted, fontSize: 10 }} numberOfLines={1}>
            Live ads show here after EAS + AdMob setup
          </Text>
        </View>
        <Pressable
          onPress={onRemovePress}
          style={[styles.removePill, { backgroundColor: theme.surfaceEl, borderColor: theme.border }]}
        >
          <Text style={{ color: theme.textSec, fontSize: 10, fontWeight: '800' }}>
            {ECONOMY.REMOVE_ADS_PRICE}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

function RewardedAdModal({ visible, rewardLabel, theme, onComplete, onCancel }) {
  const [left, setLeft] = useState(3);
  useEffect(() => {
    if (!visible) { setLeft(3); return; }
    setLeft(3);
    const id = setInterval(() => {
      setLeft((prev) => {
        if (prev <= 1) { clearInterval(id); return 0; }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [visible]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        <View style={[styles.modalCard, { backgroundColor: theme.isDark ? '#151B36' : '#FFFFFF', borderColor: theme.border }]}>
          <View style={styles.modalTopRow}>
            <View style={[styles.adBadge, { backgroundColor: theme.warning }]}>
              <Text style={styles.adBadgeText}>TEST REWARDED AD</Text>
            </View>
            <Pressable onPress={onCancel} hitSlop={10}>
              <Text style={{ color: theme.muted, fontSize: 20, fontWeight: '700' }}>✕</Text>
            </Pressable>
          </View>
          <View style={styles.videoMock}>
            <Text style={{ fontSize: 40, color: '#FFF' }}>▶</Text>
            <Text style={{ color: '#FFF', fontSize: 18, fontWeight: '800' }}>Sponsor Video Preview</Text>
            <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 12, textAlign: 'center' }}>
              Simulated AdMob rewarded video (Expo Go safe)
            </Text>
          </View>
          <Text style={{ color: theme.textSec, fontSize: 14, textAlign: 'center' }}>
            Reward: <Text style={{ color: theme.text, fontWeight: '800' }}>{rewardLabel}</Text>
          </Text>
          {left > 0 ? (
            <View style={[styles.modalBtn, { backgroundColor: theme.surfaceEl }]}>
              <Text style={{ color: theme.muted, fontWeight: '700' }}>Claim in {left}s…</Text>
            </View>
          ) : (
            <Pressable onPress={onComplete} style={[styles.modalBtn, { backgroundColor: theme.success }]}>
              <Text style={{ color: '#062116', fontWeight: '900', fontSize: 15 }}>Claim Reward</Text>
            </Pressable>
          )}
        </View>
      </View>
    </Modal>
  );
}

function ConfettiBurst({ active }) {
  const anim = useRef(new Animated.Value(0)).current;
  const w = Math.min(Dimensions.get('window').width, 460);
  const pieces = useMemo(
    () =>
      Array.from({ length: 24 }, (_, i) => ({
        id: i,
        color: ['#FF5D6C', '#3BA3FF', '#24D18F', '#FFB627', '#9B6BFF', '#FF63B8'][i % 6],
        endX: ((i / 23) - 0.5) * w * 0.9,
        endY: 160 + (i * 37) % 240,
        rot: `${(i % 2 ? 1 : -1) * (180 + (i * 41) % 320)}deg`,
        size: 8 + (i % 3) * 3,
      })),
    [w]
  );

  useEffect(() => {
    if (!active) { anim.setValue(0); return; }
    anim.setValue(0);
    Animated.timing(anim, { toValue: 1, duration: 1400, useNativeDriver: true }).start();
  }, [active, anim]);

  if (!active) return null;
  return (
    <View pointerEvents="none" style={styles.confettiOverlay}>
      {pieces.map((p) => (
        <Animated.View
          key={p.id}
          style={{
            position: 'absolute',
            top: '28%',
            width: p.size,
            height: p.size * 0.6,
            borderRadius: 2,
            backgroundColor: p.color,
            opacity: anim.interpolate({ inputRange: [0, 0.1, 0.85, 1], outputRange: [0, 1, 0.9, 0] }),
            transform: [
              { translateX: anim.interpolate({ inputRange: [0, 1], outputRange: [0, p.endX] }) },
              { translateY: anim.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, -70, p.endY] }) },
              { rotate: anim.interpolate({ inputRange: [0, 1], outputRange: ['0deg', p.rot] }) },
            ],
          }}
        />
      ))}
    </View>
  );
}

// -------- Main App --------
export default function App() {
  const { width: winW, height: winH } = useWindowDimensions();
  const [screen, setScreen] = useState('home');
  const [returnScreen, setReturnScreen] = useState('home');
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [currentLevel, setCurrentLevel] = useState(1);
  const [highestUnlocked, setHighestUnlocked] = useState(1);
  const [levelStars, setLevelStars] = useState({});
  const [coins, setCoins] = useState(120);
  const [streak, setStreak] = useState(0);
  const [lastWinDay, setLastWinDay] = useState(null);
  const [totalWon, setTotalWon] = useState(0);
  const [adsRemoved, setAdsRemoved] = useState(false);
  const [themeId, setThemeId] = useState('midnight');
  const [unlockedThemes, setUnlockedThemes] = useState(['midnight']);
  const [colorblind, setColorblind] = useState(false);

  const [levelConfig, setLevelConfig] = useState(() => generateLevel(1));
  const [tubes, setTubes] = useState(() => cloneTubes(generateLevel(1).tubes));
  const [history, setHistory] = useState([]);
  const [selected, setSelected] = useState(null);
  const [moves, setMoves] = useState(0);
  const [freeUndos, setFreeUndos] = useState(ECONOMY.FREE_UNDOS_PER_LEVEL);
  const [freeHints, setFreeHints] = useState(ECONOMY.FREE_HINTS_PER_LEVEL);
  const [extraTubes, setExtraTubes] = useState(0);
  const [hint, setHint] = useState(null);
  const [shakeMap, setShakeMap] = useState({});
  const [winSummary, setWinSummary] = useState(null);
  const [bannerMsg, setBannerMsg] = useState(null);
  const [pendingReward, setPendingReward] = useState(null);

  const theme = THEMES[themeId] || THEMES.midnight;
  const totalStars = Object.values(levelStars).reduce((a, b) => a + b, 0);
  const topPad = Platform.OS === 'ios' ? 48 : (StatusBar.currentHeight || 20) + 6;
  const botPad = Platform.OS === 'ios' ? 18 : 6;

  const flash = useCallback((msg) => {
    setBannerMsg(msg);
    setTimeout(() => setBannerMsg((cur) => (cur === msg ? null : cur)), 2400);
  }, []);

  const startLevel = useCallback((lvl) => {
    const cfg = generateLevel(lvl);
    setLevelConfig(cfg);
    setTubes(cloneTubes(cfg.tubes));
    setCurrentLevel(lvl);
    setHistory([]);
    setSelected(null);
    setMoves(0);
    setFreeUndos(ECONOMY.FREE_UNDOS_PER_LEVEL);
    setFreeHints(ECONOMY.FREE_HINTS_PER_LEVEL);
    setExtraTubes(0);
    setHint(null);
    setShakeMap({});
    setWinSummary(null);
    setBannerMsg(null);
    setScreen('game');
  }, []);

  const shake = useCallback((idx) => {
    setShakeMap((prev) => ({ ...prev, [idx]: (prev[idx] || 0) + 1 }));
  }, []);

  const onWin = useCallback((finalMoves) => {
    const stars = calculateStars(finalMoves, levelConfig.parMoves);
    const today = new Date().toISOString().slice(0, 10);
    const isFirstToday = lastWinDay !== today;
    const newStreak = isFirstToday ? streak + 1 : Math.max(1, streak);
    const baseCoins = ECONOMY.LEVEL_WIN_BASE_COINS;
    const starBonus = stars === 3 ? ECONOMY.THREE_STAR_BONUS : 0;
    const streakBonus = isFirstToday ? ECONOMY.DAILY_STREAK_BONUS : 0;

    setStreak(newStreak);
    setLastWinDay(today);
    setCoins((c) => c + baseCoins + starBonus + streakBonus);
    setTotalWon((w) => w + 1);
    setHighestUnlocked((h) => Math.max(h, levelConfig.level + 1));
    setLevelStars((prev) => ({ ...prev, [levelConfig.level]: Math.max(prev[levelConfig.level] || 0, stars) }));
    setWinSummary({ stars, total: baseCoins + starBonus + streakBonus, streakBonus, newStreak });
  }, [lastWinDay, levelConfig.level, levelConfig.parMoves, streak]);

  const onTubePress = useCallback((idx) => {
    if (winSummary) return;
    if (selected === null) {
      if (!tubes[idx].length) { shake(idx); return; }
      setSelected(idx);
      return;
    }
    if (selected === idx) { setSelected(null); return; }
    const res = applyPour(tubes, selected, idx);
    if (!res) {
      shake(idx);
      setSelected(tubes[idx].length ? idx : null);
      return;
    }
    const nextMoves = moves + 1;
    setTubes(res.nextTubes);
    setHistory((h) => [...h, res.move]);
    setSelected(null);
    setMoves(nextMoves);
    setHint(null);
    if (isSolved(res.nextTubes)) onWin(nextMoves);
  }, [moves, onWin, selected, shake, tubes, winSummary]);

  const doUndo = useCallback(() => {
    setHistory((prev) => {
      if (!prev.length) return prev;
      const last = prev[prev.length - 1];
      setTubes((cur) => undoMove(cur, last));
      setSelected(null);
      setHint(null);
      setMoves((m) => Math.max(0, m - 1));
      return prev.slice(0, -1);
    });
  }, []);

  const handleUndo = () => {
    if (!history.length || winSummary) return;
    if (freeUndos > 0) { setFreeUndos((n) => n - 1); doUndo(); return; }
    setPendingReward({ label: '+3 Undos', onClaim: () => { setFreeUndos(2); doUndo(); flash('Unlocked +3 Undos!'); } });
  };

  const revealHint = () => {
    const h = getHint(tubes);
    if (!h) { flash('Try Undo or +1 Tube!'); return; }
    setHint(h);
    setSelected(h.from);
    flash('Pour FROM → HERE');
  };

  const handleHint = () => {
    if (winSummary) return;
    if (freeHints > 0) { setFreeHints((n) => n - 1); revealHint(); return; }
    setPendingReward({ label: '+1 Smart Hint', onClaim: () => revealHint() });
  };

  const handleExtraTube = () => {
    if (extraTubes >= ECONOMY.MAX_EXTRA_TUBES || winSummary) return;
    setPendingReward({
      label: '+1 Extra Empty Tube',
      onClaim: () => {
        setTubes((t) => [...t, []]);
        setExtraTubes((n) => n + 1);
        setHint(null);
        flash('Extra empty tube added!');
      },
    });
  };

  const openShop = () => { setReturnScreen(screen); setScreen('shop'); };

  const watchCoinsAd = () => {
    setPendingReward({
      label: `+${ECONOMY.REWARDED_AD_COINS} Coins`,
      onClaim: () => { setCoins((c) => c + ECONOMY.REWARDED_AD_COINS); flash(`+${ECONOMY.REWARDED_AD_COINS} coins added!`); },
    });
  };

  const pickTheme = (id) => {
    if (unlockedThemes.includes(id)) { setThemeId(id); return; }
    const target = THEMES[id];
    if (coins < target.cost) {
      Alert.alert('Not enough coins', `Need ${target.cost - coins} more coins. Watch a rewarded ad for +${ECONOMY.REWARDED_AD_COINS} coins!`);
      return;
    }
    setCoins((c) => c - target.cost);
    setUnlockedThemes((u) => [...u, id]);
    setThemeId(id);
  };

  // Board sizing
  const boardMaxW = Math.min(winW - 28, 460);
  const rows = tubes.length <= 5
    ? [Array.from({ length: tubes.length }, (_, i) => i)]
    : [
        Array.from({ length: Math.ceil(tubes.length / 2) }, (_, i) => i),
        Array.from({ length: Math.floor(tubes.length / 2) }, (_, i) => Math.ceil(tubes.length / 2) + i),
      ];
  const maxPerRow = Math.max(...rows.map((r) => r.length));
  const gap = maxPerRow >= 6 ? 10 : maxPerRow === 5 ? 14 : 18;
  const tubeW = Math.max(40, Math.min(58, Math.floor((boardMaxW - gap * (maxPerRow - 1) - 16) / maxPerRow)));
  const tubeH = Math.max(114, Math.min(rows.length === 1 ? 190 : Math.floor(winH * 0.2), Math.round(tubeW * 2.85)));
  const deadlocked = !winSummary && !hasAnyValidMove(tubes);

  return (
    <View style={[styles.root, { backgroundColor: theme.bg, paddingTop: topPad, paddingBottom: botPad }]}>
      <StatusBar barStyle={theme.isDark ? 'light-content' : 'dark-content'} />

      {screen === 'home' && (
        <View style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={styles.homeScroll} showsVerticalScrollIndicator={false}>
            <View style={styles.rowBetween}>
              <View style={[styles.pill, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <Text style={{ color: '#FFD166', fontSize: 13 }}>●</Text>
                <Text style={{ color: theme.text, fontWeight: '800', fontSize: 15 }}>{coins}</Text>
              </View>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Pressable onPress={openShop} style={[styles.roundBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                  <Text style={{ fontSize: 16 }}>🎨</Text>
                </Pressable>
                <Pressable onPress={() => setSettingsOpen(true)} style={[styles.roundBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                  <Text style={{ fontSize: 16 }}>⚙️</Text>
                </Pressable>
              </View>
            </View>

            <View style={{ alignItems: 'center', gap: 6 }}>
              <View style={{ backgroundColor: theme.badgeBg, paddingHorizontal: 12, paddingVertical: 5, borderRadius: 99 }}>
                <Text style={{ color: theme.accent, fontSize: 11, fontWeight: '800', letterSpacing: 1.4 }}>
                  COLOR SORT PUZZLE
                </Text>
              </View>
              <Text style={{ color: theme.text, fontSize: 38, fontWeight: '900' }}>Chroma Pour</Text>
              <Text style={{ color: theme.textSec, fontSize: 14, textAlign: 'center', maxWidth: 290 }}>
                Sort every vial to match. Calm, tactile, and endlessly solvable.
              </Text>
            </View>

            <View style={[styles.showcaseCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 16 }}>
                {HERO_TUBES.map((t, i) => (
                  <GlassTube key={i} tube={t} width={46} height={124} theme={theme} isSelected={i === 2} colorblindMode={colorblind} onPress={() => startLevel(currentLevel)} />
                ))}
              </View>
            </View>

            <View style={{ flexDirection: 'row', gap: 10 }}>
              {[
                { icon: '🔥', val: streak, lbl: 'Day Streak' },
                { icon: '⭐', val: totalStars, lbl: 'Stars' },
                { icon: '🏆', val: totalWon, lbl: 'Cleared' },
              ].map((s) => (
                <View key={s.lbl} style={[styles.statCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                  <Text style={{ fontSize: 18 }}>{s.icon}</Text>
                  <Text style={{ color: theme.text, fontSize: 20, fontWeight: '900' }}>{s.val}</Text>
                  <Text style={{ color: theme.muted, fontSize: 11, fontWeight: '600' }}>{s.lbl}</Text>
                </View>
              ))}
            </View>

            <Pressable onPress={() => startLevel(currentLevel)} style={[styles.playBtn, { backgroundColor: theme.accent }]}>
              <Text style={{ color: theme.accentText, fontSize: 20, fontWeight: '900' }}>
                ▶  Play Level {currentLevel}
              </Text>
            </Pressable>

            <View style={{ flexDirection: 'row', gap: 12 }}>
              <Pressable onPress={() => setScreen('levels')} style={[styles.secBtn, { backgroundColor: theme.surfaceEl, borderColor: theme.border }]}>
                <Text style={{ color: theme.text, fontWeight: '700', fontSize: 15 }}>⊞  Levels</Text>
              </Pressable>
              <Pressable onPress={openShop} style={[styles.secBtn, { backgroundColor: theme.surfaceEl, borderColor: theme.border }]}>
                <Text style={{ color: theme.text, fontWeight: '700', fontSize: 15 }}>
                  ✨  {adsRemoved ? 'Themes' : 'Shop & Ads'}
                </Text>
              </Pressable>
            </View>
          </ScrollView>
          <AdBanner theme={theme} adsRemoved={adsRemoved} onRemovePress={openShop} />
        </View>
      )}

      {screen === 'game' && (
        <View style={{ flex: 1 }}>
          <ConfettiBurst active={!!winSummary} />
          <View style={styles.gameContainer}>
            <View style={styles.rowBetween}>
              <Pressable onPress={() => setScreen('home')} style={[styles.roundBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <Text style={{ color: theme.text, fontSize: 20, fontWeight: '800' }}>‹</Text>
              </Pressable>
              <View style={{ alignItems: 'center' }}>
                <Text style={{ color: theme.text, fontSize: 20, fontWeight: '900' }}>
                  Level {levelConfig.level}
                </Text>
                <Text style={{ color: theme.muted, fontSize: 12, fontWeight: '600' }}>
                  Moves {moves} · Par {levelConfig.parMoves} · {countCompleted(tubes)}/{levelConfig.colorCount} sorted
                </Text>
              </View>
              <Pressable onPress={openShop} style={[styles.pill, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <Text style={{ color: '#FFD166', fontSize: 12 }}>●</Text>
                <Text style={{ color: theme.text, fontWeight: '800', fontSize: 14 }}>{coins}</Text>
              </Pressable>
            </View>

            <View style={{ minHeight: 36, alignItems: 'center', justifyContent: 'center' }}>
              {deadlocked ? (
                <Text style={{ color: theme.danger, fontSize: 12, fontWeight: '800' }}>
                  No moves left — tap Undo, Reset, or +Tube
                </Text>
              ) : (
                <Text style={{ color: bannerMsg ? theme.textSec : theme.muted, fontSize: 13, fontWeight: '600' }}>
                  {bannerMsg || (selected !== null ? 'Tap a matching color or empty tube to pour' : 'Tap a tube to pick it up')}
                </Text>
              )}
            </View>

            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
              {rows.map((r, rIdx) => (
                <View key={rIdx} style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap, marginTop: rIdx ? 14 : 0 }}>
                  {r.map((idx) => (
                    <GlassTube
                      key={idx}
                      tube={tubes[idx]}
                      width={tubeW}
                      height={tubeH}
                      theme={theme}
                      isSelected={selected === idx}
                      isHintSource={hint?.from === idx}
                      isHintTarget={hint?.to === idx}
                      shakeTrigger={shakeMap[idx] || 0}
                      colorblindMode={colorblind}
                      disabled={!!winSummary}
                      onPress={() => onTubePress(idx)}
                    />
                  ))}
                </View>
              ))}
            </View>

            <View style={{ flexDirection: 'row', gap: 10 }}>
              {[
                { label: 'Undo', icon: '↶', badge: freeUndos > 0 ? `${freeUndos}` : 'AD', badgeCol: freeUndos > 0 ? theme.accent : theme.warning, onPress: handleUndo, disabled: !history.length },
                { label: 'Hint', icon: '💡', badge: freeHints > 0 ? `${freeHints}` : 'AD', badgeCol: freeHints > 0 ? theme.success : theme.warning, onPress: handleHint, disabled: false },
                { label: '+Tube', icon: '＋', badge: extraTubes < ECONOMY.MAX_EXTRA_TUBES ? 'AD' : 'MAX', badgeCol: extraTubes < ECONOMY.MAX_EXTRA_TUBES ? theme.warning : theme.muted, onPress: handleExtraTube, disabled: extraTubes >= ECONOMY.MAX_EXTRA_TUBES },
                { label: 'Reset', icon: '↻', badge: null, onPress: () => startLevel(levelConfig.level), disabled: false },
              ].map((b) => (
                <Pressable
                  key={b.label}
                  onPress={b.onPress}
                  disabled={b.disabled || !!winSummary}
                  style={[styles.toolBtn, { backgroundColor: theme.surfaceEl, borderColor: theme.border, opacity: b.disabled ? 0.42 : 1 }]}
                >
                  {b.badge && (
                    <View style={[styles.toolBadge, { backgroundColor: b.badgeCol }]}>
                      <Text style={{ fontSize: 9, fontWeight: '900', color: '#111524' }}>{b.badge}</Text>
                    </View>
                  )}
                  <Text style={{ color: theme.text, fontSize: 19, fontWeight: '800' }}>{b.icon}</Text>
                  <Text style={{ color: theme.textSec, fontSize: 11, fontWeight: '700' }}>{b.label}</Text>
                </Pressable>
              ))}
            </View>
          </View>
          <AdBanner theme={theme} adsRemoved={adsRemoved} onRemovePress={openShop} />

          <Modal visible={!!winSummary} transparent animationType="fade">
            <View style={styles.backdrop}>
              <View style={[styles.modalCard, { backgroundColor: theme.isDark ? '#161C38' : '#FFFFFF', borderColor: theme.border, alignItems: 'center' }]}>
                <Text style={{ color: theme.success, fontSize: 12, fontWeight: '800', letterSpacing: 1.4 }}>
                  LEVEL {levelConfig.level} CLEARED
                </Text>
                <Text style={{ color: theme.text, fontSize: 30, fontWeight: '900' }}>
                  {winSummary?.stars === 3 ? 'Flawless!' : winSummary?.stars === 2 ? 'Well Done!' : 'Sorted!'}
                </Text>
                <Text style={{ fontSize: 32, letterSpacing: 6 }}>
                  {'★'.repeat(winSummary?.stars || 0)}
                  {'☆'.repeat(3 - (winSummary?.stars || 0))}
                </Text>
                <View style={[styles.rewardBox, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                  <View style={styles.rowBetween}>
                    <Text style={{ color: theme.textSec }}>Moves</Text>
                    <Text style={{ color: theme.text, fontWeight: '800' }}>{moves} (Par {levelConfig.parMoves})</Text>
                  </View>
                  <View style={styles.rowBetween}>
                    <Text style={{ color: theme.textSec }}>Coins Earned</Text>
                    <Text style={{ color: '#FFD166', fontWeight: '800' }}>+{winSummary?.total || 0}</Text>
                  </View>
                  {(winSummary?.streakBonus || 0) > 0 && (
                    <View style={styles.rowBetween}>
                      <Text style={{ color: '#FF9E57' }}>🔥 Day {winSummary.newStreak} Bonus</Text>
                      <Text style={{ color: '#FF9E57', fontWeight: '800' }}>+{winSummary.streakBonus}</Text>
                    </View>
                  )}
                </View>
                <Pressable onPress={() => startLevel(levelConfig.level + 1)} style={[styles.modalBtn, { backgroundColor: theme.success, width: '100%' }]}>
                  <Text style={{ color: '#052116', fontWeight: '900', fontSize: 16 }}>Next Level ({levelConfig.level + 1}) →</Text>
                </Pressable>
                <Pressable onPress={watchCoinsAd} style={[styles.modalBtn, { backgroundColor: theme.surfaceEl, borderWidth: 1, borderColor: theme.border, width: '100%' }]}>
                  <Text style={{ color: theme.text, fontWeight: '700', fontSize: 13 }}>▶ Watch Ad for +{ECONOMY.REWARDED_AD_COINS} Coins</Text>
                </Pressable>
              </View>
            </View>
          </Modal>
        </View>
      )}

      {screen === 'levels' && (
        <View style={{ flex: 1 }}>
          <View style={styles.gameContainer}>
            <View style={[styles.rowBetween, { marginBottom: 14 }]}>
              <Pressable onPress={() => setScreen('home')} style={[styles.roundBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <Text style={{ color: theme.text, fontSize: 20, fontWeight: '800' }}>‹</Text>
              </Pressable>
              <Text style={{ color: theme.text, fontSize: 22, fontWeight: '900' }}>Levels</Text>
              <View style={[styles.pill, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <Text style={{ color: '#FFD166' }}>★</Text>
                <Text style={{ color: theme.text, fontWeight: '800' }}>{totalStars}</Text>
              </View>
            </View>
            <ScrollView contentContainerStyle={styles.levelsGrid}>
              {Array.from({ length: Math.max(32, highestUnlocked + 12) }, (_, i) => i + 1).map((lvl) => {
                const unlocked = lvl <= highestUnlocked;
                const stars = levelStars[lvl] || 0;
                const active = lvl === currentLevel;
                return (
                  <Pressable
                    key={lvl}
                    disabled={!unlocked}
                    onPress={() => startLevel(lvl)}
                    style={[
                      styles.lvlCell,
                      {
                        backgroundColor: active ? theme.accent : unlocked ? theme.surfaceEl : theme.surface,
                        borderColor: active ? theme.tubeSel : theme.border,
                        opacity: unlocked ? 1 : 0.4,
                      },
                    ]}
                  >
                    <Text style={{ color: active ? theme.accentText : theme.text, fontSize: 18, fontWeight: '900' }}>
                      {unlocked ? lvl : '🔒'}
                    </Text>
                    {unlocked && <Text style={{ color: '#FFD166', fontSize: 10 }}>{'★'.repeat(stars)}{'☆'.repeat(3 - stars)}</Text>}
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
          <AdBanner theme={theme} adsRemoved={adsRemoved} onRemovePress={openShop} />
        </View>
      )}

      {screen === 'shop' && (
        <ScrollView contentContainerStyle={[styles.homeScroll, { gap: 14 }]}>
          <View style={styles.rowBetween}>
            <Pressable onPress={() => setScreen(returnScreen)} style={[styles.roundBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Text style={{ color: theme.text, fontSize: 20, fontWeight: '800' }}>‹</Text>
            </Pressable>
            <Text style={{ color: theme.text, fontSize: 22, fontWeight: '900' }}>Shop & Themes</Text>
            <View style={[styles.pill, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Text style={{ color: '#FFD166' }}>●</Text>
              <Text style={{ color: theme.text, fontWeight: '800' }}>{coins}</Text>
            </View>
          </View>

          <View style={[styles.removeCard, { backgroundColor: adsRemoved ? '#147A59' : '#5E6CFF' }]}>
            <Text style={{ color: '#FFF', fontSize: 19, fontWeight: '900' }}>
              {adsRemoved ? 'Ads Removed!' : 'Remove Banner Ads'}
            </Text>
            <Text style={{ color: 'rgba(255,255,255,0.88)', fontSize: 12 }}>
              {adsRemoved ? 'Tap below to preview ads again.' : 'Demo one-time unlock (connect RevenueCat later).'}
            </Text>
            <Pressable onPress={() => setAdsRemoved((v) => !v)} style={styles.whiteBtn}>
              <Text style={{ color: '#181C38', fontWeight: '800' }}>
                {adsRemoved ? 'Active (Restore Ads)' : `Unlock for ${ECONOMY.REMOVE_ADS_PRICE} (Demo)`}
              </Text>
            </Pressable>
          </View>

          <Pressable onPress={watchCoinsAd} style={[styles.themeRow, { backgroundColor: theme.surfaceEl, borderColor: theme.border }]}>
            <View style={[styles.adBox, { backgroundColor: theme.warning }]}><Text style={{ fontWeight: '900' }}>▶</Text></View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: theme.text, fontSize: 15, fontWeight: '800' }}>Free +{ECONOMY.REWARDED_AD_COINS} Coins</Text>
              <Text style={{ color: theme.muted, fontSize: 12 }}>Watch a short rewarded video ad</Text>
            </View>
          </Pressable>

          <Text style={{ color: theme.text, fontSize: 16, fontWeight: '800', marginTop: 4 }}>Visual Themes</Text>
          {THEME_LIST.map((t) => {
            const unlocked = unlockedThemes.includes(t.id);
            const active = themeId === t.id;
            const afford = coins >= t.cost;
            return (
              <Pressable
                key={t.id}
                onPress={() => pickTheme(t.id)}
                style={[styles.themeRow, { backgroundColor: theme.surfaceEl, borderColor: active ? theme.accent : theme.border, borderWidth: active ? 2 : 1 }]}
              >
                <View style={[styles.swatch, { backgroundColor: t.bg, borderColor: t.tubeBorder }]}>
                  <View style={[styles.dot, { backgroundColor: t.accent }]} />
                  <View style={[styles.dot, { backgroundColor: t.success }]} />
                  <View style={[styles.dot, { backgroundColor: t.warning }]} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: theme.text, fontSize: 15, fontWeight: '800' }}>{t.name}</Text>
                  <Text style={{ color: theme.muted, fontSize: 12 }}>{t.desc}</Text>
                </View>
                <View style={[styles.chip, { backgroundColor: active ? theme.success : unlocked ? theme.surface : afford ? '#FFD166' : theme.surfaceEl, borderColor: theme.border, borderWidth: active || (!unlocked && afford) ? 0 : 1 }]}>
                  <Text style={{ fontSize: 12, fontWeight: '900', color: active || (!unlocked && afford) ? '#111524' : theme.textSec }}>
                    {active ? 'ON' : unlocked ? 'USE' : t.cost}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </ScrollView>
      )}

      <Modal visible={settingsOpen} transparent animationType="fade" onRequestClose={() => setSettingsOpen(false)}>
        <View style={styles.backdrop}>
          <View style={[styles.modalCard, { backgroundColor: theme.isDark ? '#151B36' : '#FFFFFF', borderColor: theme.border }]}>
            <View style={styles.modalTopRow}>
              <Text style={{ color: theme.text, fontSize: 20, fontWeight: '900' }}>Settings</Text>
              <Pressable onPress={() => setSettingsOpen(false)}><Text style={{ color: theme.muted, fontSize: 20 }}>✕</Text></Pressable>
            </View>
            <View style={styles.rowBetween}>
              <View>
                <Text style={{ color: theme.text, fontSize: 15, fontWeight: '700' }}>Colorblind Symbols</Text>
                <Text style={{ color: theme.muted, fontSize: 11 }}>Shows unique icons inside liquids</Text>
              </View>
              <Switch value={colorblind} onValueChange={setColorblind} />
            </View>
            <Pressable
              onPress={() => {
                setCurrentLevel(1);
                setHighestUnlocked(1);
                setLevelStars({});
                setCoins(120);
                setStreak(0);
                setTotalWon(0);
                setSettingsOpen(false);
                startLevel(1);
                setScreen('home');
              }}
              style={[styles.modalBtn, { backgroundColor: 'rgba(255,93,108,0.16)', borderColor: theme.danger, borderWidth: 1 }]}
            >
              <Text style={{ color: theme.danger, fontWeight: '800' }}>Reset All Progress</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <RewardedAdModal
        visible={!!pendingReward}
        rewardLabel={pendingReward?.label || ''}
        theme={theme}
        onCancel={() => setPendingReward(null)}
        onComplete={() => {
          const fn = pendingReward?.onClaim;
          setPendingReward(null);
          fn?.();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  homeScroll: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingBottom: 24,
    maxWidth: 480,
    width: '100%',
    alignSelf: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  gameContainer: {
    flex: 1,
    paddingHorizontal: 14,
    paddingBottom: 12,
    maxWidth: 500,
    width: '100%',
    alignSelf: 'center',
    justifyContent: 'space-between',
  },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 99, borderWidth: 1 },
  roundBtn: { width: 42, height: 42, borderRadius: 21, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  showcaseCard: { borderRadius: 26, borderWidth: 1, paddingVertical: 16, paddingHorizontal: 10, alignItems: 'center' },
  statCard: { flex: 1, borderRadius: 18, borderWidth: 1, paddingVertical: 12, alignItems: 'center', gap: 2 },
  playBtn: { height: 58, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  secBtn: { flex: 1, height: 48, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  tubePress: { alignItems: 'center', justifyContent: 'flex-end', paddingTop: 22 },
  hintPill: { position: 'absolute', top: -22, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 99, zIndex: 10 },
  hintPillText: { fontSize: 9, fontWeight: '900', color: '#11162B' },
  completeCap: { position: 'absolute', top: -12, width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', zIndex: 10, borderWidth: 2, borderColor: '#FFF' },
  completeCapText: { color: '#FFF', fontSize: 12, fontWeight: '900' },
  tubeLip: { height: 9, borderRadius: 6, borderWidth: 1.75, marginBottom: -2, zIndex: 2 },
  tubeBody: { overflow: 'hidden', borderTopWidth: 0, justifyContent: 'flex-end' },
  liquidContainer: { flex: 1, justifyContent: 'flex-start', flexDirection: 'column-reverse', paddingHorizontal: 2, paddingBottom: 2 },
  glassShine: { position: 'absolute', left: 6, top: 8, width: 4, borderRadius: 4, opacity: 0.55 },
  floorShadow: { height: 6, borderRadius: 99, marginTop: 7 },
  toolBtn: { flex: 1, height: 62, borderRadius: 18, borderWidth: 1, alignItems: 'center', justifyContent: 'center', gap: 2 },
  toolBadge: { position: 'absolute', top: -6, right: -4, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 99 },
  banner: { width: '100%', borderTopWidth: StyleSheet.hairlineWidth, paddingHorizontal: 14, paddingVertical: 8 },
  bannerInner: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 40, maxWidth: 500, width: '100%', alignSelf: 'center' },
  adBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  adBadgeText: { color: '#161204', fontSize: 10, fontWeight: '900' },
  removePill: { paddingHorizontal: 9, paddingVertical: 5, borderRadius: 99, borderWidth: 1 },
  backdrop: { flex: 1, backgroundColor: 'rgba(5,8,20,0.78)', alignItems: 'center', justifyContent: 'center', padding: 20 },
  modalCard: { width: '100%', maxWidth: 360, borderRadius: 24, padding: 20, borderWidth: 1, gap: 14 },
  modalTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  videoMock: { height: 155, borderRadius: 16, backgroundColor: '#6C5CE7', alignItems: 'center', justifyContent: 'center', padding: 14, gap: 4 },
  modalBtn: { height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  rewardBox: { width: '100%', borderRadius: 16, borderWidth: 1, padding: 12, gap: 6 },
  confettiOverlay: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center', zIndex: 40 },
  levelsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center', paddingBottom: 20 },
  lvlCell: { width: '22%', minWidth: 66, aspectRatio: 1, borderRadius: 18, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', gap: 3 },
  removeCard: { borderRadius: 22, padding: 18, gap: 10 },
  whiteBtn: { backgroundColor: '#FFF', height: 44, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  themeRow: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 18, padding: 12, borderWidth: 1 },
  adBox: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  swatch: { width: 54, height: 42, borderRadius: 12, borderWidth: 1.5, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 },
  dot: { width: 9, height: 9, borderRadius: 5 },
  chip: { paddingHorizontal: 11, paddingVertical: 6, borderRadius: 99, minWidth: 50, alignItems: 'center' },
});
