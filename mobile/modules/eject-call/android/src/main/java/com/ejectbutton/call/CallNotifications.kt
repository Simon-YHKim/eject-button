package com.ejectbutton.call

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.core.app.NotificationCompat

/** The ids are those of the old app, so the user's settings for them stay. */
private enum class Channel(val id: String, val importance: Int) {
    CALL("eject_call", NotificationManager.IMPORTANCE_LOW),
    SHAKE("eject_shake", NotificationManager.IMPORTANCE_LOW),
    VOLUME("eject_side_button", NotificationManager.IMPORTANCE_MIN),
    /** The only one that may open the call screen over the lock screen. */
    LOCK_SCREEN("eject_call_v2", NotificationManager.IMPORTANCE_HIGH),
}

/** Notifications that do not tell what the app is. */
class CallNotifications(private val context: Context) {
    private val manager = context.getSystemService(NotificationManager::class.java)

    /** The notification of the running service and its id. */
    fun service(state: CallState, profile: CallProfile): Pair<Int, Notification> {
        val (id, channel) = when {
            state.phase != Phase.ARMED -> 1001 to Channel.CALL
            state.trigger == Trigger.SHAKE -> 1002 to Channel.SHAKE
            else -> 1003 to Channel.VOLUME
        }
        return id to builder(channel, profile).setOngoing(true).build()
    }

    /** Asks the system to open [CallActivity] where the app itself may not. */
    fun showLockScreenCall(profile: CallProfile) {
        // Without this right the notification would only be a riddle on the lock screen.
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE && !manager.canUseFullScreenIntent()) return
        val open = PendingIntent.getActivity(
            context,
            0,
            Intent(context, CallActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
            PendingIntent.FLAG_IMMUTABLE,
        )
        val notification = builder(Channel.LOCK_SCREEN, profile)
            .setCategory(NotificationCompat.CATEGORY_CALL)
            .setFullScreenIntent(open, true)
            .build()
        manager.notify(LOCK_SCREEN_ID, notification)
    }

    fun hideLockScreenCall() = manager.cancel(LOCK_SCREEN_ID)

    private fun builder(channel: Channel, profile: CallProfile): NotificationCompat.Builder {
        val title = profile.strings.notificationTitle
        manager.createNotificationChannel(
            NotificationChannel(channel.id, title, channel.importance).apply { setSound(null, null) },
        )
        return NotificationCompat.Builder(context, channel.id)
            .setSmallIcon(android.R.drawable.ic_menu_manage)
            .setContentTitle(title)
            .setContentText(profile.strings.notificationText)
            .setShowWhen(false)
    }

    private companion object {
        const val LOCK_SCREEN_ID = 1004
    }
}
