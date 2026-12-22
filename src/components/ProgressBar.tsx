import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

export function ProgressBar({
  value,
  color,
  track,
  height = 6,
}: {
  value: number;
  color: string;
  track: string;
  height?: number;
}) {
  const v = useSharedValue(0);
  // Saniyede bir gelen, gözle görülmeyen farklar için animasyon başlatma (binde 5'lik adımlar)
  const target = Math.round(Math.max(0, Math.min(1, value)) * 200) / 200;
  useEffect(() => {
    v.set(withTiming(target, { duration: 600 }));
  }, [target, v]);
  const style = useAnimatedStyle(() => ({ width: `${v.get() * 100}%` }));
  return (
    <View style={[styles.track, { backgroundColor: track, height, borderRadius: height / 2 }]}>
      <Animated.View style={[styles.fill, { backgroundColor: color, borderRadius: height / 2 }, style]} />
    </View>
  );
}

const styles = StyleSheet.create({ track: { width: '100%', overflow: 'hidden' }, fill: { height: '100%' } });
