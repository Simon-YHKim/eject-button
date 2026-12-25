package com.ejectbutton.call.ui

import android.animation.ValueAnimator
import android.os.SystemClock
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.wrapContentSize
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.foundation.text.TextAutoSize
import androidx.compose.foundation.text.modifiers.TextAutoSizeLayoutScope
import androidx.compose.material3.Icon
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.produceState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.RectangleShape
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.disabled
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.text
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.LineBreak
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.em
import androidx.compose.ui.unit.sp
import androidx.compose.ui.zIndex
import java.text.BreakIterator
import java.util.Locale
import kotlinx.coroutines.delay

/** What the user switches on and off during the call. It changes nothing outside the screen. */
@Stable
class InCallState {
    var muted by mutableStateOf(false)
    var speaker by mutableStateOf(false)
    var bluetooth by mutableStateOf(false)
    var assist by mutableStateOf(false)
    var onHold by mutableStateOf(false)
    var recordingSince by mutableStateOf<Long?>(null)
    var menuOpen by mutableStateOf(false)
    var keypadOpen by mutableStateOf(false)
        private set
    var digits by mutableStateOf("")

    fun toggleKeypad() {
        keypadOpen = !keypadOpen
        menuOpen = false
    }

    fun toggleRecording() {
        recordingSince = if (recordingSince == null) SystemClock.elapsedRealtime() else null
    }
}

/** False in the preview and when the user turned on "remove animations". */
@Composable
fun animationsEnabled() = !LocalCallPreview.current && ValueAnimator.areAnimatorsEnabled()

/** Time since [startedAt] on the `elapsedRealtime` clock, so it stays right after the phone slept. */
@Composable
fun rememberCallTime(startedAt: Long): String {
    fun elapsed() = (SystemClock.elapsedRealtime() - startedAt).coerceAtLeast(0)
    val preview = LocalCallPreview.current
    val seconds by produceState(elapsed() / 1000, startedAt) {
        while (!preview) {
            value = elapsed() / 1000
            delay(1000 - elapsed() % 1000)
        }
    }
    return formatCallTime(seconds)
}

/** `MM:SS`, or `H:MM:SS` from one hour. */
fun formatCallTime(seconds: Long): String {
    val hours = seconds / 3600
    val minutes = seconds / 60 % 60
    return if (hours > 0) {
        "%d:%02d:%02d".format(Locale.ROOT, hours, minutes, seconds % 60)
    } else {
        "%02d:%02d".format(Locale.ROOT, minutes, seconds % 60)
    }
}

/** Android breaks Korean lines inside words. An invisible no-break character between syllables stops that. */
private val BetweenHangul = Regex("(?<=[가-힣])(?=[가-힣])")

/** For the screen only: screen readers need the text without it. */
fun String.keepWords() = replace(BetweenHangul, "\uFEFF")

/** Centred text. Shrinks from [size] to [minSize] to stay on one line, then wraps, then ends with an ellipsis. */
@Composable
fun CallText(
    text: String,
    color: Color,
    size: TextUnit,
    modifier: Modifier = Modifier,
    minSize: TextUnit = size,
    maxLines: Int = 1,
    weight: FontWeight = FontWeight.Normal,
) {
    BasicText(
        text = text.keepWords(),
        modifier = modifier.semantics { this.text = AnnotatedString(text) },
        style = TextStyle(
            color = color,
            fontSize = size,
            fontWeight = weight,
            lineHeight = 1.2.em,
            textAlign = TextAlign.Center,
            lineBreak = LineBreak.Heading,
            fontFeatureSettings = "tnum",
        ),
        maxLines = maxLines,
        overflow = TextOverflow.Ellipsis,
        autoSize = ShrinkToOneLine(size, minSize),
    )
}

private data class ShrinkToOneLine(val size: TextUnit, val minSize: TextUnit) : TextAutoSize {
    override fun TextAutoSizeLayoutScope.getFontSize(constraints: Constraints, text: AnnotatedString): TextUnit {
        var candidate = size.value
        while (candidate > minSize.value) {
            val layout = performLayout(constraints, text, candidate.sp)
            if (layout.lineCount == 1 && !layout.hasVisualOverflow && !layout.isLineEllipsized(0)) return candidate.sp
            candidate -= 1
        }
        // A word that is wider than the line would be cut in two. Down to half the size, it shrinks instead.
        val words = BreakIterator.getWordInstance().apply { setText(text.text) }
        candidate = minSize.value
        while (candidate > minSize.value / 2) {
            val layout = performLayout(constraints, text, candidate.sp)
            if ((0 until layout.lineCount - 1).all { words.isBoundary(layout.getLineEnd(it)) }) return candidate.sp
            candidate -= 1
        }
        return minSize
    }
}

@Composable
fun CallerName(name: String, color: Color, size: TextUnit, weight: FontWeight, modifier: Modifier = Modifier) {
    CallText(name, color, size, modifier.padding(horizontal = 24.dp), minSize = 24.sp, maxLines = 2, weight = weight)
}

/** A button that screen readers announce as [label]. [selected] is null when it has no on and off. */
@Composable
fun Modifier.callButton(label: String, shape: Shape, selected: Boolean? = null, onClick: () -> Unit): Modifier =
    clip(shape)
        .clickable(role = Role.Button, onClick = onClick)
        .semantics {
            contentDescription = label
            if (selected != null) this.selected = selected
        }

/** Digits and letters on an ITU-T E.161 phone keypad. */
private val KeypadKeys = listOf(
    "1" to "", "2" to "ABC", "3" to "DEF",
    "4" to "GHI", "5" to "JKL", "6" to "MNO",
    "7" to "PQRS", "8" to "TUV", "9" to "WXYZ",
    "*" to "", "0" to "+", "#" to "",
)

/** Rows are [keyHeight] high, less when the window is low. */
@Composable
fun CallKeypad(
    state: InCallState,
    color: Color,
    keyColor: Color,
    modifier: Modifier = Modifier,
    keyHeight: Dp = 56.dp,
    digitSize: TextUnit = 26.sp,
    letterSize: Dp = 10.dp,
    letterColor: Color = color.copy(alpha = 0.7f),
    letterGap: Dp = 0.dp,
) {
    // Independent of the font scale: the letters are decoration and must not push the digits out.
    val lettersSize = with(LocalDensity.current) { letterSize.toSp() }
    Column(modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(KeyGap)) {
        for (row in KeypadKeys.chunked(3)) {
            Row(
                Modifier.weight(1f, fill = false).heightIn(max = keyHeight),
                horizontalArrangement = Arrangement.spacedBy(KeyGap),
            ) {
                for ((digit, letters) in row) {
                    Column(
                        Modifier
                            .weight(1f)
                            .callButton(digit, RoundedCornerShape(percent = 50)) {
                                state.digits = (state.digits + digit).takeLast(MaxDigits)
                            }
                            .background(keyColor)
                            .heightIn(min = keyHeight),
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.spacedBy(letterGap, Alignment.CenterVertically),
                    ) {
                        CallText(
                            digit,
                            color,
                            digitSize,
                            Modifier.weight(1f, fill = false).clearAndSetSemantics {},
                            minSize = 10.sp,
                        )
                        CallText(letters, letterColor, lettersSize, Modifier.clearAndSetSemantics {})
                    }
                }
            }
        }
    }
}

private val KeyGap = 6.dp
private const val MaxDigits = 16

/**
 * What "More" opens. Takes no space itself. It opens upwards over the controls and belongs right above
 * the end button, or [atTop] downwards for a screen that has hold elsewhere. Only hold can work without
 * a real call; the rest is dimmed as during call setup.
 */
@Composable
fun CallMenu(state: InCallState, strings: CallStrings, background: Color, color: Color, atTop: Boolean = false) {
    if (!state.menuOpen) return
    Box(
        Modifier
            .fillMaxWidth()
            .height(0.dp)
            .zIndex(1f)
            .wrapContentSize(if (atTop) Alignment.TopEnd else Alignment.BottomEnd, unbounded = true)
            .offset(x = (-20).dp, y = if (atTop) 0.dp else (-8).dp),
    ) {
        Column(
            Modifier
                .width(240.dp)
                .clip(RoundedCornerShape(26.dp))
                .background(background)
                .pointerInput(Unit) { detectTapGestures {} } // The buttons below must not get the taps.
                .padding(vertical = 8.dp),
        ) {
            if (!atTop) {
                MenuRow(
                    CallIcons.Pause,
                    strings.hold,
                    color,
                    Modifier.callButton(strings.hold, RectangleShape, selected = state.onHold) {
                        state.onHold = !state.onHold
                        state.menuOpen = false
                    },
                )
            }
            val dimmed = Modifier.alpha(0.4f).semantics(mergeDescendants = true) {
                role = Role.Button
                disabled()
            }
            MenuRow(CallIcons.AddCall, strings.addCall, color, dimmed)
            MenuRow(CallIcons.Video, strings.videoCall, color, dimmed)
        }
    }
}

@Composable
private fun MenuRow(icon: ImageVector, label: String, color: Color, modifier: Modifier) {
    Row(
        modifier.fillMaxWidth().heightIn(min = 52.dp).padding(horizontal = 20.dp),
        horizontalArrangement = Arrangement.spacedBy(16.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Icon(icon, contentDescription = null, Modifier.size(24.dp), tint = color)
        CallText(label, color, 16.sp, minSize = 12.sp)
    }
}
