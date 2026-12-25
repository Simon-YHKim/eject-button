package com.ejectbutton.call

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import androidx.core.content.ContextCompat

/** Listens for system broadcasts until the result is closed. */
fun Context.onBroadcast(vararg actions: String, action: (Intent) -> Unit): AutoCloseable {
    val receiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context, intent: Intent) = action(intent)
    }
    val filter = IntentFilter().apply { actions.forEach(::addAction) }
    ContextCompat.registerReceiver(this, receiver, filter, ContextCompat.RECEIVER_NOT_EXPORTED)
    return AutoCloseable { unregisterReceiver(receiver) }
}
