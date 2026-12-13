import { useShiftColors } from '@/hooks/useTheme';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { ShiftType } from '@/types';
import { font, radius } from '@/theme';

export function ShiftBadge({ type, small }: { type: ShiftType; small?: boolean }) {
  const p = useShiftColors()[type];
  return (
    <View style={[styles.badge, { backgroundColor: p.soft, borderColor: p.border }, small && styles.small]}>
      <View style={[styles.dot, { backgroundColor: p.main }]} />
      <Text style={[font.caption, { color: p.light, fontSize: small ? 10 : 11 }]}>{p.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  small: { paddingHorizontal: 8, paddingVertical: 3 },
  dot: { width: 6, height: 6, borderRadius: 3 },
});
