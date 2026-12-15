import { Dimensions, PixelRatio } from 'react-native';

export * from './colors';

/**
 * Yazı ölçeği: 390 dp'den dar ekranlarda yazılar orantılı küçülür (en fazla %15).
 * Telefonda sistem yazı boyutu çok büyük seçiliyse taşmayı önlemek için en fazla 1,15 kata izin verilir.
 */
const screenWidth = Dimensions.get('window').width || 390;
const systemScale = PixelRatio.getFontScale() || 1;
export const fontScale = Math.max(0.85, Math.min(1, screenWidth / 390)) * (systemScale > 1.15 ? 1.15 / systemScale : 1);

/** Ekrana göre ölçeklenmiş yazı boyutu */
export const fs = (size: number): number => Math.round(size * fontScale * 2) / 2;

/**
 * Yan yana eşit kutulardaki büyük harfli etiketler için yazı boyutu: en uzun etiket
 * (ör. İSTİRAHAT) kutuya tek satırda sığacak kadar küçültülür, en fazla fs(max).
 * Kutu genişliği: kart içi alan (ekran − sayfa ve kart kenar boşlukları) − aralıklar.
 */
export function tileFont(screenW: number, columns: number, gap: number, longest: number, max = 10): number {
  const inner = screenW - 2 * spacing.lg - 2 * spacing.lg - 2 - (columns - 1) * gap;
  const tile = inner / columns - 4 - 3; // kutu kenarı + iç boşluk
  // Kalın büyük harf ≈ 0,72 em; Android'in daha geniş yazı tipi için %8 pay
  const fit = tile / (longest * 0.72 * 1.08);
  return Math.max(7, Math.min(fs(max), Math.floor(fit * 2) / 2));
}

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28 } as const;

export const radius = { sm: 10, md: 14, lg: 20, xl: 26, pill: 999 } as const;

export const font = {
  hero: { fontSize: fs(30), fontWeight: '800' as const, letterSpacing: -0.5 },
  title: { fontSize: fs(22), fontWeight: '800' as const, letterSpacing: -0.3 },
  heading: { fontSize: fs(17), fontWeight: '700' as const },
  body: { fontSize: fs(15), fontWeight: '500' as const },
  small: { fontSize: fs(13), fontWeight: '500' as const },
  caption: { fontSize: fs(11), fontWeight: '700' as const, letterSpacing: 0.8 },
  mono: { fontVariant: ['tabular-nums'] as 'tabular-nums'[] },
};

export const shadow = {
  card: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 8,
  },
  soft: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
};
