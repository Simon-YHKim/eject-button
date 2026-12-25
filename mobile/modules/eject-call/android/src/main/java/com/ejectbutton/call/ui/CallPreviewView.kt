package com.ejectbutton.call.ui

import android.content.Context
import android.os.SystemClock
import android.view.MotionEvent
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.produceState
import androidx.compose.runtime.setValue
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.platform.ComposeView
import com.ejectbutton.call.CallPhoto
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.views.ExpoView
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

/** Picture of a call screen for the style picker. Takes no touches and is hidden from screen readers. */
class CallPreviewView(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
    private var styleId by mutableStateOf("auto")
    private var name by mutableStateOf("")
    private var label by mutableStateOf("")
    private var answeredAt by mutableStateOf<Long?>(null)
    private var photoPath by mutableStateOf<String?>(null)
    private var texts by mutableStateOf<CallStrings?>(null)

    // Compose asks for new layout passes that React Native would ignore.
    override val shouldUseAndroidLayout = true

    init {
        importantForAccessibility = IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS
        val content = ComposeView(context)
        content.setContent {
            val photo by produceState<ImageBitmap?>(null, photoPath) {
                value = withContext(Dispatchers.IO) { CallPhoto.load(photoPath)?.asImageBitmap() }
            }
            texts?.let {
                CallPreview(
                    CallStyles.resolve(styleId, context),
                    CallUi(name, label, it, answeredAtElapsed = answeredAt, photo = photo),
                )
            }
        }
        addView(content, LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT))
    }

    fun setStyle(style: String) {
        styleId = style
    }

    fun setCallerName(name: String) {
        this.name = name
    }

    fun setCallerLabel(label: String) {
        this.label = label
    }

    fun setPhoto(path: String?) {
        photoPath = path
    }

    /** `ringing` or `inCall`. */
    fun setPhase(phase: String) {
        answeredAt = if (phase == "inCall") SystemClock.elapsedRealtime() - PREVIEW_CALL_MILLIS else null
    }

    fun setStrings(strings: CallStrings) {
        texts = strings
    }

    override fun dispatchTouchEvent(event: MotionEvent) = false

    // React Native may measure a view before it is attached. Compose cannot do that.
    override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) {
        if (isAttachedToWindow) {
            super.onMeasure(widthMeasureSpec, heightMeasureSpec)
        } else {
            setMeasuredDimension(MeasureSpec.getSize(widthMeasureSpec), MeasureSpec.getSize(heightMeasureSpec))
        }
    }

    override fun onAttachedToWindow() {
        super.onAttachedToWindow()
        requestLayout()
    }

    private companion object {
        const val PREVIEW_CALL_MILLIS = 12_000L
    }
}
