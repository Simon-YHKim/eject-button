package com.ejectbutton.call

import android.content.ComponentName
import android.content.Context
import android.net.Uri
import android.os.Bundle
import android.telecom.PhoneAccount
import android.telecom.PhoneAccountHandle
import android.telecom.TelecomManager
import android.util.Log

/**
 * The style `system`: the phone app shows our call like a real one. The user has to switch our
 * calling account on once.
 */
class PhoneApp(context: Context) {
    private val telecom: TelecomManager? = context.getSystemService(TelecomManager::class.java)
    val account = PhoneAccountHandle(ComponentName(context, PhoneAppService::class.java), "call")

    /** Some tablets have no phone app. */
    val isAvailable get() = telecom?.defaultDialerPackage != null

    /** The system tells this only with the phone permission. */
    val isSwitchedOn: Boolean
        get() = try {
            telecom != null && account in telecom.callCapablePhoneAccounts
        } catch (_: SecurityException) {
            false
        }

    /**
     * Puts the account on the list where the user can switch it on, or changes its [name]. It is only
     * for SIP: with `tel` the phone would ask which account to use for each real call the user makes.
     */
    fun register(name: String) {
        if (!isAvailable) return
        telecom?.registerPhoneAccount(
            PhoneAccount.builder(account, name)
                .setCapabilities(PhoneAccount.CAPABILITY_CALL_PROVIDER)
                .addSupportedUriScheme(PhoneAccount.SCHEME_SIP)
                .build(),
        )
    }

    /** [PhoneAppService] is asked for the call next. Returns false if the account is switched off. */
    fun ring(profile: CallProfile): Boolean {
        if (!isSwitchedOn) return false
        val extras = Bundle()
        extras.putParcelable(TelecomManager.EXTRA_INCOMING_CALL_ADDRESS, address(profile))
        return try {
            telecom?.addNewIncomingCall(account, extras)
            true
        } catch (error: SecurityException) {
            Log.w("EjectCall", "The phone app refused the call", error)
            false
        }
    }

    /**
     * The phone app shows a SIP address as it is, so that can be the name. For a phone number it
     * shows the name from the contacts, or the bare number.
     */
    private fun address(profile: CallProfile): Uri? = when {
        profile.contactNumber != null -> Uri.fromParts(PhoneAccount.SCHEME_TEL, profile.contactNumber, null)
        profile.callerName.isNotBlank() -> Uri.fromParts(PhoneAccount.SCHEME_SIP, profile.callerName, null)
        else -> null
    }
}
