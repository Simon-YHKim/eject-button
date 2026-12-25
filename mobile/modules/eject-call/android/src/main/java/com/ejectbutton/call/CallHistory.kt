package com.ejectbutton.call

import android.content.Context
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.asSharedFlow
import org.json.JSONArray
import org.json.JSONObject

private const val KEY = "call_history"
private const val OLD_KEY = "eject_history"
private const val MAX_ENTRIES = 50

/** Names stay on the phone: they are written here and nowhere else. */
class CallHistory(context: Context) {
    private val prefs = context.legacyPrefs()
    private val _changes = MutableSharedFlow<Unit>(extraBufferCapacity = 1)
    val changes = _changes.asSharedFlow()

    /** [at] is when the call was answered, or when it ended without an answer, in epoch ms. */
    @Synchronized
    fun add(callerName: String, trigger: Trigger, reason: EndReason, at: Long, durationSeconds: Int) {
        val entry = JSONObject()
            .put("callerName", callerName)
            .put("trigger", trigger.id)
            .put("reason", reason.id)
            .put("at", at)
            .put("durationSeconds", durationSeconds)
        val entries = (listOf(entry) + saved()).take(MAX_ENTRIES)
        prefs.edit().putString(KEY, JSONArray(entries).toString()).apply()
        _changes.tryEmit(Unit)
    }

    /** Newest first, as `HistoryEntry` in types.ts. */
    @Synchronized
    fun list(): List<Map<String, Any?>> = (saved().map(::toJs) + oldEntries()).take(MAX_ENTRIES)

    @Synchronized
    fun clear() {
        prefs.edit().remove(KEY).remove(OLD_KEY).apply()
        _changes.tryEmit(Unit)
    }

    private fun saved(): List<JSONObject> {
        val entries = JSONArray(prefs.getString(KEY, "[]"))
        return List(entries.length(), entries::getJSONObject)
    }

    private fun toJs(entry: JSONObject) = mapOf(
        "id" to entry.getLong("at").toString(),
        "callerName" to entry.getString("callerName"),
        "trigger" to entry.getString("trigger"),
        "reason" to entry.getString("reason"),
        "at" to entry.getLong("at"),
        "legacyDate" to null,
        "durationSeconds" to entry.getInt("durationSeconds"),
    )

    /**
     * The old app wrote `03/02 18:40 · 👩Mom · Now`. It did not save the year, how the call was
     * started (only in the user's language) or how it ended.
     */
    private fun oldEntries() = prefs.getString(OLD_KEY, "").orEmpty().split(RECORD_SEPARATOR)
        .map { it.split(" · ") }
        .filter { it.size >= 3 }
        .mapIndexed { index, parts ->
            val caller = parts.subList(1, parts.size - 1).joinToString(" · ")
            mapOf(
                "id" to "legacy-$index",
                "callerName" to caller.substring(caller.offsetByCodePoints(0, minOf(1, caller.length))),
                "trigger" to Trigger.BUTTON.id,
                "reason" to EndReason.HUNG_UP.id,
                "at" to null,
                "legacyDate" to parts.first(),
                "durationSeconds" to 0,
            )
        }
}
