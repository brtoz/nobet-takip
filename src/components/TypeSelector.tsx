import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import type { ShiftType } from '@/types';
import { SHIFT_TYPES } from '@/types';
import { useTheme, useShiftColors } from '@/hooks/useTheme';
import { font, radius, spacing, fs } from '@/theme';
import { PressableScale } from './PressableScale';
import { ShiftIcon } from './ShiftIcon';

export function TypeSelector({
  value,
  onChange,
  types = SHIFT_TYPES,
}: {
  value: ShiftType;
  onChange: (t: ShiftType) => void;
  types?: readonly ShiftType[];
}) {
  const c = useTheme();
  const sc = useShiftColors();
  const width = useWindowDimensions().width;
  // Üç tür yan yana sığar; beş türde dar ekranda küçültülür
  const narrow = width < 380 && types.length > 3;
  // Çok dar ekranda uzun ad kısaltılır (İSTİRAHAT → İST.)
  const labelFor = (label: string) => (narrow && label.length > 7 ? `${label.slice(0, 3)}.` : label);
  return (
    <View style={styles.row} accessibilityRole="radiogroup">
      {types.map((t) => {
        const p = sc[t];
        const active = t === value;
        return (
          <PressableScale
            key={t}
            onPress={() => {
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
            <ShiftIcon type={t} size={narrow ? 32 : 38} variant={active ? 'glass' : 'soft'} />
            <Text
              style={[
                font.caption,
                { color: active ? '#fff' : p.light, fontSize: fs(narrow ? 10 : 10.5), letterSpacing: 0 },
              ]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.7}
            >
              {labelFor(p.label)}
            </Text>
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
    minWidth: 0,
    paddingHorizontal: 2,
    alignItems: 'center',
    gap: 8,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1.5,
    overflow: 'hidden',
  },
});
