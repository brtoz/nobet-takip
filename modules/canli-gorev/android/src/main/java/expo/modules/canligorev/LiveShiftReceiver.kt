package expo.modules.canligorev

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/** Görev başlangıç/ilerleme alarmları. */
class LiveShiftReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    LiveShiftScheduler.refresh(context)
  }
}

/** Telefon yeniden başlatıldığında veya uygulama güncellendiğinde alarmları yeniden kurar. */
class LiveShiftBootReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    when (intent.action) {
      Intent.ACTION_BOOT_COMPLETED,
      Intent.ACTION_MY_PACKAGE_REPLACED,
      "android.intent.action.QUICKBOOT_POWERON" -> {
        LiveShiftScheduler.rescheduleAll(context)
        ReminderScheduler.rescheduleAll(context)
      }
    }
  }
}
