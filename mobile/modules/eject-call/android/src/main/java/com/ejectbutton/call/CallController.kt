package com.ejectbutton.call

import android.annotation.SuppressLint
import android.content.Context
import android.content.Intent
import android.hardware.Sensor
import android.hardware.SensorManager
import android.media.AudioManager
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
import android.os.SystemClock
import android.provider.Settings
import android.util.Log
import android.widget.Toast
import androidx.core.content.ContextCompat
import androidx.core.content.edit
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import org.json.JSONException
import org.json.JSONObject

private const val RING_MILLIS = 45_000L
/** After a call the hand is often still moving, or a key is pressed once more. */
private const val COOLDOWN_MILLIS = 1_500L
/** Up to this delay the phone stays awake, because alarms can be late by some seconds. */
private const val SHORT_DELAY_MILLIS = 120_000L
private const val LOCK_MARGIN_MILLIS = 10_000L

/**
 * The only owner of the call state. [CallService] turns the state into windows, sound and sensors,
 * and JavaScript only shows it, so neither can change a call by being created or destroyed.
 *
 * Everything that changes the state runs on the main thread.
 */
class CallController(
    private val context: Context,
    private val log: (event: String, params: Map<String, Any>) -> Unit,
) {
    val history = CallHistory(context)
    val settings = SettingsStore(context)
    val volumeKeys = VolumeKeys(this)
    val phoneApp = PhoneApp(context)

    private val prefs = context.getSharedPreferences("eject_call", Context.MODE_PRIVATE)
    private val alarm = CallAlarm(context)
    private val handler = Handler(Looper.getMainLooper())
    private val wakeLock = context.getSystemService(PowerManager::class.java)
        .newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "EjectCall:ring")
        .apply { setReferenceCounted(false) }

    /** Alarms set before this belong to a process that was killed. */
    private val createdAt = SystemClock.elapsedRealtime()
    private var triggersFrom = 0L
    private var isShown = false

    /** Stays set during a call and after a restart of the process, until the user turns it off. */
    private var armed: Trigger?
        get() = Trigger.of(prefs.getString("armed", null))
        set(value) = prefs.edit { putString("armed", value?.id) }

    /** Null before JavaScript sent the first one, or if another version of the app saved it. */
    val profile: CallProfile?
        get() = prefs.getString("profile", null)?.let {
            try {
                callProfile(JSONObject(it))
            } catch (error: JSONException) {
                Log.w("EjectCall", "The saved profile cannot be read", error)
                null
            }
        }

    private val _state = MutableStateFlow(savedCountdown() ?: resting())
    val state = _state.asStateFlow()

    init {
        _state.value.firesAt?.let { schedule(it, _state.value.call!!) }
    }

    fun setProfile(json: JSONObject) {
        // A broken profile fails here, where JavaScript sees it, and not when the call is due.
        val accountName = callProfile(json).accountName
        val old = profile
        val isRenamed = accountName != old?.accountName
        prefs.edit { putString("profile", json.toString()) }
        // Until now an armed trigger could not listen. This runs on the thread of JavaScript.
        if (old == null) handler.post(::resume)
        if (isRenamed && phoneApp.isSwitchedOn) phoneApp.register(accountName)
    }

    fun start(trigger: Trigger): StartResult {
        val profile = profile
        return when {
            _state.value.call != null || isRealCall() -> StartResult.BUSY
            profile == null -> StartResult.UNSUPPORTED
            !canShow(profile) -> StartResult.NEEDS_OVERLAY
            else -> {
                val call = newCall(profile, trigger)
                logStart(call)
                if (profile.delaySeconds > 0) countDown(call) else ring(call)
                StartResult.OK
            }
        }
    }

    fun arm(trigger: Trigger): StartResult {
        val profile = profile
        return when {
            _state.value.call != null -> StartResult.BUSY
            profile == null || trigger !in triggers() -> StartResult.UNSUPPORTED
            !canShow(profile) -> StartResult.NEEDS_OVERLAY
            trigger == Trigger.VOLUME && profile.volumePattern.isEmpty() -> StartResult.NEEDS_PATTERN
            else -> {
                armed = trigger
                publish(resting())
                StartResult.OK
            }
        }
    }

    /** The triggers that can be armed on this phone. */
    fun triggers(): List<Trigger> {
        val sensors = context.getSystemService(SensorManager::class.java)
        val canShake = sensors.getDefaultSensor(Sensor.TYPE_ACCELEROMETER) != null
        return if (canShake) listOf(Trigger.SHAKE, Trigger.VOLUME) else listOf(Trigger.VOLUME)
    }

    /** The armed trigger noticed a shake or the volume pattern. */
    fun onTriggered() {
        val trigger = armed ?: return
        if (_state.value.phase != Phase.ARMED || SystemClock.elapsedRealtime() < triggersFrom) return
        if (isInternetCall()) return
        if (start(trigger) == StartResult.NEEDS_OVERLAY) showOverlayMissing()
    }

    fun onAlarm(trigger: Trigger, setAt: Long) {
        val state = _state.value
        when {
            state.phase == Phase.COUNTDOWN -> ringWhenDue(state.call!!)
            state.call == null && setAt < createdAt && !isRealCall() ->
                profile?.let { ring(newCall(it, trigger)) }
        }
    }

    /** The call screen is on the display. */
    fun onShown() {
        val call = _state.value.call ?: return
        isShown = true
        val hasName = if (call.profile.callerName.isBlank()) "no" else "yes"
        val params = eventParams(call)
        log("fake_call_started", params + ("caller_name_present" to hasName))
        logOnce("first_eject_logged", "first_eject_fired", params)
        logOnce("first_scenario_logged", "scenario_first_use", params - "mode")
    }

    fun answer() {
        val state = _state.value
        if (state.phase != Phase.RINGING) return
        handler.removeCallbacksAndMessages(null)
        _state.value = state.copy(phase = Phase.IN_CALL, answeredAt = SystemClock.elapsedRealtime())
    }

    /** Every countdown and call ends here. An armed trigger waits for the next one. */
    fun end(reason: EndReason) {
        val state = _state.value
        val call = state.call ?: return
        handler.removeCallbacksAndMessages(null)
        alarm.cancel()
        clearCountdown()
        wakeLock.release()

        val millis = state.answeredAt?.let { SystemClock.elapsedRealtime() - it } ?: 0
        val seconds = (millis / 1000).toInt()
        history.add(call.profile.callerName, call.trigger, reason, System.currentTimeMillis() - millis, seconds)
        if (isShown) settings.countCall()
        if (isShown || reason == EndReason.FAILED) {
            log("fake_call_ended", mapOf("mode" to mode(call), "duration_sec" to seconds, "reason" to reason.id))
        }
        isShown = false
        triggersFrom = SystemClock.elapsedRealtime() + COOLDOWN_MILLIS
        _state.value = resting()
    }

    /** Ends the countdown or call, or else turns the armed trigger off. */
    fun cancel() {
        if (_state.value.call != null) return end(EndReason.CANCELLED)
        armed = null
        _state.value = resting()
    }

    /** After a restart of the process or the phone a trigger is still armed, but nothing listens. */
    fun resume() {
        if (profile != null) publish(_state.value)
    }

    fun onOverlayFailed() {
        showOverlayMissing()
        end(EndReason.FAILED)
    }

    /** Without the service there is no call screen and no trigger, so the state must not claim them. */
    fun onServiceFailed(error: RuntimeException) {
        Log.e("EjectCall", "The call service could not start", error)
        armed = null
        end(EndReason.FAILED)
        _state.value = resting()
    }

    private fun countDown(call: Call) {
        val firesAt = SystemClock.elapsedRealtime() + call.profile.delaySeconds * 1000L
        schedule(firesAt, call)
        saveCountdown(firesAt, call.trigger)
        publish(CallState(Phase.COUNTDOWN, call.trigger, firesAt = firesAt, call = call))
    }

    /** The handler is on time, but stands still while the phone sleeps. Then the alarm rings. */
    private fun schedule(firesAt: Long, call: Call) {
        val delay = firesAt - SystemClock.elapsedRealtime()
        val isExact = alarm.set(firesAt, call.trigger)
        if (delay <= SHORT_DELAY_MILLIS || !isExact) wakeLock.acquire(delay + LOCK_MARGIN_MILLIS)
        handler.postDelayed({ ringWhenDue(call) }, delay)
    }

    /** After a restart of the process nothing has reported a real call that was already there. */
    private fun ringWhenDue(call: Call) = if (isRealCall()) end(EndReason.REAL_CALL) else ring(upToDate(call))

    /** The settings stay open during a countdown, so the call follows what they say when it rings. */
    private fun upToDate(call: Call) = profile?.takeIf(::canShow)?.let { newCall(it, call.trigger) } ?: call

    private fun saveCountdown(firesAt: Long, trigger: Trigger) = prefs.edit {
        putLong("countdown_fires_at", firesAt)
        putString("countdown_trigger", trigger.id)
        putInt("countdown_boot", bootCount())
    }

    private fun clearCountdown() = prefs.edit {
        remove("countdown_fires_at")
        remove("countdown_trigger")
        remove("countdown_boot")
    }

    /** The countdown of a process that was killed. After a restart of the phone it is no longer expected. */
    private fun savedCountdown(): CallState? {
        val firesAt = prefs.getLong("countdown_fires_at", 0)
        val trigger = Trigger.of(prefs.getString("countdown_trigger", null)) ?: return null
        val isAhead = firesAt > SystemClock.elapsedRealtime() && prefs.getInt("countdown_boot", -1) == bootCount()
        val profile = profile
        if (!isAhead || profile == null) {
            clearCountdown()
            return null
        }
        return CallState(Phase.COUNTDOWN, trigger, firesAt = firesAt, call = newCall(profile, trigger))
    }

    private fun bootCount() = Settings.Global.getInt(context.contentResolver, Settings.Global.BOOT_COUNT, 0)

    private fun newCall(profile: CallProfile, trigger: Trigger) =
        Call(profile, profile.callerLabels.randomOrNull().orEmpty(), trigger)

    private fun ring(call: Call) {
        handler.removeCallbacksAndMessages(null)
        alarm.cancel()
        clearCountdown()
        wakeLock.acquire(RING_MILLIS + LOCK_MARGIN_MILLIS)
        handler.postDelayed({ end(EndReason.MISSED) }, RING_MILLIS)
        publish(CallState(Phase.RINGING, call.trigger, call = call))
    }

    /** The phone app does not need our permission to draw over other apps. */
    private fun canShow(profile: CallProfile) =
        Settings.canDrawOverlays(context) || profile.style == SYSTEM_STYLE && phoneApp.isSwitchedOn

    private fun resting() = armed?.let { CallState(Phase.ARMED, it) } ?: CallState(Phase.IDLE)

    private fun publish(state: CallState) {
        _state.value = state
        if (state.phase == Phase.IDLE) return
        try {
            ContextCompat.startForegroundService(context, Intent(context, CallService::class.java))
        } catch (error: RuntimeException) {
            onServiceFailed(error)
        }
    }

    private val audioMode get() = context.getSystemService(AudioManager::class.java).mode

    /** Internet calls do not stop the button: some apps keep the audio in call mode all the time. */
    private fun isRealCall() = audioMode == AudioManager.MODE_RINGTONE || audioMode == AudioManager.MODE_IN_CALL

    /** Since Android 11 the system resets the mode of an app that has no call. */
    private fun isInternetCall() =
        Build.VERSION.SDK_INT >= Build.VERSION_CODES.R && audioMode == AudioManager.MODE_IN_COMMUNICATION

    private fun showOverlayMissing() {
        val text = profile?.strings?.overlayMissing ?: return
        Toast.makeText(context, text, Toast.LENGTH_LONG).show()
    }

    private fun logStart(call: Call) =
        log("eject_fired", eventParams(call) + ("delay_sec" to call.profile.delaySeconds))

    /** The flags are those of the old app, so an update does not send the events again. */
    private fun logOnce(flag: String, event: String, params: Map<String, Any>) {
        val flags = context.legacyPrefs()
        if (flags.getBoolean(flag, false)) return
        flags.edit { putBoolean(flag, true) }
        log(event, params)
    }

    private fun eventParams(call: Call) = mapOf("mode" to mode(call), "scenario_id" to call.profile.callerId)

    private fun mode(call: Call) = when {
        call.trigger != Trigger.BUTTON -> call.trigger.eventMode
        call.profile.delaySeconds > 0 -> "button_delayed"
        else -> "button_now"
    }

    companion object {
        /** Lives as long as the process and holds only the application context. */
        @SuppressLint("StaticFieldLeak")
        internal var instance: CallController? = null

        @Synchronized
        fun get(context: Context): CallController = instance
            ?: context.applicationContext.let { app -> CallController(app, Analytics(app)::log) }.also { instance = it }
    }
}
