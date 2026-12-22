import {
  DUTY_KINDS,
  NOTIFICATION_STYLES,
  SNOOZE_OPTIONS,
  SHIFT_TYPES,
  type AppData,
  type CustomReminder,
  type DayOverride,
  type Duty,
  type DutyKind,
  type NotificationStyle,
  type RotationPattern,
  type Settings,
  type ShiftType,
  type ThemeName,
} from '@/types';
import { isValidDateKey, isValidTime } from './date';
import { SCHEMA_VERSION, defaultSettings } from './defaults';

export class DataValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DataValidationError';
  }
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isShiftType = (v: unknown): v is ShiftType =>
  typeof v === 'string' && (SHIFT_TYPES as readonly string[]).includes(v);
const THEMES: ThemeName[] = ['jandarma', 'gunduz', 'gece', 'amoled'];

function num(v: unknown, fallback: number, min: number, max: number): number {
  return typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : fallback;
}
function bool(v: unknown, fallback: boolean): boolean {
  return typeof v === 'boolean' ? v : fallback;
}
function str(v: unknown, fallback: string, max = 60): string {
  return typeof v === 'string' ? v.slice(0, max) : fallback;
}

function normalizeSettings(raw: unknown, hasSchedule: boolean): Settings {
  const s = isObj(raw) ? raw : {};
  const times = isObj(s.shiftTimes) ? s.shiftTimes : {};
  const shiftTimes = { ...defaultSettings.shiftTimes };
  for (const t of SHIFT_TYPES) {
    const v = times[t];
    if (isObj(v) && isValidTime(v.start) && isValidTime(v.end)) shiftTimes[t] = { start: v.start, end: v.end };
  }
  const n = isObj(s.notifications) ? s.notifications : {};
  const w = isObj(s.weekend) ? s.weekend : {};
  const dw = defaultSettings.weekend;
  const d = defaultSettings.notifications;
  return {
    userName: str(s.userName, '', 30),
    shiftTimes,
    notifications: {
      enabled: bool(n.enabled, d.enabled),
      nobetBefore: bool(n.nobetBefore, d.nobetBefore),
      nobetMinutes: num(n.nobetMinutes, d.nobetMinutes, 0, 24 * 60),
      mesaiBefore: bool(n.mesaiBefore, d.mesaiBefore),
      mesaiMinutes: num(n.mesaiMinutes, d.mesaiMinutes, 0, 24 * 60),
      istirahatStart: bool(n.istirahatStart, d.istirahatStart),
      customReminders: bool(n.customReminders, d.customReminders),
      dutyBefore: bool(n.dutyBefore, d.dutyBefore),
      dutyMinutes: num(n.dutyMinutes, d.dutyMinutes, 0, 24 * 60),
      exactDelivery: bool(n.exactDelivery, d.exactDelivery),
      liveNotification: bool(n.liveNotification, d.liveNotification),
      liveSeconds: bool(n.liveSeconds, d.liveSeconds),
      style: NOTIFICATION_STYLES.includes(n.style as NotificationStyle) ? (n.style as NotificationStyle) : d.style,
      nobetStyle: NOTIFICATION_STYLES.includes(n.nobetStyle as NotificationStyle)
        ? (n.nobetStyle as NotificationStyle)
        : d.nobetStyle,
      snoozeMinutes: SNOOZE_OPTIONS.includes(n.snoozeMinutes as number) ? (n.snoozeMinutes as number) : d.snoozeMinutes,
    },
    theme: THEMES.includes(s.theme as ThemeName) ? (s.theme as ThemeName) : defaultSettings.theme,
    screenProtection: bool(s.screenProtection, defaultSettings.screenProtection),
    // Eski sürümden gelen ve zaten takvimi dolu kullanıcıya kurulum sihirbazı tekrar gösterilmez
    onboardingDone: bool(s.onboardingDone, hasSchedule),
    deliverySetupDone: bool(s.deliverySetupDone, false),
    // İnternet erişimi kapalıyken hava durumu açık olamaz
    weatherEnabled: bool(s.weatherEnabled, defaultSettings.weatherEnabled) && !bool(s.offlineMode, false),
    offlineMode: bool(s.offlineMode, defaultSettings.offlineMode),
    weekend: {
      noMesai: bool(w.noMesai, dw.noMesai),
      nobetShift: bool(w.nobetShift, dw.nobetShift),
      nobetStart: isValidTime(w.nobetStart) ? w.nobetStart : dw.nobetStart,
    },
  };
}

function normalizeOverride(key: string, v: unknown): DayOverride | null {
  if (!isValidDateKey(key) || !isObj(v)) return null;
  if (v.kind === 'cleared') return { kind: 'cleared', updatedAt: str(v.updatedAt, new Date().toISOString()) };
  if (v.kind === 'shift' && isObj(v.entry)) {
    const e = v.entry;
    if (!isShiftType(e.type) || !isValidTime(e.start) || !isValidTime(e.end)) return null;
    const now = new Date().toISOString();
    return {
      kind: 'shift',
      entry: {
        id: str(e.id, `e_${key}`),
        date: key,
        type: e.type,
        start: e.start,
        end: e.end,
        createdAt: str(e.createdAt, now),
        updatedAt: str(e.updatedAt, now),
      },
    };
  }
  return null;
}

function normalizePattern(v: unknown): RotationPattern | null {
  if (!isObj(v) || !isValidDateKey(v.startDate) || !Array.isArray(v.sequence)) return null;
  const sequence = v.sequence.filter(isShiftType).slice(0, 60);
  if (sequence.length === 0) return null;
  return {
    enabled: bool(v.enabled, true),
    startDate: v.startDate,
    sequence,
    endDate: isValidDateKey(v.endDate) ? v.endDate : undefined,
    systemId: typeof v.systemId === 'string' && v.systemId ? v.systemId.slice(0, 40) : undefined,
  };
}

const LOCAL_DT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

function normalizeDuty(v: unknown): Duty | null {
  if (!isObj(v) || !(DUTY_KINDS as readonly unknown[]).includes(v.kind)) return null;
  if (typeof v.start !== 'string' || typeof v.end !== 'string') return null;
  if (!LOCAL_DT.test(v.start) || !LOCAL_DT.test(v.end) || v.end <= v.start) return null;
  return {
    id: str(v.id, `d_${v.start}`),
    kind: v.kind as DutyKind,
    start: v.start,
    end: v.end,
    createdAt: str(v.createdAt, new Date().toISOString()),
  };
}

function normalizeReminder(v: unknown): CustomReminder | null {
  if (!isObj(v) || typeof v.at !== 'string' || Number.isNaN(Date.parse(v.at))) return null;
  const title = str(v.title, '', 80).trim();
  if (!title) return null;
  return {
    id: str(v.id, `r_${Date.parse(v.at)}`),
    title: title.slice(0, 80),
    at: v.at,
    enabled: bool(v.enabled, true),
  };
}

/**
 * Not: Eski sürümlerde bulunan not, rütbe ve kişi rehberi alanları okunurken
 * bilerek atılır; böylece güncelleme veya yedekten geri yüklemeyle cihazda kalmazlar.
 *
 * Dışarıdan gelen veriyi (depolama veya yedek dosyası) doğrular ve güncel şemaya çevirir.
 * Tamamen anlamsız veri için hata fırlatır; tek tek bozuk kayıtları atlar.
 */
export function normalizeAppData(raw: unknown): AppData {
  if (!isObj(raw)) throw new DataValidationError('Veri bir JSON nesnesi değil.');
  const version = typeof raw.schemaVersion === 'number' ? raw.schemaVersion : NaN;
  if (!Number.isFinite(version))
    throw new DataValidationError('Geçerli bir Nöbet Takip verisi değil (schemaVersion yok).');
  if (version > SCHEMA_VERSION) {
    throw new DataValidationError(
      'Bu yedek uygulamanın daha yeni bir sürümüyle oluşturulmuş. Lütfen uygulamayı güncelleyin.',
    );
  }
  // İleride: if (version < 2) raw = migrateV1toV2(raw)
  const overrides: AppData['overrides'] = {};
  if (isObj(raw.overrides)) {
    for (const [k, v] of Object.entries(raw.overrides)) {
      const o = normalizeOverride(k, v);
      if (o) overrides[k] = o;
    }
  }
  const reminders = Array.isArray(raw.reminders)
    ? raw.reminders.map(normalizeReminder).filter((r): r is CustomReminder => r !== null)
    : [];
  const duties = Array.isArray(raw.duties)
    ? raw.duties
        .map(normalizeDuty)
        .filter((d): d is Duty => d !== null)
        .slice(-2000)
    : [];
  const puantajAdjust: AppData['puantajAdjust'] = {};
  if (isObj(raw.puantajAdjust)) {
    for (const [k, v] of Object.entries(raw.puantajAdjust)) {
      if (isValidDateKey(k) && typeof v === 'number' && Number.isInteger(v) && v !== 0 && Math.abs(v) <= 31)
        puantajAdjust[k] = v;
    }
  }
  const pattern = normalizePattern(raw.pattern);
  const hasSchedule = pattern !== null || Object.keys(overrides).length > 0;
  return {
    schemaVersion: SCHEMA_VERSION,
    settings: normalizeSettings(raw.settings, hasSchedule),
    overrides,
    pattern,
    reminders,
    duties,
    puantajAdjust,
    updatedAt: str(raw.updatedAt, new Date().toISOString()),
  };
}
