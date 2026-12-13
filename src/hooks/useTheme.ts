import { useMemo } from 'react';
import type { ShiftType } from '@/types';
import { DEFAULT_THEME, shiftPaletteFor, themes, type ShiftPalette, type ThemeColors } from '@/theme/colors';
import { useAppStore } from '@/store/AppStore';

export function useTheme(): ThemeColors {
  const { data } = useAppStore();
  return themes[data.settings.theme] ?? themes[DEFAULT_THEME];
}

/** Etkin temaya uygun vardiya renkleri (açık temada koyu metin tonları). */
export function useShiftColors(): Record<ShiftType, ShiftPalette> {
  const c = useTheme();
  return useMemo(() => shiftPaletteFor(c), [c]);
}
