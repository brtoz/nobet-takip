import type { ShiftType, ThemeName } from '@/types';

export interface ShiftPalette {
  label: string;
  short: string;
  icon: 'shield-half' | 'briefcase' | 'moon';
  /** Ana renk */
  main: string;
  /** Açık ton (metin/ikon vurgusu) */
  light: string;
  /** Kart gradyanı */
  gradient: [string, string];
  /** Saydam arka plan */
  soft: string;
  /** Kenarlık */
  border: string;
}

export const shiftColors: Record<ShiftType, ShiftPalette> = {
  NOBET: {
    label: 'NÖBET',
    short: 'N',
    icon: 'shield-half',
    main: '#E5484D',
    light: '#FF8A8E',
    gradient: ['#E5484D', '#8E1C2B'],
    soft: 'rgba(229,72,77,0.14)',
    border: 'rgba(229,72,77,0.45)',
  },
  MESAI: {
    label: 'MESAİ',
    short: 'M',
    icon: 'briefcase',
    main: '#3B82F6',
    light: '#8AB8FF',
    gradient: ['#3B82F6', '#1E3A8A'],
    soft: 'rgba(59,130,246,0.14)',
    border: 'rgba(59,130,246,0.45)',
  },
  ISTIRAHAT: {
    label: 'İSTİRAHAT',
    short: 'İ',
    icon: 'moon',
    main: '#22C55E',
    light: '#7EE2A3',
    gradient: ['#22C55E', '#0F6B3A'],
    soft: 'rgba(34,197,94,0.14)',
    border: 'rgba(34,197,94,0.45)',
  },
};

export interface ThemeColors {
  name: ThemeName;
  label: string;
  background: string;
  backgroundAlt: string;
  surface: string;
  surfaceHigh: string;
  border: string;
  text: string;
  textMuted: string;
  textFaint: string;
  accent: string;
  gold: string;
  danger: string;
  tabBar: string;
}

const base = {
  text: '#F4F6FF',
  textMuted: '#9AA3C7',
  textFaint: '#5D6690',
  accent: '#6C8CFF',
  gold: '#F5C451',
  danger: '#FF5A5F',
};

export const themes: Record<ThemeName, ThemeColors> = {
  gece: {
    ...base,
    name: 'gece',
    label: 'Gece Laciverti',
    background: '#080D23',
    backgroundAlt: '#0D1433',
    surface: '#111A3D',
    surfaceHigh: '#18234F',
    border: 'rgba(124,141,214,0.16)',
    tabBar: 'rgba(13,20,51,0.96)',
  },
  derin: {
    ...base,
    name: 'derin',
    label: 'Derin Mavi',
    background: '#050B1A',
    backgroundAlt: '#0A1430',
    surface: '#0E1B3F',
    surfaceHigh: '#15265A',
    border: 'rgba(96,140,230,0.18)',
    tabBar: 'rgba(10,20,48,0.96)',
  },
  amoled: {
    ...base,
    name: 'amoled',
    label: 'AMOLED Siyah',
    background: '#000000',
    backgroundAlt: '#07090F',
    surface: '#0E1119',
    surfaceHigh: '#161A26',
    border: 'rgba(255,255,255,0.09)',
    tabBar: 'rgba(8,10,16,0.97)',
  },
};
