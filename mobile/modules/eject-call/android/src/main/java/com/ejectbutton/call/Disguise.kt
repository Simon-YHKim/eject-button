package com.ejectbutton.call

import android.content.ComponentName
import android.content.Context
import android.content.pm.PackageManager

private const val NONE = "none"

/**
 * The launcher icon. Each choice is an activity alias with the component name of the old app, whose
 * state Android has kept since the user chose it there.
 */
class Disguise(private val context: Context) {
    private val packages = context.packageManager
    private val components = mapOf(
        NONE to "com.ejectbutton.MainActivity",
        "calculator" to "com.ejectbutton.launcher.Calculator",
        "memo" to "com.ejectbutton.launcher.Memo",
        "weather" to "com.ejectbutton.launcher.Weather",
        "clock" to "com.ejectbutton.launcher.Clock",
    ).mapValues { (_, name) -> ComponentName(context, name) }

    val all = components.keys.toList()

    /** Only the normal icon is on by default, so any other one that is on was chosen. */
    fun current(): String = components.entries.firstOrNull { (_, component) ->
        packages.getComponentEnabledSetting(component) == PackageManager.COMPONENT_ENABLED_STATE_ENABLED
    }?.key ?: NONE

    fun set(disguise: String) {
        val chosen = components.getValue(disguise)
        // First the new icon, so that the launcher never sees an app without one.
        setState(chosen, PackageManager.COMPONENT_ENABLED_STATE_ENABLED)
        for (other in components.values - chosen) setState(other, PackageManager.COMPONENT_ENABLED_STATE_DISABLED)
    }

    private fun setState(component: ComponentName, state: Int) =
        packages.setComponentEnabledSetting(component, state, PackageManager.DONT_KILL_APP)
}
