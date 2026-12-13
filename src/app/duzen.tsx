import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, LinearTransition } from 'react-native-reanimated';
import type { DateKey, RotationPattern, ShiftType } from '@/types';
import { SHIFT_TYPES } from '@/types';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { DateField } from '@/components/DateField';
import { PageHeader } from '@/components/PageHeader';
import { PressableScale } from '@/components/PressableScale';
import { Screen } from '@/components/Screen';
import { SwitchRow, SettingGroup } from '@/components/SettingRow';
import { ShiftIcon } from '@/components/ShiftIcon';
import { WEEKDAYS_SHORT_TR, addDays, fromDateKey, toDateKey, weekdayIndex } from '@/lib/date';
import { patternTypeFor } from '@/lib/schedule';
import { confirmAction, showAlert } from '@/lib/dialog';
import { useAppStore } from '@/store/AppStore';
import { useHaptics } from '@/hooks/useHaptics';
import { useTheme } from '@/hooks/useTheme';
import { font, radius, shiftColors, spacing } from '@/theme';

const PRESETS: { name: string; desc: string; seq: ShiftType[] }[] = [
  { name: '24 / 48', desc: 'Nöbet · İstirahat · İstirahat', seq: ['NOBET', 'ISTIRAHAT', 'ISTIRAHAT'] },
  { name: '24 / 24', desc: 'Nöbet · İstirahat', seq: ['NOBET', 'ISTIRAHAT'] },
  { name: 'N-İ-M-M', desc: 'Nöbet · İstirahat · Mesai · Mesai', seq: ['NOBET', 'ISTIRAHAT', 'MESAI', 'MESAI'] },
  {
    name: '5 + 2',
    desc: '5 gün Mesai · 2 gün İstirahat',
    seq: ['MESAI', 'MESAI', 'MESAI', 'MESAI', 'MESAI', 'ISTIRAHAT', 'ISTIRAHAT'],
  },
];

export default function PatternScreen() {
  const { data, setPattern } = useAppStore();
  const c = useTheme();
  const { tap, success } = useHaptics();
  const existing = data.pattern;
  const [startDate, setStartDate] = useState<DateKey>(existing?.startDate ?? toDateKey(new Date()));
  const [sequence, setSequence] = useState<ShiftType[]>(existing?.sequence ?? ['NOBET', 'ISTIRAHAT', 'ISTIRAHAT']);
  const [enabled, setEnabled] = useState(existing?.enabled ?? true);

  const draft: RotationPattern = { enabled: true, startDate, sequence };
  const preview = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => {
        const d = addDays(startDate, i);
        return { d, t: patternTypeFor(draft, d) };
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [startDate, sequence],
  );
  const manualCount = Object.values(data.overrides).filter((o) => o.kind === 'shift').length;

  const save = () => {
    if (sequence.length === 0) {
      showAlert('Düzen boş', 'En az bir gün ekleyin.');
      return;
    }
    setPattern({ enabled, startDate, sequence });
    success();
    router.back();
  };

  const remove = () =>
    confirmAction({
      title: 'Düzeni kaldır',
      message: 'Tekrarlayan düzen silinsin mi? Elle eklediğiniz görevler korunur.',
      confirmText: 'Kaldır',
      destructive: true,
      onConfirm: () => {
        setPattern(null);
        router.back();
      },
    });

  return (
    <Screen>
      <PageHeader title="Tekrarlayan Düzen" subtitle="Vardiya döngünüzü bir kez tanımlayın" />

      <Animated.View entering={FadeInDown.delay(50)} style={{ gap: spacing.sm }}>
        <Text style={[font.caption, { color: c.textFaint }]}>HAZIR DÜZENLER</Text>
        <View style={styles.presets}>
          {PRESETS.map((pr) => (
            <PressableScale
              key={pr.name}
              onPress={() => {
                tap();
                setSequence(pr.seq);
              }}
              style={[styles.preset, { backgroundColor: c.surface, borderColor: c.border }]}
            >
              <Text style={[font.heading, { color: c.text }]}>{pr.name}</Text>
              <View style={styles.dots}>
                {pr.seq.map((t, i) => (
                  <View key={i} style={[styles.dot, { backgroundColor: shiftColors[t].main }]} />
                ))}
              </View>
              <Text style={[font.small, { color: c.textMuted, fontSize: 11 }]} numberOfLines={2}>
                {pr.desc}
              </Text>
            </PressableScale>
          ))}
        </View>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(100)}>
        <Card style={{ gap: spacing.md }}>
          <View style={styles.between}>
            <Text style={[font.heading, { color: c.text }]}>Döngü ({sequence.length} gün)</Text>
            {sequence.length > 0 && (
              <PressableScale
                onPress={() => setSequence((s) => s.slice(0, -1))}
                style={styles.undo}
                accessibilityLabel="Son günü sil"
              >
                <Ionicons name="backspace-outline" size={18} color={c.textMuted} />
              </PressableScale>
            )}
          </View>
          <Animated.View layout={LinearTransition} style={styles.seq}>
            {sequence.map((t, i) => (
              <Animated.View key={`${i}-${t}`} entering={FadeIn} layout={LinearTransition}>
                <PressableScale
                  onPress={() => setSequence((s) => s.filter((_, j) => j !== i))}
                  accessibilityLabel={`${i + 1}. gün ${shiftColors[t].label}, kaldırmak için dokunun`}
                  style={[styles.seqItem, { backgroundColor: shiftColors[t].soft, borderColor: shiftColors[t].border }]}
                >
                  <Text style={[font.caption, { color: c.textFaint, fontSize: 9 }]}>{i + 1}. GÜN</Text>
                  <Text style={[font.caption, { color: shiftColors[t].light }]}>{shiftColors[t].short}</Text>
                </PressableScale>
              </Animated.View>
            ))}
            {sequence.length === 0 && <Text style={[font.small, { color: c.textFaint }]}>Aşağıdan gün ekleyin.</Text>}
          </Animated.View>
          <Text style={[font.small, { color: c.textFaint, fontSize: 12 }]}>
            Bir günü kaldırmak için üzerine dokunun.
          </Text>
          <View style={styles.addRow}>
            {SHIFT_TYPES.map((t) => (
              <PressableScale
                key={t}
                onPress={() => {
                  tap();
                  setSequence((s) => (s.length < 60 ? [...s, t] : s));
                }}
                style={[styles.addBtn, { borderColor: shiftColors[t].border, backgroundColor: c.surfaceHigh }]}
                accessibilityLabel={`${shiftColors[t].label} ekle`}
              >
                <ShiftIcon type={t} size={28} />
                <Text style={[font.caption, { color: shiftColors[t].light, fontSize: 10 }]}>
                  + {shiftColors[t].label}
                </Text>
              </PressableScale>
            ))}
          </View>
        </Card>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(150)}>
        <DateField label="Döngünün 1. günü" value={startDate} onChange={setStartDate} />
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(200)}>
        <Card style={{ gap: spacing.md }}>
          <Text style={[font.heading, { color: c.text }]}>Önizleme · 14 gün</Text>
          <View style={styles.preview}>
            {preview.map(({ d, t }) => (
              <View key={d} style={styles.previewCell}>
                <Text style={[font.caption, { color: c.textFaint, fontSize: 9 }]}>
                  {WEEKDAYS_SHORT_TR[weekdayIndex(fromDateKey(d))]}
                </Text>
                <View
                  style={[
                    styles.previewBox,
                    {
                      backgroundColor: t ? shiftColors[t].soft : c.surfaceHigh,
                      borderColor: t ? shiftColors[t].border : c.border,
                    },
                  ]}
                >
                  <Text style={[font.small, { color: c.text, fontWeight: '700' }]}>{Number(d.slice(8))}</Text>
                  <Text style={[font.caption, { color: t ? shiftColors[t].light : c.textFaint, fontSize: 10 }]}>
                    {t ? shiftColors[t].short : '–'}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </Card>
      </Animated.View>

      <SettingGroup>
        <SwitchRow
          icon="repeat"
          title="Düzen etkin"
          subtitle="Kapatırsanız yalnızca elle eklenen görevler görünür"
          value={enabled}
          onValueChange={setEnabled}
          last
        />
      </SettingGroup>
      {manualCount > 0 && (
        <Text style={[font.small, { color: c.textMuted }]}>
          Not: Elle girilen {manualCount} görev, düzenin önüne geçer ve korunur.
        </Text>
      )}

      <View style={{ gap: spacing.sm }}>
        <Button title="Düzeni Kaydet" icon="checkmark-circle" onPress={save} />
        {existing && <Button title="Düzeni Kaldır" icon="trash-outline" variant="secondary" onPress={remove} />}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  presets: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  preset: { width: '48.5%', borderWidth: 1, borderRadius: radius.md, padding: spacing.md, gap: 6, flexGrow: 1 },
  dots: { flexDirection: 'row', gap: 4, flexWrap: 'wrap' },
  dot: { width: 14, height: 6, borderRadius: 3 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  undo: { padding: 6 },
  seq: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  seqItem: {
    width: 52,
    height: 52,
    borderRadius: radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  addRow: { flexDirection: 'row', gap: spacing.sm },
  addBtn: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingVertical: spacing.sm + 2,
  },
  preview: { flexDirection: 'row', flexWrap: 'wrap' },
  previewCell: { width: `${100 / 7}%`, alignItems: 'center', gap: 4, paddingVertical: 4 },
  previewBox: {
    width: '86%',
    aspectRatio: 0.85,
    borderRadius: radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
