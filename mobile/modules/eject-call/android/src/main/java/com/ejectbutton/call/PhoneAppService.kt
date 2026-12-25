package com.ejectbutton.call

import android.net.Uri
import android.telecom.Connection
import android.telecom.ConnectionRequest
import android.telecom.ConnectionService
import android.telecom.DisconnectCause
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
        return PhoneAppCall(controller, state.call!!, request.address).also { controller.onShown() }
    }

    /** Another call is ringing already. */
    override fun onCreateIncomingConnectionFailed(account: PhoneAccountHandle?, request: ConnectionRequest?) =
        controller.end(EndReason.REAL_CALL)
}

/** Passes the buttons of the phone app to the controller, and the end of the call back. */
private class PhoneAppCall(private val controller: CallController, call: Call, address: Uri?) : Connection() {
    private var cause = DisconnectCause.MISSED

    init {
        setAddress(address, TelecomManager.PRESENTATION_ALLOWED)
        // The phone app knows the name of a contact. Samsung's would show ours below it, so the name twice.
        if (call.profile.contactNumber == null) {
            setCallerDisplayName(call.profile.callerName, TelecomManager.PRESENTATION_ALLOWED)
        }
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
