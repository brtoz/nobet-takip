import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { ScrollView, StyleSheet, View, type ScrollViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/hooks/useTheme';
import { spacing } from '@/theme';

interface Props extends ScrollViewProps {
  children: React.ReactNode;
  /** Sekme ekranlarında alt menü için boşluk bırakılır */
  tab?: boolean;
  scroll?: boolean;
}

export const TAB_BAR_SPACE = 96;

export function Screen({ children, tab, scroll = true, contentContainerStyle, ...rest }: Props) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const pad = {
    paddingTop: insets.top + spacing.md,
    paddingBottom: (tab ? TAB_BAR_SPACE : spacing.xxl) + insets.bottom,
  };
  return (
    <View style={[styles.root, { backgroundColor: c.background }]}>
      <LinearGradient
        pointerEvents="none"
        colors={[c.backgroundAlt, c.background]}
        style={styles.glow}
        start={{ x: 0.2, y: 0 }}
        end={{ x: 0.8, y: 1 }}
      />
      {scroll ? (
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[styles.content, pad, contentContainerStyle]}
          {...rest}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.content, pad, { flex: 1 }]}>{children}</View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  glow: { ...StyleSheet.absoluteFill, height: 420 },
  content: { paddingHorizontal: spacing.lg, gap: spacing.lg },
});
