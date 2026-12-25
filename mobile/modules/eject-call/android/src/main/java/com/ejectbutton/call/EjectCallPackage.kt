package com.ejectbutton.call

import android.content.Context
import android.view.KeyEvent
import expo.modules.core.interfaces.Package
import expo.modules.core.interfaces.ReactActivityHandler

/** Expo finds this class by its file name. It hands the volume keys of the open app to [VolumeKeys]. */
class EjectCallPackage : Package {
    override fun createReactActivityHandlers(activityContext: Context): List<ReactActivityHandler> {
        val keys = CallController.get(activityContext).volumeKeys
        return listOf(object : ReactActivityHandler {
            override fun onKeyDown(keyCode: Int, event: KeyEvent?) = event != null && keys.onKeyDown(event)
            override fun onKeyUp(keyCode: Int, event: KeyEvent?) = event != null && keys.onKeyUp(event)
        })
    }
}
