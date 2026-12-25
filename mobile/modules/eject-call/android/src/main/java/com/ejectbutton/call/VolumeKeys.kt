package com.ejectbutton.call

import android.view.KeyEvent

/** Volume keys pressed while the app is open. */
class VolumeKeys(private val controller: CallController) {
    /** Takes the steps while the user records a pattern. */
    @Volatile
    var recorder: ((VolumeStep) -> Unit)? = null

    private val detector = PatternDetector()
    /** The key that is down and may still become a tap. */
    private var pressed: VolumeStep? = null

    /** Returns true to keep the key from changing the volume. */
    fun onKeyDown(event: KeyEvent): Boolean {
        val step = stepOf(event.keyCode) ?: return false
        if (recorder != null) return true
        // A held key changes the volume as usual.
        pressed = step.takeIf { event.repeatCount == 0 && isArmed() }
        return pressed != null
    }

    fun onKeyUp(event: KeyEvent): Boolean {
        val step = stepOf(event.keyCode) ?: return false
        // While a sheet is open, React Native passes on only the release of a key.
        recorder?.let { record ->
            record(step)
            return true
        }
        val isTap = step == pressed
        pressed = null
        if (!isTap) return false
        val pattern = controller.profile?.volumePattern.orEmpty()
        if (detector.onStep(step, event.eventTime, pattern)) controller.onTriggered()
        return true
    }

    private fun isArmed() = controller.state.value.let { it.phase == Phase.ARMED && it.trigger == Trigger.VOLUME }
}

fun stepOf(keyCode: Int) = when (keyCode) {
    KeyEvent.KEYCODE_VOLUME_UP -> VolumeStep.UP
    KeyEvent.KEYCODE_VOLUME_DOWN -> VolumeStep.DOWN
    else -> null
}
