import * as Notifications from 'expo-notifications';
import { AndroidImportance, AndroidNotificationVisibility } from 'expo-notifications';
import { Platform } from 'react-native';
import type { AppData, DateKey, NotificationStyle } from '@/types';
import CanliGorev from '../../modules/canli-gorev/src/CanliGorevModule';
import { dutyColors, shiftColors } from '@/theme/colors';
import { formatClock, formatDurationHuman, toDateKey } from './date';
import { fromLocalIso } from './duties';
import { syncLiveShift } from './liveSync';
import { occurrencesInRange } from './schedule';
import { shiftWeather, type HourlyForecast } from './weather';
import { cachedForecast, forecastForNotifications } from './weatherCache';

const CHANNEL_ID = 'vardiya';
/** Expo zamanlayıcısı (yerel modül yoksa): işletim sistemi alarm sayısını sınırlar; güvenli pencere. */
const DAYS_AHEAD = 21;
const MAX_SCHEDULED = 60;
/**
 * Android yerel modülü listenin tamamını cihazda saklar, yalnızca en yakın alarmları kurar ve
 * alarmlar çaldıkça ilerler. Böylece uygulama aylarca açılmasa da hatırlatmalar sürer.
 */
const NATIVE_DAYS_AHEAD = 120;
const NATIVE_MAX = 300;

export const notificationsSupported = Platform.OS !== 'web';

export function configureNotificationHandler(): void {
  if (!notificationsSupported) return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

export async function ensureChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: 'Vardiya hatırlatmaları',
    importance: AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 200, 250],
    lightColor: '#FF0000',
    // Kilit ekranında yalnızca "içerik gizlendi" görünür, görev türü/saatleri görünmez
    lockscreenVisibility: AndroidNotificationVisibility.PRIVATE,
  });
}

/** Bildirim izni verilmiş mi (istemeden kontrol eder). */
export async function notificationPermissionGranted(): Promise<boolean> {
  if (!notificationsSupported) return false;
  return (await Notifications.getPermissionsAsync()).granted;
}

/** İzin durumunu döner; gerekiyorsa ister. */
export async function requestPermission(): Promise<boolean> {
  if (!notificationsSupported) return false;
  await ensureChannel();
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  const req = await Notifications.requestPermissionsAsync();
  return req.granted;
}

/** Bildirim türü: her türün rengi, büyük simgesi ve titreşim deseni farklıdır */
export type ReminderKind = 'nobet' | 'mesai' | 'istirahat' | 'gorev' | 'ozel';

export interface PlannedNotification {
  id: string;
  /** Akıllı saat/bileklikte de okunsun diye kısa ve emojisiz */
  title: string;
  /** Kapalı bildirimde görünen tek satır (ör. "08:00–08:00 · Gece -4°") */
  summary: string;
  /** Açılınca görünen satırlar: saatler, hava, buzlanma uyarısı */
  body: string;
  /** Görevin başlangıcı: bildirimde geri sayım gösterilir */
  start?: Date;
  /** Bildirime dokununca açılacak gün (Görev Detayı); yoksa ana ekran */
  date?: DateKey;
  at: Date;
  kind: ReminderKind;
  color: string;
  /** Büyük simgedeki kısa etiket */
  badge: string;
  style: NotificationStyle;
}

const lead = (min: number) => (min > 0 ? `${formatDurationHuman(min)} sonra` : 'Şimdi');
const range = (start: Date, end: Date) =>
  `${formatClock(start)}–${formatClock(end)} (${formatDurationHuman(Math.round((end.getTime() - start.getTime()) / 60000))})`;

const hours = (start: Date, end: Date) => `${formatClock(start)}–${formatClock(end)}`;

/** Görev bildirimi içeriği: kısa özet + saatler, hava satırı ve gerekirse buzlanma uyarısı. */
export function shiftContent(
  name: string,
  start: Date,
  end: Date,
  forecast: HourlyForecast | null,
): Pick<PlannedNotification, 'summary' | 'body' | 'start'> {
  const w = shiftWeather(forecast, start, end);
  const lines = [`${name} ${range(start, end)}`];
  if (w) lines.push(`Hava: ${w.line}`);
  if (w?.advice) lines.push(w.advice);
  return {
    summary: w ? `${hours(start, end)} · ${w.line}` : range(start, end),
    body: lines.join('\n'),
    start,
  };
}

/** Saf fonksiyon: hangi bildirimlerin ne zaman gönderileceğini hesaplar (test edilebilir). */
export function planNotifications(
  data: AppData,
  now: Date,
  forecast: HourlyForecast | null = null,
  daysAhead = DAYS_AHEAD,
  max = MAX_SCHEDULED,
): PlannedNotification[] {
  const n = data.settings.notifications;
  if (!n.enabled) return [];
  const plan: PlannedNotification[] = [];
  const from = toDateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
  const list = occurrencesInRange(data, from, daysAhead + 1);
  const title = (label: string) => label.charAt(0) + label.slice(1).toLocaleLowerCase('tr-TR');

  for (const o of list) {
    const c = shiftColors[o.type];
    if (o.type === 'NOBET' && n.nobetBefore) {
      plan.push({
        id: `nobet-${o.date}`,
        date: o.date,
        title: n.nobetMinutes > 0 ? `Nöbet ${lead(n.nobetMinutes)}` : 'Nöbet başlıyor',
        ...shiftContent('Nöbet', o.start, o.end, forecast),
        at: new Date(o.start.getTime() - n.nobetMinutes * 60000),
        kind: 'nobet',
        color: c.main,
        badge: 'N',
        style: n.nobetStyle,
      });
    }
    if ((o.type === 'MESAI' || o.type === 'GUNDUZ' || o.type === 'GECE') && n.mesaiBefore) {
      const name = title(c.label);
      plan.push({
        id: `mesai-${o.date}`,
        date: o.date,
        title: n.mesaiMinutes > 0 ? `${name} ${lead(n.mesaiMinutes)}` : `${name} başlıyor`,
        ...shiftContent(name, o.start, o.end, forecast),
        at: new Date(o.start.getTime() - n.mesaiMinutes * 60000),
        kind: 'mesai',
        color: c.main,
        badge: o.type === 'MESAI' ? 'M' : o.type === 'GUNDUZ' ? 'G' : 'GC',
        style: n.style,
      });
    }
    if (o.type === 'ISTIRAHAT' && n.istirahatStart) {
      plan.push({
        id: `istirahat-${o.date}`,
        date: o.date,
        title: 'İstirahat başladı',
        summary: `${formatClock(o.end)} saatine kadar`,
        body: `İyi dinlenmeler. İstirahat ${formatClock(o.end)} saatine kadar.`,
        at: o.start,
        kind: 'istirahat',
        color: c.main,
        badge: 'İ',
        style: n.style,
      });
    }
  }
  if (n.dutyBefore) {
    for (const d of data.duties) {
      const start = fromLocalIso(d.start);
      const c = dutyColors[d.kind];
      const name = d.kind === 'YKN' ? 'YKN' : c.label;
      plan.push({
        id: `gorev-${d.id}`,
        date: toDateKey(start),
        title: n.dutyMinutes > 0 ? `${name} ${lead(n.dutyMinutes)}` : `${name} başlıyor`,
        ...shiftContent(c.label, start, fromLocalIso(d.end), forecast),
        at: new Date(start.getTime() - n.dutyMinutes * 60000),
        kind: 'gorev',
        color: c.main,
        badge:
          d.kind === 'NIZAMIYE'
            ? 'NZ'
            : d.kind === 'DEVRIYE'
              ? 'DV'
              : d.kind === 'YKN'
                ? 'YKN'
                : d.kind === 'OKUL'
                  ? 'OK'
                  : 'G',
        style: d.kind === 'NIZAMIYE' ? n.nobetStyle : n.style,
      });
    }
  }
  if (n.customReminders) {
    for (const r of data.reminders) {
      if (!r.enabled) continue;
      plan.push({
        id: `ozel-${r.id}`,
        title: 'Hatırlatma',
        summary: r.title,
        body: r.title,
        at: new Date(r.at),
        kind: 'ozel',
        color: '#F5C451',
        badge: '!',
        style: n.style,
      });
    }
  }
  return plan
    .filter((p) => p.at.getTime() > now.getTime() + 5000)
    .sort((a, b) => a.at.getTime() - b.at.getTime())
    .slice(0, max);
}

const toNative = (p: PlannedNotification, snooze: number) => ({
  snooze,
  // Uygulamanın kendi bağlantısı; bildirime dokununca ilgili günün detayı açılır
  link: p.date ? `nobettakip://gun/${p.date}` : '',
  id: p.id,
  title: p.title,
  summary: p.summary,
  body: p.body,
  at: p.at.getTime(),
  start: p.start ? p.start.getTime() : 0,
  kind: p.kind,
  color: p.color,
  style: p.style,
  badge: p.badge,
});

/** Android'de yerel modül (alarm saati kesinliği) kullanılabilir mi */
const nativeReminders = () => Platform.OS === 'android' && !!CanliGorev;

const sameForecast = (a: HourlyForecast, b: HourlyForecast | null) =>
  !!b && a.times[0] === b.times[0] && a.temps.join() === b.temps.join() && a.codes.join() === b.codes.join();

let pendingTest: PlannedNotification | null = null;

/** Son çalıştırmanın sırası: eski bir planlama, sonradan başlayan yenisinin üzerine yazamaz. */
let runId = 0;

/** Erteleme düğmesi hâlâ anlamlı olan hatırlatmalar (saati geçmiş ama görevi duran kayıtlar dahil). */
export function validReminderIds(data: AppData, now: Date): string[] {
  // Tüm hatırlatma saatleri görevden önce olduğundan dünden itibaren planlamak yeterli
  const past = new Date(now.getTime() - 2 * 86400000);
  return planNotifications(data, past, null, 4, NATIVE_MAX).map((p) => p.id);
}

/**
 * Tüm bildirimleri yeniden planlar. Hata fırlatabilir; çağıran taraf kullanıcıya göstermeli.
 * Döndürülen sayı planlanan bildirim adedidir.
 *
 * Hava durumu beklenmez: önce eldeki tahminle hemen planlanır, tahmin eskiyse yenilenince
 * metinler tazelenir. Android'de izin yokken de planlanır; izin verildiği an çalışır.
 */
export async function rescheduleAll(data: AppData): Promise<number> {
  if (!notificationsSupported) return 0;
  // Kurulu zaman testi sonraki planlamalarda silinmesin
  const extra = pendingTest && pendingTest.at.getTime() > Date.now() ? [pendingTest] : [];
  const run = ++runId;
  const stale = () => run !== runId;
  await syncLiveShift(data);
  if (stale()) return 0;
  const n = data.settings.notifications;
  const useWeather = n.enabled && data.settings.weatherEnabled;
  const cached = useWeather ? await cachedForecast() : null;
  if (stale()) return 0;

  if (nativeReminders()) {
    const apply = (forecast: HourlyForecast | null) => {
      const now = new Date();
      const plan = [...planNotifications(data, now, forecast, NATIVE_DAYS_AHEAD, NATIVE_MAX), ...extra];
      const json = JSON.stringify(plan.map((p) => toNative(p, n.snoozeMinutes)));
      return CanliGorev!.setReminders(json, n.exactDelivery, validReminderIds(data, now));
    };
    const count = await apply(cached);
    if (useWeather) {
      void forecastForNotifications()
        .then((fresh) => (stale() || !fresh || sameForecast(fresh, cached) ? undefined : apply(fresh)))
        .catch(() => undefined);
    }
    return count;
  }

  await Notifications.cancelAllScheduledNotificationsAsync();
  const perm = await Notifications.getPermissionsAsync();
  if (stale() || !n.enabled || !perm.granted) return 0;
  const plan = [...planNotifications(data, new Date(), cached), ...extra];
  await ensureChannel();
  for (const p of plan) {
    await Notifications.scheduleNotificationAsync({
      identifier: p.id,
      content: { title: p.title, body: p.body, sound: p.style === 'sessiz' ? undefined : 'default' },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: p.at, channelId: CHANNEL_ID },
    });
  }
  return plan.length;
}

/** Android 12+ tam zamanlı alarm izni (Android 13+ USE_EXACT_ALARM ile otomatik verilir). */
export async function exactAlarmAllowed(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  try {
    const r = await Notifications.getExactAlarmPermissionsAsync();
    return r.granted;
  } catch {
    return false;
  }
}

/** İzin verilmemişse sistemin "Alarmlar ve hatırlatıcılar" ekranını açar. */
export async function requestExactAlarm(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  try {
    const r = await Notifications.requestExactAlarmPermissionsAsync();
    return r.granted;
  } catch {
    return false;
  }
}

/**
 * Örnek bildirimi hemen gösterir: ayarlardaki süre kadar sonra başlayan gerçek bir nöbet/görev
 * varmış gibi, saatler ve (açıksa) hava durumu ve buzlanma uyarısıyla.
 */
export async function sendTestNotification(
  data: AppData,
  style: NotificationStyle = 'standart',
  kind: 'nobet' | 'mesai' = 'nobet',
): Promise<void> {
  if (!notificationsSupported) throw new Error('Bildirimler yalnızca mobil cihazda desteklenir.');
  const ok = await requestPermission();
  if (!ok) throw new Error('Bildirim izni verilmedi. Telefon ayarlarından izin verebilirsiniz.');
  const item = await sampleNotification(data, style, kind, new Date());
  if (nativeReminders()) {
    CanliGorev!.showReminder(JSON.stringify(toNative(item, data.settings.notifications.snoozeMinutes)));
    return;
  }
  // Zamanlayıcı yerine hemen gösterilir (kesin olmayan zamanlayıcı dakikalarca gecikebilir)
  await Notifications.scheduleNotificationAsync({
    content: { title: item.title, body: item.body, sound: 'default' },
    trigger: null,
  });
}

/** Örnek bildirim içeriği (test edilebilir; tahmin verilmezse önbellekten okunur). */
export async function sampleNotification(
  data: AppData,
  style: NotificationStyle,
  kind: 'nobet' | 'mesai',
  now: Date,
  forecast?: HourlyForecast | null,
): Promise<PlannedNotification> {
  const n = data.settings.notifications;
  const type = kind === 'nobet' ? 'NOBET' : 'MESAI';
  const minutes = kind === 'nobet' ? n.nobetMinutes : n.mesaiMinutes;
  const t = data.settings.shiftTimes[type];
  const [sh, sm] = t.start.split(':').map(Number);
  const [eh, em] = t.end.split(':').map(Number);
  let dur = eh * 60 + em - (sh * 60 + sm);
  if (dur <= 0) dur += 24 * 60;
  // Başlangıç: şimdiden ayarlardaki süre kadar sonra, dakika başına yuvarlanmış
  const start = new Date(Math.ceil((now.getTime() + Math.max(minutes, 1) * 60000) / 60000) * 60000);
  const end = new Date(start.getTime() + dur * 60000);
  const f =
    forecast !== undefined
      ? forecast
      : data.settings.weatherEnabled
        ? await forecastForNotifications().catch(() => null)
        : null;
  const name = kind === 'nobet' ? 'Nöbet' : 'Mesai';
  const c = shiftColors[type];
  return {
    id: `test-${now.getTime()}`,
    date: toDateKey(start),
    title: minutes > 0 ? `${name} ${lead(minutes)}` : `${name} başlıyor`,
    ...shiftContent(name, start, end, f),
    at: now,
    kind,
    color: c.main,
    badge: kind === 'nobet' ? 'N' : 'M',
    style,
  };
}

/** Zamanlama doğruluğunu sınamak için 1 dakika sonrasına test hatırlatması kurar. */
export async function scheduleTimingTest(data: AppData, style: NotificationStyle): Promise<Date> {
  const ok = await requestPermission();
  if (!ok) throw new Error('Bildirim izni verilmedi. Telefon ayarlarından izin verebilirsiniz.');
  const at = new Date(Math.ceil((Date.now() + 60_000) / 60_000) * 60_000);
  pendingTest = {
    id: `zaman-testi-${at.getTime()}`,
    title: `Zaman testi ${formatClock(at)}`,
    summary: `Tam ${formatClock(at)} saatinde gelmeli`,
    body: `Bu bildirim tam ${formatClock(at)} saatinde gelmeli. Ekranı kapatıp bekleyin.`,
    at,
    kind: 'ozel',
    color: '#F5C451',
    badge: '!',
    style,
  };
  await rescheduleAll(data);
  return at;
}
