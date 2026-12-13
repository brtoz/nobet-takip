import * as Haptics from 'expo-haptics';
import { useCallback } from 'react';
import { Platform } from 'react-native';
import { useAppStore } from '@/store/AppStore';

// Aynı dokunuşta iki kez titremesin (ör. düğme + ekran işleyicisi)
let lastTap = 0;

function androidTap() {
  // Sistemin dokunma titreşimi: kısa, net ve telefonun motoruna göre ayarlı
  return Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Virtual_Key).catch(() =>
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light),
  );
}

export function useHaptics() {
  const { data } = useAppStore();
  const enabled = data.settings.haptics && Platform.OS !== 'web';
  const tap = useCallback(() => {
    if (!enabled) return;
    const now = Date.now();
    if (now - lastTap < 120) return;
    lastTap = now;
    (Platform.OS === 'android' ? androidTap() : Haptics.selectionAsync()).catch(() => undefined); // desteklenmiyorsa önemsiz
  }, [enabled]);
  const success = useCallback(() => {
    if (!enabled) return;
    lastTap = Date.now();
    (Platform.OS === 'android'
      ? Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Confirm).catch(() =>
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
        )
      : Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
    ).catch(() => undefined);
  }, [enabled]);
  return { tap, success };
}
