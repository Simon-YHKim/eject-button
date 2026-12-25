package com.ejectbutton.call

import org.json.JSONObject

private val TEXTS = listOf(
    "incomingCall", "accept", "decline", "endCall", "mute", "speaker", "keypad", "bluetooth", "record", "more",
    "hold", "addCall", "videoCall", "callAssist", "sendMessage", "swipeUpToAnswer", "callEnded",
    "notificationTitle", "notificationText", "overlayMissing",
)

/** The profile as JavaScript sends it. The text of each string is its key. */
fun profileJson(
    name: String = "Mom",
    labels: List<String> = listOf("010-1234-5678"),
    delaySeconds: Int = 0,
    pattern: List<String> = emptyList(),
    ringtone: Boolean = true,
    vibration: Boolean = true,
    style: String = "auto",
    contactNumber: String? = null,
    accountName: String = "Mobile",
    photo: String? = null,
) = JSONObject(
    mapOf(
        "callerId" to "mom",
        "callerName" to name,
        "callerLabels" to labels,
        "contactNumber" to contactNumber,
        "style" to style,
        "photo" to photo,
        "delaySeconds" to delaySeconds.toDouble(),
        "ringtone" to ringtone,
        "vibration" to vibration,
        "volumePattern" to pattern,
        "accountName" to accountName,
        "strings" to TEXTS.associateWith { it },
    ),
)
