package com.ejectbutton.call

import android.app.Activity
import android.app.ActivityManager
import android.content.res.Configuration
import android.os.Build
import android.os.Bundle
import android.view.WindowManager.LayoutParams
import androidx.core.view.WindowCompat
import com.ejectbutton.call.ui.CallStyles
import kotlinx.coroutines.MainScope
import kotlinx.coroutines.cancel
import kotlinx.coroutines.launch

/**
 * Transparent, behind the call window. Only an activity can wake a locked phone and let that window
 * show over the lock screen. It has its own task, so when it is gone the user sees what was there before.
 */
class CallActivity : Activity() {
    private val scope = MainScope()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
            setShowWhenLocked(true)
            setTurnScreenOn(true)
        } else {
            @Suppress("DEPRECATION")
            window.addFlags(LayoutParams.FLAG_SHOW_WHEN_LOCKED or LayoutParams.FLAG_TURN_SCREEN_ON)
        }
        // If it ever outlives the call window, it must not block the phone.
        window.addFlags(LayoutParams.FLAG_KEEP_SCREEN_ON or LayoutParams.FLAG_NOT_TOUCHABLE)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R && isOverPicker()) setTranslucent(false)
        scope.launch {
            CallController.get(this@CallActivity).state.collect {
                if (it.phase < Phase.RINGING) finishAndRemoveTask() else colorBarIcons()
            }
        }
    }

    /** As long as a picker of the system can be seen behind this, Android hides the call window. */
    private fun isOverPicker() = getSystemService(ActivityManager::class.java).appTasks
        .any { task -> task.taskInfo?.topActivity?.let { it.packageName != packageName } == true }

    override fun onConfigurationChanged(newConfig: Configuration) {
        super.onConfigurationChanged(newConfig)
        colorBarIcons()
    }

    /** The system takes the colour of the icons from this window, not from the one above it. */
    private fun colorBarIcons() {
        val controller = CallController.get(this)
        val state = controller.state.value
        val profile = state.call?.profile ?: return
        val night = resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK
        val isDark = CallStyles.resolve(profile.style, this).isDark(night == Configuration.UI_MODE_NIGHT_YES)
        val hasPhoto = controller.settings.callPhoto != null
        WindowCompat.getInsetsController(window, window.decorView).apply {
            isAppearanceLightStatusBars = !isDark && !hasPhoto
            // During the call a panel in the colour of the style covers the lower part of the photo.
            isAppearanceLightNavigationBars = !isDark && (!hasPhoto || state.phase == Phase.IN_CALL)
        }
    }

    override fun onResume() {
        super.onResume()
        isOpen = true
    }

    override fun onDestroy() {
        isOpen = false
        scope.cancel()
        super.onDestroy()
    }

    companion object {
        /** Some phones silently refuse to open it over the lock screen. */
        var isOpen = false
            private set
    }
}
