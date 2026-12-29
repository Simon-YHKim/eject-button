package com.ejectbutton.call

import android.content.Context
import android.net.Uri
import androidx.core.net.toFile
import androidx.core.net.toUri
import androidx.test.core.app.ApplicationProvider
import java.io.File
import java.io.IOException
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.shadows.ShadowMediaPlayer

@RunWith(RobolectricTestRunner::class)
class OwnRingtoneTest {
    private val context: Context = ApplicationProvider.getApplicationContext()
    private val ringtones = OwnRingtone(context)

    @Before
    fun setUp() = ShadowMediaPlayer.setMediaInfoProvider { ShadowMediaPlayer.MediaInfo() }

    private fun file(name: String) = File(context.cacheDir, name).apply { writeText(name) }

    private fun save(name: String) = ringtones.save(Uri.fromFile(file(name)))

    @Test
    fun `keeps a copy with the name of the file`() {
        val sound = save("내 노래 1.5.mp3")!!
        file("내 노래 1.5.mp3").delete()
        assertEquals("내 노래 1.5", ringtoneName(context, sound))
        assertEquals("내 노래 1.5.mp3", sound.toUri().toFile().readText())
    }

    @Test
    fun `a new copy replaces the last one`() {
        val old = save("old.mp3")!!
        val new = save("new.mp3")!!
        assertFalse(old.toUri().toFile().exists())
        assertTrue(new.toUri().toFile().exists())
        assertNull(ringtoneName(context, old))
    }

    @Test
    fun `a file that cannot be played changes nothing`() {
        val sound = save("song.mp3")!!
        ShadowMediaPlayer.setMediaInfoProvider { throw IOException() }
        assertNull(save("text.mp3"))
        assertNull(ringtones.save(Uri.fromFile(File(context.cacheDir, "missing.mp3"))))
        assertTrue(sound.toUri().toFile().exists())
    }

    @Test
    fun `a long name is cut`() {
        val sound = save("${"가".repeat(80)}.mp3")!!
        assertEquals("가".repeat(60), ringtoneName(context, sound))
    }
}
