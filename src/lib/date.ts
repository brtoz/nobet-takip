import type { DateKey, TimeString } from '@/types';

export const MONTHS_TR = [
  'Ocak',
  'Şubat',
  'Mart',
  'Nisan',
  'Mayıs',
  'Haziran',
  'Temmuz',
  'Ağustos',
  'Eylül',
  'Ekim',
  'Kasım',
  'Aralık',
];
/** Pazartesi ile başlayan gün adları */
export const WEEKDAYS_TR = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
export const WEEKDAYS_SHORT_TR = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

const pad = (n: number) => String(n).padStart(2, '0');

/** Yerel saat dilimine göre tarih anahtarı üretir (UTC değil). */
export function toDateKey(d: Date): DateKey {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function isValidDateKey(key: unknown): key is DateKey {
  if (typeof key !== 'string') return false;
  const m = DATE_RE.exec(key);
  if (!m) return false;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return toDateKey(d) === key;
}

export function isValidTime(t: unknown): t is TimeString {
  return typeof t === 'string' && TIME_RE.test(t);
}

/** Tarih anahtarını yerel gece yarısına çevirir. */
export function fromDateKey(key: DateKey): Date {
  const m = DATE_RE.exec(key);
  if (!m) throw new Error(`Geçersiz tarih: ${key}`);
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

export function parseTime(t: TimeString): { h: number; m: number } {
  const m = TIME_RE.exec(t);
  if (!m) throw new Error(`Geçersiz saat: ${t}`);
  return { h: Number(m[1]), m: Number(m[2]) };
}

export function formatTime(h: number, m: number): TimeString {
  return `${pad(h)}:${pad(m)}`;
}

/** Belirli bir günün belirli bir yerel saatine ait Date. Yaz saati geçişlerinde yereli korur. */
export function atTime(key: DateKey, t: TimeString): Date {
  const d = fromDateKey(key);
  const { h, m } = parseTime(t);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m, 0, 0);
}

/** Takvim günü ekler (saat farkından bağımsız, yaz saatine dayanıklı). */
export function addDays(key: DateKey, days: number): DateKey {
  const d = fromDateKey(key);
  return toDateKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() + days));
}

/** İki tarih anahtarı arasındaki takvim günü farkı (b - a). */
export function diffDays(a: DateKey, b: DateKey): number {
  const da = fromDateKey(a);
  const db = fromDateKey(b);
  // UTC karşılaştırması yaz saati kaymasını engeller
  const ua = Date.UTC(da.getFullYear(), da.getMonth(), da.getDate());
  const ub = Date.UTC(db.getFullYear(), db.getMonth(), db.getDate());
  return Math.round((ub - ua) / 86_400_000);
}

export function daysInMonth(year: number, month0: number): number {
  return new Date(year, month0 + 1, 0).getDate();
}

/** Pazartesi=0 ... Pazar=6 */
export function weekdayIndex(d: Date): number {
  return (d.getDay() + 6) % 7;
}

/**
 * Pazartesi ile başlayan aylık takvim ızgarası (6 hafta x 7 gün).
 */
export function monthGrid(year: number, month0: number): { key: DateKey; inMonth: boolean }[] {
  const first = new Date(year, month0, 1);
  const offset = weekdayIndex(first);
  const cells: { key: DateKey; inMonth: boolean }[] = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(year, month0, 1 - offset + i);
    cells.push({ key: toDateKey(d), inMonth: d.getMonth() === month0 });
  }
  // Son hafta tamamen sonraki aya aitse kaldır
  if (!cells.slice(35).some((c) => c.inMonth)) cells.length = 35;
  return cells;
}

export function formatLongDate(d: Date): string {
  return `${d.getDate()} ${MONTHS_TR[d.getMonth()]} ${d.getFullYear()}, ${WEEKDAYS_TR[weekdayIndex(d)]}`;
}

export function formatDayLabel(key: DateKey, todayKey: DateKey): string {
  const diff = diffDays(todayKey, key);
  if (diff === 0) return 'Bugün';
  if (diff === 1) return 'Yarın';
  if (diff === -1) return 'Dün';
  return WEEKDAYS_TR[weekdayIndex(fromDateKey(key))];
}

export function formatShortDate(key: DateKey): string {
  const d = fromDateKey(key);
  return `${d.getDate()} ${MONTHS_TR[d.getMonth()]}`;
}

export function formatClock(d: Date): string {
  return formatTime(d.getHours(), d.getMinutes());
}

/** "13:00–15:00"; görünmez kelime birleştiricilerle dar ekranda tire yerinden bölünmez. */
export function formatClockRange(start: Date, end: Date): string {
  return `${formatClock(start)}\u2060–\u2060${formatClock(end)}`;
}

export interface DurationParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalMs: number;
}

export function splitDuration(ms: number): DurationParts {
  const safe = Math.max(0, ms);
  const total = Math.floor(safe / 1000);
  return {
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
    totalMs: safe,
  };
}

/** "2g 04:12:09" veya "04:12:09" */
export function formatCountdown(ms: number): string {
  const p = splitDuration(ms);
  const hms = `${pad(p.hours)}:${pad(p.minutes)}:${pad(p.seconds)}`;
  return p.days > 0 ? `${p.days}g ${hms}` : hms;
}

/** "24 saat", "9 saat 30 dk" */
export function formatDurationHuman(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h && m) return `${h} saat ${m} dk`;
  if (h) return `${h} saat`;
  return `${m} dk`;
}
