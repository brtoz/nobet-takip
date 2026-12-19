import * as Application from 'expo-application';
import * as IntentLauncher from 'expo-intent-launcher';
import { Platform } from 'react-native';
import CanliGorev from '../../modules/canli-gorev/src/CanliGorevModule';

/**
 * Pil optimizasyonundan muaf tutma isteği açar. Bazı üreticiler (Xiaomi, Samsung, Huawei)
 * arka plandaki alarmları geciktirir; muafiyet bildirimlerin zamanında gelmesine yardım eder.
 */
export async function openBatteryOptimization(): Promise<void> {
  if (Platform.OS !== 'android') return;
  const pkg = Application.applicationId ?? 'com.nobettakip.app';
  try {
    await IntentLauncher.startActivityAsync(IntentLauncher.ActivityAction.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, {
      data: `package:${pkg}`,
    });
  } catch {
    try {
      await IntentLauncher.startActivityAsync(IntentLauncher.ActivityAction.IGNORE_BATTERY_OPTIMIZATION_SETTINGS);
    } catch {
      await IntentLauncher.startActivityAsync(IntentLauncher.ActivityAction.APPLICATION_DETAILS_SETTINGS, {
        data: `package:${pkg}`,
      });
    }
  }
}

/** Üreticinin "otomatik başlatma" ekranı (Xiaomi/Redmi/POCO, Oppo, Vivo, Huawei). */
const AUTOSTART: [string, string][] = [
  ['com.miui.securitycenter', 'com.miui.permcenter.autostart.AutoStartManagementActivity'],
  ['com.coloros.safecenter', 'com.coloros.safecenter.permission.startup.StartupAppListActivity'],
  ['com.vivo.permissionmanager', 'com.vivo.permissionmanager.activity.BgStartUpManagerActivity'],
  ['com.huawei.systemmanager', 'com.huawei.systemmanager.startupmgr.ui.StartupNormalAppListActivity'],
];

/**
 * Xiaomi gibi cihazlarda uygulama kapatılınca alarmlar silinebilir; otomatik başlatma izni bunu önler.
 * Bulunamazsa uygulama ayrıntıları açılır. Açılan ekranın adını döner.
 */
export async function openAutostart(): Promise<'autostart' | 'app'> {
  if (Platform.OS !== 'android') return 'app';
  for (const [packageName, className] of AUTOSTART) {
    try {
      await IntentLauncher.startActivityAsync('android.intent.action.MAIN', { packageName, className });
      return 'autostart';
    } catch {
      // bu üreticinin ekranı yok, sıradakini dene
    }
  }
  await IntentLauncher.startActivityAsync(IntentLauncher.ActivityAction.APPLICATION_DETAILS_SETTINGS, {
    data: `package:${Application.applicationId ?? 'com.nobettakip.app'}`,
  });
  return 'app';
}

/** Android'in bu uygulamaya ait bildirim ayarları: tür başına ses ve titreşim buradan değiştirilir. */
export async function openNotificationSettings(): Promise<void> {
  if (Platform.OS !== 'android') return;
  const pkg = Application.applicationId ?? 'com.nobettakip.app';
  try {
    await IntentLauncher.startActivityAsync('android.settings.APP_NOTIFICATION_SETTINGS', {
      extra: { 'android.provider.extra.APP_PACKAGE': pkg },
    });
  } catch {
    await IntentLauncher.startActivityAsync(IntentLauncher.ActivityAction.APPLICATION_DETAILS_SETTINGS, {
      data: `package:${pkg}`,
    });
  }
}

/** Uygulama pil optimizasyonundan muaf mı; bilinmiyorsa null. */
export function batteryUnrestricted(): boolean | null {
  if (Platform.OS !== 'android' || !CanliGorev) return null;
  try {
    return CanliGorev.batteryUnrestricted();
  } catch {
    return null;
  }
}
