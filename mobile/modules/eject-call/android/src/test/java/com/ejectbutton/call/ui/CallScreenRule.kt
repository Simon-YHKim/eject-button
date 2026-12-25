package com.ejectbutton.call.ui

import android.graphics.Bitmap
import android.graphics.Canvas
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.view.MotionEvent
import androidx.activity.ComponentActivity
import androidx.compose.runtime.BroadcastFrameClock
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Recomposer
import androidx.compose.runtime.snapshots.Snapshot
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.node.RootForTest
import androidx.compose.ui.platform.ComposeView
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsNode
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.semantics.getAllSemanticsNodes
import androidx.compose.ui.semantics.getOrNull
import androidx.compose.ui.unit.toSize
import androidx.core.graphics.Insets
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import java.time.Duration
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.android.asCoroutineDispatcher
import kotlinx.coroutines.cancel
import kotlinx.coroutines.launch
import org.junit.rules.ExternalResource
import org.robolectric.Robolectric
import org.robolectric.RuntimeEnvironment
import org.robolectric.Shadows.shadowOf
import org.robolectric.shadows.ShadowChoreographer

val EnglishStrings = CallStrings(
    incomingCall = "Incoming call",
    accept = "Answer",
    decline = "Decline",
    endCall = "End call",
    mute = "Mute",
    speaker = "Speaker",
    keypad = "Keypad",
    hide = "Hide",
    bluetooth = "Bluetooth",
    record = "Record",
    more = "More",
    hold = "Hold",
    addCall = "Add call",
    videoCall = "Video call",
    callAssist = "Call Assist",
    sendMessage = "Send message",
    swipeUpToAnswer = "Swipe up to answer",
    callEnded = "Call ended",
    notificationTitle = "",
    notificationText = "",
    overlayMissing = "",
)

/** Shows a composable in a window of any size, with a clock that only [run] moves. */
class CallScreenRule : ExternalResource() {
    private var close: () -> Unit = {}
    private lateinit var frames: BroadcastFrameClock
    private lateinit var activity: ComponentActivity

    lateinit var view: ComposeView
        private set

    private val root get() = view.getChildAt(0) as RootForTest

    // Without this, endless animations keep the main looper busy forever.
    override fun before() = ShadowChoreographer.setPaused(true)

    override fun after() = close()

    /** [qualifiers] are the night mode and the density; in mdpi one pixel is one dp. */
    fun show(
        width: Int,
        height: Int,
        fontScale: Float = 1f,
        qualifiers: String = "night-mdpi",
        insets: Insets = Insets.NONE,
        language: String = "en",
        content: @Composable () -> Unit,
    ) {
        close()
        val orientation = if (width > height) "land" else "port"
        RuntimeEnvironment.setQualifiers("$language-w${width}dp-h${height}dp-$orientation-$qualifiers")
        RuntimeEnvironment.setFontScale(fontScale)

        // Compose's own recomposer is bound to the looper of the first test in the process.
        frames = BroadcastFrameClock()
        val scope = CoroutineScope(Handler(Looper.getMainLooper()).asCoroutineDispatcher() + frames)
        val recomposer = Recomposer(scope.coroutineContext)
        scope.launch { recomposer.runRecomposeAndApplyChanges() }

        val controller = Robolectric.buildActivity(ComponentActivity::class.java).setup()
        activity = controller.get()
        view = ComposeView(activity).apply {
            setParentCompositionContext(recomposer)
            setContent(content)
        }
        activity.setContentView(view)
        close = {
            controller.pause().stop().destroy()
            recomposer.cancel()
            scope.cancel()
        }
        run(32)
        ViewCompat.dispatchApplyWindowInsets(
            view.getChildAt(0),
            WindowInsetsCompat.Builder().setInsets(WindowInsetsCompat.Type.systemBars(), insets).build(),
        )
        run(64)
    }

    fun run(millis: Long) {
        for (frame in 1..(millis + 15) / 16) {
            Snapshot.sendApplyNotifications()
            shadowOf(Looper.getMainLooper()).idleFor(Duration.ofMillis(16))
            frames.sendFrame(SystemClock.uptimeMillis() * 1_000_000)
            shadowOf(Looper.getMainLooper()).idle()
            root.measureAndLayoutForTest()
        }
    }

    fun nodes(): List<SemanticsNode> =
        root.semanticsOwner.getAllSemanticsNodes(mergingEnabled = true)
            .filter { it.layoutInfo.isPlaced }

    fun texts(): List<String> =
        nodes().flatMap { it.config.getOrNull(SemanticsProperties.Text).orEmpty() }.map { it.text }

    /** Of a text outside the buttons. Null if it is not on the screen. */
    fun textBounds(text: String): Rect? = nodes().firstOrNull { node ->
        SemanticsProperties.ContentDescription !in node.config &&
            node.config.getOrNull(SemanticsProperties.Text)?.any { it.text == text } == true
    }?.run { Rect(positionInRoot, size.toSize()) }

    /** The buttons that are on. */
    fun selected(): List<String> = nodes().filter { it.config.getOrNull(SemanticsProperties.Selected) == true }
        .flatMap { it.config[SemanticsProperties.ContentDescription] }

    fun hasButton(label: String) = buttons(label).isNotEmpty()

    /** Not clipped, so a control that is partly outside the window is noticed. */
    fun bounds(label: String): Rect = buttons(label).single().run { Rect(positionInRoot, size.toSize()) }

    private fun buttons(label: String) = nodes().filter {
        SemanticsActions.OnClick in it.config &&
            it.config.getOrNull(SemanticsProperties.ContentDescription) == listOf(label)
    }

    /** A slow drag. The finger rests at the end, so it is never a flick. */
    fun drag(from: Offset, by: Offset, release: Boolean = true) {
        val start = SystemClock.uptimeMillis()
        touch(MotionEvent.ACTION_DOWN, start, from)
        for (step in 1..10) {
            run(16)
            touch(MotionEvent.ACTION_MOVE, start, from + by * (step / 10f))
        }
        run(200)
        touch(MotionEvent.ACTION_MOVE, start, from + by)
        if (release) touch(MotionEvent.ACTION_UP, start, from + by)
        run(48)
    }

    fun back() = activity.onBackPressedDispatcher.onBackPressed()

    fun tap(label: String) = tap(bounds(label).center)

    fun tap(at: Offset) {
        val start = SystemClock.uptimeMillis()
        touch(MotionEvent.ACTION_DOWN, start, at)
        run(32)
        touch(MotionEvent.ACTION_UP, start, at)
        run(48)
    }

    private fun touch(action: Int, start: Long, at: Offset) {
        val event = MotionEvent.obtain(start, SystemClock.uptimeMillis(), action, at.x, at.y, 0)
        view.dispatchTouchEvent(event)
        event.recycle()
    }

    fun picture(): Bitmap =
        Bitmap.createBitmap(view.width, view.height, Bitmap.Config.ARGB_8888).also { view.draw(Canvas(it)) }
}
