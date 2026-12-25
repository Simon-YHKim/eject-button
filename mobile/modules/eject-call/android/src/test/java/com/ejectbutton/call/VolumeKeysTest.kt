package com.ejectbutton.call

import android.app.Activity
import android.app.Application
import android.view.KeyEvent
import android.view.KeyEvent.ACTION_DOWN
import android.view.KeyEvent.ACTION_UP
import android.view.KeyEvent.KEYCODE_VOLUME_DOWN
import android.view.KeyEvent.KEYCODE_VOLUME_UP
import androidx.test.core.app.ApplicationProvider
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.shadows.ShadowSettings

@RunWith(RobolectricTestRunner::class)
class VolumeKeysTest {
    private val app: Application = ApplicationProvider.getApplicationContext()
    private val controller = CallController(app) { _, _ -> }
    private val keys = controller.volumeKeys

    @Before
    fun setUp() {
        ShadowSettings.setCanDrawOverlays(true)
        controller.setProfile(profileJson(pattern = listOf("UP", "DOWN")))
    }

    private fun down(key: Int, at: Long, repeat: Int = 0) = keys.onKeyDown(KeyEvent(at, at, ACTION_DOWN, key, repeat))

    private fun up(key: Int, at: Long) = keys.onKeyUp(KeyEvent(at, at, ACTION_UP, key, 0))

    private fun tap(key: Int, at: Long) = down(key, at) and up(key, at + 50)

    @Test
    fun `the pattern rings only while armed`() {
        assertFalse(tap(KEYCODE_VOLUME_UP, 1_000))
        assertFalse(tap(KEYCODE_VOLUME_DOWN, 1_300))
        assertEquals(Phase.IDLE, controller.state.value.phase)

        controller.arm(Trigger.VOLUME)
        assertTrue(tap(KEYCODE_VOLUME_UP, 2_000))
        assertTrue(tap(KEYCODE_VOLUME_DOWN, 2_300))
        assertEquals(Phase.RINGING, controller.state.value.phase)
    }

    @Test
    fun `a held key changes the volume and is no part of the pattern`() {
        controller.arm(Trigger.VOLUME)
        assertTrue(down(KEYCODE_VOLUME_UP, 1_000))
        assertFalse(down(KEYCODE_VOLUME_UP, 1_400, repeat = 1))
        assertFalse(down(KEYCODE_VOLUME_UP, 1_450, repeat = 2))
        assertFalse(up(KEYCODE_VOLUME_UP, 1_500))
        tap(KEYCODE_VOLUME_DOWN, 1_700)
        assertEquals(Phase.ARMED, controller.state.value.phase)
    }

    @Test
    fun `recording takes every press once and never rings`() {
        controller.arm(Trigger.VOLUME)
        val recorded = mutableListOf<VolumeStep>()
        keys.recorder = { recorded += it }
        assertTrue(tap(KEYCODE_VOLUME_UP, 1_000))
        assertTrue(down(KEYCODE_VOLUME_DOWN, 1_300))
        assertTrue(down(KEYCODE_VOLUME_DOWN, 1_700, repeat = 1))
        assertTrue(up(KEYCODE_VOLUME_DOWN, 1_800))
        assertEquals(listOf(VolumeStep.UP, VolumeStep.DOWN), recorded)
        assertEquals(Phase.ARMED, controller.state.value.phase)
    }

    /** React Native passes on only the release of a key while a sheet is open. */
    @Test
    fun `recording works in a sheet`() {
        val recorded = mutableListOf<VolumeStep>()
        keys.recorder = { recorded += it }
        assertTrue(up(KEYCODE_VOLUME_UP, 1_000))
        assertEquals(listOf(VolumeStep.UP), recorded)
    }

    /** React Native asks for the handlers in the constructor of the activity. */
    @Test
    fun `the handlers do not need a context when they are made`() {
        CallController.instance = null
        assertEquals(1, EjectCallPackage().createReactActivityHandlers(Activity()).size)
    }

    @Test
    fun `other keys are left alone`() {
        controller.arm(Trigger.VOLUME)
        assertFalse(tap(KeyEvent.KEYCODE_ENTER, 1_000))
    }
}
