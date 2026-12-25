package com.ejectbutton.call.ui

import android.animation.ValueAnimator
import android.content.res.Configuration
import android.graphics.Bitmap
import android.graphics.Color
import android.os.SystemClock
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.platform.LocalConfiguration
import androidx.core.graphics.Insets
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import org.robolectric.util.ReflectionHelpers
import org.robolectric.util.ReflectionHelpers.ClassParameter

private val Sizes = listOf(320 to 568, 360 to 640, 412 to 915, 640 to 360, 915 to 412, 673 to 841, 1280 to 800)
private val CardStyle = OneUiStyle(hasCard = true)
private val OneUiStyles = listOf(CardStyle, OneUiStyle(hasCard = false), OneUi9Style)
private val PixelStyles = listOf(false, true).map(::PixelStyle)
private val Styles: List<CallStyle> = OneUiStyles + PixelStyles

private val Replies = listOf(
    "Sorry, I can't talk right now. Please send me a message and I will read it soon.",
    "I'll call you right back.",
    "I'll call you later.",
    "Can't talk now. Call me later?",
)

private val Names = listOf("Dr. Kim Seoul University Hosp.", "서울대학교병원 응급의료센터 김민수 교수님 진료실", "डॉ. राजेश कुमार श्रीवास्तव जी")

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [35])
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class CallScreenTest {
    @get:Rule
    val screen = CallScreenRule()

    private val log = mutableListOf<String>()
    private val actions = CallActions({ log += "accept" }, { log += "decline" }, { log += "end" })

    private fun showIncoming(style: CallStyle, width: Int = 412, height: Int = 915) = screen.show(width, height) {
        style.Incoming(CallUi("Mom", "Mobile", EnglishStrings), actions)
    }

    private fun showInCall(style: CallStyle) = screen.show(412, 915) {
        style.InCall(CallUi("Mom", "Mobile", EnglishStrings, answeredAtElapsed = 0), actions)
    }

    @Test
    fun `accept, decline and end are fully visible and at least 64 dp in every window`() {
        val problems = mutableListOf<String>()
        for (style in Styles) for ((width, height) in Sizes) for (fontScale in listOf(1f, 2f)) for (name in Names) {
            val insets = if (width < height) Insets.of(0, 32, 0, 48) else Insets.of(32, 24, 48, 24)
            val safe = Rect(
                insets.left.toFloat(),
                insets.top.toFloat(),
                (width - insets.right).toFloat(),
                (height - insets.bottom).toFloat(),
            )
            fun check(phase: String, vararg labels: String) {
                val all = labels.map(screen::bounds)
                for ((label, bounds) in labels.zip(all)) {
                    val inside = safe.intersect(bounds) == bounds
                    if (!inside || bounds.width < 64 || bounds.height < 64) {
                        problems += "$style $phase ${width}x$height x$fontScale $label $bounds"
                    }
                }
                if (all.size == 2 && all[0].overlaps(all[1])) problems += "$style ${width}x$height overlap"
            }

            screen.show(width, height, fontScale, insets = insets) {
                style.Incoming(CallUi(name, "010-1234-5678", EnglishStrings), actions)
            }
            check("incoming", EnglishStrings.accept, EnglishStrings.decline)

            screen.show(width, height, fontScale, insets = insets) {
                style.InCall(CallUi(name, "010-1234-5678", EnglishStrings, answeredAtElapsed = 0), actions)
            }
            check("in call", EnglishStrings.endCall)
            if (screen.hasButton(EnglishStrings.keypad)) {
                screen.tap(EnglishStrings.keypad)
                check("keypad", EnglishStrings.endCall)
                screen.tap("8")
                val typed = screen.textBounds("8")
                if (typed == null || typed.height < 20) problems += "$style ${width}x$height x$fontScale typed $typed"
            }
        }
        assertEquals("", problems.joinToString("\n"))
    }

    @Test
    fun `a tap on each control runs its action`() {
        for (style in Styles) {
            log.clear()
            showIncoming(style)
            screen.tap("Answer")
            screen.tap("Decline")
            showInCall(style)
            screen.tap("End call")
            assertEquals("$style", listOf("accept", "decline", "end"), log)
        }
    }

    private fun showReplies(style: CallStyle, width: Int = 412, height: Int = 915, fontScale: Float = 1f) =
        screen.show(width, height, fontScale, insets = Insets.of(0, 24, 0, 24)) {
            style.Incoming(CallUi("Mom", "Mobile", EnglishStrings, replies = Replies), actions)
        }

    @Test
    fun `a reply declines the call, and a tap beside the list closes it`() {
        for (style in Styles) {
            log.clear()
            showReplies(style)
            screen.tap("Send message")
            screen.run(500)
            screen.tap(Offset(206f, 100f))
            screen.run(500)
            assertFalse("$style", screen.hasButton(Replies.last()))
            screen.tap("Send message")
            screen.run(500)
            assertEquals("$style", emptyList<String>(), log)
            screen.tap(Replies.last())
            assertEquals("$style", listOf("decline"), log)
        }
    }

    @Test
    fun `a double tap on send message only opens the list`() {
        for (style in Styles) for (pause in 0L..200L step 25) {
            showReplies(style)
            val button = screen.bounds("Send message").center
            screen.tap(button)
            screen.run(pause)
            screen.tap(button)
            screen.run(500)
            assertEquals("$style $pause", emptyList<String>(), log)
            assertTrue("$style $pause", screen.hasButton(Replies.last()))
        }
    }

    @Test
    fun `back closes the replies`() {
        for (style in Styles) {
            showReplies(style)
            screen.tap("Send message")
            screen.run(500)
            screen.back()
            screen.run(500)
            assertFalse("$style", screen.hasButton(Replies.last()))
        }
    }

    @Test
    fun `the last reply can be reached in every window`() {
        for (style in Styles) for ((width, height) in Sizes) for (fontScale in listOf(1f, 2f)) {
            showReplies(style, width, height, fontScale)
            if (!screen.hasButton("Send message")) continue
            screen.tap("Send message")
            screen.run(500)
            val middle = Offset(width / 2f, height * 0.75f)
            repeat(3) { screen.drag(middle, Offset(0f, height * -0.4f)) }
            val last = screen.bounds(Replies.last())
            assertTrue("$style ${width}x$height x$fontScale $last", last.top > 24 && last.bottom <= height - 24)
        }
    }

    @Test
    fun `the replies of one ui follow a swipe up and down`() {
        for (style in OneUiStyles) {
            showReplies(style)
            screen.drag(screen.bounds("Send message").center, Offset(0f, -60f))
            screen.run(500)
            val card = screen.bounds(Replies.first())
            screen.drag(Offset(206f, card.top - 20), Offset(0f, 60f))
            screen.run(500)
            assertFalse("$style", screen.hasButton(Replies.first()))
        }
    }

    @Test
    fun `without replies there is nothing to open`() {
        for (style in Styles) {
            showIncoming(style)
            assertFalse("$style", screen.hasButton("Send message"))
        }
    }

    @Test
    fun `one ui answers after a long drag in any direction, not after a short one`() {
        showIncoming(OneUiStyles.last())
        val accept = screen.bounds("Answer").center
        screen.drag(accept, Offset(0f, -100f))
        assertEquals(emptyList<String>(), log)
        screen.drag(accept, Offset(0f, -170f))
        screen.drag(accept, Offset(170f, 0f))
        assertEquals(listOf("accept", "accept"), log)
        screen.drag(screen.bounds("Decline").center, Offset(-130f, -130f))
        assertEquals("decline", log.last())
    }

    @Test
    fun `pixel slider acts on release past two thirds of the way`() {
        showIncoming(PixelStyles[0])
        val thumb = Offset(206f, screen.bounds("Answer").center.y)
        screen.drag(thumb, Offset(60f, 0f))
        screen.run(1000)
        screen.drag(thumb, Offset(110f, 0f), release = false)
        assertEquals(emptyList<String>(), log)
        showIncoming(PixelStyles[0])
        screen.drag(thumb, Offset(110f, 0f))
        showIncoming(PixelStyles[0])
        screen.drag(thumb, Offset(-110f, 0f))
        assertEquals(listOf("accept", "decline"), log)
    }

    @Test
    fun `keypad shows the typed digits and closes again`() {
        for (style in Styles) {
            showInCall(style)
            screen.tap("Keypad")
            for (key in listOf("1", "0", "#")) screen.tap(key)
            assertTrue("$style", "10#" in screen.texts())
            screen.tap("Keypad")
            assertTrue("$style", "Mom" in screen.texts())
        }
    }

    @Test
    fun `on One UI 9 only one text gets smaller with the text size of the phone`() {
        fun heights(fontScale: Float): List<Float> {
            screen.show(412, 915, fontScale) {
                OneUi9Style.Incoming(CallUi("Mom", "Mobile", EnglishStrings), actions)
            }
            return listOf("Incoming call", "Mom", "Mobile", "Send message").map { screen.textBounds(it)!!.height }
        }
        val normal = heights(1f)
        val small = heights(0.8f)
        assertEquals(normal.dropLast(1), small.dropLast(1))
        assertTrue("$small", small.last() < normal.last())
    }

    @Test
    fun `the menu lets no tap through`() {
        for (style in Styles) {
            showInCall(style)
            screen.tap("More")
            screen.tap(screen.textBounds("Add call")!!.center)
            screen.tap(screen.textBounds("Video call")!!.center)
            assertTrue("$style", "Add call" in screen.texts())
            assertEquals("$style", listOf("More"), screen.selected())
        }
    }

    @Test
    fun `the menu does not cover the typed digits`() {
        // On the tiles the menu covers the keypad button, so it has to be closed first.
        for (style in PixelStyles + CardStyle) {
            showInCall(style)
            screen.tap("More")
            screen.tap("Keypad")
            assertTrue("$style", screen.hasButton("8"))
            assertFalse("$style", "Add call" in screen.texts())
        }
    }

    @Test
    fun `the timer counts real time`() {
        val start = SystemClock.elapsedRealtime()
        for (style in Styles) {
            screen.show(412, 915) {
                style.InCall(CallUi("Mom", "Mobile", EnglishStrings, answeredAtElapsed = start), actions)
            }
            val shown = { screen.texts().first { ":" in it } }
            screen.run(65_000)
            val expected = formatCallTime((SystemClock.elapsedRealtime() - start) / 1000)
            assertEquals("$style", expected, shown())
        }
    }

    @Test
    fun `the preview fits its bounds and stands still`() {
        for (style in Styles) {
            val start = SystemClock.elapsedRealtime() - 12_000
            screen.show(200, 300) {
                CallPreview(style, CallUi("Mom", "Mobile", EnglishStrings, answeredAtElapsed = start))
            }
            screen.run(5000)
            assertTrue("$style", "00:12" in screen.texts())
            val end = screen.bounds("End call")
            assertTrue("$style $end", end.left > 100 - 70 && end.right < 100 + 70 && end.bottom < 300)
        }
    }

    @Test
    fun `nothing moves when the user removed animations`() {
        fun moves(style: CallStyle): Boolean {
            showIncoming(style)
            screen.run(100)
            val before = screen.picture()
            screen.run(200)
            return !before.sameAs(screen.picture())
        }
        for (style in Styles) assertTrue("$style", moves(style))
        setAnimatorScale(0f)
        try {
            for (style in Styles) assertFalse("$style", moves(style))
        } finally {
            setAnimatorScale(1f)
        }
    }

    @Test
    fun `the photo of the user fills the window, sharp while it rings`() {
        val stripes = Bitmap.createBitmap(64, 64, Bitmap.Config.ARGB_8888).apply {
            for (x in 0 until width) for (y in 0 until height) {
                setPixel(x, y, if (x / 8 % 2 == 0) Color.RED else Color.BLUE)
            }
        }
        val ui = CallUi("Mom", "Mobile", EnglishStrings, photo = stripes.asImageBitmap())
        // Nothing else is drawn at the top edge.
        fun colors() = screen.picture().let { picture ->
            (0 until picture.width).map { picture.getPixel(it, 2) }
        }
        fun contrast() = colors().let { line -> line.maxOf(Color::red) - line.minOf(Color::red) }

        for (style in Styles) {
            screen.show(412, 915) { style.Incoming(ui, actions) }
            assertTrue("$style ${contrast()}", contrast() > 100)
        }
        for (style in OneUiStyles) {
            screen.show(412, 915) { style.InCall(ui.copy(answeredAtElapsed = 0), actions) }
            assertTrue("$style ${contrast()}", contrast() < 60)
        }
    }

    @Test
    fun `white text stays readable on a white photo`() {
        val white = Bitmap.createBitmap(64, 64, Bitmap.Config.ARGB_8888).apply { eraseColor(Color.WHITE) }
        val ui = CallUi("Mom", "Mobile", EnglishStrings, photo = white.asImageBitmap())
        for (style in Styles) for (answeredAt in listOf(null, 0L)) {
            screen.show(412, 915) {
                if (answeredAt == null) style.Incoming(ui, actions)
                else style.InCall(ui.copy(answeredAtElapsed = answeredAt), actions)
            }
            // 4.5:1 for text that is 85 % white.
            val background = Color.red(screen.picture().getPixel(2, 2))
            assertTrue("$style $answeredAt $background", background <= 97)
        }
    }

    @Test
    fun `the preview has the night mode of the phone, not of the app`() {
        for (isNight in listOf(true, false)) {
            screen.show(412, 892, qualifiers = if (isNight) "night-mdpi" else "notnight-mdpi") {
                val app = Configuration(LocalConfiguration.current).apply {
                    uiMode = if (isNight) Configuration.UI_MODE_NIGHT_NO else Configuration.UI_MODE_NIGHT_YES
                }
                CompositionLocalProvider(LocalConfiguration provides app) {
                    CallPreview(PixelStyles[0], CallUi("Mom", "Mobile", EnglishStrings))
                }
            }
            assertEquals(isNight, Color.red(screen.picture().getPixel(2, 2)) < 128)
        }
    }

    @Test
    fun `hold is on the card of the older Galaxy screen and in the menu of the others`() {
        for (style in OneUiStyles) {
            showInCall(style)
            val isOnCard = screen.hasButton("Hold")
            assertEquals("$style", style == CardStyle, isOnCard)
            screen.tap("More")
            assertTrue("$style", "Add call" in screen.texts())
            screen.tap("Hold")
        }
    }

    private fun setAnimatorScale(scale: Float) = ReflectionHelpers.callStaticMethod<Unit>(
        ValueAnimator::class.java,
        "setDurationScale",
        ClassParameter.from(Float::class.javaPrimitiveType, scale),
    )
}
