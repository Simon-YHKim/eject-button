package com.ejectbutton.call.ui

import android.content.res.Configuration
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.requiredSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.dp

private val NoActions = CallActions(accept = {}, decline = {}, end = {})

/**
 * The real call screen, laid out for a 412 x 892 dp phone and scaled to fit. It is dark when the phone
 * is, as the real one, whatever theme the user chose for the app.
 */
@Composable
fun CallPreview(style: CallStyle, ui: CallUi) {
    val phone = LocalContext.current.applicationContext.resources.configuration
    val configuration = Configuration(LocalConfiguration.current).apply { uiMode = phone.uiMode }
    BoxWithConstraints(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
        val density = minOf(constraints.maxWidth / 412f, constraints.maxHeight / 892f)
        if (density <= 0f) return@BoxWithConstraints
        // A smaller density scales everything and keeps text sharp, unlike a scaled layer.
        CompositionLocalProvider(
            LocalConfiguration provides configuration,
            LocalDensity provides Density(density),
            LocalCallPreview provides true,
        ) {
            Box(Modifier.requiredSize(412.dp, 892.dp).clipToBounds()) {
                if (ui.answeredAtElapsed == null) style.Incoming(ui, NoActions) else style.InCall(ui, NoActions)
            }
        }
    }
}
