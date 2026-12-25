package com.ejectbutton.call

import com.ejectbutton.call.VolumeStep.DOWN
import com.ejectbutton.call.VolumeStep.UP
import org.junit.Assert.assertEquals
import org.junit.Test

class PatternDetectorTest {
    private val detector = PatternDetector()

    /** Returns the times at which the pattern was complete. */
    private fun press(pattern: List<VolumeStep>, vararg presses: Pair<VolumeStep, Long>) =
        presses.filter { (step, at) -> detector.onStep(step, at, pattern) }.map { it.second }

    @Test
    fun `finds the pattern`() {
        assertEquals(listOf(1_400L), press(listOf(UP, UP), UP to 1_000, UP to 1_400))
        assertEquals(listOf(5_800L), press(listOf(UP, DOWN, UP), UP to 5_000, DOWN to 5_400, UP to 5_800))
    }

    @Test
    fun `ignores other presses before the pattern`() {
        assertEquals(listOf(1_900L), press(listOf(UP, DOWN), DOWN to 1_000, UP to 1_300, UP to 1_600, DOWN to 1_900))
    }

    @Test
    fun `slow presses do not count`() {
        assertEquals(emptyList<Long>(), press(listOf(UP, UP), UP to 1_000, UP to 2_201))
        assertEquals(listOf(7_800L), press(listOf(UP, UP, UP), UP to 6_000, UP to 7_000, UP to 7_800))
    }

    @Test
    fun `a match starts over`() {
        assertEquals(
            listOf(1_300L, 1_900L),
            press(listOf(UP, UP), UP to 1_000, UP to 1_300, UP to 1_600, UP to 1_900),
        )
    }

    @Test
    fun `a held key repeats too fast to be a pattern`() {
        val held = (0L..20).map { DOWN to 1_500 + it * 50 }.toTypedArray()
        assertEquals(emptyList<Long>(), press(listOf(DOWN, DOWN, DOWN), DOWN to 1_000, *held))
    }

    @Test
    fun `without a pattern nothing matches`() {
        assertEquals(emptyList<Long>(), press(emptyList(), UP to 1_000, UP to 1_300))
    }
}
