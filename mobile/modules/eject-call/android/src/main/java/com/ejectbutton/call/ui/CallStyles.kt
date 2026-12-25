package com.ejectbutton.call.ui

import android.content.Context
import android.os.Build
import android.telecom.TelecomManager

/** Every call screen the app can draw, and the rule that picks one for this phone. */
object CallStyles {
    val all: List<CallStyle> = listOf(oneUiOfThisPhone(), PixelStyle(tap = false), PixelStyle(tap = true))

    /**
     * Samsung changed its call screens with these versions. The app may not read the version of One UI,
     * but each one belongs to an Android version. [minor] is 1 for the second Android 16.
     */
    fun oneUi(sdk: Int, minor: Int): CallStyle = when {
        sdk >= 37 -> OneUi9Style
        else -> OneUiStyle(hasCard = sdk < 36 || minor < 1)
    }

    private fun oneUiOfThisPhone(): CallStyle {
        val sdk = Build.VERSION.SDK_INT
        return oneUi(sdk, if (sdk >= 36) Build.getMinorSdkVersion(Build.VERSION.SDK_INT_FULL) else 0)
    }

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
