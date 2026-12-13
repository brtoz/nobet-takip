import { DarkTheme, SplashScreen, ThemeProvider } from 'expo-router';
import { Stack } from 'expo-router/stack';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useMemo } from 'react';
import {
  configureNotificationHandler,
  ensureChannel,
  notificationsSupported,
  requestPermission,
} from '@/lib/notifications';
import { AppStoreProvider, useAppStore } from '@/store/AppStore';
import { useTheme } from '@/hooks/useTheme';

SplashScreen.preventAutoHideAsync().catch(() => undefined); // splash zaten gizlenmişse önemsiz
configureNotificationHandler();

function RootNavigator() {
  const { ready, data } = useAppStore();
  const c = useTheme();

  useEffect(() => {
    if (!ready) return;
    SplashScreen.hideAsync().catch(() => undefined);
    if (notificationsSupported && data.settings.notifications.enabled) {
      ensureChannel()
        .then(requestPermission)
        .catch((e) => console.error('[NöbetTakip] Bildirim izni alınamadı:', e));
    }
    // Yalnızca ilk hazır olduğunda çalışır
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  const navTheme = useMemo(
    () => ({
      ...DarkTheme,
      colors: { ...DarkTheme.colors, background: c.background, card: c.background, primary: '#E5484D' },
    }),
    [c.background],
  );

  if (!ready) return null;

  return (
    <ThemeProvider value={navTheme}>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
          contentStyle: { backgroundColor: c.background },
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="vardiya" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="gun/[date]" options={{ animation: 'fade_from_bottom' }} />
      </Stack>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <AppStoreProvider>
      <RootNavigator />
    </AppStoreProvider>
  );
}
