package com.ejectbutton.call

import android.app.Service
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.IBinder
import androidx.core.app.ServiceCompat
import kotlinx.coroutines.Job
import kotlinx.coroutines.MainScope
import kotlinx.coroutines.cancel
import kotlinx.coroutines.launch

/**
 * Runs whenever the state is not idle. It keeps the process alive and does what the state asks for.
 *
 * It is one service, and it only stops itself, because the system crashes an app that stops a
 * foreground service before it is ready, and refuses to start one from the background.
 */
class CallService : Service() {
    private lateinit var controller: CallController
    private lateinit var notifications: CallNotifications
    private val scope = MainScope()
    private var watching: Job? = null
    private var lastStartId = 0

    private var session: CallSession? = null
    private var armed: Trigger? = null
    private var detector: AutoCloseable? = null

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        controller = CallController.get(this)
        notifications = CallNotifications(this)
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        lastStartId = startId
        val state = controller.state.value
        if (!goToForeground(state)) return START_NOT_STICKY
        // A new collector gets the current state. A running one was already told about it.
        if (watching == null) watching = scope.launch { controller.state.collect(::apply) }
        else stopIfIdle(state)
        return START_STICKY
    }

    override fun onDestroy() {
        scope.cancel()
        session?.close()
        detector?.close()
        super.onDestroy()
    }

    /** States can be skipped, so this looks only at what is there and what should be there. */
    private fun apply(state: CallState) {
        if (session?.call !== state.call) {
            session?.close()
            session = state.call?.let { CallSession(this, controller, it) }
        }
        val trigger = state.trigger.takeIf { state.phase == Phase.ARMED }
        if (armed != trigger) {
            detector?.close()
            detector = when (trigger) {
                Trigger.SHAKE -> ShakeTrigger(this, controller::onTriggered)
                Trigger.VOLUME -> {
                    val pattern = { controller.profile?.volumePattern.orEmpty() }
                    VolumeTrigger(this, pattern, controller::onTriggered)
                }
                else -> null
            }
            armed = trigger
        }
        if (state.phase != Phase.IDLE) goToForeground(state)
        session?.update(state)
        stopIfIdle(state)
    }

    private fun stopIfIdle(state: CallState) {
        if (state.phase == Phase.IDLE) stopSelf(lastStartId)
    }

    private fun goToForeground(state: CallState): Boolean {
        val profile = controller.profile ?: return false
        val (id, notification) = notifications.service(state, profile)
        var types = ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE
        // The media session of the volume trigger needs its own type. After a restart of the phone
        // Android 15 refuses that type alone, but not together with the special use.
        if (state == CallState(Phase.ARMED, Trigger.VOLUME)) {
            types = types or ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK
        }
        return try {
            ServiceCompat.startForeground(this, id, notification, types)
            true
        } catch (error: RuntimeException) {
            controller.onServiceFailed(error)
            stopSelf()
            false
        }
    }
}
