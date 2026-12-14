import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import React from 'react';
import { Platform } from 'react-native';
import { TabBar } from '@/components/TabBar';
import { useTheme } from '@/hooks/useTheme';
import { useAppStore } from '@/store/AppStore';

export default function TabsLayout() {
  const c = useTheme();
  const { data } = useAppStore();
  // İlk açılışta kurulum sihirbazı
  if (!data.settings.onboardingDone) return <Redirect href="/kurulum" />;
  // Ardından bir kez: bildirimlerin zamanında gelmesi için pil/otomatik başlatma ayarları (Android)
  if (Platform.OS === 'android' && !data.settings.deliverySetupDone) return <Redirect href="/teslim" />;
  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: c.background }, animation: 'shift' }}
    >
      <Tabs.Screen name="index" options={{ title: 'Takvim' }} />
      <Tabs.Screen name="sayaclar" options={{ title: 'Sayaçlar' }} />
      <Tabs.Screen name="ayarlar" options={{ title: 'Ayarlar' }} />
    </Tabs>
  );
}
