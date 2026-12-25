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
    fun ring(call: Call): Boolean {
        if (!isSwitchedOn) return false
        val extras = Bundle()
        extras.putParcelable(TelecomManager.EXTRA_INCOMING_CALL_ADDRESS, address(call))
        return try {
            telecom?.addNewIncomingCall(account, extras)
            true
        } catch (error: SecurityException) {
            Log.w("EjectCall", "The phone app refused the call", error)
            false
        }
    }

    /**
     * For a phone number the phone app shows the name from the contacts, or the bare number. Google's
     * shows a SIP address as it is, so that can be the name of someone who is not in the contacts.
     * Samsung's shows "No caller ID" for it, so there the number is large and the name is small.
     */
    private fun address(call: Call): Uri? {
        val name = call.profile.callerName
        val number = call.profile.contactNumber
            ?: PhoneNumber.find(call.label)?.value.takeIf { telecom?.defaultDialerPackage == SAMSUNG_DIALER }
        return when {
            number != null -> Uri.fromParts(PhoneAccount.SCHEME_TEL, number, null)
            name.isNotBlank() -> Uri.fromParts(PhoneAccount.SCHEME_SIP, name, null)
            else -> null
        }
    }
}

private const val SAMSUNG_DIALER = "com.samsung.android.dialer"

/** Too long for an emergency number. */
private val PhoneNumber = Regex("""[+(]?\d(?:[ ()./-]*\d){6,}""")
