package com.ejectbutton.call.ui

import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.ui.graphics.ImageBitmap

/** Translated texts, sent by JavaScript with every profile. Mirrors `CallStrings` in types.ts. */
@Immutable
data class CallStrings(
    val incomingCall: String,
    val accept: String,
    val decline: String,
    val endCall: String,
    val mute: String,
    val speaker: String,
    val keypad: String,
    val hide: String,
    val bluetooth: String,
    val record: String,
    val more: String,
    val hold: String,
    val addCall: String,
    val videoCall: String,
    val callAssist: String,
    val sendMessage: String,
    val swipeUpToAnswer: String,
    val callEnded: String,
    val notificationTitle: String,
    val notificationText: String,
    val overlayMissing: String,
)

@Immutable
data class CallUi(
    val callerName: String,
    val callerLabel: String,
    val strings: CallStrings,
    /** Name of the connected Bluetooth audio device, or null. */
    val bluetoothName: String? = null,
    /** `SystemClock.elapsedRealtime()` when the call was answered. Null while ringing. */
    val answeredAtElapsed: Long? = null,
    /** The picture the user chose for the background. */
    val photo: ImageBitmap? = null,
    /** What the phone offers to send instead of answering. Without any, "Send message" does nothing. */
    val replies: List<String> = emptyList(),
)

/** The only things a call screen can ask for. Mute, keypad and the like are local UI state. */
@Immutable
class CallActions(
    val accept: () -> Unit,
    val decline: () -> Unit,
    val end: () -> Unit,
)

/**
 * One phone maker's call screens, drawn by us. A style is pure UI: it knows
 * nothing about services, so the live call and the in-app preview share it.
 *
 * Rules: accept, decline and end stay visible and at least 64 dp at any window
 * size and font scale until the user opens a list over them; everything else may shrink or disappear. Window insets
 * are available through the usual Compose insets APIs.
 */
interface CallStyle {
    val id: String

    /** Whether the screen is dark without a photo. [night] is the system setting. */
    fun isDark(night: Boolean): Boolean = true

    @Composable
    fun Incoming(ui: CallUi, actions: CallActions)

    @Composable
    fun InCall(ui: CallUi, actions: CallActions)
}
