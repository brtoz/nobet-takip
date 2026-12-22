import type { AppData } from '@/types';
import { dutyColors, shiftColors } from '@/theme/colors';
import { formatClock, toDateKey } from './date';
import { fromLocalIso } from './duties';
import { occurrencesInRange } from './schedule';

/** Yerel "canlı görev" modülüne gönderilen tek öğe (Android durum çubuğu çipi). */
export interface LiveItem {
  id: string;
  title: string;
  /** Durum çubuğu çipinde görünen kısa metin */
  label: string;
  startMs: number;
  endMs: number;
  color: string;
  seconds: boolean;
}

/** Yerel taraf tek alarmla listeyi ilerletir; uygulama uzun süre açılmasa da canlı bildirim sürer. */
const DAYS_AHEAD = 120;
const MAX_ITEMS = 200;

/**
 * Saf fonksiyon: devam eden ve yaklaşan vardiya/görevlerden canlı bildirim listesi üretir.
 * İstirahat günleri dahil edilmez. Görevler vardiyalarla çakışırsa ikisi de listelenir;
 * yerel taraf o an başlamış en son öğeyi gösterir.
 */
export function buildLiveItems(data: AppData, now: Date): LiveItem[] {
  if (!data.settings.notifications.liveNotification) return [];
  const seconds = data.settings.notifications.liveSeconds;
  const nowMs = now.getTime();
  const items: LiveItem[] = [];
  const from = toDateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
  for (const o of occurrencesInRange(data, from, DAYS_AHEAD + 1)) {
    if (o.type === 'ISTIRAHAT' || o.end.getTime() <= nowMs) continue;
    const c = shiftColors[o.type];
    items.push({
      id: `v-${o.date}`,
      title: `${c.label} · ${formatClock(o.start)} – ${formatClock(o.end)}`,
      label: c.label,
      startMs: o.start.getTime(),
      endMs: o.end.getTime(),
      color: c.main,
      seconds,
    });
  }
  for (const d of data.duties) {
    const start = fromLocalIso(d.start);
    const end = fromLocalIso(d.end);
    if (end.getTime() <= nowMs || start.getTime() > nowMs + DAYS_AHEAD * 86400000) continue;
    const c = dutyColors[d.kind];
    items.push({
      id: `g-${d.id}`,
      title: `${c.label} · ${formatClock(start)} – ${formatClock(end)}`,
      label: c.short,
      startMs: start.getTime(),
      endMs: end.getTime(),
      color: c.main,
      seconds,
    });
  }
  return items.sort((a, b) => a.startMs - b.startMs).slice(0, MAX_ITEMS);
}
