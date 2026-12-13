/**
 * Sürüm notları. Her yeni APK'da app.json → version (1.0.x) ve android.versionCode artırılır,
 * en üste yeni sürüm eklenir.
 */
export interface Release {
  version: string;
  date: string;
  notes: string[];
}

export const CHANGELOG: Release[] = [
  {
    version: '1.0.1',
    date: 'Aralık 2026',
    notes: [
      'Görev mesajı yapıştırma: nizamiye, önleyici kolluk devriyesi ve YKN otomatik ayrılır',
      'Sayaçlar’da görev kategorilerine göre geri sayım',
      'Canlı bildirim: devam eden görev üst çubukta (Android 16+)',
      'Bildirimler alarm hassasiyetinde, gecikmeden gelir',
      'Yeni tarih seçici, çalışan titreşim geri bildirimi',
      'Havaya göre kıyafet önerisi (bere, boyunluk, eldiven, içlik)',
      'Yeni uygulama simgesi ve küçük ekran düzeltmeleri',
    ],
  },
  {
    version: '1.0.0',
    date: 'Aralık 2026',
    notes: ['İlk sürüm: takvim, vardiya sistemleri, sayaçlar, hatırlatmalar, widget, hava durumu'],
  },
];
