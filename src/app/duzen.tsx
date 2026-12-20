import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, LinearTransition } from 'react-native-reanimated';
import type { DateKey, RotationPattern, ShiftType } from '@/types';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { DateField } from '@/components/DateField';
import { PageHeader } from '@/components/PageHeader';
import { PressableScale } from '@/components/PressableScale';
import { Screen } from '@/components/Screen';
import { SwitchRow, SettingGroup } from '@/components/SettingRow';
import { ShiftIcon } from '@/components/ShiftIcon';
import { WEEKDAYS_SHORT_TR, addDays, fromDateKey, toDateKey, weekdayIndex } from '@/lib/date';
import { patternTypeFor, shiftTypesFor } from '@/lib/schedule';
import {
  CUSTOM_SYSTEM_ID,
  SHIFT_SYSTEMS,
  anchorStartDate,
  describeSequence,
  findSystem,
  latestCycleStart,
} from '@/lib/systems';
import { confirmAction, showAlert } from '@/lib/dialog';
import { useAppStore } from '@/store/AppStore';
import { useTheme, useShiftColors } from '@/hooks/useTheme';
import { font, radius, spacing, fs, tileFont } from '@/theme';

const PRESETS = SHIFT_SYSTEMS.map((sys) => ({
  id: sys.id,
  name: sys.name,
  desc: describeSequence(sys.seq),
  seq: sys.seq,
}));

export default function PatternScreen() {
  const { data, setPattern } = useAppStore();
  const { kurulum } = useLocalSearchParams<{ kurulum?: string }>();
  const c = useTheme();
  const sc = useShiftColors();
  const { width } = useWindowDimensions();
  const existing = data.pattern;
  // Kayıtlı başlangıç geçmişe çekilmiş olabilir; kullanıcıya bugüne en yakın döngü başı gösterilir
  const [startDate, setStartDate] = useState<DateKey>(() =>
    existing
      ? latestCycleStart(existing.startDate, existing.sequence.length, toDateKey(new Date()))
      : toDateKey(new Date()),
  );
  const [sequence, setSequence] = useState<ShiftType[]>(existing?.sequence ?? ['NOBET', 'ISTIRAHAT', 'ISTIRAHAT']);
  // Düzenlenen döngüde Gündüz/Gece varsa onlar da gösterilir
  const types = shiftTypesFor({ pattern: { enabled: true, startDate: '', sequence } });
  const labelSize = tileFont(width, types.length, 6, Math.max(...types.map((t) => sc[t].label.length)));
  const [enabled, setEnabled] = useState(existing?.enabled ?? true);

  const todayKey = toDateKey(new Date());
  const draft: RotationPattern = { enabled: true, startDate, sequence };
  const preview = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => {
        // Önizleme bugünden (veya düzen daha sonra başlıyorsa başlangıçtan) itibaren
        const from = startDate > todayKey ? startDate : todayKey;
        const day = addDays(from, i);
        return { d: day, t: patternTypeFor(draft, day) };
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [startDate, sequence, todayKey],
  );
  const manualCount = Object.values(data.overrides).filter((o) => o.kind === 'shift').length;

  const save = () => {
    if (sequence.length === 0) {
      showAlert('Düzen boş', 'En az bir gün ekleyin.');
      return;
    }
    // Hazır sistemle birebir aynıysa onun adı korunur, değilse özel döngü sayılır
    const preset = SHIFT_SYSTEMS.find((sys) => sys.seq.join() === sequence.join());
    const keep = findSystem(existing?.systemId);
    const systemId = keep && keep.seq.join() === sequence.join() ? keep.id : (preset?.id ?? CUSTOM_SYSTEM_ID);
    setPattern({
      enabled: kurulum ? true : enabled,
      startDate: anchorStartDate(startDate, 0, sequence.length),
      sequence,
      systemId: kurulum ? CUSTOM_SYSTEM_ID : systemId,
    });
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
                setSequence(pr.seq);
              }}
              style={[styles.preset, { backgroundColor: c.surface, borderColor: c.border }]}
            >
              <Text style={[font.heading, { color: c.text }]}>{pr.name}</Text>
              <View style={styles.dots}>
                {pr.seq.map((t, i) => (
                  <View key={i} style={[styles.dot, { backgroundColor: sc[t].main }]} />
                ))}
              </View>
              <Text style={[font.small, { color: c.textMuted, fontSize: fs(11) }]} numberOfLines={4}>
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
                  accessibilityLabel={`${i + 1}. gün ${sc[t].label}, kaldırmak için dokunun`}
                  style={[styles.seqItem, { backgroundColor: sc[t].soft, borderColor: sc[t].border }]}
                >
                  <Text style={[font.caption, { color: c.textFaint, fontSize: fs(9) }]}>{i + 1}. GÜN</Text>
                  <Text style={[font.caption, { color: sc[t].light }]}>{sc[t].short}</Text>
                </PressableScale>
              </Animated.View>
            ))}
            {sequence.length === 0 && <Text style={[font.small, { color: c.textFaint }]}>Aşağıdan gün ekleyin.</Text>}
          </Animated.View>
          <Text style={[font.small, { color: c.textFaint, fontSize: fs(12) }]}>
            Bir günü kaldırmak için üzerine dokunun.
          </Text>
          <View style={styles.addRow}>
            {types.map((t) => (
              <PressableScale
                key={t}
                onPress={() => {
                  setSequence((s) => (s.length < 60 ? [...s, t] : s));
                }}
                style={[styles.addBtn, { borderColor: sc[t].border, backgroundColor: c.surfaceHigh }]}
                accessibilityLabel={`${sc[t].label} ekle`}
              >
                <View>
                  <ShiftIcon type={t} size={28} />
                  <Ionicons name="add-circle" size={14} color={sc[t].light} style={styles.addBadge} />
                </View>
                {/* "+" simgede; dar kutuda uzun adlar bölünmesin, sığmazsa yazı küçülür */}
                <Text
                  style={[
                    font.caption,
                    {
                      color: sc[t].light,
                      fontSize: labelSize,
                      letterSpacing: 0,
                      alignSelf: 'stretch',
                      textAlign: 'center',
                    },
                  ]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.6}
                >
                  {sc[t].label}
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
                <Text style={[font.caption, { color: c.textFaint, fontSize: fs(9) }]}>
                  {WEEKDAYS_SHORT_TR[weekdayIndex(fromDateKey(d))]}
                </Text>
                <View
                  style={[
                    styles.previewBox,
                    {
                      backgroundColor: t ? sc[t].soft : c.surfaceHigh,
                      borderColor: t ? sc[t].border : c.border,
                    },
                  ]}
                >
                  <Text style={[font.small, { color: c.text, fontWeight: '700' }]}>{Number(d.slice(8))}</Text>
                  <Text style={[font.caption, { color: t ? sc[t].light : c.textFaint, fontSize: fs(10) }]}>
                    {t ? sc[t].short : '–'}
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
  addRow: { flexDirection: 'row', gap: 6 },
  addBadge: { position: 'absolute', right: -6, top: -6 },
  addBtn: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: 2,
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
