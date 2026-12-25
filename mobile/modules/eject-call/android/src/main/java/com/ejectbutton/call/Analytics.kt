package com.ejectbutton.call

import android.content.Context
import android.os.Bundle
import com.google.firebase.analytics.FirebaseAnalytics

/** Never pass names or phone numbers. */
class Analytics(context: Context) {
    private val firebase = FirebaseAnalytics.getInstance(context)

    fun log(event: String, params: Map<String, Any?>) {
        val bundle = Bundle()
        for ((key, value) in params) {
            when (value) {
                // JavaScript has only doubles. Firebase keeps whole numbers and fractions apart.
                is Double -> if (value % 1 == 0.0) bundle.putLong(key, value.toLong()) else bundle.putDouble(key, value)
                is Number -> bundle.putLong(key, value.toLong())
                else -> bundle.putString(key, value.toString())
            }
        }
        firebase.logEvent(event, bundle)
    }

    /** Off until the user agrees, see the manifest. Firebase remembers the choice. */
    fun setEnabled(enabled: Boolean) = firebase.setAnalyticsCollectionEnabled(enabled)
}
