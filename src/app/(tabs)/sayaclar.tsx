import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Card } from '@/components/Card';
import { CountdownCard } from '@/components/CountdownCard';
import { DutySection } from '@/components/DutySection';
import { PressableScale } from '@/components/PressableScale';
import { PuantajCard } from '@/components/PuantajCard';
import { ProgressBar } from '@/components/ProgressBar';
import { Screen } from '@/components/Screen';
import { SectionHeader } from '@/components/SectionHeader';
import { ShiftBadge } from '@/components/ShiftBadge';
import {
  formatClock,
  formatClockRange,
  formatCountdown,
  formatDayLabel,
  formatDurationHuman,
  formatShortDate,
} from '@/lib/date';
import { nextOccurrence, shiftTypesFor } from '@/lib/schedule';
import { useLiveStatus } from '@/hooks/useSchedule';
import { useNow } from '@/hooks/useNow';
import { useTheme, useShiftColors } from '@/hooks/useTheme';
import { useAppStore } from '@/store/AppStore';
import { font, spacing, fs } from '@/theme';

export default function CountersScreen() {
  const now = useNow(1000);
  const c = useTheme();
  const sc = useShiftColors();
  const { todayKey, list, current, next } = useLiveStatus(now);
  const { data } = useAppStore();
  const openDay = (date: string) => router.push({ pathname: '/gun/[date]', params: { date } });
  const upcoming = list.filter((o) => o.start.getTime() > now.getTime()).slice(0, 5);

  return (
    <Screen tab>
      <View>
        <Text style={[font.title, { color: c.text }]}>Sayaçlar</Text>
        <Text style={[font.small, { color: c.textMuted }]}>Vardiya ve görevlerinize saniyelik geri sayım</Text>
      </View>

      {current && (
        <Animated.View entering={FadeInDown}>
          <Card style={{ gap: spacing.md, borderColor: sc[current.type].border }}>
            <View style={styles.between}>
              <ShiftBadge type={current.type} />
              <Text style={[font.small, { color: c.textMuted }]}>
                {formatClock(current.start)} – {formatClock(current.end)}
              </Text>
            </View>
            <Text style={[font.small, { color: c.textMuted }]}>Devam eden görevin bitimine</Text>
            <Text style={[styles.big, { color: c.text }]}>
              {formatCountdown(current.end.getTime() - now.getTime())}
            </Text>
            <ProgressBar
              value={(now.getTime() - current.start.getTime()) / (current.end.getTime() - current.start.getTime())}
              color={sc[current.type].main}
              track={c.surfaceHigh}
              height={8}
            />
          </Card>
        </Animated.View>
      )}

      <DutySection now={now} />

      <PuantajCard minute={Math.floor(now.getTime() / 60_000)} />

      <SectionHeader title="Vardiya Sayaçları" />
      {shiftTypesFor(data).map((t, i) => (
        <Animated.View key={t} entering={FadeInDown.delay(80 * (i + 1))}>
          {(() => {
            const n = nextOccurrence(list, now, t);
            return (
              <CountdownCard
                type={t}
                next={n}
                active={current?.type === t}
                now={now}
                todayKey={todayKey}
                onPress={n ? () => openDay(n.date) : undefined}
              />
            );
          })()}
        </Animated.View>
      ))}

      <SectionHeader title="Sonraki Vardiyalar" />
      <Card style={{ paddingVertical: spacing.sm }}>
        {upcoming.length === 0 && (
          <Text style={[font.small, { color: c.textFaint, paddingVertical: spacing.md }]}>Planlanmış vardiya yok.</Text>
        )}
        {upcoming.map((o, i) => {
          const p = sc[o.type];
          return (
            <PressableScale
              key={o.date}
              scaleTo={0.98}
              onPress={() => openDay(o.date)}
              accessibilityRole="button"
              style={[
                styles.item,
                i < upcoming.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border },
              ]}
            >
              <View style={[styles.bar, { backgroundColor: p.main }]} />
              <View style={{ flex: 1 }}>
                <Text style={[font.body, { color: c.text, fontWeight: '700' }]}>
                  {p.label} {o === next ? <Text style={{ color: c.gold }}>· sıradaki</Text> : null}
                </Text>
                <Text style={[font.small, { color: c.textMuted }]}>
                  {formatDayLabel(o.date, todayKey)}, {formatShortDate(o.date)} · {formatClockRange(o.start, o.end)} ·{' '}
                  {formatDurationHuman(Math.round((o.end.getTime() - o.start.getTime()) / 60000))}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={c.textFaint} />
            </PressableScale>
          );
        })}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  big: { fontSize: fs(40), fontWeight: '800', fontVariant: ['tabular-nums'], letterSpacing: -1 },
  item: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md },
  bar: { width: 4, height: 36, borderRadius: 2 },
});
