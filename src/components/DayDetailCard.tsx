import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import type { DateKey, ShiftOccurrence } from '@/types';
import { formatClock, formatDurationHuman, formatLongDate, fromDateKey, toDateKey } from '@/lib/date';
import { useTheme } from '@/hooks/useTheme';
import { font, radius, shiftColors, spacing } from '@/theme';
import { Button } from './Button';
import { Card } from './Card';
import { ShiftBadge } from './ShiftBadge';
import { ShiftIcon } from './ShiftIcon';

interface Props {
  date: DateKey;
  occurrence: ShiftOccurrence | null;
  onEdit: () => void;
  onDelete?: () => void;
  compact?: boolean;
}

/** Seçilen günün görev özeti; takvim altında ve gün detay sayfasında kullanılır. */
export function DayDetailCard({ date, occurrence: o, onEdit, onDelete, compact }: Props) {
  const c = useTheme();
  const p = o ? shiftColors[o.type] : null;
  const minutes = o ? Math.round((o.end.getTime() - o.start.getTime()) / 60000) : 0;
  return (
    <Animated.View key={date} entering={FadeInDown.duration(300)}>
      <Card style={[{ gap: spacing.md }, p && { borderColor: p.border }]}>
        <View style={styles.row}>
          {o ? (
            <ShiftIcon type={o.type} size={48} variant="solid" />
          ) : (
            <View style={[styles.emptyIcon, { backgroundColor: c.surfaceHigh }]}>
              <Ionicons name="calendar-clear-outline" size={22} color={c.textMuted} />
            </View>
          )}
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={[font.small, { color: c.textMuted }]}>{formatLongDate(fromDateKey(date))}</Text>
            {o ? <ShiftBadge type={o.type} /> : <Text style={[font.heading, { color: c.text }]}>Görev atanmamış</Text>}
          </View>
        </View>
        {o && p && (
          <View style={[styles.info, { backgroundColor: c.surfaceHigh }]}>
            <InfoCell icon="play-circle-outline" label="Başlangıç" value={formatClock(o.start)} color={p.light} />
            <InfoCell
              icon="stop-circle-outline"
              label="Bitiş"
              value={`${formatClock(o.end)}${toDateKey(o.end) !== o.date ? ' +1' : ''}`}
              color={p.light}
            />
            <InfoCell icon="time-outline" label="Süre" value={formatDurationHuman(minutes)} color={p.light} />
          </View>
        )}
        {o?.note ? (
          <View style={styles.noteRow}>
            <Ionicons name="document-text-outline" size={16} color={c.textMuted} />
            <Text style={[font.small, { color: c.text, flex: 1 }]}>{o.note}</Text>
          </View>
        ) : null}
        {o && !compact && (
          <Text style={[font.small, { color: c.textFaint, fontSize: 12 }]}>
            {o.source === 'pattern' ? 'Tekrarlayan düzenden oluşturuldu' : 'Elle eklendi'}
          </Text>
        )}
        <View style={styles.actions}>
          <Button
            title={o ? 'Düzenle' : 'Görev Ekle'}
            icon={o ? 'create-outline' : 'add'}
            onPress={onEdit}
            gradient={p?.gradient}
            style={{ flex: 1 }}
          />
          {o && onDelete && <Button title="Sil" icon="trash-outline" variant="secondary" onPress={onDelete} />}
        </View>
      </Card>
    </Animated.View>
  );
}

function InfoCell({
  icon,
  label,
  value,
  color,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
  color: string;
}) {
  const c = useTheme();
  return (
    <View style={styles.cell}>
      <Ionicons name={icon} size={16} color={color} />
      <Text style={[font.caption, { color: c.textFaint, fontSize: 10 }]}>{label.toLocaleUpperCase('tr-TR')}</Text>
      <Text style={[font.body, font.mono, { color: c.text, fontWeight: '800' }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  emptyIcon: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  info: { flexDirection: 'row', borderRadius: radius.md, paddingVertical: spacing.md },
  cell: { flex: 1, alignItems: 'center', gap: 3 },
  noteRow: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  actions: { flexDirection: 'row', gap: spacing.sm },
});
