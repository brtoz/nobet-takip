import { Platform } from 'react-native';
import type { AppData } from '@/types';
import CanliGorev from '../../modules/canli-gorev/src/CanliGorevModule';
import { buildLiveItems } from './liveShift';

/** Android 16+ "canlı güncelleme" (durum çubuğu çipi) desteği var mı */
export function liveUpdatesSupported(): boolean {
  return Platform.OS === 'android' && !!CanliGorev?.supportsLiveUpdates();
}

/** Kullanıcı sistem ayarlarında "öne çıkarılan bildirim" iznini kapatmış olabilir */
export function canPostPromoted(): boolean {
  return Platform.OS === 'android' && !!CanliGorev?.canPostPromoted();
}

export function openLiveSettings(): void {
  CanliGorev?.openSettings();
}

/** Canlı bildirim zamanlamasını yerel modüle iletir. Hata sessizce yutulur (isteğe bağlı özellik). */
export async function syncLiveShift(data: AppData): Promise<void> {
  if (Platform.OS !== 'android' || !CanliGorev) return;
  try {
    const n = data.settings.notifications;
    if (!n.enabled || !n.liveNotification) {
      await CanliGorev.clear();
      return;
    }
    await CanliGorev.setSchedule(JSON.stringify(buildLiveItems(data, new Date())));
  } catch {
    // Modül eski bir derlemede yoksa veya izin reddedildiyse uygulama çalışmaya devam eder
  }
}
