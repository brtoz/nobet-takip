import type {
  AppData,
  DateKey,
  RotationPattern,
  ShiftOccurrence,
  ShiftTimes,
  ShiftType,
  TimeString,
  WeekendRules,
} from '@/types';
import { SHIFT_TYPES } from '@/types';
import { addDays, atTime, diffDays, fromDateKey, parseTime, toDateKey } from './date';

/** Herkesin kullandığı temel türler; Gündüz/Gece yalnızca 12'li vardiya sistemlerinde görünür. */
const BASE_TYPES: readonly ShiftType[] = ['NOBET', 'MESAI', 'ISTIRAHAT'];

/**
 * Seçim ekranlarında gösterilecek görev türleri: Nöbet, Mesai, İstirahat; Gündüz ve Gece yalnızca
 * vardiya düzeninde kullanılıyorsa (ör. 12/36, 2 Gündüz 2 Gece) ya da düzenlenen gün o türdense.
 */
export function shiftTypesFor(data: Pick<AppData, 'pattern'>, current?: ShiftType): ShiftType[] {
  const used = new Set<ShiftType>(data.pattern?.sequence ?? []);
  if (current) used.add(current);
  return SHIFT_TYPES.filter((t) => BASE_TYPES.includes(t) || used.has(t));
}

/** Bitiş saati başlangıca eşit/küçükse görev ertesi gün biter (ör. 08:00-08:00 = 24 saat). */
export function shiftDurationMinutes(start: TimeString, end: TimeString): number {
  const s = parseTime(start);
  const e = parseTime(end);
  let diff = e.h * 60 + e.m - (s.h * 60 + s.m);
  if (diff <= 0) diff += 24 * 60;
  return diff;
}

export function buildOccurrence(
  date: DateKey,
  type: ShiftType,
  startTime: TimeString,
  endTime: TimeString,
  source: ShiftOccurrence['source'],
  extra?: { entryId?: string },
): ShiftOccurrence {
  const start = atTime(date, startTime);
  const s = parseTime(startTime);
  const e = parseTime(endTime);
  // Bitiş başlangıçtan önce/eşitse gece yarısı geçilmiştir
  const crosses = e.h * 60 + e.m <= s.h * 60 + s.m;
  const end = atTime(crosses ? addDays(date, 1) : date, endTime);
  return { date, type, start, end, startTime, endTime, source, ...extra };
}

/** Tekrarlayan düzenin o gün için önerdiği tür (yoksa null). */
export function patternTypeFor(pattern: RotationPattern | null, date: DateKey): ShiftType | null {
  if (!pattern || !pattern.enabled || pattern.sequence.length === 0) return null;
  const offset = diffDays(pattern.startDate, date);
  if (offset < 0) return null;
  if (pattern.endDate && diffDays(pattern.endDate, date) > 0) return null;
  const n = pattern.sequence.length;
  return pattern.sequence[((offset % n) + n) % n];
}

type ScheduleSource = Pick<AppData, 'overrides' | 'pattern'> & {
  settings: { shiftTimes: Record<ShiftType, ShiftTimes>; weekend?: WeekendRules };
};

export function isWeekend(date: DateKey): boolean {
  const d = fromDateKey(date).getDay();
  return d === 0 || d === 6;
}

/** HH:MM + dakika (24 saat içinde döner) */
function shiftTime(t: TimeString, minutes: number): TimeString {
  const { h, m } = parseTime(t);
  const total = (((h * 60 + m + minutes) % 1440) + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

/**
 * Bir günün görevini çözer: elle girilen > tekrarlayan düzen.
 * Düzenden gelen istirahat, önceki günün görevi bitmeden başlamaz (ör. 09:00'da biten hafta sonu nöbeti).
 */
export function occurrenceFor(data: ScheduleSource, date: DateKey): ShiftOccurrence | null {
  const o = resolveDay(data, date);
  if (!o || o.type !== 'ISTIRAHAT' || o.source !== 'pattern') return o;
  const prev = resolveDay(data, addDays(date, -1));
  if (!prev || prev.type === 'ISTIRAHAT' || prev.end <= o.start || prev.end >= o.end) return o;
  return { ...o, start: prev.end, startTime: prev.endTime };
}

function resolveDay(data: ScheduleSource, date: DateKey): ShiftOccurrence | null {
  const ov = data.overrides[date];
  if (ov?.kind === 'shift') {
    const e = ov.entry;
    return buildOccurrence(date, e.type, e.start, e.end, 'manual', { entryId: e.id });
  }
  if (ov?.kind === 'cleared') return null;
  let type = patternTypeFor(data.pattern, date);
  if (!type) return null;
  const w = data.settings.weekend;
  const weekend = !!w && isWeekend(date);
  // Cumartesi/pazar mesai olmaz: o gün istirahat
  if (weekend && w.noMesai && type === 'MESAI') type = 'ISTIRAHAT';
  const t = data.settings.shiftTimes[type];
  if (weekend && w.nobetShift && type === 'NOBET' && w.nobetStart !== t.start) {
    // Hafta sonu nöbeti geç başlar; süre aynı kalır (08:00–08:00 → 09:00–09:00)
    const delta =
      parseTime(w.nobetStart).h * 60 + parseTime(w.nobetStart).m - (parseTime(t.start).h * 60 + parseTime(t.start).m);
    return buildOccurrence(date, type, w.nobetStart, shiftTime(t.end, delta), 'pattern');
  }
  return buildOccurrence(date, type, t.start, t.end, 'pattern');
}

/** [from, from+days) aralığındaki görevler, tarih sırasıyla. */
export function occurrencesInRange(data: ScheduleSource, from: DateKey, days: number): ShiftOccurrence[] {
  const out: ShiftOccurrence[] = [];
  for (let i = 0; i < days; i++) {
    const o = occurrenceFor(data, addDays(from, i));
    if (o) out.push(o);
  }
  return out;
}

/** Şu an devam eden görev. Önceki günden taşan görevleri de dikkate alır. */
export function currentOccurrence(list: ShiftOccurrence[], now: Date): ShiftOccurrence | null {
  const t = now.getTime();
  // Çakışmada görev istirahatten önce gelir; ikisi de görevse en son başlayan
  const rest = (o: ShiftOccurrence) => o.type === 'ISTIRAHAT';
  let found: ShiftOccurrence | null = null;
  for (const o of list) {
    if (o.start.getTime() <= t && t < o.end.getTime()) {
      if (!found || (rest(found) && !rest(o)) || (rest(found) === rest(o) && o.start > found.start)) found = o;
    }
  }
  return found;
}

export function nextOccurrence(list: ShiftOccurrence[], now: Date, type?: ShiftType): ShiftOccurrence | null {
  const t = now.getTime();
  for (const o of list) {
    if (o.start.getTime() > t && (!type || o.type === type)) return o;
  }
  return null;
}

export interface MonthStats {
  counts: Record<ShiftType, number>;
  /** Bugüne kadar (bugün dahil) gerçekleşen görev sayısı */
  elapsedCounts: Record<ShiftType, number>;
  hours: Record<ShiftType, number>;
  totalDays: number;
  elapsedDays: number;
  assignedDays: number;
}

export function monthStats(data: ScheduleSource, year: number, month0: number, today: Date): MonthStats {
  const first = toDateKey(new Date(year, month0, 1));
  const totalDays = new Date(year, month0 + 1, 0).getDate();
  const zero = () => Object.fromEntries(SHIFT_TYPES.map((t) => [t, 0])) as Record<ShiftType, number>;
  const counts = zero();
  const elapsedCounts = zero();
  const hours = zero();
  const todayKey = toDateKey(today);
  let assigned = 0;
  for (const o of occurrencesInRange(data, first, totalDays)) {
    counts[o.type]++;
    if (o.date <= todayKey) elapsedCounts[o.type]++;
    hours[o.type] += (o.end.getTime() - o.start.getTime()) / 3_600_000;
    assigned++;
  }
  const ty = today.getFullYear();
  const tm = today.getMonth();
  let elapsedDays: number;
  if (year < ty || (year === ty && month0 < tm)) elapsedDays = totalDays;
  else if (year === ty && month0 === tm) elapsedDays = today.getDate();
  else elapsedDays = 0;
  return { counts, elapsedCounts, hours, totalDays, elapsedDays, assignedDays: assigned };
}

export type RepeatMode = 'none' | 'daily' | 'every2' | 'every3' | 'weekly';
const REPEAT_STEP: Record<Exclude<RepeatMode, 'none'>, number> = { daily: 1, every2: 2, every3: 3, weekly: 7 };

/** Görev ekleme ekranındaki tekrar seçeneğine göre tarih listesi üretir. */
export function buildRepeatDates(start: DateKey, mode: RepeatMode, count: number): DateKey[] {
  if (mode === 'none') return [start];
  const step = REPEAT_STEP[mode];
  return Array.from({ length: Math.max(1, count) }, (_, i) => addDays(start, i * step));
}
