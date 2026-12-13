import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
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
    <View style={styles.row}>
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
    </View>
  );
}

const styles = StyleSheet.create({
  // Dar ekranda seçenekler alt satıra sarar (yatay kaydırmada gizli kalmasın)
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingVertical: 2 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.pill, borderWidth: 1 },
});
