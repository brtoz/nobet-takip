package expo.modules.canligorev

import android.app.NotificationManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.PowerManager
import org.json.JSONObject
import android.provider.Settings
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * Devam eden görev için kalıcı "canlı" bildirim.
 * Android 16+ cihazlarda bildirim "Canlı Güncelleme" (promoted ongoing) olarak istenir ve
 * durum çubuğunda / kamera bölmesi yanındaki alanda görünebilir.
 */
class CanliGorevModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw IllegalStateException("React context yok")

  override fun definition() = ModuleDefinition {
    Name("CanliGorev")

    /** Android 16 (API 36) ve üstü: Canlı Güncelleme desteği */
    Function("supportsLiveUpdates") { Build.VERSION.SDK_INT >= 36 }

    /** Kullanıcı canlı güncellemeleri bu uygulama için kapatmadıysa true */
    Function("canPostPromoted") {
      if (Build.VERSION.SDK_INT >= 36) {
        context.getSystemService(NotificationManager::class.java).canPostPromotedNotifications()
      } else {
        false
      }
    }

    /** Görev listesini kaydeder, sıradaki başlangıç alarmını kurar ve süren görev varsa bildirimi gösterir. */
    AsyncFunction("setSchedule") { itemsJson: String ->
      LiveShiftStore.save(context, itemsJson)
      LiveShiftScheduler.refresh(context)
    }

    /**
     * Hatırlatmaları kaydeder; yalnızca değişen alarmlara dokunur. Kurulu alarm sayısı döner.
     * validIds: hâlâ geçerli hatırlatma kimlikleri; listede olmayanların ertelemesi iptal edilir.
     */
    AsyncFunction("setReminders") { itemsJson: String, exact: Boolean, validIds: List<String> ->
      ReminderStore.save(context, itemsJson)
      ReminderStore.setExact(context, exact)
      ReminderScheduler.pruneSnoozes(context, validIds.toSet())
      ReminderScheduler.sync(context)
    }

    /** Tek bir hatırlatmayı hemen gösterir (test ve tarz önizlemesi) */
    Function("showReminder") { itemJson: String ->
      ReminderStore.parse(JSONObject(itemJson))?.let { ReminderNotifier.show(context, it) }
    }

    /** Uygulama pil optimizasyonundan muaf mı (arka planda alarmlar kısıtlanmaz) */
    Function("batteryUnrestricted") {
      val pm = context.getSystemService(PowerManager::class.java)
      pm?.isIgnoringBatteryOptimizations(context.packageName) ?: false
    }

    AsyncFunction("clear") {
      LiveShiftStore.save(context, "[]")
      LiveShiftStore.clearDismissed(context)
      LiveShiftScheduler.refresh(context)
    }

    /** Canlı güncelleme ayar sayfası (Android 16+), yoksa uygulamanın bildirim ayarları */
    Function("openSettings") {
      val intent = if (Build.VERSION.SDK_INT >= 36) {
        Intent(Settings.ACTION_APP_NOTIFICATION_PROMOTION_SETTINGS)
          .putExtra(Settings.EXTRA_APP_PACKAGE, context.packageName)
      } else {
        Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
          .putExtra(Settings.EXTRA_APP_PACKAGE, context.packageName)
      }
      intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      try {
        context.startActivity(intent)
      } catch (e: Exception) {
        context.startActivity(
          Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:${context.packageName}"))
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        )
      }
    }
  }
}
