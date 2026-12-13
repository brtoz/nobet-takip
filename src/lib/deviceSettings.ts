import * as Application from 'expo-application';
import * as IntentLauncher from 'expo-intent-launcher';
import { Platform } from 'react-native';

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
