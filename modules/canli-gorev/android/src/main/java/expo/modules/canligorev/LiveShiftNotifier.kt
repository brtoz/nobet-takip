package expo.modules.canligorev

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.text.format.DateFormat
import java.util.Date

/** Canlı görev bildirimini oluşturur. */
object LiveShiftNotifier {
  private const val CHANNEL_ID = "canli-gorev"
  private const val NOTIFICATION_ID = 4711
  private const val EXTRA_SIG = "canligorev.imza"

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

  /** Kullanıcı kaydırıp kapatırsa aynı görev için yeniden gösterilmez. */
  private fun dismissIntent(context: Context, s: LiveShift): PendingIntent = PendingIntent.getBroadcast(
    context, 1,
    // Her görevin yayını ayrı olsun: biten görevinki yenisini kapatmış saymasın
    Intent(context, LiveShiftReceiver::class.java).setAction(ACTION_DISMISSED).putExtra(EXTRA_KEY, s.key)
      .setData(Uri.fromParts("canligorev", s.key, null)),
    PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
  )

  fun show(context: Context, s: LiveShift, now: Long) {
    if (LiveShiftStore.isDismissed(context, s.key)) return
    val total = (s.endMs - s.startMs).coerceAtLeast(1)
    val pct = (((now - s.startMs).toDouble() / total) * 100).toInt().coerceIn(0, 100)
    val nm = context.getSystemService(NotificationManager::class.java)
    // Görünen hiçbir şey değişmediyse sistemi bildirimi yeniden çizmeye zorlama
    val sig = "${s.key}|${s.title}|$pct|${s.seconds}"
    if (nm.activeNotifications.any { it.id == NOTIFICATION_ID && it.notification.extras.getString(EXTRA_SIG) == sig }) return
    ensureChannel(context)

    val endText = DateFormat.getTimeFormat(context).format(Date(s.endMs))

    // Kilit ekranında ayrıntı gizlenir
    val public = Notification.Builder(context, CHANNEL_ID)
      .setSmallIcon(smallIcon(context))
      .setContentTitle("Görev devam ediyor")
      .build()

    val b = Notification.Builder(context, CHANNEL_ID)
      .setSmallIcon(smallIcon(context))
      .setContentTitle(s.title)
      .setContentText(if (s.seconds) "Kalan süre · %$pct" else "Bitiş $endText · %$pct")
      .setColor(s.color)
      .setOngoing(true)
      .setOnlyAlertOnce(true)
      .setCategory(Notification.CATEGORY_PROGRESS)
      .setVisibility(Notification.VISIBILITY_PRIVATE)
      .setPublicVersion(public)
      .setTimeoutAfter((s.endMs - now).coerceAtLeast(1000))
      .setDeleteIntent(dismissIntent(context, s))
      .addExtras(Bundle().apply { putString(EXTRA_SIG, sig) })
    if (s.seconds) {
      // Bitiş anına geri sayan kronometre
      b.setWhen(s.endMs).setShowWhen(true).setUsesChronometer(true).setChronometerCountDown(true)
    } else {
      b.setShowWhen(false)
    }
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

    nm.notify(NOTIFICATION_ID, b.build())
  }

  fun cancel(context: Context) {
    context.getSystemService(NotificationManager::class.java).cancel(NOTIFICATION_ID)
  }
}
