import { Ionicons } from '@expo/vector-icons';
import { useShiftColors } from '@/hooks/useTheme';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import type { ShiftType } from '@/types';

interface Props {
  type: ShiftType;
  size?: number;
  /** "solid": beyaz ikon renkli zemin; "soft": renkli ikon saydam zemin */
  variant?: 'solid' | 'soft' | 'glass';
}

export function ShiftIcon({ type, size = 40, variant = 'soft' }: Props) {
  const p = useShiftColors()[type];
  const bg = variant === 'solid' ? p.main : variant === 'glass' ? 'rgba(255,255,255,0.18)' : p.soft;
  const color = variant === 'soft' ? p.light : '#fff';
  return (
    <View style={[styles.box, { width: size, height: size, borderRadius: size * 0.32, backgroundColor: bg }]}>
      <Ionicons name={p.icon} size={size * 0.5} color={color} />
    </View>
  );
}

const styles = StyleSheet.create({ box: { alignItems: 'center', justifyContent: 'center' } });
