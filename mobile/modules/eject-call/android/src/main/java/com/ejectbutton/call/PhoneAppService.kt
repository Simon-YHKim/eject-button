package com.ejectbutton.call

import android.net.Uri
import android.provider.ContactsContract.PhoneLookup
import android.telecom.Connection
import android.telecom.ConnectionRequest
import android.telecom.ConnectionService
import android.telecom.DisconnectCause
import android.telecom.PhoneAccount
import android.telecom.PhoneAccountHandle
import android.telecom.TelecomManager
import kotlinx.coroutines.MainScope
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.launch

/** The system asks this for the call that [PhoneApp] announced. */
class PhoneAppService : ConnectionService() {
    private val controller get() = CallController.get(this)

    override fun onCreateIncomingConnection(account: PhoneAccountHandle?, request: ConnectionRequest): Connection {
        val state = controller.state.value
        if (state.phase != Phase.RINGING) return Connection.createCanceledConnection()
        val call = state.call!!
        val name = call.profile.callerName.takeUnless { isContact(request.address, it) }
        return PhoneAppCall(controller, call, request.address, name).also { controller.onShown() }
    }

    /** The phone app then finds the [name] by itself. Samsung's would show ours below it, so the name twice. */
    private fun isContact(address: Uri?, name: String): Boolean {
        if (address?.scheme != PhoneAccount.SCHEME_TEL) return false
        val number = Uri.encode(address.schemeSpecificPart)
        return try {
            contentResolver.query(
                Uri.withAppendedPath(PhoneLookup.CONTENT_FILTER_URI, number),
                arrayOf(PhoneLookup.DISPLAY_NAME), null, null, null,
            )?.use { rows ->
                generateSequence { rows.takeIf { it.moveToNext() } }.any { it.getString(0)?.trim() == name }
            } ?: false
        } catch (_: SecurityException) {
            false
        }
    }

    /** Another call is ringing already. */
    override fun onCreateIncomingConnectionFailed(account: PhoneAccountHandle?, request: ConnectionRequest?) =
        controller.end(EndReason.REAL_CALL)
}

/** Passes the buttons of the phone app to the controller, and the end of the call back. */
private class PhoneAppCall(
    private val controller: CallController,
    call: Call,
    address: Uri?,
    name: String?,
) : Connection() {
    private var cause = DisconnectCause.MISSED

    init {
        setAddress(address, TelecomManager.PRESENTATION_ALLOWED)
        name?.let { setCallerDisplayName(it, TelecomManager.PRESENTATION_ALLOWED) }
        // Without the last one the system itself tries to send the message of a declined call. Android and
        // One UI then stop, because our account has no SIM. Other makers may not.
        connectionCapabilities = CAPABILITY_MUTE or CAPABILITY_SUPPORT_HOLD or CAPABILITY_HOLD or
            CAPABILITY_CAN_SEND_RESPONSE_VIA_CONNECTION
        audioModeIsVoip = true
        setRinging()
        MainScope().launch {
            controller.state.first { it.call !== call }
            setDisconnected(DisconnectCause(cause))
            destroy()
        }
    }

    override fun onAnswer() {
        cause = DisconnectCause.LOCAL
        setActive()
        controller.answer()
    }

    override fun onReject() {
        cause = DisconnectCause.REJECTED
        controller.end(EndReason.DECLINED)
    }

    override fun onReject(rejectReason: Int) = onReject()

    /** Nobody gets the message. */
    override fun onReject(replyMessage: String?) = onReject()
    override fun onDisconnect() = controller.end(EndReason.HUNG_UP)
    override fun onAbort() = onDisconnect()
    override fun onHold() = setOnHold()
    override fun onUnhold() = setActive()
}
