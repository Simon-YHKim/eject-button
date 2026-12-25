package com.ejectbutton.call

import android.content.Context
import android.content.SharedPreferences
import androidx.test.core.app.ApplicationProvider
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner

private const val R = "\u001E"

@RunWith(RobolectricTestRunner::class)
class CallHistoryTest {
    private val context: Context = ApplicationProvider.getApplicationContext()
    private val prefs: SharedPreferences = context.getSharedPreferences("eject_prefs", Context.MODE_PRIVATE)
    private val history = CallHistory(context)

    private fun add(name: String, at: Long = 1) = history.add(name, Trigger.SHAKE, EndReason.HUNG_UP, at, 42)

    private fun names() = history.list().map { it["callerName"] }

    @Test
    fun `keeps what is known about a call, newest first`() {
        add("Mom", at = 1_700_000_000_000)
        add("Dad", at = 1_700_000_100_000)

        assertEquals(listOf("Dad", "Mom"), names())
        assertEquals(
            mapOf(
                "id" to "1700000100000",
                "callerName" to "Dad",
                "trigger" to "shake",
                "reason" to "hungUp",
                "at" to 1_700_000_100_000,
                "legacyDate" to null,
                "durationSeconds" to 42,
            ),
            history.list().first(),
        )
    }

    /** Written with `MainScreen` of version 1.6.18. */
    @Test
    fun `reads the entries of the old app`() {
        prefs.edit().putString(
            "eject_history",
            listOf("03/02 18:40 · 👩엄마 · 즉시", "02/27 12:00 · 👤A · B · 10초 후", "broken").joinToString(R),
        ).apply()
        add("Dad")

        assertEquals(listOf("Dad", "엄마", "A · B"), names())
        assertEquals(
            mapOf(
                "id" to "legacy-0",
                "callerName" to "엄마",
                "trigger" to "button",
                "reason" to "hungUp",
                "at" to null,
                "legacyDate" to "03/02 18:40",
                "durationSeconds" to 0,
            ),
            history.list()[1],
        )
        assertEquals("02/27 12:00", history.list()[2]["legacyDate"])
    }

    @Test
    fun `keeps at most 50 entries, old ones included`() {
        prefs.edit().putString("eject_history", List(50) { "03/02 18:40 · 👩Old · Now" }.joinToString(R)).apply()
        repeat(3) { add("New $it") }
        assertEquals(50, history.list().size)
        assertEquals(listOf("New 2", "New 1", "New 0", "Old"), names().take(4))

        repeat(60) { add("More $it") }
        assertEquals(50, history.list().size)
        assertEquals("More 10", names().last())
    }

    @Test
    fun `clearing removes old and new entries`() {
        prefs.edit().putString("eject_history", "03/02 18:40 · 👩Mom · Now").apply()
        add("Dad")
        history.clear()
        assertTrue(history.list().isEmpty())
    }
}
