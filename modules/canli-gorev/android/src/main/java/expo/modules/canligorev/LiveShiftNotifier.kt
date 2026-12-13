package expo.modules.canligorev

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.os.Build

/** Canlı görev bildirimini oluşturur. */
object LiveShiftNotifier {
  private const val CHANNEL_ID = "canli-gorev"
  private const val NOTIFICATION_ID = 4711

  private fun ensureChannel(context: Context) {
    val nm = context.getSystemService(NotificationManager::class.java)
    if (nm.getNotificationChannel(CHANNEL_ID) != null) return
    // Canlı güncellemeler MIN önem düzeyinde gösterilmez; ses/titreşim yok
    val ch = NotificationChannel(CHANNEL_ID, "Canlı görev durumu", NotificationManager.IMPORTANCE_DEFAULT).apply {
      description = "Devam eden görevin kalan süresi"
      setSound(null, null)
      enableVibration(false)
      setShowBadge(false)
      lockscreenVisibility = Notification.VISIBILITY_PRIVATE
    }
    nm.createNotificationChannel(ch)
  }

  private fun smallIcon(context: Context): Int {
    val id = context.resources.getIdentifier("notification_icon", "drawable", context.packageName)
    return if (id != 0) id else context.applicationInfo.icon
  }

  private fun contentIntent(context: Context): PendingIntent? {
    val launch = context.packageManager.getLaunchIntentForPackage(context.packageName) ?: return null
    return PendingIntent.getActivity(
      context, 0, launch, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
    )
  }

  fun show(context: Context, s: LiveShift, now: Long) {
    ensureChannel(context)
    val total = (s.endMs - s.startMs).coerceAtLeast(1)
    val pct = (((now - s.startMs).toDouble() / total) * 100).toInt().coerceIn(0, 100)

    // Kilit ekranında ayrıntı gizlenir
    val public = Notification.Builder(context, CHANNEL_ID)
      .setSmallIcon(smallIcon(context))
      .setContentTitle("Görev devam ediyor")
      .build()

    val b = Notification.Builder(context, CHANNEL_ID)
      .setSmallIcon(smallIcon(context))
      .setContentTitle(s.title)
      .setContentText("Bitişe kalan süre · %$pct tamamlandı")
      .setColor(s.color)
      .setOngoing(true)
      .setOnlyAlertOnce(true)
      .setCategory(Notification.CATEGORY_PROGRESS)
      .setVisibility(Notification.VISIBILITY_PRIVATE)
      .setPublicVersion(public)
      // Bitiş anına geri sayan kronometre (durum çubuğundaki yongada da görünür)
      .setWhen(s.endMs)
      .setShowWhen(true)
      .setUsesChronometer(true)
      .setChronometerCountDown(true)
      .setTimeoutAfter((s.endMs - now).coerceAtLeast(1000))
    contentIntent(context)?.let { b.setContentIntent(it) }

    if (Build.VERSION.SDK_INT >= 36) {
      b.setStyle(
        Notification.ProgressStyle()
          .setStyledByProgress(true)
          .setProgressSegments(listOf(Notification.ProgressStyle.Segment(100).setColor(s.color)))
          .setProgress(pct)
      )
      // Android 16 "Canlı Güncelleme": durum çubuğu / kamera bölmesi alanında öne çıkarılır
      b.setRequestPromotedOngoing(true)
      if (s.label.isNotEmpty()) b.setShortCriticalText(s.label)
    } else {
      b.setProgress(100, pct, false)
    }

    context.getSystemService(NotificationManager::class.java).notify(NOTIFICATION_ID, b.build())
  }

  fun cancel(context: Context) {
    context.getSystemService(NotificationManager::class.java).cancel(NOTIFICATION_ID)
  }
}
