import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Dimensions, StyleSheet, View } from 'react-native';

const PIECE_COLORS = ['#FF5D6C', '#3BA3FF', '#24D18F', '#FFB627', '#9B6BFF', '#FF63B8', '#21D4E5'];

interface ConfettiBurstProps {
  active: boolean;
}

export function ConfettiBurst({ active }: ConfettiBurstProps) {
  const anim = useRef(new Animated.Value(0)).current;
  const screenWidth = Math.min(Dimensions.get('window').width, 460);

  const pieces = useMemo(() => {
    return Array.from({ length: 28 }, (_, i) => {
      const spreadX = ((i / 27) - 0.5) * screenWidth * 0.92;
      const drift = (i % 2 === 0 ? 1 : -1) * (20 + (i * 17) % 55);
      return {
        id: i,
        color: PIECE_COLORS[i % PIECE_COLORS.length],
        startX: spreadX * 0.25,
        endX: spreadX + drift,
        endY: 160 + (i * 37) % 280,
        rotation: `${(i % 2 === 0 ? 1 : -1) * (180 + (i * 43) % 360)}deg`,
        size: 7 + (i % 4) * 2.5,
        isCircle: i % 3 === 0,
      };
    });
  }, [screenWidth]);

  useEffect(() => {
    if (!active) {
      anim.setValue(0);
      return;
    }
    anim.setValue(0);
    Animated.timing(anim, {
      toValue: 1,
      duration: 1450,
      useNativeDriver: true,
    }).start();
  }, [active, anim]);

  if (!active) return null;

  return (
    <View pointerEvents="none" style={styles.container}>
      {pieces.map((p) => (
        <Animated.View
          key={p.id}
          style={[
            styles.piece,
            {
              width: p.size,
              height: p.isCircle ? p.size : p.size * 0.58,
              borderRadius: p.isCircle ? p.size / 2 : 2,
              backgroundColor: p.color,
              opacity: anim.interpolate({
                inputRange: [0, 0.1, 0.8, 1],
                outputRange: [0, 1, 0.9, 0],
              }),
              transform: [
                {
                  translateX: anim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [p.startX, p.endX],
                  }),
                },
                {
                  translateY: anim.interpolate({
                    inputRange: [0, 0.3, 1],
                    outputRange: [0, -70, p.endY],
                  }),
                },
                {
                  rotate: anim.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0deg', p.rotation],
                  }),
                },
              ],
            },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 40,
  },
  piece: {
    position: 'absolute',
    top: '28%',
  },
});
