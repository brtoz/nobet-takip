/** Görev (vardiya) türleri. Kalıcı veride bu anahtarlar saklanır; değiştirmeyin. */
export type ShiftType = 'NOBET' | 'GUNDUZ' | 'GECE' | 'MESAI' | 'ISTIRAHAT';

export const SHIFT_TYPES: readonly ShiftType[] = ['NOBET', 'GUNDUZ', 'GECE', 'MESAI', 'ISTIRAHAT'] as const;

/** "HH:mm" biçiminde yerel saat. */
export type TimeString = string;

/** "YYYY-MM-DD" biçiminde yerel tarih anahtarı. */
export type DateKey = string;

/** Bir görev türünün varsayılan saatleri (Ayarlar > Vardiya saatleri). */
export interface ShiftTimes {
  start: TimeString;
  /** Bitiş başlangıçtan küçük veya eşitse görev ertesi güne taşar. */
  end: TimeString;
}

/** Kullanıcının belirli bir güne elle atadığı görev. */
export interface ShiftEntry {
  id: string;
  date: DateKey;
  type: ShiftType;
  start: TimeString;
  end: TimeString;
  createdAt: string;
  updatedAt: string;
}

/**
 * Bir gün için elle yapılan değişiklik.
 * - shift: o gün için açık görev (tekrarlayan düzeni ezer)
 * - cleared: tekrarlayan düzenin o gün ürettiği görev silindi
 */
export type DayOverride = { kind: 'shift'; entry: ShiftEntry } | { kind: 'cleared'; updatedAt: string };

/** Tekrarlayan görev düzeni: başlangıç gününden itibaren dizi döngüsel uygulanır. */
export interface RotationPattern {
  enabled: boolean;
  startDate: DateKey;
  /** Her eleman bir günü temsil eder. */
  sequence: ShiftType[];
  /** Belirtilirse bu tarihten sonra düzen uygulanmaz (dahil). */
  endDate?: DateKey;
  /** Kurulumda seçilen hazır sistemin kimliği (bkz. lib/systems); elle kurulan döngüde 'ozel'. */
  systemId?: string;
}

export interface CustomReminder {
  id: string;
  title: string;
  /** ISO 8601 */
  at: string;
  enabled: boolean;
}

/** Mesajdan eklenen görev kategorileri */
export type DutyKind = 'NIZAMIYE' | 'DEVRIYE' | 'YKN' | 'OKUL' | 'DIGER';

export const DUTY_KINDS: readonly DutyKind[] = ['NIZAMIYE', 'DEVRIYE', 'YKN', 'OKUL', 'DIGER'] as const;

/**
 * Görev mesajından çıkarılan görev. Gizlilik için yalnızca tür ve zaman saklanır;
 * mesajdaki isim, birlik, telsiz kodu, plaka ve güzergah bilgileri kaydedilmez.
 */
export interface Duty {
  id: string;
  kind: DutyKind;
  /** Yerel saat, ISO biçiminde ("2026-12-08T17:00") */
  start: string;
  end: string;
  createdAt: string;
}

export interface NotificationSettings {
  enabled: boolean;
  nobetBefore: boolean;
  nobetMinutes: number;
  mesaiBefore: boolean;
  mesaiMinutes: number;
  istirahatStart: boolean;
  customReminders: boolean;
  /** Mesajdan eklenen görevlerden önce hatırlat */
  dutyBefore: boolean;
  dutyMinutes: number;
  /** Bildirimleri alarm saati moduyla tam zamanında teslim et (Android) */
  exactDelivery: boolean;
  /** Devam eden görev için canlı bildirim (Android 16+: Canlı Güncelleme) */
  liveNotification: boolean;
  /** Canlı bildirimde saniye saniye geri sayım (kapalıyken bitiş saati ve yüzde gösterilir) */
  liveSeconds: boolean;
  /** Bildirim tarzı: standart ses, susturana kadar çalan alarm veya sessiz */
  style: NotificationStyle;
  /** Nöbet hatırlatmasının tarzı (ör. yalnızca nöbet alarm gibi çalsın) */
  nobetStyle: NotificationStyle;
  /** Bildirimdeki "ertele" düğmesinin süresi (dakika) */
  snoozeMinutes: number;
}

export const SNOOZE_OPTIONS: readonly number[] = [5, 10, 15, 30] as const;

export type NotificationStyle = 'standart' | 'alarm' | 'sessiz';
export const NOTIFICATION_STYLES: readonly NotificationStyle[] = ['standart', 'alarm', 'sessiz'] as const;

export type ThemeName = 'jandarma' | 'gunduz' | 'gece' | 'amoled';

export interface Settings {
  /** Karşılama mesajında görünen ad */
  userName: string;
  shiftTimes: Record<ShiftType, ShiftTimes>;
  notifications: NotificationSettings;
  theme: ThemeName;
  /** Ekran görüntüsü/kaydı ve son uygulamalar önizlemesini engeller (Android FLAG_SECURE). */
  screenProtection: boolean;
  /** İlk açılış kurulum sihirbazı tamamlandı mı */
  onboardingDone: boolean;
  /** Android: "Bildirimler zamanında gelsin" kurulumu (pil, otomatik başlatma) gösterildi mi */
  deliverySetupDone: boolean;
  /** Durum kartında konuma göre hava durumu gösterilsin mi (yaklaşık konum yalnızca cihazda) */
  weatherEnabled: boolean;
  /** İnternet erişimi kapalı: uygulama hiçbir ağ isteği yapmaz, konum istemez; hava durumu kapalı kalır */
  offlineMode: boolean;
  /** Hafta sonu kuralları (yalnızca tekrarlayan düzenden gelen günlere uygulanır) */
  weekend: WeekendRules;
}

export interface WeekendRules {
  /** Cumartesi/pazara düşen mesai günü istirahat sayılır */
  noMesai: boolean;
  /** Hafta sonuna düşen nöbet farklı saatte başlar */
  nobetShift: boolean;
  /** Hafta sonu nöbet başlangıcı (süre aynı kalır, ör. 09:00–09:00) */
  nobetStart: TimeString;
}

/** Cihazda saklanan tüm veri; tek bir JSON belgesi olarak saklanır. */
export interface AppData {
  schemaVersion: number;
  settings: Settings;
  overrides: Record<DateKey, DayOverride>;
  pattern: RotationPattern | null;
  reminders: CustomReminder[];
  duties: Duty[];
  /** Puantaj dönemlerinde elle yapılan düzeltme: dönemin ilk günü → eklenen/çıkarılan sayı */
  puantajAdjust: Record<DateKey, number>;
  /** Son değişiklik zamanı (ISO). */
  updatedAt: string;
}

/** Takvimde bir güne çözümlenmiş, gerçek tarih/saatli görev. */
export interface ShiftOccurrence {
  date: DateKey;
  type: ShiftType;
  start: Date;
  end: Date;
  startTime: TimeString;
  endTime: TimeString;
  source: 'manual' | 'pattern';
  entryId?: string;
}
