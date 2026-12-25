package com.ejectbutton.call.ui

import org.junit.Assert.assertEquals
import org.junit.Test

class CallStylesTest {
    @Test
    fun `automatic follows the phone app, then the maker`() {
        assertEquals("pixel", CallStyles.autoId("com.google.android.dialer", "samsung"))
        assertEquals("oneui", CallStyles.autoId("com.samsung.android.dialer", "samsung"))
        assertEquals("oneui", CallStyles.autoId("com.example.dialer", "SAMSUNG"))
        assertEquals("oneui", CallStyles.autoId(null, "samsung"))
        assertEquals("pixel", CallStyles.autoId("com.example.dialer", "Google"))
    }

    @Test
    fun `a chosen style wins, anything else is the automatic one`() {
        assertEquals("pixelTap", CallStyles.resolve("pixelTap", autoId = "oneui").id)
        for (id in listOf("auto", "system", "unknown")) {
            assertEquals(id, "oneui", CallStyles.resolve(id, autoId = "oneui").id)
        }
    }

    @Test
    fun `the Galaxy screen follows the Android version`() {
        assertEquals("oneui card", CallStyles.oneUi(sdk = 26, minor = 0).toString())
        assertEquals("oneui card", CallStyles.oneUi(sdk = 35, minor = 0).toString())
        assertEquals("oneui card", CallStyles.oneUi(sdk = 36, minor = 0).toString())
        assertEquals("oneui tiles", CallStyles.oneUi(sdk = 36, minor = 1).toString())
        assertEquals("oneui 9", CallStyles.oneUi(sdk = 37, minor = 0).toString())
    }

    @Test
    fun `call time`() {
        assertEquals("00:00", formatCallTime(0))
        assertEquals("01:05", formatCallTime(65))
        assertEquals("59:59", formatCallTime(3599))
        assertEquals("1:00:00", formatCallTime(3600))
        assertEquals("100:00:09", formatCallTime(360_009))
    }
}
