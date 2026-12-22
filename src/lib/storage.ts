import AsyncStorage from '@react-native-async-storage/async-storage';
import type { AppData } from '@/types';
import { createDefaultData } from './defaults';
import { normalizeAppData } from './validate';
import { clearWeatherCache } from './weatherCache';

export const STORAGE_KEY = '@nobet-takip/data';
const KEY = STORAGE_KEY;
const BACKUP_KEY = '@nobet-takip/data.corrupt';

export interface LoadResult {
  data: AppData;
  /** Kayıtlı veri okunamadıysa kullanıcıya gösterilecek açıklama */
  warning?: string;
}

export async function loadData(): Promise<LoadResult> {
  const raw = await AsyncStorage.getItem(KEY);
  if (raw == null) return { data: createDefaultData() };
  try {
    return { data: normalizeAppData(JSON.parse(raw)) };
  } catch (e) {
    // Bozuk veriyi silmek yerine ayrı anahtara taşı ki kurtarılabilsin
    await AsyncStorage.setItem(BACKUP_KEY, raw);
    const msg = e instanceof Error ? e.message : String(e);
    return {
      data: createDefaultData(),
      warning: `Kayıtlı veriler okunamadı (${msg}). Eski veri ayrı bir alana yedeklendi ve varsayılanlarla başlatıldı.`,
    };
  }
}

export async function saveData(data: AppData): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(data));
}

export async function clearData(): Promise<void> {
  await AsyncStorage.multiRemove([KEY, BACKUP_KEY]);
  await clearWeatherCache();
}
