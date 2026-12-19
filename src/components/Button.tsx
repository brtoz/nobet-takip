import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '@/hooks/useTheme';
import { font, radius } from '@/theme';
import { PressableScale } from './PressableScale';

interface Props {
  title: string;
  onPress: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  gradient?: [string, string];
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function Button({ title, onPress, icon, variant = 'primary', gradient, loading, disabled, style }: Props) {
  const c = useTheme();
  const isPrimary = variant === 'primary';
  const colors: [string, string] = gradient ?? (variant === 'danger' ? ['#FF5A5F', '#B4232A'] : c.primaryGradient);
  const fg = variant === 'ghost' ? c.textMuted : variant === 'secondary' ? c.text : '#fff';
  const content = (
    <View style={styles.inner}>
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <>
          {icon && <Ionicons name={icon} size={18} color={fg} />}
          <Text
            style={[font.body, styles.title, { color: fg }]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.75}
          >
            {title}
          </Text>
        </>
      )}
    </View>
  );
  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={[styles.base, { opacity: disabled ? 0.5 : 1 }, style]}
    >
      {isPrimary || variant === 'danger' ? (
        <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.fill}>
          {content}
        </LinearGradient>
      ) : (
        <View
          style={[
            styles.fill,
            variant === 'secondary' && { backgroundColor: c.surfaceHigh, borderWidth: 1, borderColor: c.border },
          ]}
        >
          {content}
        </View>
      )}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: { borderRadius: radius.md, overflow: 'hidden' },
  fill: { minHeight: 52, justifyContent: 'center', paddingHorizontal: 18, borderRadius: radius.md },
  title: { fontWeight: '700', flexShrink: 1 },
  inner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
});
