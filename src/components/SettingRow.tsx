import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { useHaptics } from '@/hooks/useHaptics';
import { useTheme } from '@/hooks/useTheme';
import { brand, font, radius, spacing, fs } from '@/theme';
import { PressableScale } from './PressableScale';

type IconName = keyof typeof Ionicons.glyphMap;

interface BaseProps {
  icon: IconName;
  iconColor?: string;
  title: string;
  subtitle?: string;
  last?: boolean;
}

function RowShell({ icon, iconColor, title, subtitle, children, last }: BaseProps & { children?: React.ReactNode }) {
  const c = useTheme();
  const tint = iconColor ?? c.accent;
  return (
    <View style={[styles.row, !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border }]}>
      <View style={[styles.icon, { backgroundColor: `${tint}22` }]}>
        <Ionicons name={icon} size={18} color={tint} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[font.body, { color: c.text, fontWeight: '600' }]} numberOfLines={2}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={[font.small, { color: c.textMuted, fontSize: fs(12) }]} numberOfLines={3}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {children}
    </View>
  );
}

export function NavRow({
  onPress,
  value,
  danger,
  ...props
}: BaseProps & { onPress: () => void; value?: string; danger?: boolean }) {
  const c = useTheme();
  return (
    <PressableScale scaleTo={0.98} onPress={onPress} accessibilityRole="button" accessibilityLabel={props.title}>
      <RowShell {...props} iconColor={danger ? c.danger : props.iconColor}>
        {value ? (
          <Text style={[font.small, { color: c.textMuted, maxWidth: 120 }]} numberOfLines={1}>
            {value}
          </Text>
        ) : null}
        <Ionicons name="chevron-forward" size={18} color={c.textFaint} />
      </RowShell>
    </PressableScale>
  );
}

export function SwitchRow({
  value,
  onValueChange,
  disabled,
  ...props
}: BaseProps & { value: boolean; onValueChange: (v: boolean) => void; disabled?: boolean }) {
  const c = useTheme();
  const { tap } = useHaptics();
  return (
    <View style={{ opacity: disabled ? 0.45 : 1 }}>
      <RowShell {...props}>
        <Switch
          value={value}
          disabled={disabled}
          onValueChange={(v) => {
            tap();
            onValueChange(v);
          }}
          accessibilityLabel={props.title}
          trackColor={{ false: c.surfaceHigh, true: brand.red }}
          thumbColor="#fff"
          ios_backgroundColor={c.surfaceHigh}
        />
      </RowShell>
    </View>
  );
}

export function SettingGroup({ title, children }: { title?: string; children: React.ReactNode }) {
  const c = useTheme();
  return (
    <View style={{ gap: spacing.sm }}>
      {title ? (
        <Text style={[font.caption, { color: c.textFaint, marginLeft: 4 }]}>{title.toLocaleUpperCase('tr-TR')}</Text>
      ) : null}
      <View style={[styles.group, { backgroundColor: c.surface, borderColor: c.border }]}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: 14,
    paddingHorizontal: spacing.lg,
  },
  icon: { width: 36, height: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  group: { borderRadius: radius.lg, borderWidth: 1, overflow: 'hidden' },
});
