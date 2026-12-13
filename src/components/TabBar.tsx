import { Ionicons } from '@expo/vector-icons';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useHaptics } from '@/hooks/useHaptics';
import { useTheme } from '@/hooks/useTheme';
import { brand, radius, shadow } from '@/theme';
import { PressableScale } from './PressableScale';

type IconName = keyof typeof Ionicons.glyphMap;
const ICONS: Record<string, [IconName, IconName]> = {
  index: ['calendar', 'calendar-outline'],
  sayaclar: ['timer', 'timer-outline'],
  ayarlar: ['settings', 'settings-outline'],
  iletisim: ['chatbubbles', 'chatbubbles-outline'],
};

/** Yüzen, animasyonlu özel alt menü. */
export function TabBar({ state, descriptors, emitter, navigateToTab }: BottomTabBarProps) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const { tap } = useHaptics();
  // Dar ekranlarda (≤360 dp) etkin sekme etiketi sığsın diye boşluklar küçülür
  const compact = useWindowDimensions().width < 380;
  return (
    <View pointerEvents="box-none" style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      <View
        style={[
          styles.bar,
          shadow.card,
          { backgroundColor: c.tabBar, borderColor: c.border },
          compact && { padding: 4 },
        ]}
      >
        {state.routes.map((route, index) => {
          const focused = state.index === index;
          const { options } = descriptors[route.key];
          const label = typeof options.title === 'string' ? options.title : route.name;
          const [on, off] = ICONS[route.name] ?? ['ellipse', 'ellipse-outline'];
          const onPress = () => {
            const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!focused && !event.defaultPrevented) {
              tap();
              navigateToTab(route.key);
            }
          };
          return (
            <PressableScale
              key={route.key}
              onPress={onPress}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={label}
              style={[styles.item, focused && (compact ? styles.itemFocusedCompact : styles.itemFocused)]}
            >
              <Animated.View
                layout={LinearTransition.springify().damping(18)}
                style={[styles.itemInner, compact && { paddingHorizontal: 8, gap: 4 }]}
              >
                {focused && (
                  <LinearGradient
                    colors={[brand.red, brand.redDark]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={[StyleSheet.absoluteFill, { borderRadius: radius.pill }]}
                  />
                )}
                <Ionicons name={focused ? on : off} size={compact ? 19 : 21} color={focused ? '#fff' : c.textMuted} />
                {focused && (
                  <Animated.Text
                    entering={FadeIn.duration(200)}
                    style={[styles.label, compact && { fontSize: 12 }]}
                    numberOfLines={1}
                  >
                    {label}
                  </Animated.Text>
                )}
              </Animated.View>
            </PressableScale>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 16 },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: radius.pill,
    borderWidth: 1,
    padding: 6,
    height: 64,
  },
  item: { flex: 1, alignItems: 'center' },
  itemFocused: { flex: 1.7 },
  itemFocusedCompact: { flex: 2.4 },
  itemInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 50,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    overflow: 'hidden',
    alignSelf: 'stretch',
  },
  label: { color: '#fff', fontWeight: '800', fontSize: 13 },
});
