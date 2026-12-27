import type { Duty, DutyKind } from '@/types';

/** Mesajdan çözümlenen tek görev (kaydedilmeden önce kullanıcıya gösterilir). */
export interface ParsedDuty {
  kind: DutyKind;
  start: Date;
  end: Date;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** Yerel saat ISO anahtarı: "2026-12-08T17:00" */
export function toLocalIso(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function fromLocalIso(s: string): Date {
  const [date, time] = s.split('T');
  const [y, m, d] = date.split('-').map(Number);
  const [h, mi] = time.split(':').map(Number);
  return new Date(y, m - 1, d, h, mi, 0, 0);
}

const T = '(\\d{1,2})[:.](\\d{2})';
const ISO_D = '(\\d{4})-(\\d{1,2})-(\\d{1,2})';
const TR_D = '(\\d{1,2})[-./](\\d{1,2})[-./](\\d{4})';
const SEP = '\\s*(?:/|-|–|—|ile)\\s*';
/** 2026-12-08 17:00 / 2026-12-08 20:00  (bitiş tarihi isteğe bağlı) */
const RE_ISO = new RegExp(`${ISO_D}\\s+${T}${SEP}(?:${ISO_D}\\s+)?${T}`);
/** 08-12-2026 13:00 - 15:00  (bitiş tarihi isteğe bağlı) */
const RE_TR = new RegExp(`${TR_D}\\s+${T}${SEP}(?:${TR_D}\\s+)?${T}`);

function mk(y: number, mo: number, d: number, h: number, mi: number): Date | null {
  const dt = new Date(y, mo - 1, d, h, mi, 0, 0);
  if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d || h > 23 || mi > 59) return null;
  return dt;
}

/** Bir metin parçasındaki ilk tarih-saat aralığı. Bitiş başlangıçtan önceyse ertesi güne taşınır. */
export function findRange(text: string): { start: Date; end: Date } | null {
  let start: Date | null = null;
  let end: Date | null = null;
  const iso = RE_ISO.exec(text);
  const tr = RE_TR.exec(text);
  // Metinde önce geçen biçim kullanılır
  if (iso && (!tr || iso.index <= tr.index)) {
    const n = iso.slice(1).map((v) => (v === undefined ? NaN : Number(v)));
    start = mk(n[0], n[1], n[2], n[3], n[4]);
    end = Number.isNaN(n[5]) ? mk(n[0], n[1], n[2], n[8], n[9]) : mk(n[5], n[6], n[7], n[8], n[9]);
  } else if (tr) {
    const n = tr.slice(1).map((v) => (v === undefined ? NaN : Number(v)));
    start = mk(n[2], n[1], n[0], n[3], n[4]);
    end = Number.isNaN(n[5]) ? mk(n[2], n[1], n[0], n[8], n[9]) : mk(n[7], n[6], n[5], n[8], n[9]);
  }
  if (!start || !end) return null;
  if (end.getTime() <= start.getTime()) {
    // Bitiş tarihi yazılmamış ya da hatalı: başlangıç gününün bitiş saati, o da geçmişse ertesi gün
    const at = (plus: number) =>
      new Date(start.getFullYear(), start.getMonth(), start.getDate() + plus, end!.getHours(), end!.getMinutes());
    end = at(0).getTime() > start.getTime() ? at(0) : at(1);
  }
  return { start, end };
}

const up = (s: string) => s.toLocaleUpperCase('tr-TR');

/** YKN sayılması için en fazla farklı durak sayısı (genellikle merkez + tek nokta). */
export const YKN_MAX_STOPS = 2;

function stopList(part: string): string[] {
  return part
    .split(/[,;]/)
    .map((x) => x.replace(/\s+/g, '').replace(/\/+$/, ''))
    .filter((x) => x.length > 1);
}

/**
 * Güzergahtaki farklı durak sayısı (gidiş + dönüş, tekrarlar bir kez sayılır).
 * Köy/mahalle adları sabit değildir; yalnızca virgülle ayrılmış durak sayısına bakılır.
 * Güzergah yoksa null.
 */
export function countRouteStops(text: string): number | null {
  const t = up(text);
  const go = /GİDİŞ\s*:(.*?)(?:DÖNÜŞ\s*:|GÜZERGAH|$)/s.exec(t);
  if (!go) return null;
  const back = /DÖNÜŞ\s*:(.*?)(?:GÜZERGAH|$)/s.exec(t);
  const all = new Set([...stopList(go[1]), ...(back ? stopList(back[1]) : [])]);
  return all.size;
}

/**
 * Görev türünü metinden tahmin eder (kullanıcı eklemeden önce değiştirebilir):
 * - "OKUL NÖBETİ" / "OKUL GÖREVİ" geçiyorsa okul nöbeti
 * - "NİZAMİYE" / "NÖBETÇİ" geçiyorsa nizamiye nöbeti
 * - Mesajda açıkça "YKN" / "YOL KONTROL" ya da "DEVRİYE" yazıyorsa o tür
 * - Güzergahlı görevlerde durak sayısı azsa YKN, çoksa önleyici kolluk devriyesi
 */
export function classifyDuty(text: string): DutyKind {
  const t = up(text);
  if (/OKUL (NÖBET|GÖREV)/.test(t)) return 'OKUL';
  if (/NİZAMİYE|NIZAMIYE|NÖBETÇİ/.test(t)) return 'NIZAMIYE';
  if (/\bYKN\b|YOL KONTROL/.test(t)) return 'YKN';
  if (/DEVRİYE|ÖNLEYİCİ/.test(t)) return 'DEVRIYE';
  const stops = countRouteStops(t);
  if (stops !== null && stops > 0) return stops <= YKN_MAX_STOPS ? 'YKN' : 'DEVRIYE';
  if (/GÜZERGAH/.test(t)) return 'DEVRIYE';
  return 'DIGER';
}

/** Okul nöbetinin saatleri (aynı gün). */
const SCHOOL_START = '07:30';
const SCHOOL_END = '15:30';

/** 07:30–15:30 görevleri, mesajda ne yazarsa yazsın okul nöbetidir. */
export function isSchoolShift({ start, end }: { start: Date; end: Date }): boolean {
  const [s, e] = [toLocalIso(start), toLocalIso(end)];
  return s.slice(0, 10) === e.slice(0, 10) && s.slice(11) === SCHOOL_START && e.slice(11) === SCHOOL_END;
}

/** Yapıştırılan metni görev mesajlarına böler (görev numarası veya "Nöbet tarihi" ile başlayan satırlar). */
export function splitMessages(text: string): string[] {
  const blocks: string[] = [];
  let cur: string[] = [];
  const flush = () => {
    const b = cur.join('\n').trim();
    if (b) blocks.push(b);
    cur = [];
  };
  for (const line of text.split(/\r?\n/)) {
    const startsNew = /^\s*\d{5,}\s*-/.test(line) || /nöbet tarihi\s*:/i.test(line);
    const hasRange = findRange(line) !== null;
    const curHasRange = cur.some((l) => findRange(l) !== null);
    if (cur.length > 0 && (startsNew || (hasRange && curHasRange))) flush();
    cur.push(line);
  }
  flush();
  return blocks;
}

/** Yapıştırılan metindeki tüm görevleri çözer (tarih aralığı bulunamayan parçalar atlanır). */
export function parseDutyText(text: string): ParsedDuty[] {
  const out: ParsedDuty[] = [];
  for (const block of splitMessages(text)) {
    const r = findRange(block);
    if (!r) continue;
    out.push({ kind: isSchoolShift(r) ? 'OKUL' : classifyDuty(block), ...r });
  }
  return out.sort((a, b) => a.start.getTime() - b.start.getTime());
}

/** Aynı tür ve saatteki görev zaten varsa true. */
export function isDuplicate(list: Duty[], p: ParsedDuty): boolean {
  const s = toLocalIso(p.start);
  const e = toLocalIso(p.end);
  return list.some((d) => d.kind === p.kind && d.start === s && d.end === e);
}
