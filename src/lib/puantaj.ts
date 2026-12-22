import type { AppData, DateKey, DutyKind } from '@/types';
import { addDays, fromDateKey, toDateKey } from './date';
import { fromLocalIso } from './duties';

/** Bir dönemde tazminata sayılan en fazla puantaj. */
export const PUANTAJ_MAX = 20;
/** Dönem her ayın bu gününde başlar, sonraki ayın bir önceki gününde biter (15 → 14). */
export const PUANTAJ_START_DAY = 15;
/** Puantaja yazılan görev türleri. */
export const PUANTAJ_KINDS: readonly DutyKind[] = ['DEVRIYE', 'YKN'] as const;

export interface PuantajPeriod {
  /** Dönemin ilk günü; elle düzeltmeler de bu anahtarla saklanır */
  start: DateKey;
  /** Dönemin son günü (dahil) */
  end: DateKey;
}

export interface Puantaj {
  period: PuantajPeriod;
  /** Gösterilen sayı: otomatik + elle düzeltme, 0–20 arası */
  count: number;
  /** Biten görevlerden otomatik sayılan gün */
  auto: number;
  /** Türe göre gün sayısı (aynı gün iki tür varsa ikisinde de görünür, toplamda bir sayılır) */
  byKind: Partial<Record<DutyKind, number>>;
  /** Dönemin sonuna kadar planlı görevlerle ulaşılacak sayı */
  projected: number;
}

type Source = Pick<AppData, 'duties' | 'puantajAdjust'>;

/** Verilen günün içinde bulunduğu puantaj dönemi. */
export function puantajPeriod(date: DateKey): PuantajPeriod {
  const d = fromDateKey(date);
  const month = d.getDate() >= PUANTAJ_START_DAY ? d.getMonth() : d.getMonth() - 1;
  return {
    start: toDateKey(new Date(d.getFullYear(), month, PUANTAJ_START_DAY)),
    end: toDateKey(new Date(d.getFullYear(), month + 1, PUANTAJ_START_DAY - 1)),
  };
}

export function previousPeriod(p: PuantajPeriod): PuantajPeriod {
  return puantajPeriod(addDays(p.start, -1));
}

const clamp = (n: number) => Math.max(0, Math.min(PUANTAJ_MAX, n));

/**
 * Dönemin puantajı. Biten devriye ve YKN görevleri başladıkları güne yazılır; aynı gün
 * birden fazla görev olsa da o gün bir sayılır.
 */
export function puantajFor(data: Source, period: PuantajPeriod, now: Date): Puantaj {
  const done = new Set<DateKey>();
  const all = new Set<DateKey>();
  const kinds = new Map<DutyKind, Set<DateKey>>();
  for (const d of data.duties) {
    if (!PUANTAJ_KINDS.includes(d.kind)) continue;
    const day = d.start.slice(0, 10);
    if (day < period.start || day > period.end) continue;
    all.add(day);
    if (fromLocalIso(d.end).getTime() > now.getTime()) continue;
    done.add(day);
    const set = kinds.get(d.kind) ?? new Set<DateKey>();
    kinds.set(d.kind, set.add(day));
  }
  const adjust = data.puantajAdjust[period.start] ?? 0;
  return {
    period,
    count: clamp(done.size + adjust),
    auto: done.size,
    byKind: Object.fromEntries([...kinds].map(([k, s]) => [k, s.size])),
    projected: clamp(all.size + adjust),
  };
}

/** Sayıyı bir artırmak/azaltmak için saklanacak düzeltme; sınırdaysa null. */
export function nextAdjust(p: Puantaj, delta: 1 | -1): number | null {
  const target = clamp(p.count + delta);
  return target === p.count ? null : target - p.auto;
}
