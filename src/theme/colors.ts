import type { ShiftType, ThemeName } from '@/types';

/**
 * Jandarma kurumsal kimlik renkleri (Kurumsal Kimlik Kılavuzu).
 *
 * | Renk      | CMYK            | RGB         | HEX     |
 * | --------- | --------------- | ----------- | ------- |
 * | Kırmızı   | 0 / 100 / 100 / 0 | 255 / 0 / 0 | #FF0000 |
 * | Lacivert  | 100 / 98 / 10 / 11 | 0 / 0 / 140 | #00008C |
 *
 * Koyu zemin tonları kurumsal lacivertin koyulaştırılmış hâlleridir; tüm uygulama
 * renkleri buradan türetilir.
 */
export const brand = {
  red: '#FF0000',
  redDark: '#A30000',
  navy: '#00008C',
  navyDark: '#00005C',
  /** Arka plan için koyulaştırılmış kurumsal lacivert */
  navyDeep: '#03032A',
  white: '#FFFFFF',
} as const;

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
    main: '#FF1F1F',
    light: '#FF8A8A',
    gradient: [brand.red, brand.redDark],
    soft: 'rgba(255,0,0,0.15)',
    border: 'rgba(255,60,60,0.5)',
  },
  MESAI: {
    label: 'MESAİ',
    short: 'M',
    icon: 'briefcase',
    main: '#3B82F6',
    light: '#8AB8FF',
    gradient: ['#3B82F6', '#1D3FA8'],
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
  /** Birincil buton, alt menü ve logo gradyanı */
  primaryGradient: [string, string];
  /** Hiç görev olmadığında durum kartı gradyanı */
  idleGradient: [string, string];
}

const base = {
  text: '#F4F5FF',
  textMuted: '#A5A8D6',
  textFaint: '#62669C',
  accent: '#8C8CFF',
  /** "Bugün" vurgusu */
  gold: '#F5C451',
  danger: '#FF4D4D',
  primaryGradient: ['#1C1CC4', brand.navy] as [string, string],
  idleGradient: ['#1A1A9E', '#06065A'] as [string, string],
};

export const DEFAULT_THEME: ThemeName = 'jandarma';

export const themes: Record<ThemeName, ThemeColors> = {
  jandarma: {
    ...base,
    name: 'jandarma',
    label: 'Jandarma Kurumsal',
    background: brand.navyDeep,
    backgroundAlt: '#08084A',
    surface: '#0B0B45',
    surfaceHigh: '#141463',
    border: 'rgba(140,140,255,0.18)',
    tabBar: 'rgba(6,6,56,0.97)',
  },
  gece: {
    ...base,
    name: 'gece',
    label: 'Gece Laciverti',
    textMuted: '#9AA3C7',
    textFaint: '#5D6690',
    background: '#080D23',
    backgroundAlt: '#0D1433',
    surface: '#111A3D',
    surfaceHigh: '#18234F',
    border: 'rgba(124,141,214,0.16)',
    tabBar: 'rgba(13,20,51,0.96)',
  },
  amoled: {
    ...base,
    name: 'amoled',
    label: 'AMOLED Siyah',
    background: '#000000',
    backgroundAlt: '#04041A',
    surface: '#0A0A1C',
    surfaceHigh: '#13132C',
    border: 'rgba(140,140,255,0.12)',
    tabBar: 'rgba(4,4,16,0.97)',
  },
};
