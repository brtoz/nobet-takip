import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import type { AppData } from '@/types';
import { toDateKey } from './date';
import { normalizeAppData } from './validate';

export interface BackupFile {
  app: 'nobet-takip';
  exportedAt: string;
  data: AppData;
}

export function serializeBackup(data: AppData): string {
  const payload: BackupFile = { app: 'nobet-takip', exportedAt: new Date().toISOString(), data };
  return JSON.stringify(payload, null, 2);
}

export function parseBackup(text: string): AppData {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error('Dosya geçerli bir JSON değil.');
  }
  const obj = json as Partial<BackupFile> | null;
  if (!obj || obj.app !== 'nobet-takip' || !obj.data) {
    throw new Error('Bu dosya bir Nöbet Takip yedeği değil.');
  }
  return normalizeAppData(obj.data);
}

/** Yedeği JSON dosyası olarak oluşturur ve paylaşım menüsünü açar. */
export async function exportBackup(data: AppData): Promise<void> {
  if (Platform.OS === 'web') throw new Error('Yedekleme yalnızca mobil cihazda desteklenir.');
  const file = new File(Paths.cache, `nobet-takip-yedek-${toDateKey(new Date())}.json`);
  if (file.exists) file.delete();
  file.create();
  await file.write(serializeBackup(data));
  if (!(await Sharing.isAvailableAsync())) throw new Error('Bu cihazda paylaşım kullanılamıyor.');
  await Sharing.shareAsync(file.uri, {
    mimeType: 'application/json',
    dialogTitle: 'Nöbet Takip yedeğini kaydet',
    UTI: 'public.json',
  });
}

/** Kullanıcıya dosya seçtirir; iptal edilirse null döner. */
export async function pickBackup(): Promise<AppData | null> {
  const res = await DocumentPicker.getDocumentAsync({
    type: ['application/json', 'text/plain', '*/*'],
    copyToCacheDirectory: true,
    multiple: false,
  });
  if (res.canceled || !res.assets?.[0]) return null;
  const text = await new File(res.assets[0].uri).text();
  return parseBackup(text);
}
