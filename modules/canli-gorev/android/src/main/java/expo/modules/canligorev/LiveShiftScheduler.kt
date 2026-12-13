package expo.modules.canligorev

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build

/** Görev başlangıçlarında ve görev sürerken ilerleme güncellemesi için alarmlar kurar. */
object LiveShiftScheduler {
  const val ACTION_START = "expo.modules.canligorev.START"
  const val ACTION_TICK = "expo.modules.canligorev.TICK"
  private const val MAX_ALARMS = 30
  private const val TICK_MS = 15 * 60 * 1000L
  private const val TICK_REQUEST = 9000

  private fun pending(context: Context, action: String, request: Int): PendingIntent =
    PendingIntent.getBroadcast(
      context,
      request,
      Intent(context, LiveShiftReceiver::class.java).setAction(action),
      PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
    )

  private fun setExact(context: Context, at: Long, op: PendingIntent) {
    val am = context.getSystemService(AlarmManager::class.java)
    val exact = Build.VERSION.SDK_INT < Build.VERSION_CODES.S || am.canScheduleExactAlarms()
    if (exact) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, op)
    else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, op)
  }

  /** Eski alarmları iptal edip listeden yenilerini kurar; süren görev varsa bildirimi hemen gösterir. */
  fun rescheduleAll(context: Context) {
    val am = context.getSystemService(AlarmManager::class.java)
    for (i in 0 until MAX_ALARMS) am.cancel(pending(context, ACTION_START, i))
    am.cancel(pending(context, ACTION_TICK, TICK_REQUEST))

    val now = System.currentTimeMillis()
    LiveShiftStore.load(context).filter { it.startMs > now }.take(MAX_ALARMS).forEachIndexed { i, s ->
      setExact(context, s.startMs, pending(context, ACTION_START, i))
    }
    refresh(context)
  }

  /** Süren görevin bildirimini gösterir/günceller, yoksa kaldırır; sürüyorsa bir sonraki güncellemeyi kurar. */
  fun refresh(context: Context) {
    val now = System.currentTimeMillis()
    val cur = LiveShiftStore.current(context, now)
    if (cur == null) {
      LiveShiftNotifier.cancel(context)
      return
    }
    LiveShiftNotifier.show(context, cur, now)
    val next = minOf(now + TICK_MS, cur.endMs + 1000)
    // İlerleme çubuğu için kesin olmayan alarm yeterli (pil dostu)
    context.getSystemService(AlarmManager::class.java)
      .setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next, pending(context, ACTION_TICK, TICK_REQUEST))
  }
}
