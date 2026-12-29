package com.ejectbutton.call

import com.ejectbutton.call.ui.CallStrings
import org.json.JSONArray
import org.json.JSONObject

/** The style in which the phone app shows the call. */
const val SYSTEM_STYLE = "system"

/** Mirrors `CallProfile` in types.ts. */
data class CallProfile(
    val callerId: String,
    val callerName: String,
    val callerLabels: List<String>,
    val contactNumber: String?,
    val style: String,
    val delaySeconds: Int,
    val ringtone: Boolean,
    /** What [openRingtone] takes. Null follows the phone. */
    val ringtoneSound: String?,
    val vibration: Boolean,
    val volumePattern: List<VolumeStep>,
    val accountName: String,
    val strings: CallStrings,
)

fun callProfile(json: JSONObject) = CallProfile(
    callerId = json.getString("callerId"),
    callerName = json.getString("callerName"),
    callerLabels = json.getJSONArray("callerLabels").strings(),
    contactNumber = json.textOrNull("contactNumber"),
    style = json.getString("style"),
    delaySeconds = json.getInt("delaySeconds"),
    ringtone = json.getBoolean("ringtone"),
    ringtoneSound = json.textOrNull("ringtoneSound"),
    vibration = json.getBoolean("vibration"),
    volumePattern = json.getJSONArray("volumePattern").strings().map(VolumeStep::valueOf),
    accountName = json.getString("accountName"),
    strings = callStrings(json.getJSONObject("strings")),
)

fun callStrings(json: JSONObject) = CallStrings(
    incomingCall = json.getString("incomingCall"),
    accept = json.getString("accept"),
    decline = json.getString("decline"),
    endCall = json.getString("endCall"),
    mute = json.getString("mute"),
    speaker = json.getString("speaker"),
    keypad = json.getString("keypad"),
    hide = json.getString("hide"),
    bluetooth = json.getString("bluetooth"),
    record = json.getString("record"),
    more = json.getString("more"),
    hold = json.getString("hold"),
    addCall = json.getString("addCall"),
    videoCall = json.getString("videoCall"),
    callAssist = json.getString("callAssist"),
    sendMessage = json.getString("sendMessage"),
    swipeUpToAnswer = json.getString("swipeUpToAnswer"),
    callEnded = json.getString("callEnded"),
    notificationTitle = json.getString("notificationTitle"),
    notificationText = json.getString("notificationText"),
    overlayMissing = json.getString("overlayMissing"),
)

private fun JSONObject.textOrNull(name: String) = if (isNull(name)) null else getString(name)

private fun JSONArray.strings() = List(length()) { getString(it) }
