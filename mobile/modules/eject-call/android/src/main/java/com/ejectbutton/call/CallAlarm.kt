package com.ejectbutton.call

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.SystemClock

private const val EXTRA_TRIGGER = "trigger"
private const val EXTRA_SET_AT = "setAt"

/** Wakes a sleeping phone, or a killed app, when the call is due. */
class CallAlarm(private val context: Context) {
    private val alarms = context.getSystemService(AlarmManager::class.java)

    /** [firesAt] is in elapsed realtime. Returns false if the system may delay the alarm. */
    fun set(firesAt: Long, trigger: Trigger): Boolean {
        val intent = pendingIntent {
            putExtra(EXTRA_TRIGGER, trigger.id)
            putExtra(EXTRA_SET_AT, SystemClock.elapsedRealtime())
        }
        val isExact = canBeExact(alarms)
        if (isExact) {
            alarms.setExactAndAllowWhileIdle(AlarmManager.ELAPSED_REALTIME_WAKEUP, firesAt, intent)
        } else {
            alarms.setAndAllowWhileIdle(AlarmManager.ELAPSED_REALTIME_WAKEUP, firesAt, intent)
        }
        return isExact
    }

    fun cancel() = alarms.cancel(pendingIntent())

    private fun pendingIntent(extras: Intent.() -> Unit = {}) = PendingIntent.getBroadcast(
        context,
        0,
        Intent(context, Receiver::class.java).apply(extras),
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )

    class Receiver : BroadcastReceiver() {
        override fun onReceive(context: Context, intent: Intent) {
            val trigger = Trigger.of(intent.getStringExtra(EXTRA_TRIGGER)) ?: return
            CallController.get(context).onAlarm(trigger, intent.getLongExtra(EXTRA_SET_AT, 0))
        }
    }

    companion object {
        fun canBeExact(alarms: AlarmManager) =
            Build.VERSION.SDK_INT < Build.VERSION_CODES.S || alarms.canScheduleExactAlarms()
    }
}
