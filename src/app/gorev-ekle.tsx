import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { FadeInDown, FadeOut, LinearTransition } from 'react-native-reanimated';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { PageHeader } from '@/components/PageHeader';
import { PressableScale } from '@/components/PressableScale';
import { Screen } from '@/components/Screen';
import { formatClock, formatDayLabel, formatDurationHuman, formatShortDate, toDateKey } from '@/lib/date';
import { showAlert } from '@/lib/dialog';
import { isDuplicate, parseDutyText, toLocalIso, type ParsedDuty } from '@/lib/duties';
import { createId } from '@/lib/id';
import { useHaptics } from '@/hooks/useHaptics';
import { useTheme } from '@/hooks/useTheme';
import { useAppStore } from '@/store/AppStore';
import { dutyColors } from '@/theme/colors';
import { DUTY_KINDS, type DutyKind } from '@/types';
import { font, radius, spacing, fs } from '@/theme';

export default function AddDutyScreen() {
  const c = useTheme();
  const { data, addDuties } = useAppStore();
  const { success } = useHaptics();
  const [text, setText] = useState('');
  const [parsed, setParsed] = useState<ParsedDuty[] | null>(null);
  const todayKey = toDateKey(new Date());

  const solve = (input: string) => {
    const res = parseDutyText(input);
    if (res.length === 0) {
      showAlert(
        'Görev bulunamadı',
        'Metinde tarih ve saat aralığı bulunamadı. Örnek: “2026-12-08 17:00 / 2026-12-08 20:00” veya “08-12-2026 13:00 - 15:00”.',
      );
      return;
    }
    setParsed(res);
  };

  const pasteAndSolve = async () => {
    const clip = await Clipboard.getStringAsync().catch(() => '');
    if (!clip.trim()) {
      showAlert('Pano boş', 'Önce görev mesajını kopyalayın ya da aşağıdaki kutuya yapıştırın.');
      return;
    }
    // Pano metni kutuya yazılır ki kullanıcı neyin çözümlendiğini görsün
    setText(clip);
    solve(clip);
  };

  const clear = () => {
    setText('');
    setParsed(null);
  };

  const setKind = (i: number, kind: DutyKind) =>
    setParsed((p) => (p ? p.map((d, j) => (j === i ? { ...d, kind } : d)) : p));

  const save = () => {
    if (!parsed) return;
    const fresh = parsed.filter((p) => !isDuplicate(data.duties, p));
    const createdAt = new Date().toISOString();
    addDuties(
      fresh.map((p) => ({
        id: createId('g'),
        kind: p.kind,
        start: toLocalIso(p.start),
        end: toLocalIso(p.end),
        createdAt,
      })),
    );
    success();
    const skipped = parsed.length - fresh.length;
    showAlert(
      fresh.length > 0 ? `${fresh.length} görev eklendi` : 'Yeni görev yok',
      skipped > 0
        ? `${skipped} görev zaten kayıtlıydı.`
        : 'Görevler Sayaçlar sekmesinde kategorilerine göre listelenir.',
    );
    router.back();
  };

  return (
    <Screen>
      <PageHeader title="Görev Ekle" subtitle="Görev mesajını yapıştırın" />

      <Button title="Panodan yapıştır ve çözümle" icon="clipboard-outline" onPress={pasteAndSolve} />

      <Card style={{ gap: spacing.md }}>
        <TextInput
          value={text}
          onChangeText={setText}
          multiline
          textAlignVertical="top"
          placeholder={'Nöbet / devriye / YKN mesajını buraya yapıştırın.\nBirden fazla mesaj aynı anda eklenebilir.'}
          placeholderTextColor={c.textFaint}
          selectionColor={c.accent}
          accessibilityLabel="Görev mesajı"
          autoCorrect={false}
          style={[styles.input, { color: c.text, backgroundColor: c.surfaceHigh, borderColor: c.border }]}
        />
        <View style={styles.actions}>
          <View style={{ flex: 1 }}>
            <Button title="Temizle" icon="trash-outline" variant="ghost" disabled={!text && !parsed} onPress={clear} />
          </View>
          <View style={{ flex: 1.4 }}>
            <Button
              title="Çözümle"
              icon="sparkles-outline"
              variant="secondary"
              disabled={!text.trim()}
              onPress={() => solve(text)}
            />
          </View>
        </View>
        <View style={styles.note}>
          <Ionicons name="lock-closed" size={14} color={c.textFaint} />
          <Text style={[font.small, { color: c.textFaint, flex: 1 }]}>
            Yalnızca görev türü ve saatler kaydedilir. İsimler, birlik, telsiz kodu, plaka ve güzergah saklanmaz; metin
            ekrandan çıkınca silinir.
          </Text>
        </View>
      </Card>

      {parsed && (
        <>
          <Text style={[font.heading, { color: c.text }]}>Bulunan görevler ({parsed.length})</Text>
          {parsed.map((p, i) => {
            const pal = dutyColors[p.kind];
            const day = toDateKey(p.start);
            const dup = isDuplicate(data.duties, p);
            return (
              <Animated.View
                key={`${p.start.getTime()}-${i}`}
                entering={FadeInDown.delay(60 * i)}
                exiting={FadeOut}
                layout={LinearTransition}
              >
                <Card style={{ gap: spacing.md, borderColor: pal.main }}>
                  <View style={styles.row}>
                    <View style={[styles.icon, { backgroundColor: pal.main }]}>
                      <MaterialCommunityIcons name={pal.icon} size={20} color="#fff" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[font.body, { color: c.text, fontWeight: '700' }]} numberOfLines={2}>
                        {pal.label}
                      </Text>
                      <Text style={[font.small, { color: c.textMuted }]}>
                        {formatDayLabel(day, todayKey)}, {formatShortDate(day)} · {formatClock(p.start)} –{' '}
                        {formatClock(p.end)} ·{' '}
                        {formatDurationHuman(Math.round((p.end.getTime() - p.start.getTime()) / 60000))}
                      </Text>
                      {dup && <Text style={[font.small, { color: c.gold }]}>Zaten kayıtlı</Text>}
                    </View>
                  </View>
                  <View style={styles.chips}>
                    {DUTY_KINDS.map((k) => {
                      const on = k === p.kind;
                      return (
                        <PressableScale
                          key={k}
                          scaleTo={0.95}
                          onPress={() => setKind(i, k)}
                          accessibilityRole="radio"
                          accessibilityState={{ selected: on }}
                          accessibilityLabel={dutyColors[k].label}
                          style={[
                            styles.chip,
                            { borderColor: on ? dutyColors[k].main : c.border },
                            on && { backgroundColor: dutyColors[k].main },
                          ]}
                        >
                          <Text
                            style={[font.small, { color: on ? '#fff' : c.textMuted, fontWeight: '700' }]}
                            numberOfLines={1}
                          >
                            {dutyColors[k].short}
                          </Text>
                        </PressableScale>
                      );
                    })}
                  </View>
                </Card>
              </Animated.View>
            );
          })}
          <Text style={[font.small, { color: c.textFaint, textAlign: 'center' }]}>
            Tür yanlışsa üstteki etiketlerden düzeltebilirsiniz.
          </Text>
          <Button title="Sayaçlara ekle" icon="add-circle-outline" onPress={save} />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  input: {
    minHeight: 150,
    maxHeight: 280,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    fontSize: fs(14),
    lineHeight: 20,
  },
  actions: { flexDirection: 'row', gap: spacing.sm },
  note: { flexDirection: 'row', gap: 6, alignItems: 'flex-start' },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  icon: { width: 36, height: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, borderWidth: 1 },
});
