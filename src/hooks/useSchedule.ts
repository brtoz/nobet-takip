import { useMemo } from 'react';
import type { ShiftOccurrence } from '@/types';
import { addDays, toDateKey } from '@/lib/date';
import { currentOccurrence, nextOccurrence, occurrencesInRange } from '@/lib/schedule';
import { useAppStore } from '@/store/AppStore';

/** Hesaplama penceresi: dünden itibaren ~1 yıl. Gün değiştiğinde yeniden hesaplanır. */
const WINDOW_DAYS = 370;

export function useOccurrenceWindow(todayKey: string): ShiftOccurrence[] {
  const { data } = useAppStore();
  return useMemo(
    () => occurrencesInRange(data, addDays(todayKey, -1), WINDOW_DAYS),
    [data.overrides, data.pattern, data.settings.shiftTimes, data.settings.weekend, todayKey], // eslint-disable-line react-hooks/exhaustive-deps
  );
}

export function useLiveStatus(now: Date) {
  const todayKey = toDateKey(now);
  const list = useOccurrenceWindow(todayKey);
  const current = currentOccurrence(list, now);
  const next = nextOccurrence(list, now);
  return { todayKey, list, current, next };
}
