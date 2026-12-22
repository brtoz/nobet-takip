import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import { BackHandler, Image, Platform, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeInRight } from 'react-native-reanimated';
import type { DateKey, ShiftType } from '@/types';
import { SHIFT_TYPES } from '@/types';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { DateField } from '@/components/DateField';
import { IconButton } from '@/components/IconButton';
import { PressableScale } from '@/components/PressableScale';
import { Screen } from '@/components/Screen';
import { SettingGroup, SwitchRow } from '@/components/SettingRow';
import { ShiftIcon } from '@/components/ShiftIcon';
import { TextField } from '@/components/TextField';
import { WEEKDAYS_SHORT_TR, addDays, formatShortDate, fromDateKey, toDateKey, weekdayIndex } from '@/lib/date';
import { showAlert } from '@/lib/dialog';
import { notificationsSupported, requestPermission, sendTestNotification } from '@/lib/notifications';
import {
  CUSTOM_SYSTEM_ID,
  SHIFT_SYSTEMS,
  anchorStartDate,
  cycleDayLabels,
  describeSequence,
  detectSystems,
  patternName,
  type ShiftSystem,
} from '@/lib/systems';
import { useAppStore } from '@/store/AppStore';
import { useTheme, useShiftColors } from '@/hooks/useTheme';
import { clearWeatherCache } from '@/lib/weatherCache';
import { refreshWeatherNow, requestWeatherPermission } from '@/hooks/useWeather';
import { font, radius, spacing, fs } from '@/theme';

type Step = 'sistem' | 'bul' | 'gun' | 'tarih' | 'son';
const PROGRESS: Record<Step, number> = { sistem: 1, bul: 1, gun: 2, tarih: 3, son: 4 };

export default function SetupScreen() {
  const { adim } = useLocalSearchParams<{ adim?: string }>();
  const { data, setPattern, updateSettings } = useAppStore();
  const c = useTheme();
  const sc = useShiftColors();
  const firstRun = !data.settings.onboardingDone;
  const todayKey = toDateKey(new Date());

  const [history, setHistory] = useState<Step[]>([adim === 'bul' ? 'bul' : 'sistem']);
  const step = history[history.length - 1];
  const go = (s: Step) => {
    setHistory((h) => [...h, s]);
  };
  const back = () => {
    if (history.length > 1) setHistory((h) => h.slice(0, -1));
    else if (!firstRun) router.back();
  };

  // Telefonun geri tuşu da bir önceki adıma döner; ilk adımda varsayılan davranış
  const steps = history.length;
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        if (steps < 2) return false;
        setHistory((h) => h.slice(0, -1));
        return true;
      });
      return () => sub.remove();
    }, [steps]),
  );

  const [system, setSystem] = useState<ShiftSystem | null>(null);
  const [dayIndex, setDayIndex] = useState(0);
  const [date, setDate] = useState<DateKey>(todayKey);
  const [customPending, setCustomPending] = useState(false);
  const [name, setName] = useState(data.settings.userName);
  const [weather, setWeather] = useState(data.settings.weatherEnabled);
  const [offline, setOffline] = useState(data.settings.offlineMode);

  // Özel döngü ekranından kaydedilip dönüldüyse son adıma geç
  useFocusEffect(
    useCallback(() => {
      if (customPending && data.pattern?.systemId === CUSTOM_SYSTEM_ID) {
        setCustomPending(false);
        setSystem(null);
        setHistory((h) => [...h, 'son']);
      }
    }, [customPending, data.pattern]),
  );

  const pickSystem = (s: ShiftSystem) => {
    setSystem(s);
    setDayIndex(0);
    go('gun');
  };
  const openCustom = () => {
    setCustomPending(true);
    router.push({ pathname: '/duzen', params: { kurulum: '1' } });
  };

  const toggleWeather = async (v: boolean) => {
    if (!v) return setWeather(false);
    if (Platform.OS === 'web') return showAlert('Desteklenmiyor', 'Hava durumu yalnızca telefonda çalışır.');
    const ok = await requestWeatherPermission().catch(() => false);
    if (!ok) {
      showAlert('Konum izni verilmedi', 'Hava durumunu göstermek için telefon ayarlarından konum izni verebilirsiniz.');
      return;
    }
    setWeather(true);
  };

  const finish = () => {
    if (system) {
      setPattern({
        enabled: true,
        startDate: anchorStartDate(date, dayIndex, system.seq.length),
        sequence: [...system.seq],
        systemId: system.id,
      });
    }
    const weatherOn = weather && !offline;
    updateSettings({ onboardingDone: true, userName: name.trim(), weatherEnabled: weatherOn, offlineMode: offline });
    if (weatherOn) refreshWeatherNow();
    else clearWeatherCache().catch(() => undefined);
    router.dismissTo('/');
  };

  const skip = () => {
    updateSettings({ onboardingDone: true });
    router.dismissTo('/');
  };

  const dayLabels = system ? cycleDayLabels(system.seq) : [];

  return (
    <Screen>
      <View style={styles.progress}>
        {[1, 2, 3, 4].map((i) => (
          <View
            key={i}
            style={[styles.bar, { backgroundColor: i <= PROGRESS[step] ? sc.ISTIRAHAT.main : c.surfaceHigh }]}
          />
        ))}
      </View>
      {(history.length > 1 || !firstRun) && (
        <View style={styles.backRow}>
          <IconButton icon="chevron-back" label="Geri dön" size={36} onPress={back} />
          <Text style={[font.body, { color: c.textMuted }]}>Geri dön</Text>
        </View>
      )}

      <Animated.View key={step} entering={FadeInRight.duration(260)} style={{ gap: spacing.lg }}>
        {step === 'sistem' && (
          <>
            <Hero
              logo
              icon="time"
              title="Vardiya Sistemi"
              subtitle="Sisteminiz nasıl dönüyor? Seçince sonraki adıma geçilir."
            />
            <PressableScale
              onPress={() => go('bul')}
              style={[styles.detect, { backgroundColor: 'rgba(34,197,94,0.14)', borderColor: sc.ISTIRAHAT.border }]}
            >
              <View style={[styles.optIcon, { backgroundColor: 'rgba(34,197,94,0.2)' }]}>
                <Ionicons name="search" size={22} color={sc.ISTIRAHAT.light} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[font.heading, { color: c.text }]}>Sistemimi bilmiyorum</Text>
                <Text style={[font.small, { color: c.textMuted }]}>
                  Son günlerinizi işaretleyin, sistemi biz bulalım
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={c.textMuted} />
            </PressableScale>
            {SHIFT_SYSTEMS.map((s, i) => (
              <Animated.View key={s.id} entering={FadeInDown.delay(30 * i)}>
                <SystemOption system={s} selected={data.pattern?.systemId === s.id} onPress={() => pickSystem(s)} />
              </Animated.View>
            ))}
            <PressableScale
              onPress={openCustom}
              style={[styles.option, { backgroundColor: c.surface, borderColor: c.border }]}
            >
              <View style={[styles.optIcon, { backgroundColor: 'rgba(140,140,255,0.15)' }]}>
                <Ionicons name="construct" size={20} color={c.accent} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[font.heading, { color: c.text }]}>Özel / Manuel Döngü</Text>
                <Text style={[font.small, { color: c.textMuted }]}>Döngünüzü gün gün kendiniz kurun</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={c.textMuted} />
            </PressableScale>
            {firstRun && <Button title="Şimdilik atla, takvimi elle dolduracağım" variant="ghost" onPress={skip} />}
          </>
        )}

        {step === 'bul' && (
          <Detector
            todayKey={todayKey}
            onFound={(s, todayIndex) => {
              setSystem(s);
              setDayIndex(todayIndex);
              setDate(todayKey);
              go('son');
            }}
            onCustom={openCustom}
          />
        )}

        {step === 'gun' && system && (
          <>
            <Hero
              icon="today"
              title="Bugün hangi gününüz?"
              subtitle={`${system.name} · ${system.seq.length} günlük döngü`}
            />
            {system.seq.map((t, i) => {
              const tm = data.settings.shiftTimes[t];
              const times =
                t === 'ISTIRAHAT' ? 'Görev yok' : `${tm.start} – ${tm.end}${tm.end <= tm.start ? ' (ertesi gün)' : ''}`;
              return (
                <PressableScale
                  key={i}
                  onPress={() => {
                    setDayIndex(i);
                    setDate(todayKey);
                    go('tarih');
                  }}
                  style={[styles.option, { backgroundColor: c.surface, borderColor: sc[t].border }]}
                >
                  <ShiftIcon type={t} size={40} />
                  <View style={{ flex: 1 }}>
                    <Text style={[font.heading, { color: c.text }]}>{dayLabels[i]}</Text>
                    <Text style={[font.small, { color: c.textMuted }]}>
                      {i + 1}. gün · {times}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color={c.textMuted} />
                </PressableScale>
              );
            })}
            <Text style={[font.small, { color: c.textFaint }]}>
              Nöbetten sabah çıktığınız gün istirahat günüdür. Bugün izinli veya raporluysanız, normalde hangi gününüz
              olacağını seçin.
            </Text>
          </>
        )}

        {step === 'tarih' && system && (
          <>
            <Hero icon="calendar" title="Başlangıç Tarihi" subtitle="Takvimi oturtmak için önemli adım." />
            <Card style={{ gap: spacing.md, alignItems: 'stretch' }}>
              <Text style={[font.heading, { color: c.text, textAlign: 'center' }]}>
                «{dayLabels[dayIndex]}» hangi tarih?
              </Text>
              <Text style={[font.small, { color: c.textMuted, textAlign: 'center' }]}>
                Genelde bugündür. Takvim bu güne göre dizilir: {describeSequence(system.seq)}.
              </Text>
              <DateField label="Tarih" value={date} onChange={setDate} accent={sc[system.seq[dayIndex]].main} />
            </Card>
            <Button title="Devam et" icon="arrow-forward" onPress={() => go('son')} />
          </>
        )}

        {step === 'son' && (
          <>
            <Hero icon="checkmark-done" title="Son Ayarlar" subtitle="Bildirimleriniz kaçmasın." />
            <Card style={{ gap: spacing.sm }}>
              <Text style={[font.caption, { color: sc.ISTIRAHAT.light }]}>KURULUM ÖZETİ</Text>
              <SummaryRow
                icon="swap-horizontal"
                label="Sistem"
                value={system ? system.name : patternName(data.pattern)}
              />
              {system && (
                <SummaryRow
                  icon="calendar-outline"
                  label="Seçilen gün"
                  value={`${formatShortDate(date)} · ${dayLabels[dayIndex]}`}
                />
              )}
            </Card>
            <TextField
              label="Adınız"
              value={name}
              onChangeText={setName}
              placeholder="Ör. Mehmet"
              maxLength={30}
              autoCapitalize="words"
            />
            <SettingGroup>
              <SwitchRow
                icon="partly-sunny-outline"
                iconColor="#F59E0B"
                title="Hava durumu"
                subtitle={
                  offline
                    ? 'İnternet erişimi kapalıyken kullanılamaz'
                    : 'Konumunuza göre durum kartında gösterilir; konum yalnızca telefonunuzda kalır'
                }
                value={weather && !offline}
                onValueChange={(v) => void toggleWeather(v)}
                disabled={offline}
              />
              <SwitchRow
                icon="cloud-offline-outline"
                iconColor="#64748B"
                title="İnternet erişimini kapat"
                subtitle="Uygulama internete hiç bağlanmaz ve konumu açmanızı istemez"
                value={offline}
                onValueChange={(v) => {
                  setOffline(v);
                  if (v) setWeather(false);
                }}
                last={!notificationsSupported}
              />
              {notificationsSupported && (
                <View style={{ padding: spacing.md, gap: spacing.sm }}>
                  <Button
                    title="Bildirim iznini ver"
                    icon="notifications-outline"
                    variant="secondary"
                    onPress={() =>
                      void requestPermission().then((ok) =>
                        showAlert(
                          ok ? 'İzin verildi' : 'İzin verilmedi',
                          ok
                            ? 'Hatırlatmalar zamanında gelecek.'
                            : 'Telefon ayarlarından bildirim izni verebilirsiniz.',
                          ok ? 'success' : 'warning',
                        ),
                      )
                    }
                  />
                  <Button
                    title="Bildirimi test et"
                    icon="paper-plane-outline"
                    variant="secondary"
                    onPress={() =>
                      void sendTestNotification(data).catch((e) =>
                        showAlert('Bildirim gönderilemedi', e instanceof Error ? e.message : String(e)),
                      )
                    }
                  />
                </View>
              )}
            </SettingGroup>
            <Button title={firstRun ? 'Kurulumu bitir' : 'Kaydet'} icon="checkmark-circle" onPress={finish} />
          </>
        )}
      </Animated.View>
    </Screen>
  );
}

function Hero({
  icon,
  title,
  subtitle,
  logo,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
  logo?: boolean;
}) {
  const c = useTheme();
  const sc = useShiftColors();
  return (
    <View style={styles.hero}>
      {logo ? (
        <Image source={require('../../assets/icon.png')} style={styles.heroLogo} accessibilityIgnoresInvertColors />
      ) : (
        <View style={[styles.heroIcon, { backgroundColor: 'rgba(34,197,94,0.14)' }]}>
          <Ionicons name={icon} size={34} color={sc.ISTIRAHAT.main} />
        </View>
      )}
      <Text style={[font.title, { color: c.text, textAlign: 'center' }]}>{title}</Text>
      <Text style={[font.small, { color: c.textMuted, textAlign: 'center' }]}>{subtitle}</Text>
    </View>
  );
}

function SummaryRow({ icon, label, value }: { icon: keyof typeof Ionicons.glyphMap; label: string; value: string }) {
  const c = useTheme();
  const sc = useShiftColors();
  return (
    <View style={styles.summaryRow}>
      <Ionicons name={icon} size={18} color={sc.ISTIRAHAT.light} />
      <Text style={[font.small, { color: c.textMuted }]}>{label}</Text>
      <Text style={[font.body, { color: c.text, fontWeight: '700', flex: 1 }]}>{value}</Text>
    </View>
  );
}

function SystemOption({ system, selected, onPress }: { system: ShiftSystem; selected: boolean; onPress: () => void }) {
  const c = useTheme();
  const sc = useShiftColors();
  const first = system.seq[0];
  return (
    <PressableScale
      onPress={onPress}
      style={[styles.option, { backgroundColor: c.surface, borderColor: selected ? sc.ISTIRAHAT.main : c.border }]}
    >
      <ShiftIcon type={first} size={40} />
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={[font.heading, { color: c.text }]}>{system.name}</Text>
        <Text style={[font.small, { color: c.textMuted }]}>{system.desc}</Text>
        <View style={styles.dots}>
          {system.seq.map((t, i) => (
            <View key={i} style={[styles.dot, { backgroundColor: sc[t].main }]} />
          ))}
        </View>
      </View>
      {selected ? (
        <Ionicons name="checkmark-circle" size={22} color={sc.ISTIRAHAT.main} />
      ) : (
        <Ionicons name="chevron-forward" size={20} color={c.textMuted} />
      )}
    </PressableScale>
  );
}

const MIN_MARKS = 3;

/** Kullanıcının son günlerini işaretleyip uygun hazır sistemi bulduğu bölüm. */
function Detector({
  todayKey,
  onFound,
  onCustom,
}: {
  todayKey: DateKey;
  onFound: (s: ShiftSystem, todayIndex: number) => void;
  onCustom: () => void;
}) {
  const c = useTheme();
  const sc = useShiftColors();
  const [brush, setBrush] = useState<ShiftType>('NOBET');
  const [marks, setMarks] = useState<Record<DateKey, ShiftType>>({});
  const [weeks, setWeeks] = useState(4);
  const [show, setShow] = useState(false);
  const noMesai = useAppStore().data.settings.weekend.noMesai;

  // Pazartesiden başlayan, bu haftanın pazarında biten ızgara
  const days = useMemo(() => {
    const end = addDays(todayKey, 6 - weekdayIndex(fromDateKey(todayKey)));
    return Array.from({ length: weeks * 7 }, (_, i) => addDays(end, i - weeks * 7 + 1));
  }, [todayKey, weeks]);
  const count = Object.keys(marks).length;
  const matches = useMemo(
    () => (show ? detectSystems(marks, todayKey, noMesai) : []),
    [show, marks, todayKey, noMesai],
  );

  const toggle = (d: DateKey) => {
    if (d > todayKey) return;
    setShow(false);
    setMarks((m) => {
      const next = { ...m };
      if (next[d] === brush) delete next[d];
      else next[d] = brush;
      return next;
    });
  };

  return (
    <>
      <Card style={{ gap: 4 }}>
        <Text style={[font.heading, { color: c.text }]}>Son günlerinizde ne çalıştınız?</Text>
        <Text style={[font.small, { color: c.textMuted }]}>
          Alttan türü seçin, günlere dokunun. İşaretlenen gün arttıkça sonuç kesinleşir.
        </Text>
      </Card>
      <Card style={{ padding: spacing.md, gap: spacing.sm }}>
        <PressableScale onPress={() => setWeeks((w) => Math.min(12, w + 2))} style={styles.older}>
          <Ionicons name="chevron-up" size={16} color={sc.ISTIRAHAT.light} />
          <Text style={[font.small, { color: sc.ISTIRAHAT.light, fontWeight: '700' }]}>Daha eski günler</Text>
        </PressableScale>
        <View style={styles.grid}>
          {WEEKDAYS_SHORT_TR.map((w) => (
            <Text key={w} style={[font.caption, styles.wd, { color: c.textFaint }]}>
              {w}
            </Text>
          ))}
          {days.map((d) => {
            const t = marks[d];
            const future = d > todayKey;
            const isToday = d === todayKey;
            const n = Number(d.slice(8));
            return (
              <View key={d} style={styles.cellWrap}>
                <PressableScale
                  onPress={() => toggle(d)}
                  disabled={future}
                  accessibilityRole="button"
                  accessibilityLabel={`${formatShortDate(d)}${t ? `, ${sc[t].label}` : ''}`}
                  style={[
                    styles.cell,
                    {
                      backgroundColor: t ? sc[t].main : c.surfaceHigh,
                      borderColor: isToday ? sc.ISTIRAHAT.main : 'transparent',
                      opacity: future ? 0.35 : 1,
                    },
                  ]}
                >
                  <Text style={[font.body, { color: t ? '#fff' : c.text, fontWeight: '700', fontSize: fs(14) }]}>
                    {n === 1 ? `${n} ${formatShortDate(d).split(' ')[1].slice(0, 3)}` : n}
                  </Text>
                  {(t || isToday) && (
                    <Text style={[font.caption, { color: t ? '#fff' : sc.ISTIRAHAT.light, fontSize: fs(8) }]}>
                      {t ? sc[t].short : 'bugün'}
                    </Text>
                  )}
                </PressableScale>
              </View>
            );
          })}
        </View>
      </Card>
      <View style={styles.brushRow}>
        {SHIFT_TYPES.map((t) => (
          <PressableScale
            key={t}
            onPress={() => setBrush(t)}
            style={[
              styles.brush,
              {
                backgroundColor: brush === t ? sc[t].main : c.surface,
                borderColor: sc[t].border,
              },
            ]}
          >
            <Ionicons name={sc[t].icon} size={16} color={brush === t ? '#fff' : sc[t].light} />
            <Text style={[font.small, { color: brush === t ? '#fff' : c.text, fontWeight: '700' }]}>
              {sc[t].label.charAt(0) + sc[t].label.slice(1).toLocaleLowerCase('tr-TR')}
            </Text>
          </PressableScale>
        ))}
      </View>
      <Text style={[font.small, { color: c.textMuted }]}>
        {count >= MIN_MARKS ? `${count} gün işaretlendi` : `En az ${MIN_MARKS} gün işaretleyin · ${count}/${MIN_MARKS}`}
      </Text>
      <Button title="Sonucu gör" icon="sparkles" disabled={count < MIN_MARKS} onPress={() => setShow(true)} />

      {show && (
        <Animated.View entering={FadeIn} style={{ gap: spacing.md }}>
          {matches.length === 0 ? (
            <Card style={{ gap: spacing.sm }}>
              <Text style={[font.heading, { color: c.text }]}>Uyan hazır sistem bulunamadı</Text>
              <Text style={[font.small, { color: c.textMuted }]}>
                İşaretlemeleri kontrol edin ya da döngünüzü kendiniz kurun.
              </Text>
            </Card>
          ) : (
            <>
              <Text style={[font.heading, { color: c.text }]}>
                {matches.length === 1 ? 'Sisteminizi bulduk!' : `${matches.length} olası sistem bulundu`}
              </Text>
              {matches.slice(0, 5).map((m) => (
                <MatchCard
                  key={`${m.system.id}-${m.todayIndex}`}
                  system={m.system}
                  todayIndex={m.todayIndex}
                  todayKey={todayKey}
                  onPick={() => onFound(m.system, m.todayIndex)}
                />
              ))}
            </>
          )}
          <Button title="Döngümü kendim kurayım" icon="options-outline" variant="secondary" onPress={onCustom} />
        </Animated.View>
      )}
    </>
  );
}

function MatchCard({
  system,
  todayIndex,
  todayKey,
  onPick,
}: {
  system: ShiftSystem;
  todayIndex: number;
  todayKey: DateKey;
  onPick: () => void;
}) {
  const c = useTheme();
  const sc = useShiftColors();
  const n = system.seq.length;
  const today = system.seq[todayIndex];
  return (
    <Card style={{ gap: spacing.md, borderColor: sc.ISTIRAHAT.border, borderWidth: 1 }}>
      <Text style={[font.heading, { color: c.text }]}>{system.name}</Text>
      <Text style={[font.small, { color: sc[today].light, fontWeight: '700' }]}>Bugün: {sc[today].label}</Text>
      <View style={styles.strip}>
        {Array.from({ length: 7 }, (_, i) => {
          const t = system.seq[(todayIndex + i) % n];
          const d = addDays(todayKey, i);
          return (
            <View key={d} style={[styles.stripCell, { backgroundColor: sc[t].soft, borderColor: sc[t].border }]}>
              <Text style={[font.caption, { color: c.textFaint, fontSize: fs(9) }]}>
                {i === 0 ? 'Bugün' : WEEKDAYS_SHORT_TR[weekdayIndex(fromDateKey(d))]}
              </Text>
              <Text style={[font.body, { color: c.text, fontWeight: '800' }]}>{Number(d.slice(8))}</Text>
              <Text style={[font.caption, { color: sc[t].light, fontSize: fs(10) }]}>{sc[t].short}</Text>
            </View>
          );
        })}
      </View>
      <Button title="Bu benim sistemim" icon="checkmark-circle" onPress={onPick} />
    </Card>
  );
}

const styles = StyleSheet.create({
  progress: { flexDirection: 'row', gap: 6 },
  bar: { flex: 1, height: 5, borderRadius: 3 },
  backRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: -spacing.sm },
  hero: { alignItems: 'center', gap: 6, marginVertical: spacing.sm },
  heroLogo: { width: 84, height: 84, borderRadius: 22 },
  heroIcon: {
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  detect: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  optIcon: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  dots: { flexDirection: 'row', gap: 3, flexWrap: 'wrap' },
  dot: { width: 12, height: 5, borderRadius: 3 },
  summaryRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  older: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 6 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  wd: { width: `${100 / 7}%`, textAlign: 'center', fontSize: fs(10), marginBottom: 4 },
  cellWrap: { width: `${100 / 7}%`, padding: 2.5 },
  cell: { aspectRatio: 0.95, borderRadius: radius.sm, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  brushRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  brush: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  strip: { flexDirection: 'row', gap: 4 },
  stripCell: { flex: 1, alignItems: 'center', paddingVertical: 6, borderRadius: radius.sm, borderWidth: 1, gap: 1 },
});
