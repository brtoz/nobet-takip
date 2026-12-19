import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import type { ShiftOccurrence } from '@/types';
import { formatClock, formatCountdown, formatDayLabel, toDateKey } from '@/lib/date';
import { describeWeatherCode, weatherTip } from '@/lib/weather';
import { useAppStore } from '@/store/AppStore';
import { useLiveStatus } from '@/hooks/useSchedule';
import { useWeatherState } from '@/hooks/useWeather';
import { useNow } from '@/hooks/useNow';
import { useTheme } from '@/hooks/useTheme';
import { font, radius, shadow, shiftColors, spacing, fs } from '@/theme';
import { ProgressBar } from './ProgressBar';
import { PressableScale } from './PressableScale';
import { ShiftIcon } from './ShiftIcon';

function rangeText(o: ShiftOccurrence, todayKey: string): string {
  const endDay = toDateKey(o.end);
  const suffix = endDay !== o.date ? ` (${formatDayLabel(endDay, todayKey).toLocaleLowerCase('tr-TR')})` : '';
  return `${formatClock(o.start)} – ${formatClock(o.end)}${suffix}`;
}

/** Saniyelik güncellenen aktif durum kartı. Kendi zamanlayıcısını tuttuğu için üst ekran her saniye yeniden çizilmez. */
export function StatusCard({ onPressNext }: { onPressNext?: (o: ShiftOccurrence) => void }) {
  const c = useTheme();
  const now = useNow(1000);
  const { todayKey, current, next } = useLiveStatus(now);
  const { data } = useAppStore();
  const { weather, locationOff } = useWeatherState(data.settings.weatherEnabled);
  const roadTip = weather ? weatherTip(weather.temperature, weather.code) : null;
  const wInfo = weather ? describeWeatherCode(weather.code, weather.isDay) : null;
  const palette = current ? shiftColors[current.type] : null;
  const gradient: [string, string] = palette ? palette.gradient : c.idleGradient;

  const progress = current
    ? (now.getTime() - current.start.getTime()) / (current.end.getTime() - current.start.getTime())
    : 0;

  return (
    <Animated.View entering={FadeInDown.duration(500)} style={[styles.wrap, shadow.card]}>
      <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.card}>
        <View style={styles.decor1} />
        <View style={styles.decor2} />
        {!weather && locationOff && (
          <View style={styles.inline} accessibilityLabel="Konum kapalı, hava durumu gösterilemiyor">
            <Ionicons name="location-outline" size={14} color="rgba(255,255,255,0.85)" />
            <Text style={[font.small, styles.dim]}>Konum kapalı; açınca hava durumu görünür</Text>
          </View>
        )}
        {weather && wInfo && (
          <View style={styles.weatherRow} accessibilityLabel={`Hava ${wInfo.label}, ${weather.temperature} derece`}>
            <View style={styles.inline}>
              {!!weather.place && <Ionicons name="location" size={14} color="#fff" />}
              <Text
                style={[font.small, styles.white, { fontWeight: '700' }]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
              >
                {weather.place ? `${weather.place} · ` : ''}
                <Text style={styles.dim}>{wInfo.label}</Text>
              </Text>
            </View>
            <View style={styles.inline}>
              <Ionicons name={wInfo.icon} size={22} color="#FFE27A" />
              <Text style={styles.temp}>{weather.temperature}°</Text>
            </View>
          </View>
        )}
        <View style={styles.topRow}>
          <View style={{ flex: 1 }}>
            <Text style={[font.caption, styles.dim]}>ŞU ANKİ DURUM</Text>
            <Text style={[font.hero, styles.white]} accessibilityRole="header">
              {palette ? palette.label : 'GÖREV YOK'}
            </Text>
            <Text style={[font.small, styles.dim]}>
              {current ? rangeText(current, todayKey) : 'Bugün için tanımlı aktif görev bulunmuyor'}
            </Text>
          </View>
          {current ? (
            <ShiftIcon type={current.type} size={58} variant="glass" />
          ) : (
            <View style={styles.idleIcon}>
              <Ionicons name="cafe-outline" size={28} color="#fff" />
            </View>
          )}
        </View>

        {current && (
          <View style={{ gap: 8 }}>
            <ProgressBar value={progress} color="#fff" track="rgba(255,255,255,0.22)" />
            <View style={styles.between}>
              <Text style={[font.small, styles.dim]}>%{Math.floor(progress * 100)} tamamlandı</Text>
              <Text style={[font.small, styles.white, font.mono]}>
                Bitime {formatCountdown(current.end.getTime() - now.getTime())}
              </Text>
            </View>
          </View>
        )}

        {roadTip && (
          <View style={styles.tip}>
            <Ionicons name="car-outline" size={14} color="rgba(255,255,255,0.85)" />
            <Text style={[font.small, styles.dim, { flex: 1 }]}>{roadTip}</Text>
          </View>
        )}

        <View style={styles.divider} />

        {next ? (
          <PressableScale
            scaleTo={0.98}
            onPress={() => onPressNext?.(next)}
            style={styles.nextRow}
            accessibilityRole="button"
            accessibilityLabel="Sıradaki görev detayları"
          >
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[font.caption, styles.dim]}>SIRADAKİ GÖREV</Text>
              <View style={styles.inline}>
                <View style={[styles.nextDot, { backgroundColor: shiftColors[next.type].light }]} />
                <Text style={[font.heading, styles.white]}>{shiftColors[next.type].label}</Text>
              </View>
              <Text style={[font.small, styles.dim]}>
                {formatDayLabel(next.date, todayKey)} · {rangeText(next, todayKey)}
              </Text>
            </View>
            <View style={styles.countBox}>
              <Text style={[font.caption, styles.dim, { fontSize: fs(9) }]}>KALAN SÜRE</Text>
              <Text style={[styles.countdown, font.mono]} accessibilityLiveRegion="polite">
                {formatCountdown(next.start.getTime() - now.getTime())}
              </Text>
            </View>
          </PressableScale>
        ) : (
          <Text style={[font.small, styles.dim]}>
            Planlanmış sonraki görev yok. Takvimden görev ekleyin veya tekrarlayan düzen oluşturun.
          </Text>
        )}
      </LinearGradient>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { borderRadius: radius.xl },
  card: { borderRadius: radius.xl, padding: spacing.xl, gap: spacing.lg, overflow: 'hidden' },
  decor1: {
    position: 'absolute',
    right: -60,
    top: -60,
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  decor2: {
    position: 'absolute',
    left: -40,
    bottom: -70,
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: 'rgba(0,0,0,0.12)',
  },
  weatherRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: -6 },
  temp: { color: '#fff', fontSize: fs(24), fontWeight: '800', fontVariant: ['tabular-nums'] },
  tip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(0,0,0,0.18)',
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  topRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  white: { color: '#fff' },
  dim: { color: 'rgba(255,255,255,0.75)' },
  between: { flexDirection: 'row', justifyContent: 'space-between' },
  divider: { height: 1, backgroundColor: 'rgba(255,255,255,0.18)' },
  nextRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  nextDot: { width: 8, height: 8, borderRadius: 4 },
  countBox: {
    backgroundColor: 'rgba(0,0,0,0.22)',
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
    alignItems: 'flex-end',
  },
  countdown: { color: '#fff', fontSize: fs(20), fontWeight: '800' },
  idleIcon: {
    width: 58,
    height: 58,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
