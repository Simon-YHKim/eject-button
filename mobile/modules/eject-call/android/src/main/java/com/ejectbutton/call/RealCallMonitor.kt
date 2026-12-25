package com.ejectbutton.call

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.media.AudioManager
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.telephony.PhoneStateListener
import android.telephony.TelephonyCallback
import android.telephony.TelephonyManager
import androidx.annotation.RequiresApi

private const val POLL_MILLIS = 1_000L

/**
 * Notices phone and internet calls, so that a fake call never hides a real one. The audio mode
 * needs no permission. With the phone permission, calls that ring without sound are noticed too.
 */
class RealCallMonitor(private val context: Context, private val onRealCall: () -> Unit) : AutoCloseable {
    private val audio = context.getSystemService(AudioManager::class.java)
    private val telephony = context.getSystemService(TelephonyManager::class.java)
    private var lastMode = audio.mode
    private val stops = mutableListOf<() -> Unit>()

    init {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) watchMode() else pollMode()
        if (context.checkSelfPermission(Manifest.permission.READ_PHONE_STATE) == PackageManager.PERMISSION_GRANTED) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) watchPhone() else watchPhoneBeforeS()
        }
    }

    override fun close() {
        stops.forEach { it() }
        stops.clear()
    }

    /** Only a change counts: some apps leave the audio in call mode. */
    private fun onMode(mode: Int) {
        if (mode == lastMode) return
        lastMode = mode
        when (mode) {
            AudioManager.MODE_RINGTONE, AudioManager.MODE_IN_CALL, AudioManager.MODE_IN_COMMUNICATION -> onRealCall()
        }
    }

    private fun onPhoneState(state: Int) {
        if (state != TelephonyManager.CALL_STATE_IDLE) onRealCall()
    }

    @RequiresApi(Build.VERSION_CODES.S)
    private fun watchMode() {
        val listener = AudioManager.OnModeChangedListener(::onMode)
        audio.addOnModeChangedListener(context.mainExecutor, listener)
        stops += { audio.removeOnModeChangedListener(listener) }
    }

    private fun pollMode() {
        val handler = Handler(Looper.getMainLooper())
        val poll = object : Runnable {
            override fun run() {
                handler.postDelayed(this, POLL_MILLIS)
                onMode(audio.mode)
            }
        }
        poll.run()
        stops += { handler.removeCallbacks(poll) }
    }

    @RequiresApi(Build.VERSION_CODES.S)
    private fun watchPhone() {
        val callback = object : TelephonyCallback(), TelephonyCallback.CallStateListener {
            override fun onCallStateChanged(state: Int) = onPhoneState(state)
        }
        telephony.registerTelephonyCallback(context.mainExecutor, callback)
        stops += { telephony.unregisterTelephonyCallback(callback) }
    }

    @Suppress("DEPRECATION")
    private fun watchPhoneBeforeS() {
        val listener = object : PhoneStateListener() {
            @Deprecated("Replaced by TelephonyCallback in Android 12")
            override fun onCallStateChanged(state: Int, phoneNumber: String?) = onPhoneState(state)
        }
        telephony.listen(listener, PhoneStateListener.LISTEN_CALL_STATE)
        stops += { telephony.listen(listener, PhoneStateListener.LISTEN_NONE) }
    }
}
