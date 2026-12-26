package com.ejectbutton.call

import android.content.Context
import android.graphics.PixelFormat
import android.os.Build
import android.view.KeyEvent
import android.view.View
import android.view.WindowManager
import android.view.WindowManager.LayoutParams
import android.widget.FrameLayout
import androidx.activity.OnBackPressedDispatcher
import androidx.activity.OnBackPressedDispatcherOwner
import androidx.activity.setViewTreeOnBackPressedDispatcherOwner
import androidx.compose.runtime.Composable
import androidx.compose.ui.platform.ComposeView
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleOwner
import androidx.lifecycle.LifecycleRegistry
import androidx.lifecycle.setViewTreeLifecycleOwner
import androidx.savedstate.SavedStateRegistryController
import androidx.savedstate.SavedStateRegistryOwner
import androidx.savedstate.setViewTreeSavedStateRegistryOwner

/** A window over everything but the status bar. Creating it throws if the permission is gone. */
class CallWindow(
    context: Context,
    private val onVolumeKey: (VolumeStep) -> Unit,
    content: @Composable () -> Unit,
) : AutoCloseable {
    private val windows = context.getSystemService(WindowManager::class.java)
    private val owner = WindowOwner()
    private val root = Root(context)

    init {
        root.setViewTreeLifecycleOwner(owner)
        root.setViewTreeSavedStateRegistryOwner(owner)
        root.setViewTreeOnBackPressedDispatcherOwner(owner)
        root.addView(ComposeView(context).apply { setContent(content) })
        windows.addView(root, params())
        owner.registry.currentState = Lifecycle.State.RESUMED
    }

    override fun close() {
        owner.registry.currentState = Lifecycle.State.DESTROYED
        windows.removeViewImmediate(root)
    }

    @Suppress("DEPRECATION")
    private fun params() = LayoutParams(
        LayoutParams.MATCH_PARENT,
        LayoutParams.MATCH_PARENT,
        LayoutParams.TYPE_APPLICATION_OVERLAY,
        // The bars stay visible: hiding them makes the system explain full screen in a panel.
        // Only OneUi9Style hides one, on Samsung phones, which have no such panel.
        LayoutParams.FLAG_LAYOUT_IN_SCREEN or LayoutParams.FLAG_LAYOUT_INSET_DECOR or
            LayoutParams.FLAG_SHOW_WHEN_LOCKED or LayoutParams.FLAG_TURN_SCREEN_ON or
            LayoutParams.FLAG_KEEP_SCREEN_ON,
        PixelFormat.TRANSLUCENT,
    ).apply {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            setFitInsetsTypes(0)
            layoutInDisplayCutoutMode = LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS
        } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            layoutInDisplayCutoutMode = LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
        }
    }

    private inner class Root(context: Context) : FrameLayout(context) {
        init {
            // Before Android 11 this lets the window reach behind the bars and still learn their size.
            @Suppress("DEPRECATION")
            systemUiVisibility = View.SYSTEM_UI_FLAG_LAYOUT_STABLE or
                View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN or View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
        }

        override fun dispatchKeyEvent(event: KeyEvent): Boolean {
            val step = stepOf(event.keyCode)
            return when {
                // Back closes a list, but it does not end a real call either.
                event.keyCode == KeyEvent.KEYCODE_BACK -> {
                    if (event.action == KeyEvent.ACTION_UP) owner.onBackPressedDispatcher.onBackPressed()
                    true
                }
                step != null -> {
                    if (event.action == KeyEvent.ACTION_DOWN) onVolumeKey(step)
                    true
                }
                else -> super.dispatchKeyEvent(event)
            }
        }
    }

    /** What Compose expects of an activity. */
    private class WindowOwner : LifecycleOwner, SavedStateRegistryOwner, OnBackPressedDispatcherOwner {
        val registry = LifecycleRegistry(this)
        private val saved = SavedStateRegistryController.create(this).apply { performRestore(null) }

        override val onBackPressedDispatcher = OnBackPressedDispatcher()
        override val lifecycle get() = registry
        override val savedStateRegistry get() = saved.savedStateRegistry
    }
}
