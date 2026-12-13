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
)

/** Görev listesi cihazda (SharedPreferences) tutulur; telefon yeniden başlayınca alarmlar buradan kurulur. */
object LiveShiftStore {
  private const val PREFS = "canli_gorev"
  private const val KEY = "items"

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
        )
      }.filter { it.endMs > it.startMs }.sortedBy { it.startMs }
    } catch (e: Exception) {
      emptyList()
    }
  }

  fun current(context: Context, now: Long = System.currentTimeMillis()): LiveShift? =
    load(context).filter { it.startMs <= now && now < it.endMs }.maxByOrNull { it.startMs }
}
