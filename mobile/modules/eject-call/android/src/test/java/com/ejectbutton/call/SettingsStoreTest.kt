package com.ejectbutton.call

import android.content.Context
import android.content.SharedPreferences
import androidx.test.core.app.ApplicationProvider
import java.io.File
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner

private const val F = "\u001F"
private const val R = "\u001E"

@RunWith(RobolectricTestRunner::class)
class SettingsStoreTest {
    private val context: Context = ApplicationProvider.getApplicationContext()
    private val old: SharedPreferences = context.getSharedPreferences("eject_prefs", Context.MODE_PRIVATE)
    private val settings = SettingsStore(context)

    private fun save(edit: SharedPreferences.Editor.() -> Unit) = old.edit().apply(edit).apply()

    @Test
    fun `a new install has the defaults`() {
        assertEquals(
            mapOf(
                "theme" to "system",
                "language" to null,
                "ringtone" to true,
                "ringtoneSound" to null,
                "vibration" to true,
                "callStyle" to "auto",
                "callPhoto" to null,
                "selectedCallerId" to null,
                "delaySeconds" to 0,
                "customDelaySeconds" to 60,
                "volumePattern" to emptyList<String>(),
                "customCallers" to emptyList<Any>(),
                "hiddenPresetIds" to emptyList<String>(),
                "introSeen" to false,
                "hasShared" to false,
                "callCount" to 0,
                "reviewRequested" to false,
                "isPremium" to false,
                "adsRemoved" to false,
            ),
            settings.read(),
        )
    }

    /** Written with the code of version 1.6.18: `EjectPrefs` and `Scenario`. */
    @Test
    fun `an updating user keeps everything`() {
        val number = listOf("custom_1719821001234", "👤", "김 대리", "김 대리", "폰 010-4821-7730", "", "", "NORMAL", "false")
        val word = listOf("custom_1719821009999", "👤", "Boss", "Boss", "Mobile", "", "", "NORMAL", "false")
        save {
            putString("theme_mode", "SYSTEM")
            putString("app_language", "zh-TW")
            putBoolean("setting_ringtone", false)
            putBoolean("setting_vibration", false)
            putString("selected_scenario_id", "custom_1719821001234")
            putString("selected_time_choice", "AFTER_10S")
            putInt("custom_delay_sec", 95)
            putString("setting_side_button_command", "VOL_DOWN_TRIPLE")
            putString("custom_scenarios", listOf(number, word).joinToString(R) { it.joinToString(F) })
            putString("deleted_preset_ids", "mom${F}dad")
            putBoolean("show_onboarding", false)
            putBoolean("has_shared", true)
            putInt("eject_count", 12)
            putBoolean("review_requested", true)
            putBoolean("is_premium", true)
            putBoolean("ads_removed", true)
        }

        assertEquals(
            mapOf(
                "theme" to "system",
                "language" to "zh-TW",
                "ringtone" to false,
                "ringtoneSound" to null,
                "vibration" to false,
                "callStyle" to "auto",
                "callPhoto" to null,
                "selectedCallerId" to "custom_1719821001234",
                "delaySeconds" to 10,
                "customDelaySeconds" to 95,
                "volumePattern" to listOf("DOWN", "DOWN", "DOWN"),
                "customCallers" to listOf(
                    mapOf(
                        "id" to "custom_1719821001234",
                        "name" to "김 대리",
                        "label" to "010-4821-7730",
                        "fromContacts" to true,
                    ),
                    mapOf(
                        "id" to "custom_1719821009999",
                        "name" to "Boss",
                        "label" to "Mobile",
                        "fromContacts" to false,
                    ),
                ),
                "hiddenPresetIds" to listOf("mom", "dad"),
                "introSeen" to true,
                "hasShared" to true,
                "callCount" to 12,
                "reviewRequested" to true,
                "isPremium" to true,
                "adsRemoved" to true,
            ),
            settings.read(),
        )
    }

    /** Version 1.0.6 kept the number as it was in the contacts. */
    @Test
    fun `a contact whose number begins with a bracket stays a contact`() {
        val caller = listOf("custom_1", "👤", "Ann", "Ann", "폰 (212) 555-0100", "", "", "NORMAL", "false")
        save { putString("custom_scenarios", caller.joinToString(F)) }
        val saved = (settings.read()["customCallers"] as List<*>).single() as Map<*, *>
        assertEquals("(212) 555-0100", saved["label"])
        assertEquals(true, saved["fromContacts"])
    }

    @Test
    fun `the delay comes from the choices of older versions until it is set`() {
        fun delay() = settings.read()["delaySeconds"]
        save { putInt("custom_delay_sec", 95) }

        val seconds = mapOf(
            "IMMEDIATE" to 0,
            "AFTER_10S" to 10,
            "AFTER_30S" to 30,
            "AFTER_1MIN" to 60,
            "CUSTOM" to 95,
            "SHAKE" to 0,
        )
        for ((mode, expected) in seconds) {
            save { putString("selected_trigger_mode", mode) }
            assertEquals(mode, expected, delay())
        }

        save { putString("selected_time_choice", "IMMEDIATE") }
        assertEquals(0, delay())
        save { putString("selected_time_choice", "CUSTOM") }
        assertEquals(95, delay())

        settings.update(mapOf("delaySeconds" to 30.0))
        assertEquals(30, delay())
    }

    @Test
    fun `reads every saved volume pattern`() {
        fun pattern() = settings.read()["volumePattern"]
        val saved = mapOf(
            "DISABLED" to emptyList(),
            "VOL_UP_DOUBLE" to listOf("UP", "UP"),
            "VOL_UP_TRIPLE" to listOf("UP", "UP", "UP"),
            "VOL_DOWN_DOUBLE" to listOf("DOWN", "DOWN"),
            "VOL_DOWN_TRIPLE" to listOf("DOWN", "DOWN", "DOWN"),
            "CUSTOM" to listOf("UP", "DOWN", "UP"),
            "SOMETHING_ELSE" to emptyList(),
        )
        save { putString("setting_side_button_custom", "UP, down,?,UP") }
        for ((command, steps) in saved) {
            save { putString("setting_side_button_command", command) }
            assertEquals(command, steps, pattern())
        }

        // The old app allowed one step, which a single press would fire.
        save {
            putString("setting_side_button_command", "CUSTOM")
            putString("setting_side_button_custom", "UP")
        }
        assertEquals(emptyList<String>(), pattern())
    }

    @Test
    fun `a photo whose file is gone is no photo`() {
        val file = File.createTempFile("photo", ".jpg")
        save { putString("call_photo", file.path) }
        assertEquals(file.path, settings.read()["callPhoto"])
        file.delete()
        assertNull(settings.read()["callPhoto"])
    }

    @Test
    fun `broken values become defaults`() {
        save {
            putString("theme_mode", "BLUE")
            putString("custom_scenarios", "only${F}three${F}fields")
            putString("deleted_preset_ids", "")
        }
        val read = settings.read()
        assertEquals("system", read["theme"])
        assertEquals(emptyList<Any>(), read["customCallers"])
        assertEquals(emptyList<String>(), read["hiddenPresetIds"])
    }

    /** JavaScript sends numbers as doubles. */
    @Test
    fun `writes the types and encodings of the old app`() {
        settings.update(
            mapOf(
                "theme" to "dark",
                "language" to "ko",
                "ringtone" to false,
                "ringtoneSound" to "content://media/internal/audio/media/7",
                "callStyle" to "pixel",
                "callPhoto" to "/files/call_photo/1.jpg",
                "selectedCallerId" to "dad",
                "delaySeconds" to 95.0,
                "customDelaySeconds" to 95.0,
                "volumePattern" to listOf("UP", "UP"),
                "customCallers" to listOf(
                    mapOf("id" to "custom_1", "name" to "Bo${F}ss", "label" to "", "fromContacts" to true),
                ),
                "hiddenPresetIds" to listOf("mom", "dad"),
                "introSeen" to true,
                "hasShared" to true,
                "callCount" to 3.0,
                "reviewRequested" to true,
                "isPremium" to true,
                "adsRemoved" to true,
            ),
        )

        val caller = listOf("custom_1", "👤", "Boss", "Boss", "", "", "", "NORMAL", "false", "true")
        assertEquals(
            mapOf(
                "theme_mode" to "DARK",
                "app_language" to "ko",
                "setting_ringtone" to false,
                "ringtone_sound" to "content://media/internal/audio/media/7",
                "call_style" to "pixel",
                "call_photo" to "/files/call_photo/1.jpg",
                "selected_scenario_id" to "dad",
                "delay_sec" to 95,
                "custom_delay_sec" to 95,
                "setting_side_button_command" to "VOL_UP_DOUBLE",
                "custom_scenarios" to caller.joinToString(F),
                "deleted_preset_ids" to "mom${F}dad",
                "show_onboarding" to false,
                "has_shared" to true,
                "eject_count" to 3,
                "review_requested" to true,
                "is_premium" to true,
                "ads_removed" to true,
            ),
            old.all,
        )
    }

    @Test
    fun `writes volume patterns as the old commands`() {
        fun write(vararg steps: String): String {
            settings.update(mapOf("volumePattern" to steps.toList()))
            assertEquals(steps.toList(), settings.read()["volumePattern"])
            return old.getString("setting_side_button_command", null).orEmpty()
        }
        assertEquals("VOL_DOWN_DOUBLE", write("DOWN", "DOWN"))
        assertEquals("VOL_UP_TRIPLE", write("UP", "UP", "UP"))
        assertEquals("CUSTOM", write("UP", "DOWN", "DOWN", "UP", "UP"))
        assertEquals("UP,DOWN,DOWN,UP,UP", old.getString("setting_side_button_custom", null))
        assertEquals("DISABLED", write())
    }

    @Test
    fun `null removes a choice and other keys stay`() {
        save {
            putString("app_language", "ko")
            putString("selected_scenario_id", "mom")
            putString("decoy_alias", "CALCULATOR")
        }
        settings.update(mapOf("language" to null, "selectedCallerId" to null))
        assertFalse(old.contains("app_language"))
        assertFalse(old.contains("selected_scenario_id"))
        assertEquals("CALCULATOR", old.getString("decoy_alias", null))
    }

    @Test
    fun `each shown call adds one to the old counter`() {
        save { putInt("eject_count", 12) }
        settings.countCall()
        assertEquals(13, settings.read()["callCount"])
    }
}
