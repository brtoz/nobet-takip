import { DEFAULT_THEME, themes, type ThemeColors } from '@/theme/colors';
import { useAppStore } from '@/store/AppStore';

export function useTheme(): ThemeColors {
  const { data } = useAppStore();
  return themes[data.settings.theme] ?? themes[DEFAULT_THEME];
}
