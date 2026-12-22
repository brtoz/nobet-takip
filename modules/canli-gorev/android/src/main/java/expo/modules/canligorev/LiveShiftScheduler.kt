package expo.modules.canligorev

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build

/**
 * Canlı bildirimin alarmları. Aynı anda en fazla iki alarm kurulur: sıradaki görevin başlangıcı
 * ve süren görevin ilerleme güncellemesi. Alarm çalınca liste cihazdaki kayıttan ileri sarılır.
 */
object LiveShiftScheduler {
  const val ACTION_START = "expo.modules.canligorev.START"
  const val ACTION_TICK = "expo.modules.canligorev.TICK"
  /** 1.0.13 ve öncesi her görev için ayrı alarm kuruyordu; güncellemede temizlenir */
  private const val LEGACY_ALARMS = 30
  private const val TICK_MS = 15 * 60 * 1000L
  private const val START_REQUEST = 0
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

  /** Güncellemeden sonra eski sürümün kurduğu alarmları siler. */
  fun cancelLegacy(context: Context) {
    val am = context.getSystemService(AlarmManager::class.java)
    for (i in LEGACY_ALARMS - 1 downTo 1) am.cancel(pending(context, ACTION_START, i))
  }

  /** Süren görevin bildirimini gösterir/günceller, yoksa kaldırır; sıradaki alarmları kurar. */
  fun refresh(context: Context) {
    val am = context.getSystemService(AlarmManager::class.java)
    val now = System.currentTimeMillis()
    val items = LiveShiftStore.load(context)
    val cur = items.filter { it.startMs <= now && now < it.endMs }.maxByOrNull { it.startMs }

    val start = pending(context, ACTION_START, START_REQUEST)
    val next = items.firstOrNull { it.startMs > now }
    if (next != null) setExact(context, next.startMs, start) else am.cancel(start)

    val tick = pending(context, ACTION_TICK, TICK_REQUEST)
    if (cur == null) {
      am.cancel(tick)
      LiveShiftNotifier.cancel(context)
      return
    }
    LiveShiftNotifier.show(context, cur, now)
    // İlerleme çubuğu için kesin olmayan alarm yeterli (pil dostu)
    am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, minOf(now + TICK_MS, cur.endMs + 1000), tick)
  }
}
