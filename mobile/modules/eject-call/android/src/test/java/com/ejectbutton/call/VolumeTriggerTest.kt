package com.ejectbutton.call

import android.app.Application
import android.content.Intent
import android.media.AudioManager
import android.os.Looper
import android.os.PowerManager
import androidx.test.core.app.ApplicationProvider
import java.time.Duration
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf
import org.robolectric.shadows.ShadowAudioTrack

@RunWith(RobolectricTestRunner::class)
class VolumeTriggerTest {
    private val context = ApplicationProvider.getApplicationContext<Application>()
    private val main = shadowOf(Looper.getMainLooper())
    private var sounds = 0
    private var patterns = 0
    private val listener = ShadowAudioTrack.OnAudioDataWrittenListener { _, data, _ ->
        assertEquals("only silence", 0, data.count { it != 0.toByte() })
        sounds++
    }
    private val trigger by lazy {
        VolumeTrigger(context, { listOf(VolumeStep.UP, VolumeStep.DOWN) }, { patterns++ })
    }

    init {
        ShadowAudioTrack.addAudioDataListener(listener)
    }

    @After
    fun close() {
        trigger.close()
        ShadowAudioTrack.removeAudioDataListener(listener)
    }

    private fun turnScreen(on: Boolean) {
        shadowOf(context.getSystemService(PowerManager::class.java)).setIsInteractive(on)
        context.sendBroadcast(Intent(if (on) Intent.ACTION_SCREEN_ON else Intent.ACTION_SCREEN_OFF))
        main.idle()
    }

    private fun changeVolume(from: Int, to: Int) {
        context.sendBroadcast(
            Intent("android.media.VOLUME_CHANGED_ACTION")
                .putExtra("android.media.EXTRA_VOLUME_STREAM_TYPE", AudioManager.STREAM_MUSIC)
                .putExtra("android.media.EXTRA_VOLUME_STREAM_VALUE", to)
                .putExtra("android.media.EXTRA_PREV_VOLUME_STREAM_VALUE", from),
        )
        main.idleFor(Duration.ofMillis(300))
    }

    @Test
    fun `plays silence each time the screen goes off, so the system sends the keys here`() {
        turnScreen(on = true)
        trigger
        assertEquals(0, sounds)
        turnScreen(on = false)
        assertEquals(1, sounds)
        turnScreen(on = true)
        assertEquals(1, sounds)
        turnScreen(on = false)
        assertEquals(2, sounds)
    }

    @Test
    fun `notices the pattern in the changes of the volume`() {
        turnScreen(on = true)
        trigger
        changeVolume(from = 5, to = 6)
        changeVolume(from = 6, to = 5)
        main.idleFor(Duration.ofSeconds(2))
        assertEquals(1, patterns)
    }
}
