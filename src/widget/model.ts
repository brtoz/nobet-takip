import type { AppData, DutyKind, ShiftType } from '@/types';
import { fromLocalIso } from '@/lib/duties';
import type { WeatherNow } from '@/lib/weather';
import {
  addDays,
  formatClock,
  formatDayLabel,
  fromDateKey,
  MONTHS_TR,
  toDateKey,
  WEEKDAYS_SHORT_TR,
  weekdayIndex,
} from '@/lib/date';
import { currentOccurrence, occurrenceFor, occurrencesInRange } from '@/lib/schedule';
import { patternName } from '@/lib/systems';

export interface WidgetDay {
  /** "Pzt" */
  weekday: string;
  day: number;
  type: ShiftType | null;
}

export interface WidgetModel {
  /** "13 Ara Paz" */
  dateLabel: string;
  systemName: string;
  /** Şu an devam eden görev; yoksa bugünün görevi */
  today: { type: ShiftType; range: string; ongoing: boolean } | null;
  tomorrow: ShiftType | null;
  /** Bugünden başlayarak 7 gün */
  week: WidgetDay[];
  /** Devam eden ya da 48 saat içindeki ilk yapıştırılmış görev */
  duty: { kind: DutyKind; text: string; ongoing: boolean } | null;
  /** "8° Gaziosmanpaşa" */
  weather: string | null;
}

const DUTY_SHORT: Record<DutyKind, string> = {
  NIZAMIYE: 'Nizamiye',
  DEVRIYE: 'Devriye',
  YKN: 'YKN',
  OKUL: 'Okul nöbeti',
  DIGER: 'Görev',
};

/** Ana ekran widget'ında gösterilecek veriyi hesaplar (saf fonksiyon, test edilebilir). */
export function buildWidgetModel(data: AppData, now: Date, weather: WeatherNow | null = null): WidgetModel {
  const todayKey = toDateKey(now);
  // Dünden taşan görev (ör. dün 08:00'de başlayan nöbet) bu sabah hâlâ sürüyor olabilir
  const around = occurrencesInRange(data, addDays(todayKey, -1), 2);
  const cur = currentOccurrence(around, now);
  const todays = cur ?? occurrenceFor(data, todayKey);
  const week = Array.from({ length: 7 }, (_, i) => {
    const key = addDays(todayKey, i);
    const d = fromDateKey(key);
    return {
      weekday: WEEKDAYS_SHORT_TR[weekdayIndex(d)],
      day: d.getDate(),
      type: occurrenceFor(data, key)?.type ?? null,
    };
  });
  const nowMs = now.getTime();
  const next = data.duties
    .map((d) => ({ d, start: fromLocalIso(d.start), end: fromLocalIso(d.end) }))
    .filter((x) => x.end.getTime() > nowMs && x.start.getTime() < nowMs + 48 * 3600 * 1000)
    .sort((a, b) => a.start.getTime() - b.start.getTime())[0];
  const duty = next
    ? {
        kind: next.d.kind,
        ongoing: next.start.getTime() <= nowMs,
        text:
          next.start.getTime() <= nowMs
            ? `${DUTY_SHORT[next.d.kind]} sürüyor · ${formatClock(next.end)}'e kadar`
            : `${DUTY_SHORT[next.d.kind]} · ${formatDayLabel(toDateKey(next.start), todayKey)} ${formatClock(next.start)}–${formatClock(next.end)}`,
      }
    : null;
  return {
    duty,
    weather:
      data.settings.weatherEnabled && weather
        ? `${weather.temperature}°${weather.place ? ` ${weather.place}` : ''}`
        : null,
    dateLabel: `${now.getDate()} ${MONTHS_TR[now.getMonth()].slice(0, 3)} ${WEEKDAYS_SHORT_TR[weekdayIndex(now)]}`,
    systemName: data.pattern ? patternName(data.pattern) : '',
    today: todays
      ? {
          type: todays.type,
          range:
            todays.type === 'ISTIRAHAT' ? 'Dinlenme günü' : `${formatClock(todays.start)} – ${formatClock(todays.end)}`,
          ongoing: cur !== null,
        }
      : null,
    tomorrow: occurrenceFor(data, addDays(todayKey, 1))?.type ?? null,
    week,
  };
}
