package com.ejectbutton.call.ui

import android.animation.ValueAnimator
import android.os.SystemClock
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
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
        for (style in CallStyles.all) for ((width, height) in Sizes) for (fontScale in listOf(1f, 2f)) for (name in Names) {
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
                        problems += "${style.id} $phase ${width}x$height x$fontScale $label $bounds"
                    }
                }
                if (all.size == 2 && all[0].overlaps(all[1])) problems += "${style.id} ${width}x$height overlap"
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
            }
        }
        assertEquals("", problems.joinToString("\n"))
    }

    @Test
    fun `a tap on each control runs its action`() {
        for (style in CallStyles.all) {
            log.clear()
            showIncoming(style)
            screen.tap("Answer")
            screen.tap("Decline")
            showInCall(style)
            screen.tap("End call")
            assertEquals(style.id, listOf("accept", "decline", "end"), log)
        }
    }

    @Test
    fun `one ui answers after a long drag in any direction, not after a short one`() {
        showIncoming(OneUiStyle)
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
        showIncoming(PixelStyle)
        val thumb = Offset(206f, screen.bounds("Answer").center.y)
        screen.drag(thumb, Offset(60f, 0f))
        screen.run(1000)
        screen.drag(thumb, Offset(110f, 0f), release = false)
        assertEquals(emptyList<String>(), log)
        showIncoming(PixelStyle)
        screen.drag(thumb, Offset(110f, 0f))
        showIncoming(PixelStyle)
        screen.drag(thumb, Offset(-110f, 0f))
        assertEquals(listOf("accept", "decline"), log)
    }

    @Test
    fun `keypad shows the typed digits and closes again`() {
        for (style in CallStyles.all) {
            showInCall(style)
            screen.tap("Keypad")
            for (key in listOf("1", "0", "#")) screen.tap(key)
            assertTrue(style.id, "10#" in screen.texts())
            screen.tap("Keypad")
            assertTrue(style.id, "Mom" in screen.texts())
        }
    }

    @Test
    fun `the timer counts real time`() {
        val start = SystemClock.elapsedRealtime()
        for (style in CallStyles.all) {
            screen.show(412, 915) {
                style.InCall(CallUi("Mom", "Mobile", EnglishStrings, answeredAtElapsed = start), actions)
            }
            val shown = { screen.texts().first { ":" in it } }
            screen.run(65_000)
            val expected = formatCallTime((SystemClock.elapsedRealtime() - start) / 1000)
            assertEquals(style.id, expected, shown())
        }
    }

    @Test
    fun `the preview fits its bounds and stands still`() {
        for (style in CallStyles.all) {
            val start = SystemClock.elapsedRealtime() - 12_000
            screen.show(200, 300) {
                CallPreview(style, CallUi("Mom", "Mobile", EnglishStrings, answeredAtElapsed = start))
            }
            screen.run(5000)
            assertTrue(style.id, "00:12" in screen.texts())
            val end = screen.bounds("End call")
            assertTrue("${style.id} $end", end.left > 100 - 70 && end.right < 100 + 70 && end.bottom < 300)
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
        for (style in CallStyles.all) assertTrue(style.id, moves(style))
        setAnimatorScale(0f)
        try {
            for (style in CallStyles.all) assertFalse(style.id, moves(style))
        } finally {
            setAnimatorScale(1f)
        }
    }

    private fun setAnimatorScale(scale: Float) = ReflectionHelpers.callStaticMethod<Unit>(
        ValueAnimator::class.java,
        "setDurationScale",
        ClassParameter.from(Float::class.javaPrimitiveType, scale),
    )
}
