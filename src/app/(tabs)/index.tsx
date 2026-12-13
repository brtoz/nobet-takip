import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import { Share, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { DateKey } from '@/types';
import { DayDetailCard } from '@/components/DayDetailCard';
import { HomeHeader } from '@/components/HomeHeader';
import { MonthCalendar } from '@/components/MonthCalendar';
import { PressableScale } from '@/components/PressableScale';
import { Screen, TAB_BAR_SPACE } from '@/components/Screen';
import { SectionHeader } from '@/components/SectionHeader';
import { StatsGrid } from '@/components/StatsGrid';
import { StatusCard } from '@/components/StatusCard';
import { UpcomingList } from '@/components/UpcomingList';
import { addDays, formatClock, formatDayLabel, formatShortDate, MONTHS_TR, toDateKey } from '@/lib/date';
import { monthStats, occurrenceFor } from '@/lib/schedule';
import { confirmAction, showAlert } from '@/lib/dialog';
import { useAppStore } from '@/store/AppStore';
import { useHaptics } from '@/hooks/useHaptics';
import { useNow } from '@/hooks/useNow';
import { useTheme } from '@/hooks/useTheme';
import { font, radius, shadow, shiftColors } from '@/theme';

export default function CalendarScreen() {
  // Takvim ve selamlama için dakikalık güncelleme yeterli; saniyelik sayaç StatusCard içinde
  const now = useNow(60_000);
  const todayKey = toDateKey(now);
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const { data, deleteShift } = useAppStore();
  const { tap } = useHaptics();

  const [view, setView] = useState(() => ({ year: now.getFullYear(), month0: now.getMonth() }));
  const [selected, setSelected] = useState<DateKey>(todayKey);

  const upcoming = useMemo(
    () =>
      [1, 2, 3].map((i) => {
        const date = addDays(todayKey, i);
        return { date, occurrence: occurrenceFor(data, date) };
      }),
    [data, todayKey],
  );
  const stats = useMemo(() => monthStats(data, view.year, view.month0, now), [data, view, now]);
  const selectedOcc = useMemo(() => occurrenceFor(data, selected), [data, selected]);

  const changeMonth = useCallback((delta: number) => {
    setView((v) => {
      const d = new Date(v.year, v.month0 + delta, 1);
      return { year: d.getFullYear(), month0: d.getMonth() };
    });
  }, []);
  const goToday = useCallback(() => {
    const d = new Date();
    setView({ year: d.getFullYear(), month0: d.getMonth() });
    setSelected(toDateKey(d));
  }, []);
  const onSelect = useCallback(
    (key: DateKey) => {
      tap();
      setSelected(key);
      const [y, m] = key.split('-').map(Number);
      setView((v) => (v.year === y && v.month0 === m - 1 ? v : { year: y, month0: m - 1 }));
    },
    [tap],
  );
  const openEditor = useCallback((date: DateKey) => router.push({ pathname: '/vardiya', params: { date } }), []);
  const openDay = useCallback((date: DateKey) => router.push({ pathname: '/gun/[date]', params: { date } }), []);

  const confirmDelete = (date: DateKey) =>
    confirmAction({
      title: 'Görevi sil',
      message: `${formatShortDate(date)} tarihli görev silinsin mi?`,
      confirmText: 'Sil',
      destructive: true,
      onConfirm: () => deleteShift(date),
    });

  const share = async () => {
    const lines: string[] = ['🛡️ Nöbet Takip – Görev Programım', ''];
    for (let i = 0; i < 7; i++) {
      const d = addDays(todayKey, i);
      const o = occurrenceFor(data, d);
      const label = `${formatDayLabel(d, todayKey)} (${formatShortDate(d)})`;
      lines.push(
        o ? `• ${label}: ${shiftColors[o.type].label} ${formatClock(o.start)}–${formatClock(o.end)}` : `• ${label}: —`,
      );
    }
    try {
      await Share.share({ message: lines.join('\n') });
    } catch (e) {
      showAlert('Paylaşılamadı', e instanceof Error ? e.message : String(e));
    }
  };

  return (
    <View style={{ flex: 1 }}>
      <Screen tab>
        <HomeHeader now={now} name={data.settings.userName} rank={data.settings.rank} onShare={share} />
        <StatusCard onPressNext={(o) => openDay(o.date)} />

        <SectionHeader
          title="Yaklaşan Görevler"
          right={<Text style={[font.small, { color: c.textMuted }]}>Önümüzdeki 3 gün</Text>}
        />
        <UpcomingList days={upcoming} todayKey={todayKey} onPress={openDay} />

        <SectionHeader
          title="Aylık Takvim"
          right={
            <PressableScale
              onPress={() => router.push('/duzen')}
              style={[styles.pill, { borderColor: c.border, backgroundColor: c.surface }]}
            >
              <Ionicons name="repeat" size={14} color={c.accent} />
              <Text style={[font.small, { color: c.accent, fontWeight: '700' }]}>Tekrarlayan düzen</Text>
            </PressableScale>
          }
        />
        <MonthCalendar
          year={view.year}
          month0={view.month0}
          todayKey={todayKey}
          selected={selected}
          onSelect={onSelect}
          onLongPress={openEditor}
          onChangeMonth={changeMonth}
          onToday={goToday}
        />
        <DayDetailCard
          date={selected}
          occurrence={selectedOcc}
          compact
          onEdit={() => openEditor(selected)}
          onDelete={() => confirmDelete(selected)}
        />

        <SectionHeader
          title="Aylık İstatistikler"
          right={
            <Text style={[font.small, { color: c.textMuted }]}>
              {MONTHS_TR[view.month0]} {view.year}
            </Text>
          }
        />
        <StatsGrid stats={stats} month0={view.month0} />
      </Screen>

      <PressableScale
        onPress={() => openEditor(selected)}
        accessibilityRole="button"
        accessibilityLabel="Yeni görev ekle"
        style={[styles.fab, shadow.card, { bottom: TAB_BAR_SPACE + Math.max(insets.bottom, 10) - 20 }]}
      >
        <LinearGradient colors={['#FF6B70', '#C3242D']} style={styles.fabInner}>
          <Ionicons name="add" size={30} color="#fff" />
        </LinearGradient>
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  fab: { position: 'absolute', right: 20, borderRadius: 30 },
  fabInner: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
});
