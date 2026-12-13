import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import type { DateKey, ShiftType, TimeString } from '@/types';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { ChipSelect } from '@/components/ChipSelect';
import { DateField } from '@/components/DateField';
import { PageHeader } from '@/components/PageHeader';
import { Screen } from '@/components/Screen';
import { TextField } from '@/components/TextField';
import { TimeField } from '@/components/TimeField';
import { TypeSelector } from '@/components/TypeSelector';
import { formatDurationHuman, formatShortDate, isValidDateKey, toDateKey } from '@/lib/date';
import { buildRepeatDates, occurrenceFor, shiftDurationMinutes, type RepeatMode } from '@/lib/schedule';
import { confirmAction } from '@/lib/dialog';
import { useAppStore } from '@/store/AppStore';
import { useHaptics } from '@/hooks/useHaptics';
import { useTheme } from '@/hooks/useTheme';
import { font, shiftColors, spacing } from '@/theme';

export default function ShiftEditorScreen() {
  const params = useLocalSearchParams<{ date?: string }>();
  const initialDate = isValidDateKey(params.date) ? params.date : toDateKey(new Date());
  const { data, setShift, setShiftRange, deleteShift } = useAppStore();
  const c = useTheme();
  const { success } = useHaptics();

  const existing = useMemo(() => occurrenceFor(data, initialDate), [data, initialDate]);
  const [date, setDate] = useState<DateKey>(initialDate);
  const [type, setType] = useState<ShiftType>(existing?.type ?? 'NOBET');
  const [start, setStart] = useState<TimeString>(
    existing?.startTime ?? data.settings.shiftTimes[existing?.type ?? 'NOBET'].start,
  );
  const [end, setEnd] = useState<TimeString>(
    existing?.endTime ?? data.settings.shiftTimes[existing?.type ?? 'NOBET'].end,
  );
  const [note, setNote] = useState(existing?.note ?? '');
  const [repeat, setRepeat] = useState<RepeatMode>('none');
  const [count, setCount] = useState(7);

  const p = shiftColors[type];
  const minutes = shiftDurationMinutes(start, end);
  const overnight = end <= start;

  const changeType = (t: ShiftType) => {
    setType(t);
    // Tür değişince Ayarlar'daki varsayılan saatleri uygula
    setStart(data.settings.shiftTimes[t].start);
    setEnd(data.settings.shiftTimes[t].end);
  };

  const dates = buildRepeatDates(date, repeat, count);
  const conflicts = dates.filter((d) => d !== initialDate && data.overrides[d]?.kind === 'shift').length;

  const save = () => {
    const input = { type, start, end, note };
    const commit = () => {
      if (dates.length === 1) setShift(date, input);
      else setShiftRange(dates, input);
      // Tarih değiştirildiyse eski günden taşı
      if (existing && date !== initialDate && existing.source === 'manual' && !dates.includes(initialDate))
        deleteShift(initialDate);
      success();
      router.back();
    };
    if (conflicts > 0) {
      confirmAction({
        title: 'Mevcut görevler',
        message: `${conflicts} günde zaten elle girilmiş görev var. Üzerine yazılsın mı?`,
        confirmText: 'Üzerine yaz',
        destructive: true,
        onConfirm: commit,
      });
    } else commit();
  };

  const remove = () =>
    confirmAction({
      title: 'Görevi sil',
      message: `${formatShortDate(initialDate)} tarihli görev silinsin mi?`,
      confirmText: 'Sil',
      destructive: true,
      onConfirm: () => {
        deleteShift(initialDate);
        router.back();
      },
    });

  return (
    <Screen>
      <PageHeader title={existing ? 'Görevi Düzenle' : 'Yeni Görev'} subtitle={formatShortDate(initialDate)} />

      <Animated.View entering={FadeInDown.delay(50)} style={{ gap: spacing.sm }}>
        <Text style={[font.caption, { color: c.textFaint }]}>GÖREV TÜRÜ</Text>
        <TypeSelector value={type} onChange={changeType} />
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(100)}>
        <DateField label="Tarih" value={date} onChange={setDate} accent={p.main} />
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(150)} style={{ gap: spacing.sm }}>
        <View style={styles.row}>
          <TimeField label="Başlangıç" value={start} onChange={setStart} accent={p.main} />
          <TimeField
            label="Bitiş"
            value={end}
            onChange={setEnd}
            accent={p.main}
            hint={overnight ? 'Ertesi gün' : undefined}
          />
        </View>
        <Card style={[styles.summary, { borderColor: p.border }]}>
          <Ionicons name="hourglass-outline" size={18} color={p.light} />
          <Text style={[font.small, { color: c.text, flex: 1 }]}>
            Süre: <Text style={{ fontWeight: '800' }}>{formatDurationHuman(minutes)}</Text>
            {overnight ? ' · gece yarısını geçiyor' : ''}
          </Text>
        </Card>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(200)} style={{ gap: spacing.sm }}>
        <Text style={[font.caption, { color: c.textFaint }]}>TEKRAR</Text>
        <ChipSelect<RepeatMode>
          value={repeat}
          onChange={setRepeat}
          accent={p.main}
          options={[
            { value: 'none', label: 'Tek sefer' },
            { value: 'daily', label: 'Her gün' },
            { value: 'every2', label: 'Gün aşırı' },
            { value: 'every3', label: '3 günde bir' },
            { value: 'weekly', label: 'Haftalık' },
          ]}
        />
        {repeat !== 'none' && (
          <>
            <Text style={[font.caption, { color: c.textFaint, marginTop: 4 }]}>TEKRAR SAYISI</Text>
            <ChipSelect<number>
              value={count}
              onChange={setCount}
              accent={p.main}
              options={[2, 3, 4, 5, 7, 10, 14, 21, 30].map((n) => ({ value: n, label: `${n} kez` }))}
            />
            <Text style={[font.small, { color: c.textMuted }]}>
              {formatShortDate(dates[0])} – {formatShortDate(dates[dates.length - 1])} arasında {dates.length} görev
              oluşturulacak.
            </Text>
          </>
        )}
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(250)}>
        <TextField
          label="Not (isteğe bağlı)"
          value={note}
          onChangeText={setNote}
          placeholder="Ör. Karakol nöbeti, devriye…"
          maxLength={200}
          multiline
        />
      </Animated.View>

      <View style={{ gap: spacing.sm }}>
        <Button title="Kaydet" icon="checkmark-circle" onPress={save} gradient={p.gradient} />
        {existing && <Button title="Görevi Sil" icon="trash-outline" variant="secondary" onPress={remove} />}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm },
  summary: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12 },
});
