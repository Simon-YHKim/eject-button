package com.ejectbutton.call

import android.content.Context
import java.io.File
import java.util.Locale

/** Separate the records and the fields of a record in the file of the old app. */
const val RECORD_SEPARATOR = '\u001E'
private const val FIELD_SEPARATOR = '\u001F'

private val OLD_CONTACT_LABEL = Regex("(?<=^폰 )[+(0-9].*")

/** The first one counts until the user chooses: the splash screen follows the phone too. */
private val THEMES = listOf("SYSTEM", "LIGHT", "DARK")

private const val CUSTOM_COMMAND = "CUSTOM"
private val PATTERN_LENGTHS = 2..5
private val PATTERN_COMMANDS = mapOf(
    "DISABLED" to emptyList(),
    "VOL_UP_DOUBLE" to listOf(VolumeStep.UP, VolumeStep.UP),
    "VOL_UP_TRIPLE" to listOf(VolumeStep.UP, VolumeStep.UP, VolumeStep.UP),
    "VOL_DOWN_DOUBLE" to listOf(VolumeStep.DOWN, VolumeStep.DOWN),
    "VOL_DOWN_TRIPLE" to listOf(VolumeStep.DOWN, VolumeStep.DOWN, VolumeStep.DOWN),
)

/**
 * `Settings` in types.ts, kept in the preference file of the old app with its keys, types and
 * encodings. Only `call_style`, `call_photo`, `ringtone_sound` and `delay_sec` are new.
 */
class SettingsStore(context: Context) {
    private val prefs = context.legacyPrefs()
    private val photos = CallPhoto(context)

    /** Null follows the phone. */
    val language get() = text("app_language")

    /** Path of the picture behind a call that we draw. It stays behind when the user moves to a new phone. */
    val callPhoto get() = text("call_photo")?.takeIf { File(it).exists() }

    fun read(): Map<String, Any?> = mapOf(
        "theme" to (THEMES.firstOrNull { it == text("theme_mode") } ?: THEMES.first()).lowercase(Locale.ROOT),
        "language" to language,
        "ringtone" to prefs.getBoolean("setting_ringtone", true),
        "ringtoneSound" to text("ringtone_sound"),
        "vibration" to prefs.getBoolean("setting_vibration", true),
        "callStyle" to (text("call_style") ?: "auto"),
        "callPhoto" to callPhoto,
        "selectedCallerId" to text("selected_scenario_id"),
        "delaySeconds" to if (prefs.contains("delay_sec")) prefs.getInt("delay_sec", 0) else legacyDelay(),
        "customDelaySeconds" to customDelay(),
        "volumePattern" to volumePattern().map { it.name },
        "customCallers" to customCallers(),
        "hiddenPresetIds" to text("deleted_preset_ids").orEmpty().split(FIELD_SEPARATOR).filter { it.isNotBlank() },
        "introSeen" to !prefs.getBoolean("show_onboarding", true),
        "hasShared" to prefs.getBoolean("has_shared", false),
        "callCount" to prefs.getInt("eject_count", 0),
        "reviewRequested" to prefs.getBoolean("review_requested", false),
        "isPremium" to prefs.getBoolean("is_premium", false),
        "adsRemoved" to prefs.getBoolean("ads_removed", false),
    )

    fun update(patch: Map<String, Any?>) {
        val edit = prefs.edit()
        for ((key, value) in patch) {
            when (key) {
                "theme" -> edit.putString("theme_mode", (value as String).uppercase(Locale.ROOT))
                // Null removes the key.
                "language" -> edit.putString("app_language", value as String?)
                "ringtone" -> edit.putBoolean("setting_ringtone", value as Boolean)
                "ringtoneSound" -> edit.putString("ringtone_sound", value as String?)
                "vibration" -> edit.putBoolean("setting_vibration", value as Boolean)
                "callStyle" -> edit.putString("call_style", value as String)
                "callPhoto" -> {
                    edit.putString("call_photo", value as String?)
                    photos.keepOnly(value)
                }
                "selectedCallerId" -> edit.putString("selected_scenario_id", value as String?)
                "delaySeconds" -> edit.putInt("delay_sec", (value as Number).toInt())
                "customDelaySeconds" -> edit.putInt("custom_delay_sec", (value as Number).toInt())
                "volumePattern" -> {
                    val steps = (value as List<*>).map { VolumeStep.valueOf(it as String) }
                    val command = PATTERN_COMMANDS.entries.firstOrNull { it.value == steps }?.key
                    edit.putString("setting_side_button_command", command ?: CUSTOM_COMMAND)
                    if (command == null) edit.putString("setting_side_button_custom", steps.joinToString(","))
                }
                "customCallers" -> edit.putString("custom_scenarios", encodeCallers(value as List<*>))
                "hiddenPresetIds" ->
                    edit.putString("deleted_preset_ids", (value as List<*>).joinToString("$FIELD_SEPARATOR"))
                "introSeen" -> edit.putBoolean("show_onboarding", !(value as Boolean))
                "hasShared" -> edit.putBoolean("has_shared", value as Boolean)
                "callCount" -> edit.putInt("eject_count", (value as Number).toInt())
                "reviewRequested" -> edit.putBoolean("review_requested", value as Boolean)
                "isPremium" -> edit.putBoolean("is_premium", value as Boolean)
                "adsRemoved" -> edit.putBoolean("ads_removed", value as Boolean)
            }
        }
        // A purchase must be on disk even if the app dies right after it.
        if ("isPremium" in patch || "adsRemoved" in patch) edit.commit() else edit.apply()
    }

    fun countCall() = prefs.edit().putInt("eject_count", prefs.getInt("eject_count", 0) + 1).apply()

    private fun text(key: String): String? = prefs.getString(key, null)

    private fun customDelay() = prefs.getInt("custom_delay_sec", 60)

    /** `selected_time_choice` replaced `selected_trigger_mode`, which older versions wrote. */
    private fun legacyDelay() = when (text("selected_time_choice") ?: text("selected_trigger_mode")) {
        "AFTER_10S" -> 10
        "AFTER_30S" -> 30
        "AFTER_1MIN" -> 60
        "CUSTOM" -> customDelay()
        else -> 0
    }

    private fun volumePattern(): List<VolumeStep> {
        val command = text("setting_side_button_command")
        if (command != CUSTOM_COMMAND) return PATTERN_COMMANDS[command].orEmpty()
        val words = text("setting_side_button_custom").orEmpty().split(",").map { it.trim().uppercase(Locale.ROOT) }
        val steps = words.mapNotNull { word -> VolumeStep.entries.firstOrNull { it.name == word } }
        return if (steps.size in PATTERN_LENGTHS) steps else emptyList()
    }

    /**
     * Fields: id, emoji, name, caller name, caller label, two unused texts, urgency, random number,
     * from contacts. The last one is new. The old app wrote "폰 " before the number of a contact instead.
     */
    private fun customCallers() = text("custom_scenarios").orEmpty().split(RECORD_SEPARATOR)
        .map { it.split(FIELD_SEPARATOR) }
        .filter { it.size >= 8 }
        .map {
            val oldNumber = if (it.size < 10) OLD_CONTACT_LABEL.find(it[4])?.value else null
            mapOf(
                "id" to it[0],
                "name" to it[3],
                "label" to (oldNumber ?: it[4]),
                "fromContacts" to (oldNumber != null || it.getOrNull(9) == "true"),
            )
        }

    private fun encodeCallers(callers: List<*>) = callers.joinToString("$RECORD_SEPARATOR") { caller ->
        val (id, name, label, fromContacts) = listOf("id", "name", "label", "fromContacts").map { key ->
            (caller as Map<*, *>)[key].toString().filter { it != RECORD_SEPARATOR && it != FIELD_SEPARATOR }
        }
        listOf(id, "👤", name, name, label, "", "", "NORMAL", "false", fromContacts).joinToString("$FIELD_SEPARATOR")
    }
}

/** The preference file of the old app. */
fun Context.legacyPrefs() = getSharedPreferences("eject_prefs", Context.MODE_PRIVATE)
