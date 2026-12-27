package com.ejectbutton.call

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.media.Ringtone
import android.media.RingtoneManager
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.VibrationEffect
import android.os.Vibrator
import androidx.core.net.toUri
import java.io.FileNotFoundException

private const val REPLAY_CHECK_MILLIS = 1_000L
private val VIBRATION_PATTERN = longArrayOf(0, 800, 1_000)

/** The ringtone at the address [sound], or null if its file is gone. Android would play some other sound. */
fun openRingtone(context: Context, sound: String): Ringtone? {
    val uri = sound.toUri()
    try {
        context.contentResolver.openAssetFileDescriptor(uri, "r")?.close()
    } catch (_: FileNotFoundException) {
        return null
    } catch (_: SecurityException) {
        // The system may read it and plays it for us.
    }
    return RingtoneManager.getRingtone(context, uri)
}

/** Rings as the phone is set up to ring, and keeps other sound paused until the call is over. */
class Ringer(private val context: Context, private val profile: CallProfile) : AutoCloseable {
    private val audio = context.getSystemService(AudioManager::class.java)
    private val vibrator = context.getSystemService(Vibrator::class.java)
    private val handler = Handler(Looper.getMainLooper())
    private val attributes = AudioAttributes.Builder()
        .setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE)
        .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
        .build()
    private val focus = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_EXCLUSIVE)
        .setAudioAttributes(attributes)
        .build()
    private var ringtone: Ringtone? = null

    fun start() {
        val mode = audio.ringerMode
        if (profile.ringtone && mode == AudioManager.RINGER_MODE_NORMAL) play()
        if (profile.vibration && mode != AudioManager.RINGER_MODE_SILENT) {
            vibrator.vibrate(VibrationEffect.createWaveform(VIBRATION_PATTERN, 0), attributes)
        }
    }

    /** Also what a volume key or the power button does while a real phone rings. */
    fun silence() {
        handler.removeCallbacksAndMessages(null)
        ringtone?.stop()
        ringtone = null
        vibrator.cancel()
    }

    fun answer() {
        silence()
        // A phone that rang without sound still pauses the music when the call is answered.
        audio.requestAudioFocus(focus)
    }

    override fun close() {
        silence()
        audio.abandonAudioFocusRequest(focus)
    }

    private fun play() {
        val chosen = profile.ringtoneSound?.let { openRingtone(context, it) }
        val ringtone = chosen ?: phoneRingtone() ?: return
        this.ringtone = ringtone
        ringtone.audioAttributes = attributes
        audio.requestAudioFocus(focus)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) ringtone.isLooping = true else replayWhenDone(ringtone)
        ringtone.play()
    }

    /** Null when the user has chosen no ringtone in the settings of the phone. */
    private fun phoneRingtone() = RingtoneManager.getActualDefaultRingtoneUri(context, RingtoneManager.TYPE_RINGTONE)
        ?.let { RingtoneManager.getRingtone(context, it) }

    private fun replayWhenDone(ringtone: Ringtone) {
        handler.postDelayed({
            if (!ringtone.isPlaying) ringtone.play()
            replayWhenDone(ringtone)
        }, REPLAY_CHECK_MILLIS)
    }
}
