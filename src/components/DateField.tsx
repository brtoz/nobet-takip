import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Modal, Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import type { DateKey } from '@/types';
import { MONTHS_TR, WEEKDAYS_SHORT_TR, addDays, formatLongDate, fromDateKey, monthGrid, toDateKey } from '@/lib/date';
import { useTheme } from '@/hooks/useTheme';
import { font, radius, spacing, fs } from '@/theme';
import { IconButton } from './IconButton';
import { PressableScale } from './PressableScale';

interface Props {
  label: string;
  value: DateKey;
  onChange: (d: DateKey) => void;
  accent?: string;
}

/** Önceki/sonraki gün okları ve dokununca açılan ay takvimi ile tarih seçimi. */
export function DateField({ label, value, onChange, accent }: Props) {
  const c = useTheme();
  const narrow = useWindowDimensions().width < 360;
  const [open, setOpen] = useState(false);
  const tint = accent ?? c.accent;
  return (
    <View style={{ gap: 6 }}>
      <Text style={[font.caption, { color: c.textFaint, fontSize: fs(10) }]}>{label.toLocaleUpperCase('tr-TR')}</Text>
      <View style={[styles.field, { backgroundColor: c.surface, borderColor: c.border }]}>
        <IconButton icon="chevron-back" label="Önceki gün" size={36} onPress={() => onChange(addDays(value, -1))} />
        <PressableScale
          scaleTo={0.97}
          onPress={() => (Platform.OS === 'android' ? openAndroidPicker(value, onChange) : setOpen(true))}
          style={styles.center}
          accessibilityRole="button"
          accessibilityLabel={`${label}: ${formatLongDate(fromDateKey(value))}`}
        >
          <Ionicons name="calendar-outline" size={18} color={tint} />
          <Text
            style={[narrow ? font.small : font.body, { color: c.text, fontWeight: '700', flexShrink: 1 }]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.75}
          >
            {formatLongDate(fromDateKey(value))}
          </Text>
        </PressableScale>
        <IconButton icon="chevron-forward" label="Sonraki gün" size={36} onPress={() => onChange(addDays(value, 1))} />
      </View>
      {open && (
        <DatePickerModal
          value={value}
          accent={tint}
          onClose={() => setOpen(false)}
          onPick={(d) => {
            onChange(d);
            setOpen(false);
          }}
        />
      )}
    </View>
  );
}

/** Android'de sistemin kendi tarih seçicisi (akıcı ve tanıdık). */
function openAndroidPicker(value: DateKey, onChange: (d: DateKey) => void) {
  DateTimePickerAndroid.open({
    value: fromDateKey(value),
    mode: 'date',
    firstDayOfWeek: 1, // Pazartesi
    positiveButton: { label: 'Tamam' },
    negativeButton: { label: 'İptal' },
    onChange: (event, date) => {
      if (event.type === 'set' && date) onChange(toDateKey(date));
    },
  });
}

/** iOS ve web için hafif açılır takvim. */
function DatePickerModal({
  value,
  accent,
  onClose,
  onPick,
}: {
  value: DateKey;
  accent: string;
  onClose: () => void;
  onPick: (d: DateKey) => void;
}) {
  const c = useTheme();
  const init = fromDateKey(value);
  const [ym, setYm] = useState({ y: init.getFullYear(), m: init.getMonth() });
  const today = toDateKey(new Date());
  const cells = monthGrid(ym.y, ym.m);
  const shift = (delta: number) => {
    const d = new Date(ym.y, ym.m + delta, 1);
    setYm({ y: d.getFullYear(), m: d.getMonth() });
  };
  return (
    <Modal transparent visible animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Kapat" />
        <Animated.View
          entering={FadeInDown.duration(220)}
          style={[styles.sheet, { backgroundColor: c.backgroundAlt, borderColor: c.border }]}
        >
          <View style={styles.head}>
            <IconButton icon="chevron-back" label="Önceki ay" size={36} onPress={() => shift(-1)} />
            <Text style={[font.heading, { color: c.text, flex: 1, textAlign: 'center' }]}>
              {MONTHS_TR[ym.m]} {ym.y}
            </Text>
            <IconButton icon="chevron-forward" label="Sonraki ay" size={36} onPress={() => shift(1)} />
          </View>
          <View style={styles.grid}>
            {WEEKDAYS_SHORT_TR.map((d) => (
              <Text
                key={d}
                style={[font.caption, styles.cellW, { color: c.textFaint, textAlign: 'center', fontSize: fs(10) }]}
              >
                {d}
              </Text>
            ))}
            {cells.map(({ key, inMonth }) => {
              const sel = key === value;
              const isToday = key === today;
              return (
                <View key={key} style={[styles.cellW, { padding: 2 }]}>
                  <Pressable
                    onPress={() => onPick(key)}
                    accessibilityRole="button"
                    accessibilityLabel={formatLongDate(fromDateKey(key))}
                    style={[
                      styles.cell,
                      sel && { backgroundColor: accent },
                      !sel && isToday && { borderWidth: 1.5, borderColor: c.gold },
                      { opacity: inMonth ? 1 : 0.3 },
                    ]}
                  >
                    <Text style={[font.body, { color: sel ? '#fff' : c.text, fontWeight: '700' }]}>
                      {Number(key.slice(8))}
                    </Text>
                  </Pressable>
                </View>
              );
            })}
          </View>
          <PressableScale onPress={() => onPick(today)} style={[styles.todayBtn, { borderColor: c.border }]}>
            <Text style={[font.small, { color: accent, fontWeight: '700' }]}>Bugün</Text>
          </PressableScale>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  field: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: radius.md, padding: 6, gap: 6 },
  center: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 8 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: spacing.lg },
  sheet: { borderRadius: radius.xl, borderWidth: 1, padding: spacing.lg, gap: spacing.md },
  head: { flexDirection: 'row', alignItems: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cellW: { width: `${100 / 7}%` },
  cell: { aspectRatio: 1, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
  todayBtn: {
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
});
