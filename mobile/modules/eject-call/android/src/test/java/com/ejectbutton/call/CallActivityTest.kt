package com.ejectbutton.call

import android.app.Application
import android.os.Looper
import androidx.core.view.WindowCompat
import androidx.test.core.app.ApplicationProvider
import java.io.File
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Robolectric
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config
import org.robolectric.shadows.ShadowSettings

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [35], qualifiers = "notnight")
class CallActivityTest {
    private val controller = CallController(ApplicationProvider.getApplicationContext<Application>()) { _, _ -> }

    @Before
    fun setUp() {
        ShadowSettings.setCanDrawOverlays(true)
        CallController.instance = controller
    }

    @After
    fun tearDown() {
        CallController.instance = null
    }

    /** Whether the icons of the status bar and of the navigation bar are dark, while ringing and in the call. */
    private fun darkIcons(style: String, hasPhoto: Boolean): List<Pair<Boolean, Boolean>> {
        val photo = if (hasPhoto) File.createTempFile("photo", ".jpg").path else null
        controller.settings.update(mapOf("callPhoto" to photo))
        controller.setProfile(profileJson(style = style))
        controller.start(Trigger.BUTTON)
        val window = Robolectric.buildActivity(CallActivity::class.java).setup().get().window
        val bars = WindowCompat.getInsetsController(window, window.decorView)
        val ringing = bars.isAppearanceLightStatusBars to bars.isAppearanceLightNavigationBars
        controller.answer()
        shadowOf(Looper.getMainLooper()).idle()
        val inCall = bars.isAppearanceLightStatusBars to bars.isAppearanceLightNavigationBars
        controller.end(EndReason.HUNG_UP)
        shadowOf(Looper.getMainLooper()).idle()
        return listOf(ringing, inCall)
    }

    @Test
    fun `the icons of the system bars stand out from what is behind them`() {
        assertEquals(listOf(true to true, true to true), darkIcons("pixel", hasPhoto = false))
        // The light panel with the buttons covers the lower part of the photo during the call.
        assertEquals(listOf(false to false, false to true), darkIcons("pixel", hasPhoto = true))
        assertEquals(listOf(false to false, false to false), darkIcons("oneui", hasPhoto = true))
    }
}
