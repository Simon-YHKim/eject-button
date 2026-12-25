package com.ejectbutton.call

import android.Manifest
import android.app.Activity
import android.app.AlarmManager
import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.PowerManager
import android.provider.Settings
import android.telecom.TelecomManager
import kotlin.coroutines.resume
import kotlin.coroutines.suspendCoroutine
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.first
import expo.modules.interfaces.permissions.Permissions as SystemDialogs

/** `Permission` in types.ts. Only `overlay` can block a call. */
class Permissions(private val context: Context, private val controller: CallController) {
    private val isInFront = MutableStateFlow(true)

    fun onLeave() {
        isInFront.value = false
    }

    fun onReturn() {
        isInFront.value = true
    }

    fun status(permission: String): String {
        val isGranted = when (permission) {
            "overlay" -> Settings.canDrawOverlays(context)
            "callingAccount" ->
                if (!controller.phoneApp.isAvailable) return "unavailable"
                else controller.phoneApp.isSwitchedOn
            "battery" ->
                context.getSystemService(PowerManager::class.java).isIgnoringBatteryOptimizations(context.packageName)
            "phoneState" -> isGranted(Manifest.permission.READ_PHONE_STATE)
            "notifications" ->
                if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) return "unavailable"
                else isGranted(Manifest.permission.POST_NOTIFICATIONS)
            "alarm" ->
                if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) return "unavailable"
                else CallAlarm.canBeExact(context.getSystemService(AlarmManager::class.java))
            else -> return "unavailable"
        }
        return if (isGranted) "granted" else "denied"
    }

    /** Resumes when the user has answered the dialog or left the settings page. */
    suspend fun request(permission: String, activity: Activity, dialogs: SystemDialogs): String {
        if (status(permission) == "denied") {
            when (permission) {
                "overlay" -> openSettings(activity, Settings.ACTION_MANAGE_OVERLAY_PERMISSION)
                "callingAccount" -> switchAccountOn(activity, dialogs)
                "battery" -> openSettings(activity, Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS)
                "alarm" -> openSettings(activity, Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM)
                "phoneState" -> ask(activity, dialogs, Manifest.permission.READ_PHONE_STATE)
                "notifications" -> ask(activity, dialogs, Manifest.permission.POST_NOTIFICATIONS)
            }
        }
        return status(permission)
    }

    private fun isGranted(name: String) = context.checkSelfPermission(name) == PackageManager.PERMISSION_GRANTED

    /** After two refusals the system shows no dialog any more. Then only the settings page is left. */
    private suspend fun ask(activity: Activity, dialogs: SystemDialogs, name: String) {
        val couldExplain = activity.shouldShowRequestPermissionRationale(name)
        suspendCoroutine { done -> dialogs.askForPermissions({ done.resume(Unit) }, name) }
        val sawNoDialog = !isGranted(name) && !couldExplain && !activity.shouldShowRequestPermissionRationale(name)
        if (sawNoDialog) openSettings(activity, Settings.ACTION_APPLICATION_DETAILS_SETTINGS)
    }

    /** Without the phone permission the system does not tell whether the account is on. */
    private suspend fun switchAccountOn(activity: Activity, dialogs: SystemDialogs) {
        val phoneApp = controller.phoneApp
        controller.profile?.let { phoneApp.register(it.accountName) }
        if (!isGranted(Manifest.permission.READ_PHONE_STATE)) {
            ask(activity, dialogs, Manifest.permission.READ_PHONE_STATE)
            if (phoneApp.isSwitchedOn || !isGranted(Manifest.permission.READ_PHONE_STATE)) return
        }
        openFirst(activity, *ACCOUNT_SWITCHES, Intent(TelecomManager.ACTION_CHANGE_PHONE_ACCOUNTS))
    }

    private suspend fun openSettings(activity: Activity, action: String) {
        val app = Uri.fromParts("package", context.packageName, null)
        openFirst(activity, Intent(action, app), Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, app))
    }

    /** Opens the first page this phone has, and resumes when the user is back. */
    private suspend fun openFirst(activity: Activity, vararg pages: Intent) {
        isInFront.first { it } // A dialog that has just closed can still cover the app.
        val isOpen = pages.any {
            try {
                activity.startActivity(it)
                true
            } catch (_: ActivityNotFoundException) {
                false
            } catch (_: SecurityException) {
                false // The page exists but is not for other apps.
            }
        }
        if (!isOpen) return
        isInFront.first { !it }
        isInFront.first { it }
    }
}

/**
 * The list with the switches, one step deeper than the public page. It moved with Android 17, to an
 * app that has another name on Pixels than on Galaxies.
 */
private val ACCOUNT_SWITCHES = arrayOf(
    "com.android.server.telecom" to "com.android.server.telecom",
    "com.google.android.telecomui" to "com.android.server.telecomui",
    "com.android.server.telecomui" to "com.android.server.telecomui",
).map { (app, code) -> Intent().setClassName(app, "$code.settings.EnableAccountPreferenceActivity") }.toTypedArray()
