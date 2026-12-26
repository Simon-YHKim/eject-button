package com.ejectbutton.call

import android.Manifest
import android.app.Application
import android.content.ComponentName
import android.content.Context
import android.content.ContextWrapper
import android.content.Intent
import android.content.pm.ServiceInfo
import android.hardware.Sensor
import android.hardware.SensorManager
import android.media.AudioManager
import android.os.Looper
import android.os.Vibrator
import android.telephony.TelephonyManager
import android.view.KeyEvent
import android.view.View
import android.view.WindowManager
import android.view.WindowManager.LayoutParams
import android.view.inspector.WindowInspector
import androidx.test.core.app.ApplicationProvider
import com.ejectbutton.call.Trigger.BUTTON
import com.ejectbutton.call.Trigger.SHAKE
import com.ejectbutton.call.Trigger.VOLUME
import java.lang.reflect.Proxy
import java.time.Duration
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Robolectric
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf
import org.robolectric.shadows.SensorEventBuilder
import org.robolectric.shadows.ShadowChoreographer
import org.robolectric.shadows.ShadowSensor
import org.robolectric.shadows.ShadowSettings
import org.robolectric.shadows.ShadowToast

@RunWith(RobolectricTestRunner::class)
class CallServiceTest {
    private val app: Application = ApplicationProvider.getApplicationContext()
    private val controller = CallController(app) { _, _ -> }
    private val service by lazy { Robolectric.buildService(CallService::class.java).create() }
    private val accelerometer = ShadowSensor.newInstance(Sensor.TYPE_ACCELEROMETER)
    private var starts = 0

    private val phase get() = controller.state.value.phase
    private val windows: List<View> get() = WindowInspector.getGlobalWindowViews()

    @Before
    fun setUp() {
        ShadowChoreographer.setPaused(true) // The call screens animate forever.
        ShadowSettings.setCanDrawOverlays(true)
        shadowOf(app.getSystemService(SensorManager::class.java)).addSensor(accelerometer)
        CallController.instance = controller
        controller.setProfile(profileJson())
    }

    @After
    fun tearDown() {
        service.destroy()
        CallController.instance = null
    }

    /** What the system does after `startForegroundService`. */
    private fun startService() {
        service.startCommand(0, ++starts)
        settle()
    }

    private fun settle(millis: Long = 0) = shadowOf(Looper.getMainLooper()).idleFor(Duration.ofMillis(millis))

    private fun ring() {
        controller.start(BUTTON)
        startService()
    }

    private fun arm(trigger: Trigger) {
        controller.arm(trigger)
        startService()
    }

    @Test
    fun `shows the call and takes everything away at the end`() {
        ring()
        val params = windows.single().layoutParams as LayoutParams
        assertEquals(LayoutParams.TYPE_APPLICATION_OVERLAY, params.type)
        assertEquals("the status bar must stay", 0, params.flags and LayoutParams.FLAG_FULLSCREEN)
        assertEquals(0, params.flags and LayoutParams.FLAG_NOT_FOCUSABLE)
        assertEquals(
            ComponentName(app, CallActivity::class.java),
            shadowOf(app).nextStartedActivity.component,
        )
        assertFalse(shadowOf(service.get()).isStoppedBySelf)

        controller.answer()
        settle()
        assertEquals(1, windows.size)

        controller.end(EndReason.HUNG_UP)
        settle()
        assertTrue(windows.isEmpty())
        assertTrue(shadowOf(service.get()).isStoppedBySelf)
    }

    @Test
    fun `a call that is cancelled before the service runs does not leave it running`() {
        controller.start(BUTTON)
        controller.cancel()
        startService()
        assertTrue(windows.isEmpty())
        assertTrue(shadowOf(service.get()).isStoppedBySelf)
    }

    @Test
    fun `a window that cannot open ends the call with a message`() {
        val noWindows = Proxy.newProxyInstance(javaClass.classLoader, arrayOf(WindowManager::class.java)) { _, _, _ ->
            throw WindowManager.BadTokenException("permission denied")
        }
        val blocked = object : ContextWrapper(app) {
            override fun getSystemService(name: String): Any? =
                if (name == Context.WINDOW_SERVICE) noWindows else super.getSystemService(name)
        }
        controller.start(BUTTON)
        CallSession(blocked, controller, controller.state.value.call!!).apply { update(controller.state.value) }.close()

        assertEquals(Phase.IDLE, phase)
        assertEquals("failed", controller.history.list().single()["reason"])
        assertEquals("overlayMissing", ShadowToast.getTextOfLatestToast())
        assertEquals(0, controller.settings.read()["callCount"])
    }

    @Test
    fun `each state has the notification of the old app, with neutral texts`() {
        fun notification() =
            shadowOf(service.get()).let { it.lastForegroundNotificationId to it.lastForegroundNotification }

        arm(SHAKE)
        assertEquals(1002, notification().first)
        assertEquals("eject_shake", notification().second.channelId)

        controller.setProfile(profileJson(pattern = listOf("UP", "UP")))
        arm(VOLUME)
        assertEquals(1003, notification().first)
        assertEquals("eject_side_button", notification().second.channelId)
        assertTrue(service.get().foregroundServiceType and ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK != 0)

        controller.start(BUTTON)
        settle()
        val (id, call) = notification()
        assertEquals(1001, id)
        assertEquals("eject_call", call.channelId)
        assertEquals("notificationTitle", call.extras.getString("android.title"))
        assertEquals("notificationText", call.extras.getString("android.text"))
        assertNull(call.contentIntent)
    }

    // While it rings

    @Test
    fun `a volume key silences the phone, and later changes the volume of the call`() {
        ring()
        val key = KeyEvent(KeyEvent.ACTION_DOWN, KeyEvent.KEYCODE_VOLUME_DOWN)
        assertTrue(isVibrating())
        assertTrue(windows.single().dispatchKeyEvent(key))
        assertFalse(isVibrating())
        assertEquals(Phase.RINGING, phase)

        controller.answer()
        settle()
        // Robolectric starts every other volume at 0 and cannot lower it, so this is the volume of the call.
        val audio = app.getSystemService(AudioManager::class.java)
        audio.setStreamVolume(AudioManager.STREAM_VOICE_CALL, 3, 0)
        assertTrue(windows.single().dispatchKeyEvent(key))
        assertTrue(windows.single().dispatchKeyEvent(KeyEvent(KeyEvent.ACTION_UP, KeyEvent.KEYCODE_VOLUME_DOWN)))
        assertEquals("one press is one step", 2, audio.getStreamVolume(AudioManager.STREAM_VOICE_CALL))
    }

    @Test
    fun `back does nothing`() {
        ring()
        assertTrue(windows.single().dispatchKeyEvent(KeyEvent(KeyEvent.ACTION_DOWN, KeyEvent.KEYCODE_BACK)))
        settle()
        assertEquals(Phase.RINGING, phase)
    }

    @Test
    fun `a ringing real phone ends the call`() {
        shadowOf(app).grantPermissions(Manifest.permission.READ_PHONE_STATE)
        ring()
        val telephony = app.getSystemService(TelephonyManager::class.java)
        shadowOf(telephony).setCallState(TelephonyManager.CALL_STATE_RINGING)
        settle()
        assertEquals("realCall", controller.history.list().single()["reason"])
        assertTrue(windows.isEmpty())
    }

    @Test
    fun `an internet call ends the call without any permission`() {
        ring()
        app.getSystemService(AudioManager::class.java).mode = AudioManager.MODE_IN_COMMUNICATION
        settle(50) // The first frame of the window holds other messages back.
        assertEquals("realCall", controller.history.list().single()["reason"])
    }

    // Armed

    private fun shake(x: Float) {
        val event =
            SensorEventBuilder.newBuilder().setSensor(accelerometer).setValues(floatArrayOf(x, 0f, 9.8f)).build()
        shadowOf(app.getSystemService(SensorManager::class.java)).sendSensorEventToListeners(event)
        settle()
    }

    @Test
    fun `a hard shake rings, a soft one does not`() {
        arm(SHAKE)
        shake(12f)
        assertEquals(Phase.ARMED, phase)
        shake(19f)
        assertEquals(Phase.RINGING, phase)
        assertEquals(1, windows.size)

        controller.end(EndReason.DECLINED)
        settle(2_000)
        shake(19f)
        assertEquals("it works again after the call", Phase.RINGING, phase)
    }

    private fun volumeChange(from: Int, to: Int, stream: Int = AudioManager.STREAM_MUSIC) {
        app.sendBroadcast(
            Intent("android.media.VOLUME_CHANGED_ACTION")
                .putExtra("android.media.EXTRA_VOLUME_STREAM_TYPE", stream)
                .putExtra("android.media.EXTRA_VOLUME_STREAM_VALUE", to)
                .putExtra("android.media.EXTRA_PREV_VOLUME_STREAM_VALUE", from),
        )
        settle()
    }

    private fun armVolume() {
        controller.setProfile(profileJson(pattern = listOf("DOWN", "DOWN")))
        arm(VOLUME)
    }

    @Test
    fun `the volume pattern rings`() {
        armVolume()
        volumeChange(7, 6)
        settle(300)
        volumeChange(6, 5)
        assertEquals("the key may still be held", Phase.ARMED, phase)
        settle(200)
        assertEquals(Phase.RINGING, phase)
        assertEquals(VOLUME, controller.state.value.trigger)
    }

    @Test
    fun `a held volume key does not ring`() {
        armVolume()
        volumeChange(9, 8)
        settle(500)
        for (volume in 8 downTo 1) {
            volumeChange(volume, volume - 1)
            settle(50)
        }
        settle(1_000)
        assertEquals(Phase.ARMED, phase)
    }

    @Test
    fun `other volume changes do not count`() {
        armVolume()
        repeat(3) {
            volumeChange(7, 0, AudioManager.STREAM_RING) // The phone was switched to silent.
            settle(200)
            volumeChange(3, 2, AudioManager.STREAM_ALARM)
            settle(200)
        }
        assertEquals(Phase.ARMED, phase)
    }

    private fun isVibrating() = shadowOf(app.getSystemService(Vibrator::class.java)).isVibrating
}
