package com.ejectbutton.call

import android.content.Context
import android.content.pm.PackageManager.NameNotFoundException
import android.content.res.Configuration
import java.util.Locale

private const val TELECOM = "com.android.server.telecom"
private const val REPLIES = 4

/**
 * The replies that Android offers for a real call, as this phone words them. [language] is the one of the
 * app, or null for that of the phone. Empty if the phone does not have them under the names of Android.
 *
 * No app can read the replies that the user wrote. A Galaxy keeps its list in its own call settings, so
 * the words of a real call can differ there.
 */
fun phoneReplies(context: Context, language: String?): List<String> {
    val telecom = try {
        context.createPackageContext(TELECOM, 0)
    } catch (_: NameNotFoundException) {
        return emptyList()
    }
    val configuration = Configuration(telecom.resources.configuration)
    if (language != null) configuration.setLocale(Locale.forLanguageTag(language))
    val texts = telecom.createConfigurationContext(configuration).resources
    return (1..REPLIES)
        .map { texts.getIdentifier("respond_via_sms_canned_response_$it", "string", TELECOM) }
        .filter { it != 0 }
        .map(texts::getString)
}
