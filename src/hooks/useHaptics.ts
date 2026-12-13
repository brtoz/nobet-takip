import * as Haptics from 'expo-haptics';
import { useCallback } from 'react';
import { Platform } from 'react-native';
import CanliGorev from '../../modules/canli-gorev/src/CanliGorevModule';
import { useAppStore } from '@/store/AppStore';

// Aynı dokunuşta iki kez titremesin (ör. düğme + ekran işleyicisi)
let lastTap = 0;

/**
 * Android'de titreşim doğrudan motora gönderilir. Sistem "dokunma titreşimi" ayarı kapalıyken
 * performHapticFeedback sessizce hiçbir şey yapmadığı ve kütüphanenin varsayılan gücü (30/255)
 * çoğu telefonda hissedilmediği için kısa ama güçlü bir titreşim kullanılır.
 */
function androidVibrate(ms: number, amplitude: number): void {
  try {
    if (CanliGorev?.vibrate(ms, amplitude)) return;
  } catch {
    // yerel modül yoksa aşağıdaki yedek kullanılır
  }
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => undefined);
}

export function useHaptics() {
  const { data } = useAppStore();
  const enabled = data.settings.haptics && Platform.OS !== 'web';
  const tap = useCallback(() => {
    if (!enabled) return;
    const now = Date.now();
    if (now - lastTap < 120) return;
    lastTap = now;
    if (Platform.OS === 'android') androidVibrate(22, 180);
    else Haptics.selectionAsync().catch(() => undefined);
  }, [enabled]);
  const success = useCallback(() => {
    if (!enabled) return;
    lastTap = Date.now();
    if (Platform.OS === 'android') androidVibrate(45, 230);
    else Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
  }, [enabled]);
  return { tap, success };
}
