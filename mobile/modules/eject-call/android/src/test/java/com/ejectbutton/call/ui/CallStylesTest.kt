package com.ejectbutton.call.ui

import org.junit.Assert.assertEquals
import org.junit.Test

class CallStylesTest {
    @Test
    fun `automatic follows the maker of the phone`() {
        assertEquals("oneui", CallStyles.resolve("auto", "samsung").id)
        assertEquals("oneui", CallStyles.resolve("auto", "SAMSUNG").id)
        assertEquals("pixel", CallStyles.resolve("auto", "Google").id)
    }

    @Test
    fun `a chosen style wins and an unknown one falls back`() {
        assertEquals("pixel", CallStyles.resolve("pixel", "samsung").id)
        assertEquals("pixel", CallStyles.resolve("unknown", "samsung").id)
    }

    @Test
    fun `without the phone app its style is the automatic one`() {
        assertEquals("oneui", CallStyles.resolve("system", "samsung").id)
        assertEquals("pixel", CallStyles.resolve("system", "Google").id)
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
