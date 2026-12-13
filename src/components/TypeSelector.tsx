import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { ShiftType } from '@/types';
import { SHIFT_TYPES } from '@/types';
import { useHaptics } from '@/hooks/useHaptics';
import { useTheme, useShiftColors } from '@/hooks/useTheme';
import { font, radius, spacing } from '@/theme';
import { PressableScale } from './PressableScale';
import { ShiftIcon } from './ShiftIcon';

export function TypeSelector({ value, onChange }: { value: ShiftType; onChange: (t: ShiftType) => void }) {
  const c = useTheme();
  const sc = useShiftColors();
  const { tap } = useHaptics();
  return (
    <View style={styles.row} accessibilityRole="radiogroup">
      {SHIFT_TYPES.map((t) => {
        const p = sc[t];
        const active = t === value;
        return (
          <PressableScale
            key={t}
            onPress={() => {
              tap();
              onChange(t);
            }}
            accessibilityRole="radio"
            accessibilityState={{ checked: active }}
            accessibilityLabel={p.label}
            style={[styles.item, { borderColor: active ? p.main : c.border, backgroundColor: c.surface }]}
          >
            {active && (
              <LinearGradient colors={p.gradient} style={[StyleSheet.absoluteFill, { borderRadius: radius.md }]} />
            )}
            <ShiftIcon type={t} size={38} variant={active ? 'glass' : 'soft'} />
            <Text style={[font.caption, { color: active ? '#fff' : p.light, fontSize: 11 }]}>{p.label}</Text>
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm },
  item: {
    flex: 1,
    alignItems: 'center',
    gap: 8,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1.5,
    overflow: 'hidden',
  },
});
