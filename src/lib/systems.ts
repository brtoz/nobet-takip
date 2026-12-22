import type { DateKey, RotationPattern, ShiftType } from '@/types';
import { shiftColors } from '@/theme/colors';
import { addDays, diffDays, fromDateKey } from './date';

/** Kurulumda sunulan hazır vardiya sistemi. `seq` her eleman bir gün olacak şekilde tek döngüdür. */
export interface ShiftSystem {
  id: string;
  name: string;
  desc: string;
  seq: ShiftType[];
}

const N: ShiftType = 'NOBET';
const G: ShiftType = 'GUNDUZ';
const GC: ShiftType = 'GECE';
const M: ShiftType = 'MESAI';
const I: ShiftType = 'ISTIRAHAT';

export const CUSTOM_SYSTEM_ID = 'ozel';

export const SHIFT_SYSTEMS: readonly ShiftSystem[] = [
  {
    id: 'n-i-m',
    name: 'Nöbet – İstirahat – Mesai',
    desc: '24 saat nöbet, ertesi gün istirahat, sonra mesai',
    seq: [N, I, M],
  },
  { id: '24-48', name: '24/48', desc: '24 saat nöbet, 2 gün istirahat', seq: [N, I, I] },
  { id: '24-72', name: '24/72', desc: '24 saat nöbet, 3 gün istirahat', seq: [N, I, I, I] },
  { id: '24-24', name: '24/24', desc: '24 saat nöbet, 1 gün istirahat', seq: [N, I] },
  {
    id: 'n-i-m-m',
    name: 'Nöbet – İstirahat – 2 Mesai',
    desc: 'Nöbet, istirahat, ardından iki gün mesai',
    seq: [N, I, M, M],
  },
  { id: '12-36', name: '12/36 Gündüz', desc: '12 saat gündüz, 36 saat istirahat', seq: [G, I] },
  { id: '1g-1gc-2i', name: '1 Gündüz 1 Gece 2 İstirahat', desc: '12/24 – 12/48 düzeni', seq: [G, GC, I, I] },
  { id: '2g-2gc-2i', name: '2 Gündüz 2 Gece 2 İstirahat', desc: '6 günlük döngü', seq: [G, G, GC, GC, I, I] },
  { id: '3g-3gc-3i', name: '3 Gündüz 3 Gece 3 İstirahat', desc: '9 günlük döngü', seq: [G, G, G, GC, GC, GC, I, I, I] },
  { id: '5-2', name: 'Hafta İçi Mesai (5+2)', desc: '5 gün mesai, 2 gün istirahat', seq: [M, M, M, M, M, I, I] },
  { id: '6-1', name: '6 Gün Mesai + 1 İstirahat', desc: '6 gün mesai, 1 gün istirahat', seq: [M, M, M, M, M, M, I] },
];

export function findSystem(id: string | undefined): ShiftSystem | undefined {
  return id ? SHIFT_SYSTEMS.find((s) => s.id === id) : undefined;
}

/** Ör. "Nöbet · İstirahat · Mesai" */
export function describeSequence(seq: readonly ShiftType[]): string {
  return seq.map((t) => label(t)).join(' · ');
}

function label(t: ShiftType): string {
  const l = shiftColors[t].label;
  return l.charAt(0) + l.slice(1).toLocaleLowerCase('tr-TR');
}

/** Ayarlar ve özet ekranında gösterilecek sistem adı. */
export function patternName(p: RotationPattern | null): string {
  if (!p) return 'Tanımlı değil';
  return findSystem(p.systemId)?.name ?? `Özel döngü (${p.sequence.length} gün)`;
}

/** Döngüdeki her günün açıklaması: "1. gün · Nöbet". Aynı türden birden fazla varsa sıra no eklenir. */
export function cycleDayLabels(seq: readonly ShiftType[]): string[] {
  const total: Partial<Record<ShiftType, number>> = {};
  for (const t of seq) total[t] = (total[t] ?? 0) + 1;
  const seen: Partial<Record<ShiftType, number>> = {};
  return seq.map((t) => {
    seen[t] = (seen[t] ?? 0) + 1;
    return (total[t] ?? 0) > 1 ? `${label(t)} (${seen[t]}. gün)` : label(t);
  });
}

/**
 * `date` gününün döngüde `index`. gün olduğu bilgisinden düzenin başlangıç tarihini bulur.
 * Geçmiş ayların takvimde de dolu görünmesi için başlangıç tam döngüler halinde ~1 yıl geriye çekilir.
 */
export function anchorStartDate(date: DateKey, index: number, cycleLength: number): DateKey {
  const n = Math.max(1, cycleLength);
  const cyclesBack = Math.ceil(366 / n);
  return addDays(date, -(((index % n) + n) % n) - cyclesBack * n);
}

/** `startDate`ten başlayan n günlük döngünün `today` itibarıyla en son başladığı gün. */
export function latestCycleStart(startDate: DateKey, cycleLength: number, today: DateKey): DateKey {
  const n = Math.max(1, cycleLength);
  const diff = diffDays(startDate, today);
  if (diff <= 0) return startDate;
  return addDays(startDate, diff - (diff % n));
}

export interface DetectMatch {
  system: ShiftSystem;
  /** Bugünün döngüdeki sırası (0 tabanlı) */
  todayIndex: number;
}

/**
 * Kullanıcının işaretlediği günlere (tarih → tür) uyan hazır sistemleri bulur.
 * Her sistem için her olası kaydırma denenir; tüm işaretlerle uyuşanlar döner.
 * Kısa döngüler önce gelir (daha az işaretle bile kesinleşir).
 */
export function detectSystems(
  marks: Record<DateKey, ShiftType>,
  today: DateKey,
  /** Hafta sonu mesai yok kuralı açıksa, mesaiye denk gelen hafta sonunun istirahat işaretlenmesi kabul edilir */
  noWeekendMesai = false,
): DetectMatch[] {
  const entries = Object.entries(marks);
  if (entries.length === 0) return [];
  const out: (DetectMatch & { relaxed: boolean })[] = [];
  for (const system of SHIFT_SYSTEMS) {
    const n = system.seq.length;
    for (let todayIndex = 0; todayIndex < n; todayIndex++) {
      let relaxed = false;
      const ok = entries.every(([d, t]) => {
        const k = (((todayIndex + diffDays(today, d)) % n) + n) % n;
        if (system.seq[k] === t) return true;
        const day = fromDateKey(d).getDay();
        if (!noWeekendMesai || system.seq[k] !== 'MESAI' || t !== 'ISTIRAHAT' || (day !== 0 && day !== 6)) return false;
        relaxed = true;
        return true;
      });
      if (ok) out.push({ system, todayIndex, relaxed });
    }
  }
  // Birebir uyanlar önce gelir
  return out
    .sort((a, b) => Number(a.relaxed) - Number(b.relaxed) || a.system.seq.length - b.system.seq.length)
    .map(({ system, todayIndex }) => ({ system, todayIndex }));
}
