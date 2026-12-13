import { Tabs } from 'expo-router/js-tabs';
import React from 'react';
import { TabBar } from '@/components/TabBar';
import { useTheme } from '@/hooks/useTheme';

export default function TabsLayout() {
  const c = useTheme();
  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: c.background }, animation: 'shift' }}
    >
      <Tabs.Screen name="index" options={{ title: 'Takvim' }} />
      <Tabs.Screen name="sayaclar" options={{ title: 'Sayaçlar' }} />
      <Tabs.Screen name="ayarlar" options={{ title: 'Ayarlar' }} />
      <Tabs.Screen name="iletisim" options={{ title: 'İletişim' }} />
    </Tabs>
  );
}
