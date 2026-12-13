import * as Notifications from 'expo-notifications';
import { AndroidImportance, AndroidNotificationVisibility } from 'expo-notifications';
import { Platform } from 'react-native';
import type { AppData, NotificationStyle } from '@/types';
import CanliGorev from '../../modules/canli-gorev/src/CanliGorevModule';
import { dutyColors, shiftColors } from '@/theme/colors';
import { formatClock, formatDurationHuman, toDateKey } from './date';
import { fromLocalIso } from './duties';
import { syncLiveShift } from './liveSync';
import { occurrencesInRange } from './schedule';

const CHANNEL_ID = 'vardiya';
/** Android tek uygulama için zamanlanmış alarm sayısını sınırlar; güvenli pencere. */
const DAYS_AHEAD = 21;
const MAX_SCHEDULED = 60;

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
  body: string;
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

/** Saf fonksiyon: hangi bildirimlerin ne zaman gönderileceğini hesaplar (test edilebilir). */
export function planNotifications(data: AppData, now: Date): PlannedNotification[] {
  const n = data.settings.notifications;
  if (!n.enabled) return [];
  const plan: PlannedNotification[] = [];
  const from = toDateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
  const list = occurrencesInRange(data, from, DAYS_AHEAD + 1);
  const title = (label: string) => label.charAt(0) + label.slice(1).toLocaleLowerCase('tr-TR');

  for (const o of list) {
    const c = shiftColors[o.type];
    if (o.type === 'NOBET' && n.nobetBefore) {
      plan.push({
        id: `nobet-${o.date}`,
        title: n.nobetMinutes > 0 ? `Nöbet ${lead(n.nobetMinutes)}` : 'Nöbet başlıyor',
        body: `Nöbet ${range(o.start, o.end)}`,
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
        title: n.mesaiMinutes > 0 ? `${name} ${lead(n.mesaiMinutes)}` : `${name} başlıyor`,
        body: `${name} ${range(o.start, o.end)}`,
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
        title: 'İstirahat başladı',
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
        title: n.dutyMinutes > 0 ? `${name} ${lead(n.dutyMinutes)}` : `${name} başlıyor`,
        body: `${c.label} ${range(start, fromLocalIso(d.end))}`,
        at: new Date(start.getTime() - n.dutyMinutes * 60000),
        kind: 'gorev',
        color: c.main,
        badge: d.kind === 'NIZAMIYE' ? 'NZ' : d.kind === 'DEVRIYE' ? 'DV' : d.kind === 'YKN' ? 'YKN' : 'G',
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
    .slice(0, MAX_SCHEDULED);
}

const toNative = (p: PlannedNotification) => ({
  id: p.id,
  title: p.title,
  body: p.body,
  at: p.at.getTime(),
  kind: p.kind,
  color: p.color,
  style: p.style,
  badge: p.badge,
});

/** Android'de yerel modül (alarm saati kesinliği) kullanılabilir mi */
const nativeReminders = () => Platform.OS === 'android' && !!CanliGorev;

/**
 * Tüm bildirimleri yeniden planlar. Hata fırlatabilir; çağıran taraf kullanıcıya göstermeli.
 * Döndürülen sayı planlanan bildirim adedidir.
 */
export async function rescheduleAll(data: AppData, extra: PlannedNotification[] = []): Promise<number> {
  if (!notificationsSupported) return 0;
  await syncLiveShift(data);
  await Notifications.cancelAllScheduledNotificationsAsync();
  const n = data.settings.notifications;
  const perm = await Notifications.getPermissionsAsync();
  const plan = n.enabled && perm.granted ? [...planNotifications(data, new Date()), ...extra] : extra;

  if (nativeReminders()) {
    // Android: AlarmManager.setAlarmClock ile doğrudan; Doze/pil tasarrufunda ertelenmez
    return CanliGorev!.setReminders(JSON.stringify(plan.map(toNative)), n.exactDelivery);
  }

  if (!n.enabled || !perm.granted) return 0;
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

const STYLE_NAMES: Record<NotificationStyle, string> = { standart: 'Standart', alarm: 'Alarm', sessiz: 'Sessiz' };

/** Seçilen tarzda bildirimi hemen gösterir. */
export async function sendTestNotification(
  style: NotificationStyle = 'standart',
  kind: ReminderKind = 'nobet',
): Promise<void> {
  if (!notificationsSupported) throw new Error('Bildirimler yalnızca mobil cihazda desteklenir.');
  const ok = await requestPermission();
  if (!ok) throw new Error('Bildirim izni verilmedi. Telefon ayarlarından izin verebilirsiniz.');
  const item: PlannedNotification = {
    id: `test-${Date.now()}`,
    title: `Test: ${STYLE_NAMES[style]} bildirim`,
    body: 'Bildirimler çalışıyor. Akıllı saat veya bileklikte de bu yazı görünmeli.',
    at: new Date(),
    kind,
    color: kind === 'nobet' ? shiftColors.NOBET.main : shiftColors.MESAI.main,
    badge: kind === 'nobet' ? 'N' : 'M',
    style,
  };
  if (nativeReminders()) {
    CanliGorev!.showReminder(JSON.stringify(toNative(item)));
    return;
  }
  // Zamanlayıcı yerine hemen gösterilir (kesin olmayan zamanlayıcı dakikalarca gecikebilir)
  await Notifications.scheduleNotificationAsync({
    content: { title: item.title, body: item.body, sound: 'default' },
    trigger: null,
  });
}

/** Zamanlama doğruluğunu sınamak için 1 dakika sonrasına test hatırlatması kurar. */
export async function scheduleTimingTest(data: AppData, style: NotificationStyle): Promise<Date> {
  const ok = await requestPermission();
  if (!ok) throw new Error('Bildirim izni verilmedi. Telefon ayarlarından izin verebilirsiniz.');
  const at = new Date(Math.ceil((Date.now() + 60_000) / 60_000) * 60_000);
  await rescheduleAll(data, [
    {
      id: `zaman-testi-${at.getTime()}`,
      title: `Zaman testi ${formatClock(at)}`,
      body: `Bu bildirim tam ${formatClock(at)} saatinde gelmeli. Ekranı kapatıp bekleyin.`,
      at,
      kind: 'ozel',
      color: '#F5C451',
      badge: '!',
      style,
    },
  ]);
  return at;
}
