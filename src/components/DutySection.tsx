import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, FadeOut, LinearTransition } from 'react-native-reanimated';
import { Card } from '@/components/Card';
import { IconButton } from '@/components/IconButton';
import { PressableScale } from '@/components/PressableScale';
import { ProgressBar } from '@/components/ProgressBar';
import { formatClock, formatClockRange, formatCountdown, formatDayLabel, formatShortDate, toDateKey } from '@/lib/date';
import { confirmAction } from '@/lib/dialog';
import { fromLocalIso } from '@/lib/duties';
import { useTheme } from '@/hooks/useTheme';
import { useAppStore } from '@/store/AppStore';
import { dutyColors } from '@/theme/colors';
import { DUTY_KINDS, type Duty } from '@/types';
import { font, radius, spacing, fs } from '@/theme';

interface Timed {
  duty: Duty;
  start: Date;
  end: Date;
}

/** Sayaçlar sekmesi: yapıştırılan görevler, kategoriye göre geri sayım */
export function DutySection({ now }: { now: Date }) {
  const c = useTheme();
  const { data, deleteDuty } = useAppStore();
  const nowMs = now.getTime();
  const todayKey = toDateKey(now);

  // Geçmiş görevler puantaj için saklanır; saniyelik çizimde yalnızca bugünden sonrakiler işlenir
  const recent = useMemo<Timed[]>(
    () =>
      data.duties
        .filter((d) => d.end.slice(0, 10) >= todayKey)
        .map((duty) => ({ duty, start: fromLocalIso(duty.start), end: fromLocalIso(duty.end) }))
        .sort((a, b) => a.start.getTime() - b.start.getTime()),
    [data.duties, todayKey],
  );
  const timed = recent.filter((t) => t.end.getTime() > nowMs);
  const ongoing = timed.filter((t) => t.start.getTime() <= nowMs);
  const upcoming = timed.filter((t) => t.start.getTime() > nowMs);

  const remove = (t: Timed) =>
    confirmAction({
      title: 'Görevi sil',
      message: `${dutyColors[t.duty.kind].label} (${formatShortDate(toDateKey(t.start))} ${formatClock(t.start)}) silinsin mi?`,
      confirmText: 'Sil',
      destructive: true,
      onConfirm: () => deleteDuty(t.duty.id),
    });

  const when = (t: Timed) => {
    const day = toDateKey(t.start);
    return `${formatDayLabel(day, todayKey)}, ${formatShortDate(day)} · ${formatClockRange(t.start, t.end)}`;
  };

  return (
    <View style={{ gap: spacing.md }}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={[font.heading, { color: c.text }]}>Görevlerim</Text>
          <Text style={[font.small, { color: c.textMuted }]} numberOfLines={2}>
            Nizamiye, devriye ve YKN görevleri
          </Text>
        </View>
        <PressableScale
          scaleTo={0.95}
          onPress={() => router.push('/gorev-ekle')}
          accessibilityRole="button"
          accessibilityLabel="Görev mesajı yapıştır"
          style={[styles.addBtn, { backgroundColor: c.accent }]}
        >
          <Ionicons name="clipboard-outline" size={16} color="#fff" />
          <Text style={[font.small, { color: '#fff', fontWeight: '700' }]}>Yapıştır</Text>
        </PressableScale>
      </View>

      {timed.length === 0 && (
        <PressableScale scaleTo={0.98} onPress={() => router.push('/gorev-ekle')} accessibilityRole="button">
          <Card style={[styles.empty, { borderStyle: 'dashed' }]}>
            <Ionicons name="document-text-outline" size={28} color={c.textFaint} />
            <Text style={[font.body, { color: c.text, fontWeight: '700', textAlign: 'center' }]}>
              Görev mesajını yapıştırın
            </Text>
            <Text style={[font.small, { color: c.textMuted, textAlign: 'center' }]}>
              Gelen nöbet ve görev mesajları türüne göre ayrılır, tarih ve saatine göre geri sayım başlar.
            </Text>
          </Card>
        </PressableScale>
      )}

      {ongoing.map((t) => {
        const p = dutyColors[t.duty.kind];
        const total = t.end.getTime() - t.start.getTime();
        return (
          <Animated.View key={t.duty.id} entering={FadeInDown} exiting={FadeOut} layout={LinearTransition}>
            <Card style={{ gap: spacing.sm, borderColor: p.main }}>
              <View style={styles.row}>
                <View style={[styles.icon, { backgroundColor: p.main }]}>
                  <MaterialCommunityIcons name={p.icon} size={20} color="#fff" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    style={[font.body, { color: c.text, fontWeight: '700' }]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.8}
                  >
                    {p.label}
                  </Text>
                  <Text style={[font.small, { color: p.main, fontWeight: '700' }]} numberOfLines={2}>
                    DEVAM EDİYOR · {when(t)}
                  </Text>
                </View>
              </View>
              <Text style={[font.small, { color: c.textMuted }]}>Bitimine</Text>
              <Text style={[styles.big, { color: c.text }]} adjustsFontSizeToFit numberOfLines={1}>
                {formatCountdown(t.end.getTime() - nowMs)}
              </Text>
              <ProgressBar
                value={(nowMs - t.start.getTime()) / total}
                color={p.main}
                track={c.surfaceHigh}
                height={8}
              />
            </Card>
          </Animated.View>
        );
      })}

      {DUTY_KINDS.map((k) => {
        const items = upcoming.filter((t) => t.duty.kind === k);
        if (items.length === 0) return null;
        const p = dutyColors[k];
        const [first, ...rest] = items;
        return (
          <Animated.View key={k} entering={FadeInDown} layout={LinearTransition}>
            <Card style={{ gap: spacing.sm, paddingBottom: rest.length ? spacing.sm : undefined }}>
              <View style={styles.row}>
                <View style={[styles.icon, { backgroundColor: p.main }]}>
                  <MaterialCommunityIcons name={p.icon} size={20} color="#fff" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    style={[font.body, { color: c.text, fontWeight: '700' }]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.8}
                  >
                    {p.label}
                  </Text>
                  <Text style={[font.small, { color: c.textMuted }]} numberOfLines={2}>
                    {when(first)}
                  </Text>
                </View>
                <IconButton
                  icon="trash-outline"
                  label="Görevi sil"
                  size={34}
                  color={c.textFaint}
                  onPress={() => remove(first)}
                />
              </View>
              <Text style={[styles.mid, { color: c.text }]} adjustsFontSizeToFit numberOfLines={1}>
                {formatCountdown(first.start.getTime() - nowMs)}
              </Text>
              {rest.slice(0, 4).map((t) => (
                <Animated.View
                  key={t.duty.id}
                  exiting={FadeOut}
                  layout={LinearTransition}
                  style={[styles.sub, { borderTopColor: c.border }]}
                >
                  <View style={[styles.dot, { backgroundColor: p.main }]} />
                  <Text style={[font.small, { color: c.textMuted, flex: 1 }]} numberOfLines={1}>
                    {when(t)}
                  </Text>
                  <IconButton icon="close" label="Görevi sil" size={30} color={c.textFaint} onPress={() => remove(t)} />
                </Animated.View>
              ))}
              {rest.length > 4 && (
                <Text style={[font.small, { color: c.textFaint }]}>+{rest.length - 4} görev daha</Text>
              )}
            </Card>
          </Animated.View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: radius.pill,
  },
  empty: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xl },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  icon: { width: 36, height: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  big: { fontSize: fs(36), fontWeight: '800', fontVariant: ['tabular-nums'], letterSpacing: -1 },
  mid: { fontSize: fs(28), fontWeight: '800', fontVariant: ['tabular-nums'], letterSpacing: -0.5 },
  sub: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 2,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
