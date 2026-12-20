import { router, useLocalSearchParams } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import type { DateKey, ShiftType } from '@/types';
import { Card } from '@/components/Card';
import { DayDetailCard } from '@/components/DayDetailCard';
import { IconButton } from '@/components/IconButton';
import { PageHeader } from '@/components/PageHeader';
import { PressableScale } from '@/components/PressableScale';
import { Screen } from '@/components/Screen';
import { ShiftIcon } from '@/components/ShiftIcon';
import { addDays, formatDayLabel, formatShortDate, isValidDateKey, toDateKey } from '@/lib/date';
import { occurrenceFor, patternTypeFor, shiftTypesFor } from '@/lib/schedule';
import { confirmAction } from '@/lib/dialog';
import { useAppStore } from '@/store/AppStore';
import { useTheme, useShiftColors } from '@/hooks/useTheme';
import { font, radius, spacing, fs, tileFont } from '@/theme';

export default function DayScreen() {
  const params = useLocalSearchParams<{ date: string }>();
  const [date, setDate] = useState<DateKey>(isValidDateKey(params.date) ? params.date : toDateKey(new Date()));
  const { data, setShift, deleteShift, restorePatternDay } = useAppStore();
  const c = useTheme();
  const sc = useShiftColors();
  const todayKey = toDateKey(new Date());
  const { width } = useWindowDimensions();
  const occ = useMemo(() => occurrenceFor(data, date), [data, date]);
  const types = shiftTypesFor(data, occ?.type);
  const labelSize = tileFont(width, types.length, 6, Math.max(...types.map((t) => sc[t].label.length)));
  const patternType = patternTypeFor(data.pattern, date);
  const hasOverride = Boolean(data.overrides[date]);

  const quickAssign = (t: ShiftType) => {
    const times = data.settings.shiftTimes[t];
    setShift(date, { type: t, start: times.start, end: times.end });
  };

  const remove = () =>
    confirmAction({
      title: 'Görevi sil',
      message: `${formatShortDate(date)} tarihli görev silinsin mi?`,
      confirmText: 'Sil',
      destructive: true,
      onConfirm: () => deleteShift(date),
    });

  return (
    <Screen>
      <PageHeader title="Görev Detayı" subtitle={`${formatDayLabel(date, todayKey)} · ${formatShortDate(date)}`} />

      <View style={styles.nav}>
        <IconButton
          icon="arrow-back"
          label="Önceki gün"
          onPress={() => {
            setDate(addDays(date, -1));
          }}
        />
        <Text style={[font.heading, { color: c.text }]}>{formatShortDate(date)}</Text>
        <IconButton
          icon="arrow-forward"
          label="Sonraki gün"
          onPress={() => {
            setDate(addDays(date, 1));
          }}
        />
      </View>

      <DayDetailCard
        date={date}
        occurrence={occ}
        onEdit={() => router.push({ pathname: '/vardiya', params: { date } })}
        onDelete={remove}
      />

      <Card style={{ gap: spacing.md }}>
        <Text style={[font.heading, { color: c.text }]}>Hızlı atama</Text>
        <Text style={[font.small, { color: c.textMuted }]}>
          Ayarlardaki varsayılan saatlerle tek dokunuşta görev atayın.
        </Text>
        <View style={styles.quickRow}>
          {types.map((t) => {
            const p = sc[t];
            const active = occ?.type === t;
            return (
              <PressableScale
                key={t}
                onPress={() => quickAssign(t)}
                accessibilityRole="button"
                accessibilityLabel={`${p.label} ata`}
                style={[
                  styles.quick,
                  { borderColor: active ? p.main : c.border, backgroundColor: active ? p.soft : c.surfaceHigh },
                ]}
              >
                <ShiftIcon type={t} size={34} variant={active ? 'solid' : 'soft'} />
                {/* Dar kutularda uzun adlar (İSTİRAHAT) alt satıra bölünmesin; sığmazsa yazı küçülür */}
                <Text
                  style={[font.caption, styles.tileLabel, { color: p.light, fontSize: labelSize }]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.6}
                >
                  {p.label}
                </Text>
                <Text style={[font.small, { color: c.textFaint, fontSize: fs(11), textAlign: 'center' }]}>
                  {data.settings.shiftTimes[t].start}–{data.settings.shiftTimes[t].end}
                </Text>
              </PressableScale>
            );
          })}
        </View>
        {patternType && hasOverride && (
          <PressableScale onPress={() => restorePatternDay(date)} style={[styles.restore, { borderColor: c.border }]}>
            <Text style={[font.small, { color: c.accent, fontWeight: '700', textAlign: 'center' }]}>
              Tekrarlayan düzene döndür ({sc[patternType].label})
            </Text>
          </PressableScale>
        )}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  nav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  quickRow: { flexDirection: 'row', gap: 6 },
  quick: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
    paddingVertical: spacing.md,
    paddingHorizontal: 2,
    borderRadius: radius.md,
    borderWidth: 1.5,
  },
  tileLabel: { letterSpacing: 0, alignSelf: 'stretch', textAlign: 'center' },
  restore: { borderWidth: 1, borderRadius: radius.md, paddingVertical: 12 },
});
