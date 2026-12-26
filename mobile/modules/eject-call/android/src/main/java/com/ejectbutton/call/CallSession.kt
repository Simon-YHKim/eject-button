package com.ejectbutton.call

import android.app.KeyguardManager
import android.content.Context
import android.content.Intent
import android.media.AudioDeviceCallback
import android.media.AudioDeviceInfo
import android.media.AudioManager
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
import android.util.Log
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.graphics.asImageBitmap
import com.ejectbutton.call.ui.CallActions
import com.ejectbutton.call.ui.CallStyles
import com.ejectbutton.call.ui.CallUi

private const val ACTIVITY_CHECK_MILLIS = 1_000L
private const val SCREEN_ON_MILLIS = 10_000L
private const val MAX_TALK_MILLIS = 60 * 60_000L

/**
 * Everything one call shows, plays and listens to, from its countdown to its end. In the style
 * `system` the phone app takes over when the call rings.
 */
class CallSession(
    private val context: Context,
    private val controller: CallController,
    val call: Call,
) : AutoCloseable {
    private val power = context.getSystemService(PowerManager::class.java)
    private val audio = context.getSystemService(AudioManager::class.java)
    private val handler = Handler(Looper.getMainLooper())
    private val notifications = CallNotifications(context)
    private val ringer = Ringer(context, call.profile)
    private val realCalls = RealCallMonitor(context) { controller.end(EndReason.REAL_CALL) }

    /** Turns the screen off at the ear, so that a cheek cannot hang up. */
    private val proximity = PowerManager.PROXIMITY_SCREEN_OFF_WAKE_LOCK
        .takeIf(power::isWakeLockLevelSupported)
        ?.let { power.newWakeLock(it, "EjectCall:ear").apply { setReferenceCounted(false) } }

    /** The activity turns the screen on too, but some phones do not let it open. */
    @Suppress("DEPRECATION")
    private val screen = power.newWakeLock(
        PowerManager.FULL_WAKE_LOCK or PowerManager.ACQUIRE_CAUSES_WAKEUP or PowerManager.ON_AFTER_RELEASE,
        "EjectCall:screen",
    ).apply { setReferenceCounted(false) }

    private var ui by mutableStateOf(CallUi(call.profile.callerName, call.label, call.profile.strings))
    private var isShown = false
    private var window: CallWindow? = null
    private var screenOff: AutoCloseable? = null

    private val headsets = object : AudioDeviceCallback() {
        override fun onAudioDevicesAdded(devices: Array<AudioDeviceInfo>) = findHeadset()
        override fun onAudioDevicesRemoved(devices: Array<AudioDeviceInfo>) = findHeadset()
    }

    fun update(state: CallState) {
        if (state.phase >= Phase.RINGING && !isShown) {
            isShown = true
            if (call.profile.style != SYSTEM_STYLE || !ringInPhoneApp()) draw()
        }
        if (state.phase == Phase.IN_CALL && window != null && ui.answeredAtElapsed == null) {
            ui = ui.copy(answeredAtElapsed = state.answeredAt)
            ringer.answer()
            proximity?.acquire(MAX_TALK_MILLIS)
        }
    }

    override fun close() {
        handler.removeCallbacksAndMessages(null)
        realCalls.close()
        ringer.close()
        proximity?.release()
        screen.release()
        screenOff?.close()
        audio.unregisterAudioDeviceCallback(headsets)
        notifications.hideLockScreenCall()
        window?.close()
    }

    private fun ringInPhoneApp(): Boolean {
        val rings = controller.phoneApp.ring(call)
        if (rings) realCalls.close() // It would take this call for a real one.
        return rings
    }

    private fun draw() {
        val style = CallStyles.resolve(call.profile.style, context)
        ui = ui.copy(
            photo = CallPhoto.load(controller.settings.callPhoto)?.asImageBitmap(),
            replies = phoneReplies(context, controller.settings.language),
        )
        val actions = CallActions(
            accept = controller::answer,
            decline = { controller.end(EndReason.DECLINED) },
            end = { controller.end(EndReason.HUNG_UP) },
        )
        try {
            window = CallWindow(context, ::onVolumeKey) {
                if (ui.answeredAtElapsed == null) style.Incoming(ui, actions) else style.InCall(ui, actions)
            }
        } catch (error: RuntimeException) {
            // The permission was taken away since the start, or the phone does not allow the window.
            Log.w("EjectCall", "The call window could not open", error)
            return controller.onOverlayFailed()
        }
        screen.acquire(SCREEN_ON_MILLIS)
        openActivity()
        audio.registerAudioDeviceCallback(headsets, handler)
        // The activity keeps the screen on. If it goes off anyway, the user pressed the power button,
        // which silences a ringing phone.
        screenOff = context.onBroadcast(Intent.ACTION_SCREEN_OFF) { if (CallActivity.isOpen) ringer.silence() }
        ringer.start()
        controller.onShown()
    }

    /**
     * As on a real call, a volume key silences the ringing and later changes the volume of the call.
     * Left to the system, it would show the volume of the media.
     */
    private fun onVolumeKey(step: VolumeStep) {
        if (ui.answeredAtElapsed == null) return ringer.silence()
        val direction = if (step == VolumeStep.UP) AudioManager.ADJUST_RAISE else AudioManager.ADJUST_LOWER
        audio.adjustStreamVolume(AudioManager.STREAM_VOICE_CALL, direction, AudioManager.FLAG_SHOW_UI)
    }

    private fun openActivity() {
        context.startActivity(
            Intent(context, CallActivity::class.java)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_NO_ANIMATION),
        )
        handler.postDelayed({
            val isLocked = context.getSystemService(KeyguardManager::class.java).isKeyguardLocked
            if (isLocked && !CallActivity.isOpen) notifications.showLockScreenCall(call.profile)
        }, ACTIVITY_CHECK_MILLIS)
    }

    private fun findHeadset() {
        val headset = audio.getDevices(AudioManager.GET_DEVICES_OUTPUTS).firstOrNull {
            it.type == AudioDeviceInfo.TYPE_BLUETOOTH_A2DP || it.type == AudioDeviceInfo.TYPE_BLUETOOTH_SCO ||
                it.type == AudioDeviceInfo.TYPE_BLE_HEADSET || it.type == AudioDeviceInfo.TYPE_HEARING_AID
        }
        ui = ui.copy(bluetoothName = headset?.productName?.toString()?.ifBlank { null })
    }
}
