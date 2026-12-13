import React from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { useTheme } from '@/hooks/useTheme';
import { font, radius } from '@/theme';
import { PressableScale } from './PressableScale';

interface Props<T extends string | number> {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  accent?: string;
}

export function ChipSelect<T extends string | number>({ options, value, onChange, accent }: Props<T>) {
  const c = useTheme();
  const tint = accent ?? c.accent;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <PressableScale
            key={String(o.value)}
            onPress={() => onChange(o.value)}
            accessibilityRole="radio"
            accessibilityState={{ checked: active }}
            style={[
              styles.chip,
              { borderColor: active ? tint : c.border, backgroundColor: active ? `${tint}26` : c.surface },
            ]}
          >
            <Text style={[font.small, { color: active ? c.text : c.textMuted, fontWeight: '700' }]}>{o.label}</Text>
          </PressableScale>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: 8, paddingVertical: 2 },
  chip: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: radius.pill, borderWidth: 1 },
});
