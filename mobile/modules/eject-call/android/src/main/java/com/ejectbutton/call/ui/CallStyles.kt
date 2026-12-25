package com.ejectbutton.call.ui

import android.content.Context
import android.os.Build
import android.telecom.TelecomManager

/** Every call screen the app can draw, and the rule that picks one for this phone. */
object CallStyles {
    val all: List<CallStyle> = listOf(OneUiStyle(OneUi.ofThisPhone()), PixelStyle(tap = false), PixelStyle(tap = true))

    /** The [dialer] comes first, because some Galaxy phones use the one of Google. */
    fun autoId(dialer: String?, manufacturer: String): String = when {
        dialer == "com.google.android.dialer" -> "pixel"
        dialer == "com.samsung.android.dialer" || manufacturer.equals("samsung", ignoreCase = true) -> "oneui"
        else -> "pixel"
    }

    fun autoId(context: Context): String =
        autoId(context.getSystemService(TelecomManager::class.java)?.defaultDialerPackage, Build.MANUFACTURER)

    /** [id] can also be `auto`, or `system` when the phone app is not available. */
    fun resolve(id: String, autoId: String): CallStyle =
        all.firstOrNull { it.id == id } ?: all.first { it.id == autoId }

    fun resolve(id: String, context: Context): CallStyle = resolve(id, autoId(context))
}
