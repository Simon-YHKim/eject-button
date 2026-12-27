package com.ejectbutton.call

import android.app.Application
import android.media.AudioManager
import android.media.RingtoneManager
import android.net.Uri
import android.os.Vibrator
import androidx.test.core.app.ApplicationProvider
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf
import org.robolectric.shadows.ShadowMediaPlayer
import org.robolectric.shadows.util.DataSource

@RunWith(RobolectricTestRunner::class)
class RingerTest {
    private val app: Application = ApplicationProvider.getApplicationContext()
    private val audio = app.getSystemService(AudioManager::class.java)
    private val vibrator = app.getSystemService(Vibrator::class.java)

    private val chosen = Uri.parse("content://media/internal/audio/media/7")

    private val focusRequest get() = shadowOf(audio).lastAudioFocusRequest
    private val focusEnd get() = shadowOf(audio).lastAbandonedAudioFocusRequest

    @Before
    fun setUp() {
        val ringtone = Uri.parse("content://media/internal/audio/media/1")
        RingtoneManager.setActualDefaultRingtoneUri(app, RingtoneManager.TYPE_RINGTONE, ringtone)
        for (uri in listOf(ringtone, chosen)) {
            for (source in listOf(DataSource.toDataSource(app, uri), DataSource.toDataSource("$uri"))) {
                ShadowMediaPlayer.addMediaInfo(source, ShadowMediaPlayer.MediaInfo())
            }
        }
    }

    /** Rings and returns whether there was sound and vibration. */
    private fun ring(
        mode: Int,
        ringtone: Boolean = true,
        vibration: Boolean = true,
        sound: String? = null,
    ): Pair<Boolean, Boolean> {
        audio.ringerMode = mode
        val ringer = Ringer(app, callProfile(profileJson(ringtone = ringtone, ringtoneSound = sound, vibration = vibration)))
        val before = focusRequest
        ringer.start()
        val hasSound = focusRequest !== before // Without sound it leaves the music alone.
        val vibrates = shadowOf(vibrator).isVibrating
        ringer.close()
        return hasSound to vibrates
    }

    @Test
    fun `follows the ringer mode and the settings`() {
        assertEquals(true to true, ring(AudioManager.RINGER_MODE_NORMAL))
        assertEquals(false to true, ring(AudioManager.RINGER_MODE_NORMAL, ringtone = false))
        assertEquals(true to false, ring(AudioManager.RINGER_MODE_NORMAL, vibration = false))
        assertEquals(false to true, ring(AudioManager.RINGER_MODE_VIBRATE))
        assertEquals(false to false, ring(AudioManager.RINGER_MODE_SILENT))
    }

    @Test
    fun `a chosen sound replaces the one of the phone`() {
        RingtoneManager.setActualDefaultRingtoneUri(app, RingtoneManager.TYPE_RINGTONE, null)
        assertEquals(false to true, ring(AudioManager.RINGER_MODE_NORMAL))
        assertEquals(true to true, ring(AudioManager.RINGER_MODE_NORMAL, sound = "$chosen"))
    }

    @Test
    fun `music stays paused until the call ends`() {
        val ringer = Ringer(app, callProfile(profileJson()))
        ringer.start()
        ringer.answer()
        assertNull(focusEnd)
        ringer.close()
        assertNotNull(focusEnd)
    }

    @Test
    fun `answering a silent call pauses music too`() {
        audio.ringerMode = AudioManager.RINGER_MODE_VIBRATE
        val ringer = Ringer(app, callProfile(profileJson()))
        ringer.start()
        assertNull(focusRequest)
        ringer.answer()
        assertNotNull(focusRequest)
    }
}
