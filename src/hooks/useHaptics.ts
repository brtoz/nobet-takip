import * as Haptics from 'expo-haptics';
import { useCallback } from 'react';
import { Platform } from 'react-native';
import { useAppStore } from '@/store/AppStore';

export function useHaptics() {
  const { data } = useAppStore();
  const enabled = data.settings.haptics && Platform.OS !== 'web';
  const tap = useCallback(() => {
    if (enabled) Haptics.selectionAsync().catch(() => undefined); // dokunsal geri bildirim desteklenmiyorsa önemsiz
  }, [enabled]);
  const success = useCallback(() => {
    if (enabled) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
  }, [enabled]);
  return { tap, success };
}
