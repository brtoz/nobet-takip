import type { AppData, ShiftType } from '@/types';
import { addDays, formatClock, fromDateKey, MONTHS_TR, toDateKey, WEEKDAYS_SHORT_TR, weekdayIndex } from '@/lib/date';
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
}

/** Ana ekran widget'ında gösterilecek veriyi hesaplar (saf fonksiyon, test edilebilir). */
export function buildWidgetModel(data: AppData, now: Date): WidgetModel {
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
  return {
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
