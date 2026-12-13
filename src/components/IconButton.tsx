import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet } from 'react-native';
import { useTheme } from '@/hooks/useTheme';
import { radius } from '@/theme';
import { PressableScale } from './PressableScale';

interface Props {
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  label: string;
  color?: string;
  size?: number;
}

export function IconButton({ icon, onPress, label, color, size = 42 }: Props) {
  const c = useTheme();
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      style={[styles.btn, { width: size, height: size, backgroundColor: c.surface, borderColor: c.border }]}
    >
      <Ionicons name={icon} size={size * 0.46} color={color ?? c.text} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  btn: { borderRadius: radius.md, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});
