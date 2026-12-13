import React from 'react';
import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { useTheme } from '@/hooks/useTheme';
import { font, radius, spacing, fs } from '@/theme';

export function TextField({ label, style, ...rest }: TextInputProps & { label: string }) {
  const c = useTheme();
  return (
    <View style={{ gap: 6 }}>
      <Text style={[font.caption, { color: c.textFaint, fontSize: fs(10) }]}>{label.toLocaleUpperCase('tr-TR')}</Text>
      <TextInput
        placeholderTextColor={c.textFaint}
        selectionColor={c.accent}
        accessibilityLabel={label}
        style={[styles.input, { color: c.text, backgroundColor: c.surface, borderColor: c.border }, style]}
        {...rest}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  input: {
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    fontSize: fs(16),
  },
});
