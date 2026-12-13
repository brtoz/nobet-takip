import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { memo, useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import type { DateKey, ShiftOccurrence, ShiftType } from '@/types';
import { SHIFT_TYPES } from '@/types';
import { MONTHS_TR, WEEKDAYS_SHORT_TR, fromDateKey, monthGrid } from '@/lib/date';
import { occurrenceFor } from '@/lib/schedule';
import { useAppStore } from '@/store/AppStore';
import { useTheme, useShiftColors } from '@/hooks/useTheme';
import { font, radius, spacing, fs } from '@/theme';
import { Card } from './Card';
import { IconButton } from './IconButton';
import { PressableScale } from './PressableScale';

interface Props {
  year: number;
  month0: number;
  todayKey: DateKey;
  selected: DateKey | null;
  onSelect: (date: DateKey) => void;
  onLongPress: (date: DateKey) => void;
  onChangeMonth: (delta: number) => void;
  onToday: () => void;
}

/** Takvim kutusundaki kısa etiket */
const CAL_TAG: Record<ShiftType, string> = {
  NOBET: 'NÖBET',
  GUNDUZ: 'GÜNDÜZ',
  GECE: 'GECE',
  MESAI: 'MESAİ',
  ISTIRAHAT: 'İST',
};

export const MonthCalendar = memo(function MonthCalendar(props: Props) {
  const { year, month0, todayKey, selected, onSelect, onLongPress, onChangeMonth, onToday } = props;
  const c = useTheme();
  const sc = useShiftColors();
  const { data } = useAppStore();
  const cells = useMemo(() => monthGrid(year, month0), [year, month0]);
  const occ = useMemo(() => {
    const map: Record<string, ShiftOccurrence | null> = {};
    for (const cell of cells) map[cell.key] = occurrenceFor(data, cell.key);
    return map;
  }, [cells, data]);
  // Göstergede yalnızca bu ay kullanılan türler (hiç yoksa temel üçlü)
  const legendTypes = useMemo(() => {
    const used = new Set(Object.values(occ).flatMap((o) => (o ? [o.type] : [])));
    return used.size > 0 ? SHIFT_TYPES.filter((t) => used.has(t)) : (['NOBET', 'MESAI', 'ISTIRAHAT'] as const);
  }, [occ]);
  const isCurrentMonth = fromDateKey(todayKey).getFullYear() === year && fromDateKey(todayKey).getMonth() === month0;

  return (
    <Card style={{ padding: spacing.md }}>
      <View style={styles.header}>
        <IconButton icon="chevron-back" label="Önceki ay" size={38} onPress={() => onChangeMonth(-1)} />
        <View style={{ alignItems: 'center', flex: 1 }}>
          <Text style={[font.heading, { color: c.text, fontSize: fs(18) }]}>{MONTHS_TR[month0]}</Text>
          <Text style={[font.small, { color: c.textMuted }]}>{year}</Text>
        </View>
        <IconButton icon="chevron-forward" label="Sonraki ay" size={38} onPress={() => onChangeMonth(1)} />
      </View>
      {!isCurrentMonth && (
        <PressableScale
          onPress={onToday}
          style={[styles.todayPill, { borderColor: c.border, backgroundColor: c.surfaceHigh }]}
        >
          <Ionicons name="today-outline" size={14} color={c.accent} />
          <Text style={[font.small, { color: c.accent, fontWeight: '700' }]}>Bugüne dön</Text>
        </PressableScale>
      )}

      <View style={styles.weekRow}>
        {WEEKDAYS_SHORT_TR.map((d, i) => (
          <Text key={d} style={[font.caption, styles.weekday, { color: i >= 5 ? c.textMuted : c.textFaint }]}>
            {d.toLocaleUpperCase('tr-TR')}
          </Text>
        ))}
      </View>

      <Animated.View key={`${year}-${month0}`} entering={FadeIn.duration(250)} style={styles.grid}>
        {cells.map(({ key, inMonth }) => {
          const o = occ[key];
          const p = o ? sc[o.type] : null;
          const isToday = key === todayKey;
          const isSel = key === selected;
          const day = Number(key.slice(8));
          return (
            <View key={key} style={styles.cellWrap}>
              <Pressable
                onPress={() => onSelect(key)}
                onLongPress={() => onLongPress(key)}
                delayLongPress={350}
                accessibilityRole="button"
                accessibilityState={{ selected: isSel }}
                accessibilityLabel={`${day} ${MONTHS_TR[fromDateKey(key).getMonth()]}${p ? `, ${p.label}` : ''}${isToday ? ', bugün' : ''}`}
                style={({ pressed }) => [
                  styles.cell,
                  {
                    backgroundColor: p ? p.main : c.emptyCell,
                    borderColor: isSel ? (p ? '#fff' : c.accent) : isToday ? c.gold : 'transparent',
                    borderWidth: isSel || isToday ? 2.5 : 0,
                    opacity: inMonth ? (pressed ? 0.7 : 1) : 0.35,
                    transform: [{ scale: pressed ? 0.94 : isSel ? 1.04 : 1 }],
                  },
                ]}
              >
                {/* Görevli günler düz renkli: nöbet kırmızı, istirahat yeşil, mesai mavi */}
                {p && (
                  <LinearGradient
                    colors={p.gradient}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={[StyleSheet.absoluteFill, { borderRadius: radius.sm - 1 }]}
                  />
                )}
                <Text style={[styles.dayNum, { color: p ? '#fff' : isToday ? c.gold : c.text }]}>{day}</Text>
                {p && o ? (
                  <Text style={[styles.tag, { color: 'rgba(255,255,255,0.92)' }]} numberOfLines={1}>
                    {CAL_TAG[o.type]}
                  </Text>
                ) : (
                  <View style={{ height: 13 }} />
                )}
                {isToday && <View style={[styles.todayDot, { backgroundColor: c.gold }]} />}
              </Pressable>
            </View>
          );
        })}
      </Animated.View>

      <View style={styles.legend}>
        {legendTypes.map((t) => (
          <View key={t} style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: sc[t].main }]} />
            <Text style={[font.small, { color: c.textMuted, fontSize: fs(12) }]}>{sc[t].label}</Text>
          </View>
        ))}
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { borderWidth: 2, borderColor: c.gold }]} />
          <Text style={[font.small, { color: c.textMuted, fontSize: fs(12) }]}>Bugün</Text>
        </View>
      </View>
    </Card>
  );
});

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.sm },
  todayPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
    marginBottom: spacing.sm,
  },
  weekRow: { flexDirection: 'row', marginBottom: 6 },
  weekday: { width: `${100 / 7}%`, textAlign: 'center', fontSize: fs(10) },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cellWrap: { width: `${100 / 7}%`, padding: 2.5 },
  cell: {
    aspectRatio: 0.82,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    gap: 1,
  },
  dayNum: { fontSize: fs(15), fontWeight: '700' },
  tag: { fontSize: fs(8.5), fontWeight: '900', letterSpacing: 0.2, height: 13, lineHeight: 13 },
  todayDot: { position: 'absolute', top: 4, right: 4, width: 6, height: 6, borderRadius: 3 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 14, marginTop: spacing.md },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 10, height: 10, borderRadius: 3 },
});
