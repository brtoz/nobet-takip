package expo.modules.canligorev

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/** Görev başlangıç/ilerleme alarmları. */
class LiveShiftReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    if (intent.action == ACTION_DISMISSED) {
      // Kullanıcı bildirimi kaydırıp kapattı: aynı görev için yeniden çıkarma
      intent.getStringExtra(EXTRA_KEY)?.let { LiveShiftStore.addDismissed(context, it) }
      return
    }
    LiveShiftScheduler.refresh(context)
  }
}

const val ACTION_DISMISSED = "expo.modules.canligorev.KAPATILDI"
const val EXTRA_KEY = "key"

/** Telefon yeniden başlatıldığında veya uygulama güncellendiğinde alarmları yeniden kurar. */
class LiveShiftBootReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    when (intent.action) {
      Intent.ACTION_BOOT_COMPLETED,
      Intent.ACTION_MY_PACKAGE_REPLACED,
      "android.intent.action.QUICKBOOT_POWERON" -> {
        val updated = intent.action == Intent.ACTION_MY_PACKAGE_REPLACED
        if (updated) LiveShiftScheduler.cancelLegacy(context)
        LiveShiftScheduler.refresh(context)
        ReminderScheduler.restore(context, showMissed = !updated)
      }
    }
  }
}
