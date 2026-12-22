import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { ShiftOccurrence, ShiftType } from '@/types';
import { formatClock, formatDayLabel, formatShortDate, splitDuration } from '@/lib/date';
import { useShiftColors, useTheme } from '@/hooks/useTheme';
import { font, radius, shadow, spacing, fs } from '@/theme';
import { PressableScale } from './PressableScale';
import { ShiftIcon } from './ShiftIcon';

interface Props {
  type: ShiftType;
  next: ShiftOccurrence | null;
  active: boolean;
  now: Date;
  todayKey: string;
  onPress?: () => void;
}

/** Bir görev türü için gün/saat/dakika/saniye kutulu geri sayım. */
export function CountdownCard({ type, next, active, now, todayKey, onPress }: Props) {
  const c = useTheme();
  const p = useShiftColors()[type];
  const parts = next ? splitDuration(next.start.getTime() - now.getTime()) : null;
  const boxes: [number, string][] = parts
    ? [
        [parts.days, 'GÜN'],
        [parts.hours, 'SAAT'],
        [parts.minutes, 'DAKİKA'],
        [parts.seconds, 'SANİYE'],
      ]
    : [];
  return (
    <PressableScale
      scaleTo={0.98}
      onPress={onPress}
      disabled={!next}
      accessibilityRole="button"
      accessibilityLabel={`Sonraki ${p.label}`}
    >
      <LinearGradient
        colors={[p.soft, 'rgba(255,255,255,0.015)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.card, shadow.soft, { borderColor: p.border, backgroundColor: c.surface }]}
      >
        <View style={styles.head}>
          <ShiftIcon type={type} size={44} variant="solid" />
          <View style={{ flex: 1 }}>
            <Text style={[font.caption, { color: c.textMuted }]}>SONRAKİ</Text>
            <Text style={[font.title, { color: p.light }]}>{p.label}</Text>
          </View>
          {active && (
            <View style={[styles.live, { backgroundColor: p.main }]}>
              <View style={styles.liveDot} />
              <Text style={[font.caption, { color: '#fff', fontSize: fs(9) }]}>DEVAM EDİYOR</Text>
            </View>
          )}
        </View>
        {next && parts ? (
          <>
            <View style={styles.boxes}>
              {boxes.map(([v, l]) => (
                <View key={l} style={[styles.box, { backgroundColor: c.surfaceHigh, borderColor: c.border }]}>
                  <Text style={[styles.boxValue, { color: c.text }]}>{String(v).padStart(2, '0')}</Text>
                  <Text style={[font.caption, { color: c.textFaint, fontSize: fs(9) }]}>{l}</Text>
                </View>
              ))}
            </View>
            <Text style={[font.small, { color: c.textMuted }]}>
              {formatDayLabel(next.date, todayKey)}, {formatShortDate(next.date)} · {formatClock(next.start)} –{' '}
              {formatClock(next.end)}
            </Text>
          </>
        ) : (
          <Text style={[font.small, { color: c.textFaint }]}>
            Önümüzdeki 1 yıl içinde planlanmış {p.label.toLocaleLowerCase('tr-TR')} yok.
          </Text>
        )}
      </LinearGradient>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, borderWidth: 1, padding: spacing.lg, gap: spacing.md },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  live: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#fff' },
  boxes: { flexDirection: 'row', gap: spacing.sm },
  box: { flex: 1, alignItems: 'center', borderRadius: radius.md, borderWidth: 1, paddingVertical: 10, gap: 2 },
  boxValue: { fontSize: fs(26), fontWeight: '800', fontVariant: ['tabular-nums'] },
});
