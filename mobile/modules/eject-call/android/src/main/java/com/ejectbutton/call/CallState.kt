package com.ejectbutton.call

import android.os.SystemClock

// Every `id` is the word that types.ts uses.

/** In the order a call goes through them. */
enum class Phase(val id: String) {
    IDLE("idle"),
    ARMED("armed"),
    COUNTDOWN("countdown"),
    RINGING("ringing"),
    IN_CALL("inCall"),
}

/** [eventMode] is what the old app called it in analytics. */
enum class Trigger(val id: String, val eventMode: String) {
    BUTTON("button", "button"),
    SHAKE("shake", "shake"),
    VOLUME("volume", "side_button");

    companion object {
        fun of(id: String?) = entries.firstOrNull { it.id == id }
    }
}

enum class EndReason(val id: String) {
    DECLINED("declined"),
    HUNG_UP("hungUp"),
    MISSED("missed"),
    REAL_CALL("realCall"),
    CANCELLED("cancelled"),
    FAILED("failed"),
}

enum class StartResult(val id: String) {
    OK("ok"),
    BUSY("busy"),
    NEEDS_OVERLAY("needsOverlay"),
    NEEDS_PATTERN("needsPattern"),
    UNSUPPORTED("unsupported"),
}

/** One call. It keeps the profile and the label it started with. */
data class Call(val profile: CallProfile, val label: String, val trigger: Trigger)

/** Times are `SystemClock.elapsedRealtime()`, which neither sleep nor a changed clock affects. */
data class CallState(
    val phase: Phase,
    val trigger: Trigger? = null,
    val firesAt: Long? = null,
    val answeredAt: Long? = null,
    val call: Call? = null,
) {
    fun toJs(): Map<String, Any?> {
        val bootedAt = System.currentTimeMillis() - SystemClock.elapsedRealtime()
        return mapOf(
            "phase" to phase.id,
            "trigger" to trigger?.id,
            "firesAt" to firesAt?.plus(bootedAt),
            "answeredAt" to answeredAt?.plus(bootedAt),
        )
    }
}
