package com.ejectbutton.call.ui

/** Every call screen the app can draw, and the rule that picks one for this phone. */
object CallStyles {
    val all: List<CallStyle> = emptyList()

    fun autoId(manufacturer: String): String = "pixel"

    fun resolve(id: String, manufacturer: String): CallStyle {
        val wanted = if (id == "auto") autoId(manufacturer) else id
        return all.firstOrNull { it.id == wanted } ?: all.first()
    }
}
