package com.ejectbutton.call

import android.content.ContentResolver
import android.content.Context
import android.media.AudioAttributes
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.media.Ringtone
import android.media.RingtoneManager
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.VibrationEffect
import android.os.Vibrator
import androidx.core.net.toUri
import java.io.File
import java.io.FileNotFoundException

private const val REPLAY_CHECK_MILLIS = 1_000L
private val VIBRATION_PATTERN = longArrayOf(0, 800, 1_000)

/** What the user can choose besides the ringtones of the phone. The files are in ../ios/sounds. */
val APP_SOUNDS = linkedMapOf(
    "bell" to R.raw.ringtone_bell,
    "digital" to R.raw.ringtone_digital,
    "chime" to R.raw.ringtone_chime,
    "upbeat" to R.raw.ringtone_upbeat,
    "xylophone" to R.raw.ringtone_xylophone,
    "musicbox" to R.raw.ringtone_musicbox,
    "guitar" to R.raw.ringtone_guitar,
    "piano" to R.raw.ringtone_piano,
    "harp" to R.raw.ringtone_harp,
    "flute" to R.raw.ringtone_flute,
    "pulse" to R.raw.ringtone_pulse,
    "retro" to R.raw.ringtone_retro,
)

private fun address(context: Context, sound: String): Uri {
    val file = File(sound)
    val resource = APP_SOUNDS[sound]
    return when {
        resource != null -> "${ContentResolver.SCHEME_ANDROID_RESOURCE}://${context.packageName}/$resource".toUri()
        file.isAbsolute -> Uri.fromFile(file)
        else -> sound.toUri()
    }
}

/**
 * The ringtone [sound], or null if its file is gone. Android would play some other sound. It is one of
 * [APP_SOUNDS], the path of an [OwnRingtone] or the address of a ringtone of the phone.
 */
fun openRingtone(context: Context, sound: String): Ringtone? {
    val uri = address(context, sound)
    try {
        context.contentResolver.openAssetFileDescriptor(uri, "r")?.close()
    } catch (_: FileNotFoundException) {
        return null
    } catch (_: SecurityException) {
        // The system may read it and plays it for us.
    }
    return RingtoneManager.getRingtone(context, uri)
}

/** What the user calls a sound from the phone or from a file, or null if it is gone. */
fun ringtoneName(context: Context, sound: String): String? {
    val file = File(sound)
    if (file.isAbsolute) return file.nameWithoutExtension.takeIf { file.exists() }
    return openRingtone(context, sound)?.run {
        getTitle(context).also { stop() } // Frees the player.
    }
}

/** Rings as the phone is set up to ring, and keeps other sound paused until the call is over. */
class Ringer(private val context: Context) : AutoCloseable {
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

    fun start(profile: CallProfile) {
        val mode = audio.ringerMode
        if (profile.ringtone && mode == AudioManager.RINGER_MODE_NORMAL) play(profile.ringtoneSound, loops = true)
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

    /** [sound] is null for the ringtone of the phone. */
    fun play(sound: String?, loops: Boolean) {
        silence()
        val ringtone = sound?.let { openRingtone(context, it) } ?: phoneRingtone() ?: return close()
        this.ringtone = ringtone
        ringtone.audioAttributes = attributes
        audio.requestAudioFocus(focus)
        if (loops && Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) ringtone.isLooping = true else waitForEnd(ringtone, loops)
        ringtone.play()
    }

    /** Null when the user has chosen no ringtone in the settings of the phone. */
    private fun phoneRingtone() = RingtoneManager.getActualDefaultRingtoneUri(context, RingtoneManager.TYPE_RINGTONE)
        ?.let { RingtoneManager.getRingtone(context, it) }

    /** Android 8 cannot loop a ringtone. After a sound that does not loop, the music of the user goes on. */
    private fun waitForEnd(ringtone: Ringtone, loops: Boolean) {
        handler.postDelayed({
            if (!ringtone.isPlaying) {
                if (!loops) return@postDelayed close()
                ringtone.play()
            }
            waitForEnd(ringtone, loops)
        }, REPLAY_CHECK_MILLIS)
    }
}
