package com.ejectbutton.call.ui

import com.ejectbutton.call.SYSTEM_STYLE

/** Every call screen the app can draw, and the rule that picks one for this phone. */
object CallStyles {
    val all: List<CallStyle> = listOf(OneUiStyle, PixelStyle)

    fun autoId(manufacturer: String): String =
        (all.firstOrNull { manufacturer.lowercase() in it.manufacturers } ?: PixelStyle).id

    fun resolve(id: String, manufacturer: String): CallStyle {
        val wanted = if (id == "auto" || id == SYSTEM_STYLE) autoId(manufacturer) else id
        return all.firstOrNull { it.id == wanted } ?: PixelStyle
    }
}
