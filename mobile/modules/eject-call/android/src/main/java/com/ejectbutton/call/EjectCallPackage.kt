package com.ejectbutton.call

import android.content.Context
import android.view.KeyEvent
import expo.modules.core.interfaces.Package
import expo.modules.core.interfaces.ReactActivityHandler

/** Expo finds this class by its file name. It hands the volume keys of the open app to [VolumeKeys]. */
class EjectCallPackage : Package {
    override fun createReactActivityHandlers(activityContext: Context): List<ReactActivityHandler> {
        // This runs in the constructor of the activity, which cannot be used as a context yet.
        val keys by lazy { CallController.get(activityContext).volumeKeys }
        return listOf(object : ReactActivityHandler {
            override fun onKeyDown(keyCode: Int, event: KeyEvent?) = event != null && keys.onKeyDown(event)
            override fun onKeyUp(keyCode: Int, event: KeyEvent?) = event != null && keys.onKeyUp(event)
        })
    }
}
