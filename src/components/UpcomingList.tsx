import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { memo } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, { FadeInRight } from 'react-native-reanimated';
import type { DateKey, ShiftOccurrence } from '@/types';
import { formatClock, formatDayLabel, formatShortDate } from '@/lib/date';
import { useTheme, useShiftColors } from '@/hooks/useTheme';
import { font, radius, spacing, fs } from '@/theme';
import { PressableScale } from './PressableScale';
import { ShiftIcon } from './ShiftIcon';

interface Props {
  days: { date: DateKey; occurrence: ShiftOccurrence | null }[];
  todayKey: DateKey;
  onPress: (date: DateKey) => void;
}

export const UpcomingList = memo(function UpcomingList({ days, todayKey, onPress }: Props) {
  const c = useTheme();
  const sc = useShiftColors();
  const compact = useWindowDimensions().width < 380;
  /** Dar ekranda uzun gün adları kısaltılır (ÇARŞAMBA → ÇAR) */
  const dayLabel = (date: DateKey) => {
    const l = formatDayLabel(date, todayKey).toLocaleUpperCase('tr-TR');
    return compact && l.length > 6 ? l.slice(0, 3) : l;
  };
  const cardStyle = compact ? [styles.card, styles.cardCompact] : styles.card;
  return (
    <View style={[styles.row, compact && { gap: spacing.sm }]}>
      {days.map(({ date, occurrence: o }, i) => {
        const p = o ? sc[o.type] : null;
        return (
          <Animated.View key={date} entering={FadeInRight.delay(i * 90).duration(400)} style={{ flex: 1 }}>
            <PressableScale
              onPress={() => onPress(date)}
              accessibilityRole="button"
              accessibilityLabel={`${formatDayLabel(date, todayKey)} görev detayı`}
            >
              {p && o ? (
                <LinearGradient
                  colors={[p.soft, 'rgba(255,255,255,0.02)']}
                  style={[cardStyle, { borderColor: p.border }]}
                >
                  <View style={[styles.stripe, { backgroundColor: p.main }]} />
                  <Text style={[font.caption, { color: c.textMuted }]} numberOfLines={1}>
                    {dayLabel(date)}
                  </Text>
                  <Text style={[font.small, { color: c.textFaint, marginTop: -6 }]}>{formatShortDate(date)}</Text>
                  <ShiftIcon type={o.type} size={36} />
                  <Text
                    style={[font.body, { color: p.light, fontWeight: '800', fontSize: fs(compact ? 11 : 13) }]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.7}
                  >
                    {p.label}
                  </Text>
                  <Text
                    style={[font.small, font.mono, { color: c.text, fontSize: fs(compact ? 11 : 12) }]}
                    numberOfLines={2}
                  >
                    {formatClock(o.start)}–{formatClock(o.end)}
                  </Text>
                </LinearGradient>
              ) : (
                <View style={[cardStyle, { borderColor: c.border, backgroundColor: c.surface }]}>
                  <Text style={[font.caption, { color: c.textMuted }]} numberOfLines={1}>
                    {dayLabel(date)}
                  </Text>
                  <Text style={[font.small, { color: c.textFaint, marginTop: -6 }]}>{formatShortDate(date)}</Text>
                  <View style={[styles.empty, { borderColor: c.border }]}>
                    <Ionicons name="add" size={18} color={c.textFaint} />
                  </View>
                  <Text style={[font.small, { color: c.textFaint }]}>Görev yok</Text>
                </View>
              )}
            </PressableScale>
          </Animated.View>
        );
      })}
    </View>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm + 2 },
  card: {
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.md,
    paddingTop: spacing.md + 4,
    gap: 8,
    minHeight: 168,
    overflow: 'hidden',
  },
  cardCompact: { padding: spacing.sm + 2, paddingTop: spacing.md, minHeight: 156 },
  stripe: { position: 'absolute', top: 0, left: 0, right: 0, height: 3 },
  empty: {
    width: 36,
    height: 36,
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
