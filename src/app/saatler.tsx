import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Card } from '@/components/Card';
import { PageHeader } from '@/components/PageHeader';
import { Screen } from '@/components/Screen';
import { SettingGroup, SwitchRow } from '@/components/SettingRow';
import { ShiftIcon } from '@/components/ShiftIcon';
import { TimeField } from '@/components/TimeField';
import { formatDurationHuman } from '@/lib/date';
import { shiftDurationMinutes, shiftTypesFor } from '@/lib/schedule';
import { useAppStore } from '@/store/AppStore';
import { useTheme, useShiftColors } from '@/hooks/useTheme';
import { type ShiftType, type TimeString, type WeekendRules } from '@/types';
import { font, spacing } from '@/theme';

export default function ShiftTimesScreen() {
  const { data, updateSettings } = useAppStore();
  const c = useTheme();
  const sc = useShiftColors();
  const times = data.settings.shiftTimes;
  const set = (t: ShiftType, key: 'start' | 'end', v: TimeString) =>
    updateSettings({ shiftTimes: { ...times, [t]: { ...times[t], [key]: v } } });
  const weekend = data.settings.weekend;
  const setWeekend = (patch: Partial<WeekendRules>) => updateSettings({ weekend: { ...weekend, ...patch } });

  return (
    <Screen>
      <PageHeader title="Vardiya Saatleri" subtitle="Varsayılan başlangıç ve bitiş saatleri" />
      <Text style={[font.small, { color: c.textMuted }]}>
        Bu saatler tekrarlayan düzende ve yeni görev eklerken kullanılır. Bitiş saati başlangıca eşit veya küçükse görev
        ertesi gün sona erer (ör. 08:00 – 08:00 = 24 saat).
      </Text>
      <SettingGroup title="Hafta sonu">
        <SwitchRow
          icon="briefcase"
          iconColor={sc.MESAI.main}
          title="Hafta sonu mesai yok"
          subtitle="Cumartesi ve pazara düşen mesai günü istirahat sayılır"
          value={weekend.noMesai}
          onValueChange={(v) => setWeekend({ noMesai: v })}
        />
        <SwitchRow
          icon="shield-half"
          iconColor={sc.NOBET.main}
          title="Hafta sonu nöbeti farklı saatte"
          subtitle={`Cumartesi/pazar nöbeti ${weekend.nobetStart}'da başlar, süre aynı kalır`}
          value={weekend.nobetShift}
          onValueChange={(v) => setWeekend({ nobetShift: v })}
          last={!weekend.nobetShift}
        />
        {weekend.nobetShift && (
          <View style={styles.weekendTime}>
            <TimeField
              label="Hafta sonu nöbet başlangıcı"
              value={weekend.nobetStart}
              onChange={(v) => setWeekend({ nobetStart: v })}
              accent={sc.NOBET.main}
            />
          </View>
        )}
      </SettingGroup>
      <Text style={[font.small, { color: c.textFaint }]}>
        Hafta sonu kuralları yalnızca vardiya düzeninden gelen günlere uygulanır; elle girdiğiniz görevler değişmez.
      </Text>

      {shiftTypesFor(data).map((t, i) => {
        const p = sc[t];
        const mins = shiftDurationMinutes(times[t].start, times[t].end);
        return (
          <Animated.View key={t} entering={FadeInDown.delay(i * 70)}>
            <Card style={{ gap: spacing.md, borderColor: p.border }}>
              <View style={styles.head}>
                <ShiftIcon type={t} size={40} variant="solid" />
                <View style={{ flex: 1 }}>
                  <Text style={[font.heading, { color: p.light }]}>{p.label}</Text>
                  <Text style={[font.small, { color: c.textMuted }]}>
                    {formatDurationHuman(mins)}
                    {times[t].end <= times[t].start ? ' · ertesi gün biter' : ''}
                  </Text>
                </View>
              </View>
              <View style={styles.row}>
                <TimeField
                  label="Başlangıç"
                  value={times[t].start}
                  onChange={(v) => set(t, 'start', v)}
                  accent={p.main}
                />
                <TimeField label="Bitiş" value={times[t].end} onChange={(v) => set(t, 'end', v)} accent={p.main} />
              </View>
            </Card>
          </Animated.View>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  row: { flexDirection: 'row', gap: spacing.sm },
  weekendTime: { flexDirection: 'row', paddingHorizontal: spacing.lg, paddingBottom: spacing.md },
});
