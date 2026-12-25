package com.ejectbutton.call

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/** After a restart of the phone or an update of the app, an armed trigger listens again. */
class ResumeReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) = CallController.get(context).resume()
}
