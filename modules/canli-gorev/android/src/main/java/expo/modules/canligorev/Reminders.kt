package expo.modules.canligorev

import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Typeface
import android.media.AudioAttributes
import android.media.RingtoneManager
import android.os.Build
import org.json.JSONArray
import org.json.JSONObject

/**
 * Zamanlanmış hatırlatma. Expo bildirim kütüphanesi yerine doğrudan AlarmManager.setAlarmClock
 * kullanılır: Doze / pil tasarrufu modunda ertelenmez, tam dakikasında tetiklenir.
 */
data class Reminder(
  val id: String,
  val title: String,
  val body: String,
  val at: Long,
  /** nobet | mesai | istirahat | gorev | ozel */
  val kind: String,
  val color: Int,
  /** standart | alarm | sessiz */
  val style: String,
  /** Büyük simgede görünen kısa etiket (ör. "N", "YKN") */
  val badge: String,
)

object ReminderStore {
  private const val PREFS = "hatirlatma"
  private const val KEY = "items"
  private const val KEY_COUNT = "alarm_count"

  private fun prefs(context: Context) = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

  fun save(context: Context, json: String) = prefs(context).edit().putString(KEY, json).apply()

  fun load(context: Context): List<Reminder> {
    val raw = prefs(context).getString(KEY, "[]") ?: "[]"
    return try {
      val arr = JSONArray(raw)
      (0 until arr.length()).mapNotNull { i -> parse(arr.optJSONObject(i)) }
    } catch (e: Exception) {
      emptyList()
    }
  }

  fun parse(o: JSONObject?): Reminder? {
    if (o == null) return null
    val color = try {
      Color.parseColor(o.optString("color", "#FF1F1F"))
    } catch (e: Exception) {
      Color.RED
    }
    return Reminder(
      id = o.optString("id"),
      title = o.optString("title"),
      body = o.optString("body"),
      at = o.optLong("at"),
      kind = o.optString("kind", "ozel"),
      color = color,
      style = o.optString("style", "standart"),
      badge = o.optString("badge", ""),
    )
  }

  fun alarmCount(context: Context) = prefs(context).getInt(KEY_COUNT, 0)
  fun setAlarmCount(context: Context, n: Int) = prefs(context).edit().putInt(KEY_COUNT, n).apply()
}

object ReminderScheduler {
  const val ACTION_FIRE = "expo.modules.canligorev.HATIRLATMA"
  const val ACTION_DISMISS = "expo.modules.canligorev.SUSTUR"
  const val EXTRA_ID = "id"
  private const val BASE_REQUEST = 20000
  const val MAX = 64

  private fun firePending(context: Context, index: Int, id: String?): PendingIntent {
    val intent = Intent(context, ReminderReceiver::class.java).setAction(ACTION_FIRE)
    if (id != null) intent.putExtra(EXTRA_ID, id)
    return PendingIntent.getBroadcast(
      context, BASE_REQUEST + index, intent,
      PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
    )
  }

  fun canExact(context: Context): Boolean {
    val am = context.getSystemService(AlarmManager::class.java)
    return Build.VERSION.SDK_INT < Build.VERSION_CODES.S || am.canScheduleExactAlarms()
  }

  /** Eski alarmları iptal eder, gelecekteki hatırlatmaları kurar. Kurulan alarm sayısını döner. */
  fun rescheduleAll(context: Context, exact: Boolean = true): Int {
    val am = context.getSystemService(AlarmManager::class.java)
    val old = maxOf(ReminderStore.alarmCount(context), MAX)
    for (i in 0 until old) am.cancel(firePending(context, i, null))

    val now = System.currentTimeMillis()
    val items = ReminderStore.load(context).filter { it.at > now }.sortedBy { it.at }.take(MAX)
    val useExact = exact && canExact(context)
    val show = ReminderNotifier.contentIntent(context)
    items.forEachIndexed { i, r ->
      val op = firePending(context, i, r.id)
      when {
        // Alarm saati: Doze'dan muaf, en güvenilir yöntem (durum çubuğunda saat simgesi görünebilir)
        useExact && show != null -> am.setAlarmClock(AlarmManager.AlarmClockInfo(r.at, show), op)
        useExact -> am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, r.at, op)
        else -> am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, r.at, op)
      }
    }
    ReminderStore.setAlarmCount(context, items.size)
    return items.size
  }
}

object ReminderNotifier {
  private const val PUBLIC_TITLE = "Nöbet Takip hatırlatması"

  /** Tür başına titreşim deseni: nöbet uzun-uzun, mesai kısa-kısa, istirahat tek yumuşak, görev üçlü */
  private fun vibration(kind: String): LongArray = when (kind) {
    "nobet" -> longArrayOf(0, 600, 250, 600, 250, 600)
    "mesai" -> longArrayOf(0, 200, 150, 200)
    "istirahat" -> longArrayOf(0, 300)
    "gorev" -> longArrayOf(0, 150, 100, 150, 100, 150)
    else -> longArrayOf(0, 250, 200, 250)
  }

  private fun kindName(kind: String) = when (kind) {
    "nobet" -> "Nöbet"
    "mesai" -> "Mesai ve vardiya"
    "istirahat" -> "İstirahat"
    "gorev" -> "Görevler"
    else -> "Özel hatırlatmalar"
  }

  private fun styleName(style: String) = when (style) {
    "alarm" -> "alarm"
    "sessiz" -> "sessiz"
    else -> "standart"
  }

  /** Kanal ayarları oluşturulduktan sonra değiştirilemez; her tür ve tarz için ayrı kanal. */
  fun channelId(context: Context, kind: String, style: String): String {
    val id = "hatirlatma_${kind}_${styleName(style)}"
    val nm = context.getSystemService(NotificationManager::class.java)
    if (nm.getNotificationChannel(id) != null) return id
    val importance = if (style == "sessiz") NotificationManager.IMPORTANCE_LOW else NotificationManager.IMPORTANCE_HIGH
    val suffix = when (style) {
      "alarm" -> " (alarm)"
      "sessiz" -> " (sessiz)"
      else -> ""
    }
    val ch = NotificationChannel(id, kindName(kind) + suffix, importance).apply {
      description = "${kindName(kind)} hatırlatmaları"
      lockscreenVisibility = Notification.VISIBILITY_PRIVATE
      enableLights(true)
      lightColor = Color.RED
      when (style) {
        "sessiz" -> {
          setSound(null, null)
          enableVibration(false)
        }
        "alarm" -> {
          val uri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)
            ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)
          setSound(
            uri,
            AudioAttributes.Builder()
              .setUsage(AudioAttributes.USAGE_ALARM)
              .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
              .build(),
          )
          enableVibration(true)
          vibrationPattern = longArrayOf(0, 800, 400, 800, 400, 800)
          setBypassDnd(true)
        }
        else -> {
          enableVibration(true)
          vibrationPattern = vibration(kind)
        }
      }
    }
    nm.createNotificationChannel(ch)
    return id
  }

  fun contentIntent(context: Context): PendingIntent? {
    val launch = context.packageManager.getLaunchIntentForPackage(context.packageName) ?: return null
    launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED)
    return PendingIntent.getActivity(
      context, 1, launch, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
    )
  }

  private fun smallIcon(context: Context): Int {
    val id = context.resources.getIdentifier("notification_icon", "drawable", context.packageName)
    return if (id != 0) id else context.applicationInfo.icon
  }

  /** Türün renginde, kısa etiketli yuvarlak büyük simge */
  private fun badgeBitmap(context: Context, color: Int, text: String): Bitmap {
    val size = (64 * context.resources.displayMetrics.density).toInt().coerceAtLeast(96)
    val bmp = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888)
    val c = Canvas(bmp)
    val p = Paint(Paint.ANTI_ALIAS_FLAG)
    p.color = color
    c.drawCircle(size / 2f, size / 2f, size / 2f, p)
    p.color = Color.WHITE
    p.typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
    p.textAlign = Paint.Align.CENTER
    p.textSize = size * (if (text.length > 2) 0.3f else 0.42f)
    val y = size / 2f - (p.descent() + p.ascent()) / 2f
    c.drawText(text.ifEmpty { "!" }, size / 2f, y, p)
    return bmp
  }

  fun show(context: Context, r: Reminder) {
    val nm = context.getSystemService(NotificationManager::class.java)
    val channel = channelId(context, r.kind, r.style)
    val notifId = 50000 + (r.id.hashCode() and 0x7FFF)

    val public = Notification.Builder(context, channel)
      .setSmallIcon(smallIcon(context))
      .setContentTitle(PUBLIC_TITLE)
      .build()

    val b = Notification.Builder(context, channel)
      .setSmallIcon(smallIcon(context))
      .setLargeIcon(badgeBitmap(context, r.color, r.badge))
      .setColor(r.color)
      .setContentTitle(r.title)
      .setContentText(r.body)
      .setStyle(Notification.BigTextStyle().bigText(r.body))
      .setSubText(kindName(r.kind))
      .setWhen(r.at)
      .setShowWhen(true)
      .setAutoCancel(true)
      .setVisibility(Notification.VISIBILITY_PRIVATE)
      .setPublicVersion(public)
      .setCategory(if (r.style == "alarm") Notification.CATEGORY_ALARM else Notification.CATEGORY_REMINDER)
    contentIntent(context)?.let { b.setContentIntent(it) }

    if (r.style == "alarm") {
      // Susturana kadar çalar; "Sustur" düğmesi
      val dismiss = PendingIntent.getBroadcast(
        context, notifId,
        Intent(context, ReminderReceiver::class.java)
          .setAction(ReminderScheduler.ACTION_DISMISS)
          .putExtra("notifId", notifId),
        PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
      )
      b.addAction(Notification.Action.Builder(null, "Sustur", dismiss).build())
      b.setOngoing(false)
    }

    val n = b.build()
    if (r.style == "alarm") n.flags = n.flags or Notification.FLAG_INSISTENT
    nm.notify(notifId, n)
  }
}

/** Hatırlatma alarmı tetiklendiğinde bildirimi hemen gösterir. */
class ReminderReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    when (intent.action) {
      ReminderScheduler.ACTION_FIRE -> {
        val id = intent.getStringExtra(ReminderScheduler.EXTRA_ID) ?: return
        val r = ReminderStore.load(context).firstOrNull { it.id == id } ?: return
        // 30 dakikadan eski kaçırılmış hatırlatmayı gösterme (ör. telefon uzun süre kapalı kaldıysa)
        if (System.currentTimeMillis() - r.at > 30 * 60 * 1000L) return
        ReminderNotifier.show(context, r)
      }
      ReminderScheduler.ACTION_DISMISS -> {
        val notifId = intent.getIntExtra("notifId", 0)
        context.getSystemService(NotificationManager::class.java).cancel(notifId)
      }
    }
  }
}
