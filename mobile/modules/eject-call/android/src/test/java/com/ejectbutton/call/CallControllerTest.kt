package com.ejectbutton.call

import android.app.AlarmManager
import android.app.Application
import android.content.ComponentName
import android.content.Context
import android.content.ContextWrapper
import android.content.Intent
import android.hardware.Sensor
import android.hardware.SensorManager
import android.media.AudioManager
import android.os.Looper
import android.os.SystemClock
import android.provider.Settings
import androidx.test.core.app.ApplicationProvider
import com.ejectbutton.call.EndReason.DECLINED
import com.ejectbutton.call.EndReason.HUNG_UP
import com.ejectbutton.call.EndReason.REAL_CALL
import com.ejectbutton.call.Phase.ARMED
import com.ejectbutton.call.Phase.COUNTDOWN
import com.ejectbutton.call.Phase.IDLE
import com.ejectbutton.call.Phase.IN_CALL
import com.ejectbutton.call.Phase.RINGING
import com.ejectbutton.call.Trigger.BUTTON
import com.ejectbutton.call.Trigger.SHAKE
import com.ejectbutton.call.Trigger.VOLUME
import java.time.Duration
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf
import org.robolectric.shadows.ShadowAlarmManager
import org.robolectric.shadows.ShadowPowerManager
import org.robolectric.shadows.ShadowSensor
import org.robolectric.shadows.ShadowSettings

@RunWith(RobolectricTestRunner::class)
class CallControllerTest {
    private val app: Application = ApplicationProvider.getApplicationContext()
    private val alarms = app.getSystemService(AlarmManager::class.java)
    private val logged = mutableListOf<Pair<String, Map<String, Any>>>()
    private val controller = newController()

    private val state get() = controller.state.value
    private val phase get() = state.phase
    private val reasons get() = CallHistory(app).list().map { it["reason"] }
    private val callCount get() = SettingsStore(app).read()["callCount"]

    private fun newController(context: Context = app) =
        CallController(context) { event, params -> logged += event to params }

    private fun pass(seconds: Int) = shadowOf(Looper.getMainLooper()).idleFor(Duration.ofSeconds(seconds.toLong()))

    private fun lockHeld() = ShadowPowerManager.getLatestWakeLock()?.isHeld == true

    private fun ring() {
        controller.start(BUTTON)
        controller.onShown()
    }

    @Before
    fun setUp() {
        ShadowSettings.setCanDrawOverlays(true)
        ShadowAlarmManager.setCanScheduleExactAlarms(true)
        shadowOf(app.getSystemService(SensorManager::class.java))
            .addSensor(ShadowSensor.newInstance(Sensor.TYPE_ACCELEROMETER))
        controller.setProfile(profileJson())
    }

    // Start

    @Test
    fun `rings at once, is answered and hung up`() {
        assertEquals(IDLE, phase)
        assertEquals(StartResult.OK, controller.start(BUTTON))
        assertEquals(RINGING, phase)
        assertEquals(BUTTON, state.trigger)
        controller.onShown()

        controller.answer()
        assertEquals(IN_CALL, phase)
        assertEquals(SystemClock.elapsedRealtime(), state.answeredAt)
        pass(42)
        controller.end(HUNG_UP)

        assertEquals(CallState(IDLE), state)
        assertEquals(1, callCount)
        with(CallHistory(app).list().single()) {
            assertEquals("Mom", get("callerName"))
            assertEquals("button", get("trigger"))
            assertEquals("hungUp", get("reason"))
            assertEquals(42, get("durationSeconds"))
        }
    }

    @Test
    fun `starts the service that shows the call`() {
        controller.start(BUTTON)
        assertEquals(ComponentName(app, CallService::class.java), shadowOf(app).nextStartedService.component)
    }

    @Test
    fun `a second start is refused`() {
        controller.start(BUTTON)
        assertEquals(StartResult.BUSY, controller.start(BUTTON))
        assertEquals(StartResult.BUSY, controller.arm(SHAKE))
        assertEquals(RINGING, phase)
    }

    @Test
    fun `is refused during a real call`() {
        app.getSystemService(AudioManager::class.java).mode = AudioManager.MODE_IN_CALL
        assertEquals(StartResult.BUSY, controller.start(BUTTON))
        assertEquals(IDLE, phase)
    }

    @Test
    fun `needs the overlay permission`() {
        ShadowSettings.setCanDrawOverlays(false)
        assertEquals(StartResult.NEEDS_OVERLAY, controller.start(BUTTON))
        assertEquals(StartResult.NEEDS_OVERLAY, controller.arm(SHAKE))
        assertEquals(IDLE, phase)
        assertNull(shadowOf(app).nextStartedService)
    }

    @Test
    fun `cannot start before the first profile`() {
        app.getSharedPreferences("eject_call", Context.MODE_PRIVATE).edit().clear().apply()
        assertEquals(StartResult.UNSUPPORTED, controller.start(BUTTON))
        assertEquals(StartResult.UNSUPPORTED, controller.arm(SHAKE))
    }

    @Test
    fun `a new profile does not change the running call`() {
        controller.start(BUTTON)
        controller.setProfile(profileJson(name = "Dad"))
        assertEquals("Mom", state.call?.profile?.callerName)
    }

    @Test
    fun `picks one of the labels`() {
        val labels = List(5) { "010-0000-000$it" }
        controller.setProfile(profileJson(labels = labels))
        val seen = (1..100).map {
            controller.start(BUTTON)
            state.call!!.label.also { controller.end(DECLINED) }
        }.toSet()
        assertTrue(seen.size > 1 && labels.containsAll(seen))
    }

    @Test
    fun `a service that may not start ends the call and the arming`() {
        val broken = newController(object : ContextWrapper(app) {
            override fun startForegroundService(service: Intent) = throw IllegalStateException("not allowed")
        })
        broken.start(BUTTON)
        assertEquals(IDLE, broken.state.value.phase)
        assertEquals(listOf("failed"), reasons)
        broken.arm(SHAKE)
        assertEquals(IDLE, broken.state.value.phase)
        assertEquals(IDLE, newController().state.value.phase)
    }

    // Countdown

    @Test
    fun `rings after the delay`() {
        controller.setProfile(profileJson(delaySeconds = 10))
        val start = SystemClock.elapsedRealtime()
        controller.start(BUTTON)
        assertEquals(COUNTDOWN, phase)
        assertEquals(start + 10_000, state.firesAt)

        pass(9)
        assertEquals(COUNTDOWN, phase)
        pass(1)
        assertEquals(RINGING, phase)
        assertNull(state.firesAt)
        assertTrue(shadowOf(alarms).scheduledAlarms.isEmpty())
    }

    @Test
    fun `an exact alarm covers a sleeping phone, a wake lock only short delays`() {
        controller.setProfile(profileJson(delaySeconds = 60))
        controller.start(BUTTON)
        assertTrue(lockHeld())
        with(shadowOf(alarms).scheduledAlarms.single()) {
            assertEquals(state.firesAt, triggerAtMs)
            assertEquals(AlarmManager.ELAPSED_REALTIME_WAKEUP, type)
            assertTrue(isAllowWhileIdle)
            assertEquals(0, windowLengthMs)
        }
        controller.cancel()
        assertFalse(lockHeld())

        controller.setProfile(profileJson(delaySeconds = 600))
        controller.start(BUTTON)
        assertFalse(lockHeld())
    }

    @Test
    fun `without exact alarms the phone stays awake for a long delay`() {
        ShadowAlarmManager.setCanScheduleExactAlarms(false)
        controller.setProfile(profileJson(delaySeconds = 600))
        controller.start(BUTTON)
        assertTrue(lockHeld())
        pass(600)
        assertEquals(RINGING, phase)
    }

    @Test
    fun `the alarm rings, and only once`() {
        controller.setProfile(profileJson(delaySeconds = 600))
        controller.start(BUTTON)
        val setAt = SystemClock.elapsedRealtime()
        controller.onAlarm(BUTTON, setAt)
        assertEquals(RINGING, phase)
        controller.end(DECLINED)
        controller.onAlarm(BUTTON, setAt)
        assertEquals(IDLE, phase)
    }

    @Test
    fun `the alarm still rings when the process was killed`() {
        controller.setProfile(profileJson(delaySeconds = 600))
        controller.start(BUTTON)
        val setAt = SystemClock.elapsedRealtime()
        pass(1)

        val restarted = newController()
        restarted.onAlarm(BUTTON, setAt)
        assertEquals(RINGING, restarted.state.value.phase)
        assertEquals("Mom", restarted.state.value.call?.profile?.callerName)
    }

    @Test
    fun `the alarm does not ring into a real call when the process was killed`() {
        val setAt = SystemClock.elapsedRealtime()
        pass(1)
        val restarted = newController()
        app.getSystemService(AudioManager::class.java).mode = AudioManager.MODE_IN_CALL
        restarted.onAlarm(BUTTON, setAt)
        assertEquals(IDLE, restarted.state.value.phase)
    }

    @Test
    fun `the call follows settings that change during the countdown`() {
        controller.setProfile(profileJson(delaySeconds = 10))
        controller.start(BUTTON)
        controller.setProfile(profileJson(name = "Dad", delaySeconds = 60, ringtone = false))
        pass(10)
        assertEquals(RINGING, phase)
        assertEquals("Dad", state.call?.profile?.callerName)
        assertEquals(false, state.call?.profile?.ringtone)
    }

    @Test
    fun `a style that this phone cannot show does not cost the user the call`() {
        ShadowSettings.setCanDrawOverlays(true)
        controller.setProfile(profileJson(delaySeconds = 10))
        controller.start(BUTTON)
        ShadowSettings.setCanDrawOverlays(false)
        controller.setProfile(profileJson(name = "Dad", delaySeconds = 10))
        pass(10)
        assertEquals(RINGING, phase)
        assertEquals("Mom", state.call?.profile?.callerName)
    }

    @Test
    fun `a countdown survives the end of the process and can be cancelled`() {
        controller.setProfile(profileJson(delaySeconds = 600))
        controller.start(BUTTON)
        val firesAt = state.firesAt
        val restarted = newController()
        assertEquals(COUNTDOWN, restarted.state.value.phase)
        assertEquals(firesAt, restarted.state.value.firesAt)
        assertEquals(BUTTON, restarted.state.value.trigger)

        restarted.cancel()
        assertTrue(shadowOf(alarms).scheduledAlarms.isEmpty())
        assertEquals(IDLE, newController().state.value.phase)
    }

    @Test
    fun `a restored countdown sets its alarm again and keeps the phone awake without exact alarms`() {
        controller.setProfile(profileJson(delaySeconds = 600))
        controller.start(BUTTON)
        val firesAt = state.firesAt
        pass(100)
        // Taking the exact alarm permission away removes the alarm and ends the process.
        ShadowAlarmManager.setCanScheduleExactAlarms(false)
        CallAlarm(app).cancel()
        ShadowPowerManager.reset()

        newController()
        assertEquals(firesAt, shadowOf(alarms).scheduledAlarms.single().triggerAtMs)
        assertTrue(lockHeld())
    }

    @Test
    fun `a restored countdown does not ring into a real call that began before`() {
        controller.setProfile(profileJson(delaySeconds = 60))
        controller.start(BUTTON)
        val setAt = SystemClock.elapsedRealtime()
        app.getSystemService(AudioManager::class.java).mode = AudioManager.MODE_IN_CALL

        val timed = newController()
        val alarmed = newController()
        alarmed.onAlarm(BUTTON, setAt)
        assertEquals(IDLE, alarmed.state.value.phase)
        pass(60)
        assertEquals(IDLE, timed.state.value.phase)
        assertEquals("realCall", reasons.first())
    }

    @Test
    fun `a restored countdown rings on time`() {
        controller.setProfile(profileJson(delaySeconds = 600))
        controller.start(BUTTON)
        pass(100)
        val restarted = newController()
        pass(499)
        assertEquals(COUNTDOWN, restarted.state.value.phase)
        pass(1)
        assertEquals(RINGING, restarted.state.value.phase)
        assertEquals(IDLE, newController().state.value.phase)
    }

    @Test
    fun `a restart of the phone ends the countdown`() {
        controller.setProfile(profileJson(delaySeconds = 600))
        controller.start(BUTTON)
        Settings.Global.putInt(app.contentResolver, Settings.Global.BOOT_COUNT, 7)
        assertEquals(IDLE, newController().state.value.phase)
    }

    @Test
    fun `cancelling the countdown leaves nothing behind`() {
        controller.setProfile(profileJson(delaySeconds = 10))
        controller.start(BUTTON)
        controller.cancel()
        assertEquals(CallState(IDLE), state)
        assertTrue(shadowOf(alarms).scheduledAlarms.isEmpty())
        pass(20)
        assertEquals(IDLE, phase)
        assertEquals(listOf("cancelled"), reasons)
        assertEquals(0, callCount)
    }

    // End

    @Test
    fun `nobody answers for 45 seconds`() {
        ring()
        pass(44)
        assertEquals(RINGING, phase)
        pass(1)
        assertEquals(IDLE, phase)
        assertEquals(listOf("missed"), reasons)
        assertFalse(lockHeld())
    }

    @Test
    fun `an answered call has no time limit`() {
        ring()
        pass(30)
        controller.answer()
        pass(3600)
        assertEquals(IN_CALL, phase)
    }

    @Test
    fun `a real call ends the countdown and the call`() {
        controller.setProfile(profileJson(delaySeconds = 10))
        controller.start(BUTTON)
        controller.end(REAL_CALL)
        assertEquals(IDLE, phase)
        assertEquals(listOf("realCall"), reasons)
    }

    @Test
    fun `answer and end do nothing without a call`() {
        controller.answer()
        controller.end(HUNG_UP)
        assertEquals(CallState(IDLE), state)
        assertTrue(reasons.isEmpty())
    }

    // Armed triggers

    @Test
    fun `an armed trigger fires again after the call`() {
        controller.arm(SHAKE)
        assertEquals(CallState(ARMED, SHAKE), state)
        controller.onTriggered()
        assertEquals(RINGING, phase)
        assertEquals(SHAKE, state.trigger)
        controller.end(DECLINED)
        assertEquals(CallState(ARMED, SHAKE), state)

        controller.onTriggered()
        assertEquals("the hand is still moving", ARMED, phase)
        pass(2)
        controller.onTriggered()
        assertEquals(RINGING, phase)
    }

    @Test
    fun `a trigger never restarts a running call`() {
        controller.arm(SHAKE)
        controller.onTriggered()
        controller.answer()
        controller.onTriggered()
        assertEquals(IN_CALL, phase)
    }

    @Test
    fun `arming survives the button, a restart and a call, until the user cancels`() {
        controller.arm(SHAKE)
        controller.start(BUTTON)
        assertEquals(BUTTON, state.trigger)
        controller.cancel()
        assertEquals(CallState(ARMED, SHAKE), state)
        assertEquals(CallState(ARMED, SHAKE), newController().state.value)

        controller.cancel()
        assertEquals(CallState(IDLE), state)
        assertEquals(CallState(IDLE), newController().state.value)
    }

    @Test
    fun `a trigger does not ring into an internet call, the button does`() {
        app.getSystemService(AudioManager::class.java).mode = AudioManager.MODE_IN_COMMUNICATION
        controller.arm(SHAKE)
        controller.onTriggered()
        assertEquals(ARMED, phase)
        assertEquals(StartResult.OK, controller.start(BUTTON))
    }

    @Test
    fun `an armed trigger listens again after a restart of the phone or an update`() {
        controller.arm(SHAKE)
        shadowOf(app).clearStartedServices()
        CallController.instance = newController()
        ResumeReceiver().onReceive(app, Intent(Intent.ACTION_BOOT_COMPLETED))
        CallController.instance = null
        assertEquals(ComponentName(app, CallService::class.java), shadowOf(app).nextStartedService.component)
    }

    @Test
    fun `a saved profile that this version cannot read is replaced`() {
        controller.arm(SHAKE)
        shadowOf(app).clearStartedServices()
        app.getSharedPreferences("eject_call", Context.MODE_PRIVATE).edit().putString("profile", "{}").commit()
        val updated = newController()
        updated.resume()
        assertNull(shadowOf(app).nextStartedService)
        updated.setProfile(profileJson())
        assertEquals("Mom", updated.profile?.callerName)
        pass(0)
        assertEquals("listens again", CallService::class.java.name, shadowOf(app).nextStartedService?.component?.className)
    }

    @Test
    fun `the volume trigger needs a pattern`() {
        assertEquals(StartResult.NEEDS_PATTERN, controller.arm(VOLUME))
        controller.setProfile(profileJson(pattern = listOf("UP", "UP")))
        assertEquals(StartResult.OK, controller.arm(VOLUME))
        assertEquals(CallState(ARMED, VOLUME), state)
    }

    @Test
    fun `a phone without the sensor has no shake trigger`() {
        val sensors = app.getSystemService(SensorManager::class.java)
        shadowOf(sensors).removeSensor(sensors.getDefaultSensor(Sensor.TYPE_ACCELEROMETER))
        assertEquals(StartResult.UNSUPPORTED, controller.arm(SHAKE))
    }

    // JavaScript and analytics

    @Test
    fun `times are epoch milliseconds for JavaScript`() {
        controller.setProfile(profileJson(delaySeconds = 10))
        controller.start(BUTTON)
        val js = state.toJs()
        assertEquals("countdown", js["phase"])
        assertEquals("button", js["trigger"])
        assertEquals(System.currentTimeMillis() + 10_000.0, (js["firesAt"] as Long).toDouble(), 100.0)
        assertNull(js["answeredAt"])
    }

    @Test
    fun `logs the start and the end with the old names`() {
        controller.setProfile(profileJson(delaySeconds = 10))
        controller.start(BUTTON)
        controller.cancel()
        assertEquals("a cancelled call is not the first one", listOf("eject_fired"), logged.map { it.first })

        logged.clear()
        controller.setProfile(profileJson())
        ring()
        controller.answer()
        pass(5)
        controller.end(HUNG_UP)
        assertEquals(
            listOf(
                "eject_fired" to mapOf("mode" to "button_now", "delay_sec" to 0, "scenario_id" to "mom"),
                "fake_call_started" to
                    mapOf("mode" to "button_now", "scenario_id" to "mom", "caller_name_present" to "yes"),
                "first_eject_fired" to mapOf("mode" to "button_now", "scenario_id" to "mom"),
                "scenario_first_use" to mapOf("scenario_id" to "mom"),
                "fake_call_ended" to mapOf("mode" to "button_now", "duration_sec" to 5, "reason" to "hungUp"),
            ),
            logged,
        )

        logged.clear()
        controller.setProfile(profileJson(delaySeconds = 10, pattern = listOf("UP", "UP")))
        controller.start(BUTTON)
        controller.cancel()
        assertEquals(listOf("eject_fired"), logged.map { it.first })
        assertEquals("button_delayed", logged.single().second["mode"])

        logged.clear()
        controller.arm(VOLUME)
        pass(2)
        controller.onTriggered()
        assertEquals("side_button", logged.single().second["mode"])
    }
}
