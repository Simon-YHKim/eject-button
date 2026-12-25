package com.ejectbutton.call

enum class VolumeStep { UP, DOWN }

/** Finds the saved pattern in a row of volume presses. */
class PatternDetector {
    private val presses = ArrayDeque<Pair<VolumeStep, Long>>()
    private var lastAt: Long? = null

    /**
     * True when this press completes the [pattern]. Where key repeats cannot be told from presses,
     * wait [HOLD_GAP_MILLIS] before acting on it: another press within that time means a held key.
     */
    fun onStep(step: VolumeStep, at: Long, pattern: List<VolumeStep>): Boolean {
        val isHeld = lastAt?.let { at - it < HOLD_GAP_MILLIS } ?: false
        lastAt = at
        if (isHeld || pattern.isEmpty()) {
            presses.clear()
            return false
        }
        presses += step to at
        while (presses.size > pattern.size) presses.removeFirst()

        val matches = presses.map { it.first } == pattern &&
            at - presses.first().second <= pattern.size * MILLIS_PER_STEP
        if (matches) presses.clear()
        return matches
    }

    companion object {
        /** A held key repeats every 50 ms or so. Nobody taps that fast. */
        const val HOLD_GAP_MILLIS = 120L
        private const val MILLIS_PER_STEP = 600L
    }
}
