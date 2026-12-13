import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import type { DateKey } from '@/types';
import { MONTHS_TR, WEEKDAYS_SHORT_TR, addDays, formatLongDate, fromDateKey, monthGrid, toDateKey } from '@/lib/date';
import { useTheme, useShiftColors } from '@/hooks/useTheme';
import { occurrenceFor } from '@/lib/schedule';
import { useAppStore } from '@/store/AppStore';
import { font, radius, spacing, fs } from '@/theme';
import { IconButton } from './IconButton';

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
        <Pressable
          onPress={() => setOpen(true)}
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
        </Pressable>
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

const QUICK: { label: string; days: number }[] = [
  { label: 'Bugün', days: 0 },
  { label: 'Dün', days: -1 },
  { label: '1 hafta önce', days: -7 },
];

/**
 * Animasyonsuz, anında açılan takvim. Günlerin altında o günün vardiya rengi görünür
 * (başlangıç tarihini seçerken yol gösterir). Seçim "Tamam" ile onaylanır.
 */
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
  const sc = useShiftColors();
  const { data } = useAppStore();
  const init = fromDateKey(value);
  const [sel, setSel] = useState<DateKey>(value);
  const [ym, setYm] = useState({ y: init.getFullYear(), m: init.getMonth() });
  const [monthMode, setMonthMode] = useState(false);
  const today = toDateKey(new Date());
  const cells = monthGrid(ym.y, ym.m);
  const go = (y: number, m: number) => {
    const d = new Date(y, m, 1);
    setYm({ y: d.getFullYear(), m: d.getMonth() });
  };
  const jump = (key: DateKey) => {
    const d = fromDateKey(key);
    setSel(key);
    setYm({ y: d.getFullYear(), m: d.getMonth() });
  };
  const selDate = fromDateKey(sel);

  return (
    <Modal transparent visible animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Kapat" />
        <View style={[styles.sheet, { backgroundColor: c.backgroundAlt, borderColor: c.border }]}>
          <View style={[styles.summary, { backgroundColor: accent }]}>
            <Text style={[font.small, { color: 'rgba(255,255,255,0.85)', fontWeight: '700' }]}>
              {selDate.getFullYear()}
            </Text>
            <Text style={[styles.summaryText]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
              {formatLongDate(selDate)}
            </Text>
          </View>

          <View style={styles.head}>
            <NavButton
              icon="chevron-back"
              label="Önceki"
              onPress={() => (monthMode ? go(ym.y - 1, ym.m) : go(ym.y, ym.m - 1))}
            />
            <Pressable
              onPress={() => setMonthMode((v) => !v)}
              accessibilityRole="button"
              accessibilityLabel="Ay ve yıl seç"
              style={[styles.monthBtn, { backgroundColor: c.surface, borderColor: c.border }]}
            >
              <Text style={[font.heading, { color: c.text }]} numberOfLines={1}>
                {monthMode ? ym.y : `${MONTHS_TR[ym.m]} ${ym.y}`}
              </Text>
              <Ionicons name={monthMode ? 'chevron-up' : 'chevron-down'} size={16} color={c.textMuted} />
            </Pressable>
            <NavButton
              icon="chevron-forward"
              label="Sonraki"
              onPress={() => (monthMode ? go(ym.y + 1, ym.m) : go(ym.y, ym.m + 1))}
            />
          </View>

          {monthMode ? (
            <View style={styles.monthGrid}>
              {MONTHS_TR.map((name, i) => {
                const on = i === ym.m;
                return (
                  <View key={name} style={styles.monthCellW}>
                    <Pressable
                      onPress={() => {
                        go(ym.y, i);
                        setMonthMode(false);
                      }}
                      accessibilityRole="button"
                      accessibilityLabel={`${name} ${ym.y}`}
                      style={[
                        styles.monthCell,
                        { borderColor: on ? accent : c.border },
                        on && { backgroundColor: accent },
                      ]}
                    >
                      <Text style={[font.small, { color: on ? '#fff' : c.text, fontWeight: '700' }]} numberOfLines={1}>
                        {name.slice(0, 3)}
                      </Text>
                    </Pressable>
                  </View>
                );
              })}
            </View>
          ) : (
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
                const on = key === sel;
                const isToday = key === today;
                const o = occurrenceFor(data, key);
                return (
                  <View key={key} style={[styles.cellW, { padding: 2 }]}>
                    <Pressable
                      onPress={() => setSel(key)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: on }}
                      accessibilityLabel={formatLongDate(fromDateKey(key))}
                      style={[
                        styles.cell,
                        on && { backgroundColor: accent },
                        !on && isToday && { borderWidth: 1.5, borderColor: c.gold },
                        { opacity: inMonth ? 1 : 0.35 },
                      ]}
                    >
                      <Text style={[font.body, { color: on ? '#fff' : c.text, fontWeight: '700' }]}>
                        {Number(key.slice(8))}
                      </Text>
                      <View style={[styles.dot, { backgroundColor: o ? sc[o.type].main : 'transparent' }]} />
                    </Pressable>
                  </View>
                );
              })}
            </View>
          )}

          <View style={styles.quick}>
            {QUICK.map((q) => (
              <Pressable
                key={q.label}
                onPress={() => jump(addDays(today, q.days))}
                accessibilityRole="button"
                style={[styles.quickBtn, { borderColor: c.border }]}
              >
                <Text style={[font.small, { color: accent, fontWeight: '700' }]} numberOfLines={1}>
                  {q.label}
                </Text>
              </Pressable>
            ))}
          </View>

          <View style={styles.actions}>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              style={[styles.actionBtn, { backgroundColor: c.surface }]}
            >
              <Text style={[font.body, { color: c.textMuted, fontWeight: '700' }]}>İptal</Text>
            </Pressable>
            <Pressable
              onPress={() => onPick(sel)}
              accessibilityRole="button"
              style={[styles.actionBtn, { backgroundColor: accent }]}
            >
              <Text style={[font.body, { color: '#fff', fontWeight: '800' }]}>Tamam</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function NavButton({
  icon,
  label,
  onPress,
}: {
  icon: 'chevron-back' | 'chevron-forward';
  label: string;
  onPress: () => void;
}) {
  const c = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      style={[styles.navBtn, { backgroundColor: c.surface, borderColor: c.border }]}
    >
      <Ionicons name={icon} size={20} color={c.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  field: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: radius.md, padding: 6, gap: 6 },
  center: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 8 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.65)', justifyContent: 'center', padding: spacing.md },
  sheet: { borderRadius: radius.xl, borderWidth: 1, padding: spacing.md, gap: spacing.md, overflow: 'hidden' },
  summary: { borderRadius: radius.lg, paddingHorizontal: spacing.lg, paddingVertical: spacing.md, gap: 2 },
  summaryText: { color: '#fff', fontSize: fs(22), fontWeight: '800' },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  navBtn: { width: 40, height: 40, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  monthBtn: {
    flex: 1,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cellW: { width: `${100 / 7}%` },
  cell: { aspectRatio: 1, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center', gap: 2 },
  dot: { width: 14, height: 3, borderRadius: 2 },
  monthGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  monthCellW: { width: '33.33%', padding: 4 },
  monthCell: { height: 44, borderRadius: radius.md, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  quick: { flexDirection: 'row', gap: spacing.sm },
  quickBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: 'center',
  },
  actions: { flexDirection: 'row', gap: spacing.sm },
  actionBtn: { flex: 1, height: 46, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
});
