import { Ionicons } from '@expo/vector-icons';
import React, { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SHIFT_TYPES, type ShiftType } from '@/types';
import type { MonthStats } from '@/lib/schedule';
import { MONTHS_TR } from '@/lib/date';
import { useTheme, useShiftColors } from '@/hooks/useTheme';
import { font, radius, spacing, fs } from '@/theme';
import { Card } from './Card';
import { ProgressBar } from './ProgressBar';
import { ShiftIcon } from './ShiftIcon';

export const StatsGrid = memo(function StatsGrid({ stats, month0 }: { stats: MonthStats; month0: number }) {
  const c = useTheme();
  const sc = useShiftColors();
  const used = SHIFT_TYPES.filter((t) => stats.counts[t] > 0);
  const types: readonly ShiftType[] = used.length > 0 ? used : ['NOBET', 'MESAI', 'ISTIRAHAT'];
  return (
    <View style={{ gap: spacing.sm + 2 }}>
      <Text style={[font.small, { color: c.textFaint, fontSize: fs(12) }]}>Geçen gün / ayın toplamı</Text>
      <View style={styles.row}>
        {types.map((t) => {
          const p = sc[t];
          return (
            <View key={t} style={[styles.tile, { backgroundColor: c.surface, borderColor: p.border }]}>
              <ShiftIcon type={t} size={32} />
              <Text
                style={[styles.count, { color: c.text }]}
                accessibilityLabel={`${stats.counts[t]} günün ${stats.elapsedCounts[t]} günü geçti`}
              >
                {stats.elapsedCounts[t]}
                <Text style={[styles.total, { color: c.textFaint }]}> / {stats.counts[t]}</Text>
              </Text>
              <Text style={[font.caption, { color: p.light, fontSize: fs(10) }]}>{p.label}</Text>
              <Text style={[font.small, { color: c.textFaint, fontSize: fs(11) }]}>
                {Math.round(stats.hours[t])} saat
              </Text>
            </View>
          );
        })}
      </View>
      <Card style={styles.elapsed}>
        <View style={[styles.calIcon, { backgroundColor: 'rgba(108,140,255,0.15)' }]}>
          <Ionicons name="calendar" size={20} color={c.accent} />
        </View>
        <View style={{ flex: 1, gap: 6 }}>
          <View style={styles.between}>
            <Text style={[font.body, { color: c.text, fontWeight: '700' }]}>Geçen gün</Text>
            <Text style={[font.body, font.mono, { color: c.text, fontWeight: '800' }]}>
              {stats.elapsedDays} / {stats.totalDays}
            </Text>
          </View>
          <ProgressBar value={stats.elapsedDays / stats.totalDays} color={c.accent} track={c.surfaceHigh} />
          <Text style={[font.small, { color: c.textFaint, fontSize: fs(12) }]}>
            {MONTHS_TR[month0]} ayında {stats.assignedDays} gün görev planlı
          </Text>
        </View>
      </Card>
    </View>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm + 2 },
  tile: {
    flexGrow: 1,
    flexBasis: '30%',
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.md,
    gap: 4,
    alignItems: 'flex-start',
  },
  total: { fontSize: fs(16), fontWeight: '700' },
  count: { fontSize: fs(28), fontWeight: '800', marginTop: 4, fontVariant: ['tabular-nums'] },
  elapsed: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  calIcon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  between: { flexDirection: 'row', justifyContent: 'space-between' },
});
