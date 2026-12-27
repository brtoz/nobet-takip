import type { DutyKind, ShiftType, ThemeName } from '@/types';

/** Uygulamanın temel renkleri; tüm tema renkleri buradan türetilir. */
export const brand = {
  red: '#FF0000',
  redDark: '#A30000',
  navy: '#00008C',
  navyDark: '#00005C',
  /** Arka plan için koyu lacivert */
  navyDeep: '#03032A',
  white: '#FFFFFF',
} as const;

export interface ShiftPalette {
  label: string;
  short: string;
  icon: 'shield-half' | 'briefcase' | 'moon' | 'sunny' | 'bed';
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
  /** Açık temada metin/ikon için koyu ton */
  ink: string;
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
    ink: '#C81E1E',
  },
  GUNDUZ: {
    label: 'GÜNDÜZ',
    short: 'G',
    icon: 'sunny',
    main: '#F59E0B',
    light: '#FCD27B',
    gradient: ['#F59E0B', '#B45309'],
    soft: 'rgba(245,158,11,0.15)',
    border: 'rgba(245,158,11,0.5)',
    ink: '#B45309',
  },
  GECE: {
    label: 'GECE',
    short: 'GC',
    icon: 'moon',
    main: '#8B5CF6',
    light: '#C4B5FD',
    gradient: ['#8B5CF6', '#4C1D95'],
    soft: 'rgba(139,92,246,0.16)',
    border: 'rgba(139,92,246,0.5)',
    ink: '#6D28D9',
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
    ink: '#1D4ED8',
  },
  ISTIRAHAT: {
    label: 'İSTİRAHAT',
    short: 'İ',
    icon: 'bed',
    main: '#22C55E',
    light: '#7EE2A3',
    gradient: ['#22C55E', '#0F6B3A'],
    soft: 'rgba(34,197,94,0.14)',
    border: 'rgba(34,197,94,0.45)',
    ink: '#15803D',
  },
};

export interface ThemeColors {
  name: ThemeName;
  label: string;
  /** Kısa açıklama (tema seçicide) */
  hint: string;
  /** Koyu tema mı (durum çubuğu ve gezinme teması için) */
  dark: boolean;
  /** Takvimde boş gün zemini */
  emptyCell: string;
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
  dark: true,
  emptyCell: 'rgba(255,255,255,0.025)',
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
    label: 'Lacivert',
    hint: 'Varsayılan koyu lacivert',
    background: brand.navyDeep,
    backgroundAlt: '#08084A',
    surface: '#0B0B45',
    surfaceHigh: '#141463',
    border: 'rgba(140,140,255,0.18)',
    tabBar: 'rgba(6,6,56,0.97)',
  },
  gunduz: {
    ...base,
    name: 'gunduz',
    label: 'Gündüz',
    hint: 'Beyaz-gri açık tema, gün ışığında rahat okunur',
    dark: false,
    emptyCell: 'rgba(14,19,48,0.045)',
    text: '#0E1330',
    textMuted: '#4A5275',
    textFaint: '#7A81A3',
    accent: '#2B2BC0',
    gold: '#B7791F',
    danger: '#D92D20',
    background: '#EEF1F7',
    backgroundAlt: '#DCE2F0',
    surface: '#FFFFFF',
    surfaceHigh: '#E8ECF5',
    border: 'rgba(14,19,48,0.11)',
    tabBar: 'rgba(255,255,255,0.97)',
  },
  gece: {
    ...base,
    name: 'gece',
    label: 'Gece Mavisi',
    hint: 'Daha yumuşak, griye çalan mavi tonlar',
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
    label: 'Zifiri Siyah',
    hint: 'AMOLED ekranda pil tasarrufu',
    background: '#000000',
    backgroundAlt: '#04041A',
    surface: '#0A0A1C',
    surfaceHigh: '#13132C',
    border: 'rgba(140,140,255,0.12)',
    tabBar: 'rgba(4,4,16,0.97)',
  },
};

/** Temaya göre vardiya renkleri: açık temada pastel tonlar yerine koyu tonlar ve biraz daha belirgin zemin. */
export function shiftPaletteFor(theme: ThemeColors): Record<ShiftType, ShiftPalette> {
  if (theme.dark) return shiftColors;
  const out = {} as Record<ShiftType, ShiftPalette>;
  for (const [k, p] of Object.entries(shiftColors) as [ShiftType, ShiftPalette][]) {
    out[k] = { ...p, light: p.ink, soft: p.soft.replace(/[\d.]+\)$/, '0.13)') };
  }
  return out;
}

export interface DutyPalette {
  label: string;
  short: string;
  /** MaterialCommunityIcons adı: bariyer, devriye aracı, duba, okul */
  icon: 'boom-gate' | 'car-emergency' | 'traffic-cone' | 'school' | 'dots-horizontal-circle';
  main: string;
  gradient: [string, string];
}

/** Mesajdan eklenen görev kategorilerinin renkleri */
export const dutyColors: Record<DutyKind, DutyPalette> = {
  NIZAMIYE: {
    label: 'Nizamiye Nöbeti',
    short: 'NİZAMİYE',
    icon: 'boom-gate',
    main: '#E11D48',
    gradient: ['#E11D48', '#881337'],
  },
  DEVRIYE: {
    label: 'Önleyici Kolluk Devriyesi',
    short: 'DEVRİYE',
    icon: 'car-emergency',
    main: '#0EA5E9',
    gradient: ['#0EA5E9', '#075985'],
  },
  YKN: {
    label: 'Yol Kontrol Noktası (YKN)',
    short: 'YKN',
    icon: 'traffic-cone',
    main: '#F97316',
    gradient: ['#F97316', '#9A3412'],
  },
  OKUL: {
    label: 'Okul Nöbeti',
    short: 'OKUL',
    icon: 'school',
    main: '#8B5CF6',
    gradient: ['#8B5CF6', '#4C1D95'],
  },
  DIGER: {
    label: 'Diğer Görev',
    short: 'GÖREV',
    icon: 'dots-horizontal-circle',
    main: '#64748B',
    gradient: ['#64748B', '#334155'],
  },
};
