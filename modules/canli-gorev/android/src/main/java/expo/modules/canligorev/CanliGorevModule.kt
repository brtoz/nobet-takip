package expo.modules.canligorev

import android.app.NotificationManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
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

    /** Görev listesini kaydeder, başlangıç alarmlarını kurar ve şu an süren görev varsa bildirimi gösterir. */
    AsyncFunction("setSchedule") { itemsJson: String ->
      LiveShiftStore.save(context, itemsJson)
      LiveShiftScheduler.rescheduleAll(context)
    }

    /** Hatırlatmaları kaydeder ve alarm saati kesinliğinde kurar. Kurulan sayı döner. */
    AsyncFunction("setReminders") { itemsJson: String, exact: Boolean ->
      ReminderStore.save(context, itemsJson)
      ReminderScheduler.rescheduleAll(context, exact)
    }

    /** Tek bir hatırlatmayı hemen gösterir (test ve tarz önizlemesi) */
    Function("showReminder") { itemJson: String ->
      ReminderStore.parse(JSONObject(itemJson))?.let { ReminderNotifier.show(context, it) }
    }

    /**
     * Doğrudan titreşim motoru. Sistemin "dokunma titreşimi" ayarı kapalı olsa da hissedilir
     * (performHapticFeedback bu ayar kapalıyken sessizce hiçbir şey yapmaz).
     */
    Function("vibrate") { durationMs: Int, amplitude: Int ->
      val vib: Vibrator? = if (Build.VERSION.SDK_INT >= 31) {
        context.getSystemService(VibratorManager::class.java)?.defaultVibrator
      } else {
        @Suppress("DEPRECATION")
        context.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
      }
      if (vib != null && vib.hasVibrator()) {
        val amp = if (vib.hasAmplitudeControl()) amplitude.coerceIn(1, 255) else VibrationEffect.DEFAULT_AMPLITUDE
        vib.vibrate(VibrationEffect.createOneShot(durationMs.toLong().coerceIn(5, 500), amp))
        true
      } else {
        false
      }
    }

    AsyncFunction("clear") {
      LiveShiftStore.save(context, "[]")
      LiveShiftScheduler.rescheduleAll(context)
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
