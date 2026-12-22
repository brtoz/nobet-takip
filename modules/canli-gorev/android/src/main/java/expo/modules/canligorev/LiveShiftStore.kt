package expo.modules.canligorev

import android.content.Context
import org.json.JSONArray

/** Bir görev: başlangıç/bitiş epoch ms, başlık, kısa etiket ve renk. */
data class LiveShift(
  val id: String,
  val title: String,
  val label: String,
  val startMs: Long,
  val endMs: Long,
  val color: Int,
  /** Saniye saniye geri sayım (sistem arayüzünü her saniye çizdirir) */
  val seconds: Boolean,
) {
  /** Saatleri değişen görev yeni sayılır */
  val key: String get() = "$id|$startMs|$endMs"
}

/** Görev listesi cihazda (SharedPreferences) tutulur; telefon yeniden başlayınca alarmlar buradan kurulur. */
object LiveShiftStore {
  private const val PREFS = "canli_gorev"
  private const val KEY = "items"
  private const val KEY_DISMISSED = "dismissed"

  private fun prefs(context: Context) = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

  private fun endOf(key: String) = key.substringAfterLast('|').toLongOrNull() ?: 0L

  private fun dismissed(context: Context): Set<String> =
    prefs(context).getStringSet(KEY_DISMISSED, emptySet()) ?: emptySet()

  /** Görev bitince sistemin kendisi kaldırır ve aynı yayını gönderir; o kapatma sayılmaz. */
  fun addDismissed(context: Context, key: String) {
    val now = System.currentTimeMillis()
    val live = (dismissed(context) + key).filter { endOf(it) > now + 2000 }.toSet()
    prefs(context).edit().putStringSet(KEY_DISMISSED, live).apply()
  }

  fun clearDismissed(context: Context) = prefs(context).edit().remove(KEY_DISMISSED).apply()
  fun isDismissed(context: Context, key: String) = key in dismissed(context)

  fun save(context: Context, json: String) {
    context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(KEY, json).apply()
  }

  fun load(context: Context): List<LiveShift> {
    val raw = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY, "[]") ?: "[]"
    return try {
      val arr = JSONArray(raw)
      (0 until arr.length()).map { i ->
        val o = arr.getJSONObject(i)
        LiveShift(
          id = o.getString("id"),
          title = o.getString("title"),
          label = o.optString("label", ""),
          startMs = o.getLong("startMs"),
          endMs = o.getLong("endMs"),
          color = android.graphics.Color.parseColor(o.optString("color", "#FF0000")),
          seconds = o.optBoolean("seconds", false),
        )
      }.filter { it.endMs > it.startMs }.sortedBy { it.startMs }
    } catch (e: Exception) {
      emptyList()
    }
  }
}
