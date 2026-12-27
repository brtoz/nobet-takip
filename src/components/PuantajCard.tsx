import { Ionicons } from '@expo/vector-icons';
import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Card } from '@/components/Card';
import { IconButton } from '@/components/IconButton';
import { ProgressBar } from '@/components/ProgressBar';
import { formatShortDate, toDateKey } from '@/lib/date';
import {
  nextAdjust,
  previousPeriod,
  PUANTAJ_KINDS,
  PUANTAJ_MAX,
  puantajFor,
  puantajPeriod,
  type PuantajPeriod,
} from '@/lib/puantaj';
import { useShiftColors, useTheme } from '@/hooks/useTheme';
import { useAppStore } from '@/store/AppStore';
import { dutyColors } from '@/theme/colors';
import type { DutyKind } from '@/types';
import { font, spacing, fs } from '@/theme';

const SHORT: Partial<Record<DutyKind, string>> = { DEVRIYE: 'Devriye', YKN: 'YKN', OKUL: 'Okul' };
const range = (p: PuantajPeriod) => `${formatShortDate(p.start)} – ${formatShortDate(p.end)}`;

/** Sayaçlar sekmesi: tazminat için dönemlik puantaj (devriye, YKN ve okul nöbeti günleri, en fazla 20) */
export const PuantajCard = React.memo(function PuantajCard({ minute }: { minute: number }) {
  const c = useTheme();
  const accent = useShiftColors().ISTIRAHAT;
  const { data, setPuantajAdjust } = useAppStore();

  const { cur, past } = useMemo(() => {
    const now = new Date(minute * 60_000);
    const period = puantajPeriod(toDateKey(now));
    const older: PuantajPeriod[] = [];
    let p = period;
    for (let i = 0; i < 3; i++) older.push((p = previousPeriod(p)));
    return {
      cur: puantajFor(data, period, now),
      past: older.map((x) => puantajFor(data, x, now)).filter((x) => x.count > 0),
    };
  }, [data, minute]);

  const full = cur.count >= PUANTAJ_MAX;
  const change = (delta: 1 | -1) => {
    const v = nextAdjust(cur, delta);
    if (v !== null) setPuantajAdjust(cur.period.start, v);
  };
  const adjust = cur.count - Math.min(cur.auto, PUANTAJ_MAX);
  const detail = [
    ...PUANTAJ_KINDS.map((k) => `${SHORT[k]} ${cur.byKind[k] ?? 0} gün`),
    ...(adjust !== 0 ? [`Elle ${adjust > 0 ? '+' : '−'}${Math.abs(adjust)}`] : []),
  ].join(' · ');

  return (
    <Card style={{ gap: spacing.md }}>
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <Text style={[font.heading, { color: c.text }]}>Puantaj</Text>
          <Text style={[font.small, { color: c.textMuted }]}>Tazminat · {range(cur.period)}</Text>
        </View>
        {full && (
          <View style={styles.done}>
            <Ionicons name="checkmark-circle" size={16} color={accent.light} />
            <Text style={[font.small, { color: accent.light, fontWeight: '700' }]}>Tamamlandı</Text>
          </View>
        )}
      </View>

      <View style={styles.row}>
        <IconButton icon="remove" label="Puantajı bir azalt" onPress={() => change(-1)} />
        <Text
          style={[styles.count, { color: c.text }]}
          accessibilityLabel={`Puantaj ${cur.count}, en fazla ${PUANTAJ_MAX}`}
        >
          {cur.count}
          <Text style={[styles.max, { color: c.textMuted }]}> / {PUANTAJ_MAX}</Text>
        </Text>
        <IconButton icon="add" label="Puantajı bir artır" onPress={() => change(1)} />
      </View>

      <ProgressBar value={cur.count / PUANTAJ_MAX} color={accent.main} track={c.surfaceHigh} height={8} />

      <View style={{ gap: 2 }}>
        <View style={styles.legend}>
          {PUANTAJ_KINDS.map((k) => (
            <View key={k} style={[styles.dot, { backgroundColor: dutyColors[k].main }]} />
          ))}
          <Text style={[font.small, { color: c.textMuted, flex: 1 }]}>{detail}</Text>
        </View>
        {cur.projected > cur.count && (
          <Text style={[font.small, { color: c.textMuted }]}>Planlı görevlerle {cur.projected} olacak</Text>
        )}
        <Text style={[font.small, { color: c.textFaint }]}>
          Devriye, YKN ya da okul nöbeti bitince sayılır; bir günde ya da tek bir nöbette (gece ve ertesi sabah dahil)
          en fazla 1. Eksik ya da fazlaysa − / + ile düzeltin.
        </Text>
      </View>

      {past.length > 0 && (
        <View style={[styles.past, { borderTopColor: c.border }]}>
          {past.map((p) => (
            <View key={p.period.start} style={styles.between}>
              <Text style={[font.small, { color: c.textMuted }]}>{range(p.period)}</Text>
              <Text style={[font.small, { color: c.text, fontWeight: '700' }]}>
                {p.count} / {PUANTAJ_MAX}
              </Text>
            </View>
          ))}
        </View>
      )}
    </Card>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  between: { flexDirection: 'row', justifyContent: 'space-between' },
  done: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  count: { flex: 1, textAlign: 'center', fontSize: fs(40), fontWeight: '800', fontVariant: ['tabular-nums'] },
  max: { fontSize: fs(20), fontWeight: '700' },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  past: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: spacing.sm, gap: 4 },
});
