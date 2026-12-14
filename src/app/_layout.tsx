import { DarkTheme, DefaultTheme, SplashScreen, ThemeProvider } from 'expo-router';
import { Stack } from 'expo-router/stack';
import * as ScreenCapture from 'expo-screen-capture';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useMemo } from 'react';
import { Platform } from 'react-native';
import {
  configureNotificationHandler,
  ensureChannel,
  notificationsSupported,
  requestPermission,
} from '@/lib/notifications';
import { DialogHost } from '@/components/DialogHost';
import { AppStoreProvider, useAppStore } from '@/store/AppStore';
import { useTheme } from '@/hooks/useTheme';
import { brand } from '@/theme';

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

  // Ekran görüntüsü/kaydı ve son uygulamalar önizlemesi engeli (Android FLAG_SECURE)
  const protect = data.settings.screenProtection;
  useEffect(() => {
    if (!ready || Platform.OS === 'web') return;
    const task = protect
      ? ScreenCapture.preventScreenCaptureAsync('nobet-takip')
      : ScreenCapture.allowScreenCaptureAsync('nobet-takip');
    task.catch((e) => console.error('[NöbetTakip] Ekran görüntüsü koruması ayarlanamadı:', e));
  }, [protect, ready]);

  const navTheme = useMemo(() => {
    const baseTheme = c.dark ? DarkTheme : DefaultTheme;
    return {
      ...baseTheme,
      colors: { ...baseTheme.colors, background: c.background, card: c.background, primary: brand.red },
    };
  }, [c.background, c.dark]);

  if (!ready) return null;

  return (
    <ThemeProvider value={navTheme}>
      <StatusBar style={c.dark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
          contentStyle: { backgroundColor: c.background },
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="kurulum" options={{ animation: 'fade' }} />
        <Stack.Screen name="vardiya" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="gun/[date]" options={{ animation: 'fade_from_bottom' }} />
      </Stack>
      <DialogHost />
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
