package com.ejectbutton.call

import android.app.Application
import android.content.ContentProvider
import android.content.ContentValues
import android.media.AudioManager
import android.media.RingtoneManager
import android.net.Uri
import android.os.Looper
import android.os.ParcelFileDescriptor
import android.os.Vibrator
import androidx.test.core.app.ApplicationProvider
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Robolectric
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf
import org.robolectric.shadows.ShadowMediaPlayer
import org.robolectric.shadows.util.DataSource
import java.io.File
import java.io.FileNotFoundException
import java.time.Duration

@RunWith(RobolectricTestRunner::class)
class RingerTest {
    private val app: Application = ApplicationProvider.getApplicationContext()
    private val audio = app.getSystemService(AudioManager::class.java)
    private val vibrator = app.getSystemService(Vibrator::class.java)

    private val chosen = Uri.parse("content://media/internal/audio/media/7")

    private val focusRequest get() = shadowOf(audio).lastAudioFocusRequest
    private val focusEnd get() = shadowOf(audio).lastAbandonedAudioFocusRequest

    /** Has every sound except number 404. */
    class Media : ContentProvider() {
        override fun openFile(uri: Uri, mode: String): ParcelFileDescriptor {
            if (uri.lastPathSegment == "404") throw FileNotFoundException()
            val file = File.createTempFile("sound", null)
            return ParcelFileDescriptor.open(file, ParcelFileDescriptor.MODE_READ_ONLY)
        }

        override fun onCreate() = true
        override fun getType(uri: Uri) = "audio/ogg"
        override fun query(uri: Uri, columns: Array<String>?, where: String?, values: Array<String>?, order: String?) = null
        override fun insert(uri: Uri, values: ContentValues?) = null
        override fun update(uri: Uri, values: ContentValues?, where: String?, args: Array<String>?) = 0
        override fun delete(uri: Uri, where: String?, args: Array<String>?) = 0
    }

    @Before
    fun setUp() {
        Robolectric.setupContentProvider(Media::class.java, "media")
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
        val ringer = Ringer(app)
        val before = focusRequest
        ringer.start(callProfile(profileJson(ringtone = ringtone, ringtoneSound = sound, vibration = vibration)))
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
    fun `a deleted sound gives way to the one of the phone`() {
        assertNotNull(openRingtone(app, "$chosen"))
        assertNull(openRingtone(app, "content://media/internal/audio/media/404"))
        assertEquals(true to true, ring(AudioManager.RINGER_MODE_NORMAL, sound = "content://media/internal/audio/media/404"))
    }

    @Test
    fun `the phone finds every sound of the app`() {
        ShadowMediaPlayer.setMediaInfoProvider { ShadowMediaPlayer.MediaInfo() }
        for (sound in APP_SOUNDS.keys) assertNotNull(sound, openRingtone(app, sound))
    }

    @Test
    fun `after a preview the music goes on`() {
        val ringer = Ringer(app)
        ringer.play(null, loops = false)
        assertNotNull(focusRequest)
        assertNull(focusEnd)
        shadowOf(Looper.getMainLooper()).idleFor(Duration.ofMinutes(1))
        assertNotNull(focusEnd)
    }

    @Test
    fun `music stays paused until the call ends`() {
        val ringer = Ringer(app)
        ringer.start(callProfile(profileJson()))
        ringer.answer()
        assertNull(focusEnd)
        ringer.close()
        assertNotNull(focusEnd)
    }

    @Test
    fun `answering a silent call pauses music too`() {
        audio.ringerMode = AudioManager.RINGER_MODE_VIBRATE
        val ringer = Ringer(app)
        ringer.start(callProfile(profileJson()))
        assertNull(focusRequest)
        ringer.answer()
        assertNotNull(focusRequest)
    }
}
