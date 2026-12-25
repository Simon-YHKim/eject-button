package com.ejectbutton.call

import android.content.Context
import android.content.Intent
import android.media.AudioManager
import android.media.VolumeProvider
import android.media.session.MediaSession
import android.media.session.PlaybackState
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
import android.os.SystemClock
import kotlin.math.abs

// Hidden in the SDK, but sent since the first Android versions.
private const val VOLUME_CHANGED = "android.media.VOLUME_CHANGED_ACTION"
private const val EXTRA_STREAM = "android.media.EXTRA_VOLUME_STREAM_TYPE"
private const val EXTRA_VOLUME = "android.media.EXTRA_VOLUME_STREAM_VALUE"
private const val EXTRA_PREVIOUS_VOLUME = "android.media.EXTRA_PREV_VOLUME_STREAM_VALUE"

/** The echo of a change that [VolumeTrigger] made itself arrives within this time. */
private const val ECHO_MILLIS = 100L
/** Hidden in the SDK. The system uses this stream for a call on a Bluetooth headset. */
private const val STREAM_BLUETOOTH_SCO = 6
/** Keeps a sleeping phone awake from one press to the next. */
private const val AWAKE_MILLIS = 3_000L

/**
 * Notices the volume pattern while the app is not open. It never sets a volume of its own.
 *
 * With the screen on it only watches how the volume changes, because a media session would show the
 * name of the app in the volume panel. So presses at the lowest or highest volume are not noticed.
 * With the screen off there is no panel, and a media session gets every press.
 */
class VolumeTrigger(
    context: Context,
    private val pattern: () -> List<VolumeStep>,
    private val onPattern: () -> Unit,
) : AutoCloseable {
    private val audio = context.getSystemService(AudioManager::class.java)
    private val power = context.getSystemService(PowerManager::class.java)
    private val wakeLock = power.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "EjectCall:volume")
        .apply { setReferenceCounted(false) }
    private val handler = Handler(Looper.getMainLooper())
    private val detector = PatternDetector()
    private var passedOnAt = 0L

    private val session = MediaSession(context, "media").apply {
        setPlaybackToRemote(object : VolumeProvider(VOLUME_CONTROL_ABSOLUTE, 100, 50) {
            override fun onAdjustVolume(direction: Int) = onKey(direction)
        })
        // Without a callback the system does not report the keys.
        setCallback(object : MediaSession.Callback() {})
        setPlaybackState(PlaybackState.Builder().setState(PlaybackState.STATE_PLAYING, 0, 1f).build())
    }
    private val volume = context.onBroadcast(VOLUME_CHANGED, action = ::onVolumeChanged)
    private val screen = context.onBroadcast(Intent.ACTION_SCREEN_ON, Intent.ACTION_SCREEN_OFF) { followScreen() }

    init {
        followScreen()
    }

    override fun close() {
        handler.removeCallbacksAndMessages(null)
        volume.close()
        screen.close()
        session.release()
        wakeLock.release()
    }

    private fun followScreen() {
        session.isActive = !power.isInteractive
    }

    /** [direction] is 0 when the key is released. */
    private fun onKey(direction: Int) {
        if (direction == 0) return
        if (audio.mode == AudioManager.MODE_IN_CALL || audio.mode == AudioManager.MODE_IN_COMMUNICATION) {
            // The keys belong to the real call.
            val stream = if (audio.isBluetoothScoOn) STREAM_BLUETOOTH_SCO else AudioManager.STREAM_VOICE_CALL
            return audio.adjustStreamVolume(stream, direction, 0)
        }
        if (audio.isMusicActive) {
            passedOnAt = SystemClock.elapsedRealtime()
            audio.adjustStreamVolume(AudioManager.STREAM_MUSIC, direction, 0)
        }
        onStep(if (direction > 0) VolumeStep.UP else VolumeStep.DOWN)
    }

    /** One press changes one stream by one. Everything else is a slider or a switch to silent. */
    private fun onVolumeChanged(intent: Intent) {
        val stream = intent.getIntExtra(EXTRA_STREAM, -1)
        val change = intent.getIntExtra(EXTRA_VOLUME, 0) - intent.getIntExtra(EXTRA_PREVIOUS_VOLUME, 0)
        if (stream != AudioManager.STREAM_MUSIC && stream != AudioManager.STREAM_RING || abs(change) != 1) return
        if (SystemClock.elapsedRealtime() - passedOnAt < ECHO_MILLIS) return
        onStep(if (change > 0) VolumeStep.UP else VolumeStep.DOWN)
    }

    private fun onStep(step: VolumeStep) {
        wakeLock.acquire(AWAKE_MILLIS)
        handler.removeCallbacksAndMessages(null)
        if (detector.onStep(step, SystemClock.elapsedRealtime(), pattern())) {
            handler.postDelayed(onPattern, PatternDetector.HOLD_GAP_MILLIS)
        }
    }
}
