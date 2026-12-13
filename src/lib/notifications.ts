import * as Notifications from 'expo-notifications';
import { AndroidImportance, AndroidNotificationVisibility } from 'expo-notifications';
import { Platform } from 'react-native';
import type { AppData, ShiftOccurrence } from '@/types';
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

export interface PlannedNotification {
  id: string;
  title: string;
  body: string;
  at: Date;
}

/** Saf fonksiyon: hangi bildirimlerin ne zaman gönderileceğini hesaplar (test edilebilir). */
export function planNotifications(data: AppData, now: Date): PlannedNotification[] {
  const n = data.settings.notifications;
  if (!n.enabled) return [];
  const plan: PlannedNotification[] = [];
  const from = toDateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
  const list = occurrencesInRange(data, from, DAYS_AHEAD + 1);

  const describe = (o: ShiftOccurrence) =>
    `${formatClock(o.start)} – ${formatClock(o.end)} (${formatDurationHuman(Math.round((o.end.getTime() - o.start.getTime()) / 60000))})`;

  for (const o of list) {
    const label = shiftColors[o.type].label;
    if (o.type === 'NOBET' && n.nobetBefore) {
      plan.push({
        id: `nobet-${o.date}`,
        title: `🛡️ ${label} yaklaşıyor`,
        body: `${n.nobetMinutes > 0 ? `${formatDurationHuman(n.nobetMinutes)} sonra` : 'Şimdi'} nöbetiniz başlıyor: ${describe(o)}`,
        at: new Date(o.start.getTime() - n.nobetMinutes * 60000),
      });
    }
    if ((o.type === 'MESAI' || o.type === 'GUNDUZ' || o.type === 'GECE') && n.mesaiBefore) {
      const what = o.type === 'MESAI' ? 'mesainiz' : `${label.toLocaleLowerCase('tr-TR')} vardiyanız`;
      const emoji = o.type === 'MESAI' ? '💼' : o.type === 'GUNDUZ' ? '☀️' : '🌙';
      plan.push({
        id: `mesai-${o.date}`,
        title: `${emoji} ${label} yaklaşıyor`,
        body: `${n.mesaiMinutes > 0 ? `${formatDurationHuman(n.mesaiMinutes)} sonra` : 'Şimdi'} ${what} başlıyor: ${describe(o)}`,
        at: new Date(o.start.getTime() - n.mesaiMinutes * 60000),
      });
    }
    if (o.type === 'ISTIRAHAT' && n.istirahatStart) {
      plan.push({
        id: `istirahat-${o.date}`,
        title: `🛏️ ${label} başladı`,
        body: `İyi dinlenmeler! İstirahatiniz ${formatClock(o.end)} saatine kadar sürecek.`,
        at: o.start,
      });
    }
  }
  if (n.dutyBefore) {
    for (const d of data.duties) {
      const start = fromLocalIso(d.start);
      const c = dutyColors[d.kind];
      plan.push({
        id: `gorev-${d.id}`,
        title: `📋 ${c.label} yaklaşıyor`,
        body: `${n.dutyMinutes > 0 ? `${formatDurationHuman(n.dutyMinutes)} sonra` : 'Şimdi'} göreviniz başlıyor: ${formatClock(start)} – ${formatClock(fromLocalIso(d.end))}`,
        at: new Date(start.getTime() - n.dutyMinutes * 60000),
      });
    }
  }
  if (n.customReminders) {
    for (const r of data.reminders) {
      if (!r.enabled) continue;
      plan.push({ id: `ozel-${r.id}`, title: '⏰ Hatırlatma', body: r.title, at: new Date(r.at) });
    }
  }
  return plan
    .filter((p) => p.at.getTime() > now.getTime() + 5000)
    .sort((a, b) => a.at.getTime() - b.at.getTime())
    .slice(0, MAX_SCHEDULED);
}

/**
 * Tüm bildirimleri yeniden planlar. Hata fırlatabilir; çağıran taraf kullanıcıya göstermeli.
 * Döndürülen sayı planlanan bildirim adedidir.
 */
export async function rescheduleAll(data: AppData): Promise<number> {
  if (!notificationsSupported) return 0;
  await syncLiveShift(data);
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!data.settings.notifications.enabled) return 0;
  const perm = await Notifications.getPermissionsAsync();
  if (!perm.granted) return 0;
  await ensureChannel();
  const plan = planNotifications(data, new Date());
  // Tam zamanlı alarm izni yoksa Android bildirimi dakikalarca geciktirebilir (Doze / pil tasarrufu)
  const exact = data.settings.notifications.exactDelivery && (await exactAlarmAllowed());
  for (const p of plan) {
    await Notifications.scheduleNotificationAsync({
      identifier: p.id,
      content: {
        title: p.title,
        body: p.body,
        sound: 'default',
        priority: Notifications.AndroidNotificationPriority.MAX,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: p.at,
        channelId: CHANNEL_ID,
        ...(Platform.OS === 'android' ? { delivery: exact ? ('alarmClock' as const) : ('bestEffort' as const) } : {}),
      },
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

export async function sendTestNotification(): Promise<void> {
  if (!notificationsSupported) throw new Error('Bildirimler yalnızca mobil cihazda desteklenir.');
  const ok = await requestPermission();
  if (!ok) throw new Error('Bildirim izni verilmedi. Telefon ayarlarından izin verebilirsiniz.');
  await Notifications.scheduleNotificationAsync({
    content: { title: '✅ Nöbet Takip', body: 'Bildirimler sorunsuz çalışıyor.', sound: 'default' },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 3, channelId: CHANNEL_ID },
  });
}
